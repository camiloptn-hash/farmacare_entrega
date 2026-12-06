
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

$id = filter_var(
    $datos["id_proveedor"] ?? null,
    FILTER_VALIDATE_INT
);

$nombre = trim($datos["nombre"] ?? "");
$direccion = trim($datos["direccion"] ?? "");
$telefono = trim($datos["telefono"] ?? "");
$email = trim($datos["email"] ?? "");

if (!$id || $id <= 0 || $nombre === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "El ID y el nombre del proveedor son obligatorios."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $sql = "UPDATE proveedores
            SET nombre = :nombre,
                direccion = :direccion,
                telefono = :telefono,
                email = :email
            WHERE id_proveedor = :id";

    $consulta = $pdo->prepare($sql);

    $consulta->execute([
        ":nombre" => $nombre,
        ":direccion" => $direccion !== "" ? $direccion : null,
        ":telefono" => $telefono !== "" ? $telefono : null,
        ":email" => $email !== "" ? $email : null,
        ":id" => $id
    ]);

    if ($consulta->rowCount() === 0) {
        $verificar = $pdo->prepare(
            "SELECT id_proveedor FROM proveedores WHERE id_proveedor = ?"
        );
        $verificar->execute([$id]);

        if (!$verificar->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "No se encontró el proveedor."
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Proveedor actualizado correctamente."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    if ($e->getCode() === "23000") {
        echo json_encode([
            "success" => false,
            "message" => "El correo electrónico ya está registrado."
        ], JSON_UNESCAPED_UNICODE);
    } else {
        echo json_encode([
            "success" => false,
            "message" => "No fue posible actualizar el proveedor."
        ], JSON_UNESCAPED_UNICODE);
    }
}
?>
