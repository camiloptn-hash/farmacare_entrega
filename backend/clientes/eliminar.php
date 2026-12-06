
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
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Vary: Origin");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

require_once "../config/database.php";

try {
    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data) || empty($data["id"]) || !is_numeric($data["id"])) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "ID requerido para eliminar."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $sql = "DELETE FROM clientes WHERE id = :id";
    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":id" => (int)$data["id"]
    ]);

    if ($stmt->rowCount() > 0) {
        echo json_encode([
            "success" => true,
            "message" => "Cliente eliminado correctamente."
        ], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "No se encontró el cliente."
        ], JSON_UNESCAPED_UNICODE);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "No fue posible eliminar el cliente. Puede tener registros relacionados."
    ], JSON_UNESCAPED_UNICODE);
}
?>

