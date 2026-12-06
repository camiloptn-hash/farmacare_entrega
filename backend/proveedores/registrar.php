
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
    ]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$nombre = trim($datos["nombre"] ?? "");
$direccion = trim($datos["direccion"] ?? "");
$telefono = trim($datos["telefono"] ?? "");
$email = trim($datos["email"] ?? "");

if ($nombre === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "El nombre del proveedor es obligatorio."
    ]);
    exit;
}

try {
    $sql = "INSERT INTO proveedores
            (nombre, direccion, telefono, email)
            VALUES (:nombre, :direccion, :telefono, :email)";

    $consulta = $pdo->prepare($sql);

    $consulta->execute([
        ":nombre" => $nombre,
        ":direccion" => $direccion !== "" ? $direccion : null,
        ":telefono" => $telefono !== "" ? $telefono : null,
        ":email" => $email !== "" ? $email : null
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Proveedor registrado correctamente.",
        "id_proveedor" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    if ($e->getCode() === "23000") {
        echo json_encode([
            "success" => false,
            "message" => "El correo electrónico ya está registrado o existe un dato duplicado."
        ], JSON_UNESCAPED_UNICODE);
    } else {
        echo json_encode([
            "success" => false,
            "message" => "No fue posible registrar el proveedor."
        ], JSON_UNESCAPED_UNICODE);
    }
}
?>
