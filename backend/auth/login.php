
<?php

// =============================================
// CONFIGURACIÓN CORS
// =============================================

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

header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// =============================================
// MANEJO DE PETICIONES OPTIONS
// =============================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// =============================================
// CONFIGURACIÓN DE SESIÓN
// =============================================

if (session_status() === PHP_SESSION_NONE) {

    session_name("FARMACARE_ENTREGA_SESSID");

    session_set_cookie_params([
        "lifetime" => 0,
        "path" => "/",
        "secure" => false,
        "httponly" => true,
        "samesite" => "Lax"
    ]);

    session_start();
}

// =============================================
// CONEXIÓN A BASE DE DATOS
// =============================================

require_once __DIR__ . "/../config/database.php";

// =============================================
// RECIBIR DATOS
// =============================================

$datos = json_decode(file_get_contents("php://input"), true);

if (!is_array($datos)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "mensaje" => "Los datos enviados no son válidos"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$usuario = trim($datos["usuario"] ?? "");
$contrasenia = $datos["contrasenia"] ?? "";

$rolSolicitado = filter_var(
    $datos["rol"] ?? null,
    FILTER_VALIDATE_INT
);

$rolesPermitidos = [1, 2];

if (
    $usuario === "" ||
    $contrasenia === "" ||
    !in_array($rolSolicitado, $rolesPermitidos, true)
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "mensaje" => "Completa los campos correctamente"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// =============================================
// VALIDAR CREDENCIALES
// =============================================

try {

    $sql = "SELECT
                u.id_usuarios,
                u.nombre,
                u.usuario,
                u.contrasenia,
                u.estado,
                u.roles_id_rol,
                r.nombre_rol,
                r.estado AS estado_rol
            FROM usuarios u
            INNER JOIN roles r
                ON r.id_rol = u.roles_id_rol
            WHERE u.usuario = :usuario
            LIMIT 1";

    $consulta = $pdo->prepare($sql);

    $consulta->execute([
        ":usuario" => $usuario
    ]);

    $registro = $consulta->fetch(PDO::FETCH_ASSOC);

    $credencialesValidas =
        $registro &&
        password_verify($contrasenia, $registro["contrasenia"]) &&
        (int)$registro["estado"] === 1 &&
        (int)$registro["estado_rol"] === 1 &&
        (int)$registro["roles_id_rol"] === $rolSolicitado;

    if (!$credencialesValidas) {

        http_response_code(401);

        echo json_encode([
            "success" => false,
            "mensaje" => "Usuario, contraseña o rol incorrectos"
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }

    // =============================================
    // CREAR SESIÓN AUTENTICADA SIN MFA
    // =============================================

    session_regenerate_id(true);

    $_SESSION = [];

    $_SESSION["autenticado"] = true;
    $_SESSION["usuario_id"] = (int)$registro["id_usuarios"];
    $_SESSION["rol"] = (int)$registro["roles_id_rol"];
    $_SESSION["nombre"] = $registro["nombre"];
    $_SESSION["usuario"] = $registro["usuario"];

    // =============================================
    // DEPURACIÓN TEMPORAL DE COOKIE
    // =============================================

    $cookies = array_filter(headers_list(), function ($h) {
        return stripos($h, "Set-Cookie:") === 0;
    });

    foreach ($cookies as $cookie) {

        $partes = explode(";", $cookie);

        // No registrar el valor secreto de la cookie.
        array_shift($partes);

        error_log(
            "LOGIN COOKIE ATRIBUTOS - " .
            implode(";", $partes)
        );
    }

    // =============================================
    // RESPUESTA EXITOSA
    // =============================================

    echo json_encode([
        "success" => true,
        "mensaje" => "Inicio de sesión exitoso",
        "usuario" => [
            "id_usuarios" => (int)$registro["id_usuarios"],
            "nombre" => $registro["nombre"],
            "usuario" => $registro["usuario"],
            "rol" => (int)$registro["roles_id_rol"],
            "nombre_rol" => $registro["nombre_rol"]
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log(
        "Error en login FARMACARE ENTREGA: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "Ocurrió un error al validar las credenciales"
    ], JSON_UNESCAPED_UNICODE);
}
