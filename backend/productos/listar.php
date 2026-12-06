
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
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Permitir solicitudes OPTIONS
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

// Validar método
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Verificar autenticación
require_once __DIR__ . "/../auth/auth_guard.php";

// Conexión a la base de datos
require_once __DIR__ . "/../config/database.php";

try {

    $sql = "SELECT
                id_productos,
                codigo_producto,
                nombre,
                categoria,
                precio_costo,
                porcentaje_venta,
                categorias_id_categoria,
                marca,
                peso,
                estado,
                imagen
            FROM productos
            WHERE estado = 1
            ORDER BY id_productos DESC";

    $resultado = $pdo->query($sql);

    $productos = $resultado->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log("Error al listar productos: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "Error al consultar los productos."
    ], JSON_UNESCAPED_UNICODE);
}
?>
