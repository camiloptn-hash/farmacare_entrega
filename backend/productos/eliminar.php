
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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

require_once __DIR__ . "/../auth/auth_guard.php";
require_once __DIR__ . "/../config/database.php";

$datos = json_decode(file_get_contents("php://input"), true);

if (
    !is_array($datos) ||
    !isset($datos["id_productos"]) ||
    !is_numeric($datos["id_productos"]) ||
    (int)$datos["id_productos"] <= 0
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "El ID del producto no es válido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

$id = (int)$datos["id_productos"];

try {

    $sql = "UPDATE productos
            SET estado = 0
            WHERE id_productos = ?
            AND estado = 1";

    $consulta = $pdo->prepare($sql);
    $consulta->execute([$id]);

    if ($consulta->rowCount() === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "No se encontró el producto o ya está inactivo."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    echo json_encode([
        "success" => true,
        "message" => "Producto desactivado correctamente."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log("Error al desactivar producto: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "No fue posible desactivar el producto."
    ], JSON_UNESCAPED_UNICODE);
}
?>
