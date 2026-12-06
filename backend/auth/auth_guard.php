<?php

// Configuración de la sesión para desarrollo local.
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        "lifetime" => 0,
        "path" => "/",
        "secure" => false,
        "httponly" => true,
        "samesite" => "Lax"
    ]);

    session_name("FARMACARE_ENTREGA_SESSID");
session_start();
}
error_log(
    "ENTREGA AUTH DEBUG - Cookie: " .
    (isset($_COOKIE[session_name()]) ? "SI" : "NO") .
    " - Huella: " .
    substr(hash("sha256", session_id()), 0, 10) .
    " - Autenticado: " .
    (isset($_SESSION["autenticado"]) && $_SESSION["autenticado"] === true ? "SI" : "NO")
);

// Verificar que el usuario tenga una sesión autenticada.
function verificarAutenticacion(): void
{
    if (
        !isset($_SESSION["autenticado"]) ||
        $_SESSION["autenticado"] !== true ||
        empty($_SESSION["usuario_id"]) ||
        !isset($_SESSION["rol"])
    ) {
        http_response_code(401);

        echo json_encode([
            "success" => false,
            "mensaje" => "Acceso denegado. Inicia sesión y verifica tu código MFA."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }
}

// Verificar los roles autorizados.
function verificarRol(array $rolesPermitidos): void
{
    verificarAutenticacion();

    if (!in_array((int) $_SESSION["rol"], $rolesPermitidos, true)) {
        http_response_code(403);

        echo json_encode([
            "success" => false,
            "mensaje" => "No tienes permisos para acceder a este recurso."
        ], JSON_UNESCAPED_UNICODE);

        exit;
    }
}