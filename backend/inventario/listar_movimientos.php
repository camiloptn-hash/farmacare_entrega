
<?php

// Orígenes autorizados: versión web y aplicación Android.
$origenesPermitidos = [
    "http://localhost:5175",
    "http://localhost",
    "https://localhost"
];

$origen = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origen, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: " . $origen);
    header("Access-Control-Allow-Credentials: true");
    header("Vary: Origin");
}

header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Permitir solicitudes previas del navegador.
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}

// Este archivo solo permite consultas GET.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido. Utiliza GET."
    ], JSON_UNESCAPED_UNICODE);

    exit();
}

// Conectar con la base de datos.
require_once "../config/database.php";

try {
    $sql = "SELECT
                m.id_movimiento,
                m.productos_id_productos,
                p.codigo_producto,
                p.nombre AS medicamento,
                m.tipo_movimiento,
                m.cantidad,
                m.fecha_movimiento,
                m.observacion
            FROM movimientos_inventario m
            INNER JOIN productos p
                ON m.productos_id_productos = p.id_productos
            ORDER BY m.fecha_movimiento DESC,
                     m.id_movimiento DESC";

    $consulta = $pdo->query($sql);
    $movimientos = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "total" => count($movimientos),
        "movimientos" => $movimientos
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    error_log(
        "Error al consultar movimientos de inventario: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "No fue posible consultar el historial de inventario."
    ], JSON_UNESCAPED_UNICODE);
}
?>
