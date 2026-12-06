
<?php
$origen = $_SERVER["HTTP_ORIGIN"] ?? "";

$origenesPermitidos = [
    "http://localhost:5175",
    "http://localhost",
    "https://localhost"
];

if (in_array($origen, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: " . $origen);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

require_once "../config/database.php";
require_once "../auth/auth_guard.php";

// Solo permite registrar gastos al administrador.
verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

// Recibir los datos enviados en formato JSON.
$datos = json_decode(file_get_contents("php://input"), true);

if (!is_array($datos)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Los datos enviados no son válidos."
    ]);
    exit();
}

$concepto = trim($datos["concepto"] ?? "");
$categoria = trim($datos["categoria"] ?? "");
$descripcion = trim($datos["descripcion"] ?? "");
$monto = $datos["monto"] ?? 0;
$metodoPago = trim($datos["metodo_pago"] ?? "");

$usuarioId = $_SESSION["usuario_id"] ?? null;

// Validar los campos.
if (
    !is_string($concepto) ||
    !is_string($categoria) ||
    !is_string($descripcion) ||
    !is_string($metodoPago) ||
    $concepto === "" ||
    $categoria === "" ||
    !is_numeric($monto) ||
    !is_finite((float)$monto) ||
    (float)$monto <= 0 ||
    $metodoPago === "" ||
    !$usuarioId
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Verifica los datos del gasto."
    ]);
    exit();
}

try {
    $sql = "INSERT INTO gastos
        (
            concepto,
            categoria,
            descripcion,
            monto,
            metodo_pago,
            usuarios_id_usuarios
        )
        VALUES
        (
            :concepto,
            :categoria,
            :descripcion,
            :monto,
            :metodo_pago,
            :usuario
        )";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":concepto" => $concepto,
        ":categoria" => $categoria,
        ":descripcion" => $descripcion !== "" ? $descripcion : null,
        ":monto" => $monto,
        ":metodo_pago" => $metodoPago,
        ":usuario" => $usuarioId
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Gasto registrado correctamente.",
        "id_gasto" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al registrar el gasto."
    ], JSON_UNESCAPED_UNICODE);
}
