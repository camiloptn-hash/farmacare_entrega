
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

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}

require_once "../config/database.php";

try {
    $sql = "SELECT
                p.id_productos,
                p.codigo_producto,
                p.nombre,
                p.categoria,
                p.marca,
                p.peso,
                COALESCE(s.cantidad, 0) AS cantidad
            FROM productos p
            LEFT JOIN stocks s
                ON p.id_productos = s.productos_id_productos
            ORDER BY p.nombre ASC";

    $resultado = $pdo->query($sql);
    $productos = $resultado->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "Error al consultar el inventario"
    ], JSON_UNESCAPED_UNICODE);
}
?>
