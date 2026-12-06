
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

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "status" => "error",
        "message" => "Los datos recibidos no son válidos."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

$nombre = trim($data["nombre"] ?? $data["nombre_completo"] ?? "");
$documento = trim((string)($data["documento"] ?? ""));
$telefono = trim((string)($data["telefono"] ?? ""));
$direccion = trim((string)($data["direccion"] ?? ""));
$email = trim((string)($data["email"] ?? ""));

if ($nombre === "" || $documento === "") {
    http_response_code(400);
    echo json_encode([
        "status" => "error",
        "message" => "El nombre y el documento son obligatorios."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    $stmt = $pdo->prepare(
        "INSERT INTO clientes
        (nombre_completo, documento, email, telefono, direccion)
        VALUES (?, ?, ?, ?, ?)"
    );

    $stmt->execute([
        $nombre,
        $documento,
        $email !== "" ? $email : null,
        $telefono,
        $direccion !== "" ? $direccion : null
    ]);

    echo json_encode([
        "status" => "success",
        "message" => "Cliente guardado con éxito.",
        "id" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "status" => "error",
        "message" => "No fue posible guardar el cliente. Verifica los datos y la estructura de la base de datos."
    ], JSON_UNESCAPED_UNICODE);
}
?>
