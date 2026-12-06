
<?php

// Configuración CORS para navegador y Android.
$origenesPermitidos = [
    "http://localhost:5175",
    "http://localhost",
    "https://localhost"
];

$origen = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origen, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: " . $origen);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}

header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}


if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);

session_name("FARMACARE_ENTREGA_SESSID");
session_start();

error_log(
    "MFA DEBUG - Huella: " .
    substr(hash("sha256", session_id()), 0, 10) .
    " - Cookie recibida: " .
    (isset($_COOKIE[session_name()]) ? "SI" : "NO") .
    " - MFA pendiente: " .
    (isset($_SESSION["mfa_pendiente"]) ? "SI" : "NO")
);

function responder($codigo, $mensaje, $datos = [])
{
    http_response_code($codigo);
    echo json_encode(array_merge([
        "success" => false,
        "message" => $mensaje
    ], $datos));
    exit();
}

// Comprobar que exista un inicio de sesión pendiente.
if (
    empty($_SESSION["mfa_pendiente"]) ||
    empty($_SESSION["mfa_usuario_id"]) ||
    empty($_SESSION["mfa_inicio"]) ||
    (time() - (int) $_SESSION["mfa_inicio"]) > 600
) {
    unset(
        $_SESSION["mfa_pendiente"],
        $_SESSION["mfa_usuario_id"],
        $_SESSION["mfa_inicio"],
        $_SESSION["mfa_setup_secret"]
    );

    responder(401, "La sesión expiró. Inicia sesión nuevamente.");
}

// Leer el código enviado en formato JSON.
$entrada = json_decode(file_get_contents("php://input"), true);
$codigo = trim((string) ($entrada["codigo"] ?? ""));

if (!preg_match('/^\d{6}$/', $codigo)) {
    responder(400, "Debes ingresar un código de 6 dígitos.");
}

try {
    require_once dirname(__DIR__) . "/config/database.php";
    require_once dirname(__DIR__) . "/vendor/autoload.php";

    $idUsuario = (int) $_SESSION["mfa_usuario_id"];

    $consulta = $pdo->prepare(
        "SELECT id_usuarios, nombre, usuario, estado,
                roles_id_rol, mfa_secreto, mfa_habilitado
         FROM usuarios
         WHERE id_usuarios = :id
         LIMIT 1"
    );

    $consulta->execute(["id" => $idUsuario]);
    $usuario = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$usuario) {
        responder(401, "No se encontró el usuario.");
    }

    if ((int) $usuario["estado"] !== 1) {
        responder(403, "El usuario está inactivo.");
    }

    // Cargar la clave privada de cifrado.
   $rutaConfig = "C:/xampp/private/farmacare_secrets.php";

    if (!is_file($rutaConfig)) {
        throw new RuntimeException(
            "No se encontró la configuración privada."
        );
    }

    $config = require $rutaConfig;

    $clave = base64_decode(
        $config["mfa_encryption_key"] ?? "",
        true
    );

    if ($clave === false || strlen($clave) !== 32) {
        throw new RuntimeException(
            "La clave de cifrado no es válida."
        );
    }

    // Obtener el secreto MFA: configuración inicial o usuario existente.
    if ((int) $usuario["mfa_habilitado"] === 0) {
        $secreto = $_SESSION["mfa_setup_secret"] ?? "";

        if ($secreto === "") {
            responder(
                400,
                "No hay una configuración MFA pendiente. Genera un nuevo QR."
            );
        }
    } else {
        $almacenado = $usuario["mfa_secreto"] ?? "";
        $datosCifrados = base64_decode($almacenado, true);

        if ($datosCifrados === false || strlen($datosCifrados) < 29) {
            throw new RuntimeException(
                "El secreto MFA almacenado no es válido."
            );
        }

        $iv = substr($datosCifrados, 0, 12);
        $tag = substr($datosCifrados, 12, 16);
        $cifrado = substr($datosCifrados, 28);

        $secreto = openssl_decrypt(
            $cifrado,
            "aes-256-gcm",
            $clave,
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );

        if ($secreto === false) {
            throw new RuntimeException(
                "No fue posible descifrar el secreto MFA."
            );
        }
    }

    // Validar el código generado por la aplicación autenticadora.
    $totp = \OTPHP\TOTP::createFromSecret($secreto);

    if (!$totp->verify($codigo)) {
        responder(401, "Código incorrecto o vencido. Inténtalo nuevamente.");
    }

    // Guardar el secreto cifrado solamente tras validar el primer código.
    if ((int) $usuario["mfa_habilitado"] === 0) {
        $iv = random_bytes(12);
        $tag = "";

        $cifrado = openssl_encrypt(
            $secreto,
            "aes-256-gcm",
            $clave,
            OPENSSL_RAW_DATA,
            $iv,
            $tag
        );

        if ($cifrado === false) {
            throw new RuntimeException(
                "No fue posible cifrar el secreto MFA."
            );
        }

        $secretoGuardado = base64_encode($iv . $tag . $cifrado);

        $actualizar = $pdo->prepare(
            "UPDATE usuarios
             SET mfa_secreto = :secreto, mfa_habilitado = 1
             WHERE id_usuarios = :id AND mfa_habilitado = 0"
        );

        $actualizar->execute([
            "secreto" => $secretoGuardado,
            "id" => $idUsuario
        ]);

        if ($actualizar->rowCount() !== 1) {
            throw new RuntimeException(
                "No se pudo guardar la configuración MFA."
            );
        }
    }

    // Solo después de verificar el código se autentica la sesión.
    session_regenerate_id(true);

    $_SESSION["autenticado"] = true;
    $_SESSION["usuario_id"] = (int) $usuario["id_usuarios"];
    $_SESSION["nombre"] = $usuario["nombre"];
    $_SESSION["usuario"] = $usuario["usuario"];
    $_SESSION["rol"] = (int) $usuario["roles_id_rol"];

    unset(
        $_SESSION["mfa_pendiente"],
        $_SESSION["mfa_usuario_id"],
        $_SESSION["mfa_inicio"],
        $_SESSION["mfa_setup_secret"]
    );

    echo json_encode([
        "success" => true,
        "message" => "Código verificado. Inicio de sesión completado.",
        "usuario" => [
            "id" => (int) $usuario["id_usuarios"],
            "nombre" => $usuario["nombre"],
            "usuario" => $usuario["usuario"],
            "rol" => (int) $usuario["roles_id_rol"]
        ]
    ]);

} catch (Throwable $e) {
    error_log("Error verificar_mfa.php: " . $e->getMessage());

    responder(
        500,
        "Ocurrió un error interno al verificar el código MFA."
    );
}
