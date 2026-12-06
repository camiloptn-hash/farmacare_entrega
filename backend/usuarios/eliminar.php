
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
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once "../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$id = filter_var(
    $datos["id_usuarios"] ?? null,
    FILTER_VALIDATE_INT
);

if ($id === false || $id === null || $id <= 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Debes proporcionar un ID de usuario válido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $verificar = $pdo->prepare(
        "SELECT id_usuarios FROM usuarios WHERE id_usuarios = ?"
    );
    $verificar->execute([$id]);

    if (!$verificar->fetch()) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "El usuario no existe."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $consulta = $pdo->prepare(
        "DELETE FROM usuarios WHERE id_usuarios = ?"
    );
    $consulta->execute([$id]);

    echo json_encode([
        "success" => true,
        "message" => "Usuario eliminado correctamente."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "No fue posible eliminar el usuario."
    ], JSON_UNESCAPED_UNICODE);
}
?>
