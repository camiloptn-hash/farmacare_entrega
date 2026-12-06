<?php

// Configuración CORS
$origen = $_SERVER["HTTP_ORIGIN"] ?? "";

$origenesPermitidos = [
    "http://localhost:5175",
    "http://localhost",
    "https://localhost"
];

if (in_array($origen, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: " . $origen);
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Allow-Headers: Content-Type");
    header("Access-Control-Allow-Methods: GET, OPTIONS");
    header("Vary: Origin");
}

header("Content-Type: application/json; charset=UTF-8");

// Responder solicitudes OPTIONS
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// Permitir únicamente GET
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido"
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Incluir protección de autenticación
require_once __DIR__ . "/auth_guard.php";

error_log(
    "PROBAR ACCESO DEBUG - Huella: " .
    substr(hash("sha256", session_id()), 0, 10) .
    " - Cookie recibida: " .
    (isset($_COOKIE[session_name()]) ? "SI" : "NO") .
    " - Autenticado: " .
    (isset($_SESSION["autenticado"]) ? "SI" : "NO")
);

// Verificar sesión
verificarAutenticacion();

// Devolver información del usuario
echo json_encode([
    "success" => true,
    "mensaje" => "Sesión autenticada correctamente.",
    "usuario" => [
        "id_usuarios" => (int) $_SESSION["usuario_id"],
        "nombre" => $_SESSION["nombre"] ?? "",
        "usuario" => $_SESSION["usuario"] ?? "",
        "rol" => (int) $_SESSION["rol"]
    ]
], JSON_UNESCAPED_UNICODE);

exit;