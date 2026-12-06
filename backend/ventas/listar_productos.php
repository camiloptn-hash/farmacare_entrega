
<?php

// Configuración CORS para navegador y aplicación Android.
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

// Responder a la petición previa CORS.
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}

// Validar método HTTP.
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Verificar autenticación.
require_once __DIR__ . "/../auth/auth_guard.php";
require_once __DIR__ . "/../config/database.php";

try {

    $sql = "SELECT
                p.id_productos,
                p.codigo_producto,
                p.nombre,
                p.categoria,
                p.marca,
                p.peso,
                p.precio_costo,
                p.porcentaje_venta,
                ROUND(
                    p.precio_costo * (1 + p.porcentaje_venta / 100),
                    2
                ) AS precio_venta,
                COALESCE(s.cantidad, 0) AS stock
            FROM productos p
            INNER JOIN stocks s
                ON p.id_productos = s.productos_id_productos
            WHERE p.estado = 1
              AND s.cantidad > 0
            ORDER BY p.nombre ASC";

    $consulta = $pdo->query($sql);
    $productos = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log(
        "Error al consultar productos para ventas: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "No fue posible consultar los productos disponibles."
    ], JSON_UNESCAPED_UNICODE);
}

?>
