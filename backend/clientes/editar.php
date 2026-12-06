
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

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Los datos recibidos no son válidos."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $id = $data["id"] ?? $data["id_cliente"] ?? null;
    $nombre = trim($data["nombre"] ?? $data["nombre_completo"] ?? "");
    $documento = trim((string)($data["documento"] ?? ""));
    $email = trim((string)($data["email"] ?? ""));
    $telefono = trim((string)($data["telefono"] ?? ""));
    $direccion = trim((string)($data["direccion"] ?? ""));

    if (empty($id) || !is_numeric($id)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El ID del cliente es obligatorio."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    if ($nombre === "" || $documento === "") {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El nombre y el documento son obligatorios."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $sql = "UPDATE clientes SET
        nombre_completo = :nombre,
        documento = :documento,
        email = :email,
        telefono = :telefono,
        direccion = :direccion
        WHERE id = :id";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":id" => (int)$id,
        ":nombre" => $nombre,
        ":documento" => $documento,
        ":email" => $email !== "" ? $email : null,
        ":telefono" => $telefono,
        ":direccion" => $direccion !== "" ? $direccion : null
    ]);

    $consulta = $pdo->prepare(
        "SELECT id, nombre_completo, documento, email, telefono, direccion
         FROM clientes WHERE id = ?"
    );

    $consulta->execute([(int)$id]);
    $cliente = $consulta->fetch(PDO::FETCH_ASSOC);

    if (!$cliente) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "No se encontró el cliente."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    echo json_encode([
        "success" => true,
        "message" => "Cliente actualizado correctamente.",
        "cliente" => $cliente
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Error en la base de datos al actualizar el cliente."
    ], JSON_UNESCAPED_UNICODE);
}
?>
