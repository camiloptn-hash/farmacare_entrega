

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
    exit;
}


if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido"
    ]);
    exit;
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

function responder(int $codigo, array $datos): void {
    http_response_code($codigo);
    echo json_encode(
        $datos,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

if (
    empty($_SESSION["mfa_pendiente"]) ||
    empty($_SESSION["mfa_usuario_id"]) ||
    empty($_SESSION["mfa_inicio"]) ||
    time() - (int) $_SESSION["mfa_inicio"] > 600
) {
    unset(
        $_SESSION["mfa_pendiente"],
        $_SESSION["mfa_usuario_id"],
        $_SESSION["mfa_inicio"],
        $_SESSION["mfa_setup_secret"]
    );

    responder(401, [
        "success" => false,
        "mensaje" => "La sesión de configuración venció. Inicia sesión nuevamente."
    ]);
}

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../vendor/autoload.php";

try {
    $consulta = $pdo->prepare(
        "SELECT nombre, usuario, mfa_habilitado
         FROM usuarios
         WHERE id_usuarios = :id
         LIMIT 1"
    );

    $consulta->execute([
        ":id" => (int) $_SESSION["mfa_usuario_id"]
    ]);

    $usuario = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$usuario) {
        responder(401, [
            "success" => false,
            "mensaje" => "No se encontró el usuario."
        ]);
    }

    if ((int) $usuario["mfa_habilitado"] === 1) {
        responder(409, [
            "success" => false,
            "mensaje" => "MFA ya está habilitado. Debes verificar tu código."
        ]);
    }

    // Se mantiene el secreto temporalmente en la sesión.
    // Solo se guardará en MySQL después de verificar el primer código.
    if (empty($_SESSION["mfa_setup_secret"])) {
        $totp = \OTPHP\TOTP::create();
        $totp->setLabel($usuario["usuario"]);
        $totp->setIssuer("FARMACARE");

        $_SESSION["mfa_setup_secret"] = $totp->getSecret();
    }

    $totp = \OTPHP\TOTP::createFromSecret(
        $_SESSION["mfa_setup_secret"]
    );

    $totp->setLabel($usuario["usuario"]);
    $totp->setIssuer("FARMACARE");

    $uri = $totp->getProvisioningUri();

    // El QR se genera en el servidor; no se envía el secreto
    // a servicios externos.
    $qr = new \Endroid\QrCode\QrCode(
        data: $uri,
        encoding: new \Endroid\QrCode\Encoding\Encoding("UTF-8"),
        size: 300,
        margin: 10
    );

    $writer = new \Endroid\QrCode\Writer\SvgWriter();
    $resultado = $writer->write($qr);

    responder(200, [
        "success" => true,
        "mensaje" => "Código QR generado. Escanéalo con tu aplicación autenticadora.",
        "qr" => $resultado->getDataUri()
    ]);

} catch (Throwable $e) {
    error_log("Error al configurar MFA: " . $e->getMessage());

    responder(500, [
        "success" => false,
        "mensaje" => "No fue posible generar el código QR. Revisa el registro de errores de PHP."
    ]);
}
