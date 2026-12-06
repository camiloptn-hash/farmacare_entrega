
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

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

require_once "../config/database.php";
require_once "../auth/auth_guard.php";

// Solo el administrador puede consultar los reportes.
verificarRol([1]);

try {

    // Total de ventas e ingresos
    $sqlVentas = "
        SELECT
            COUNT(*) AS total_ventas,
            COALESCE(SUM(subtotal), 0) AS subtotal_ventas,
            COALESCE(SUM(impuesto), 0) AS impuestos,
            COALESCE(SUM(total), 0) AS ingresos_totales
        FROM ventas
    ";

    $ventas = $pdo->query($sqlVentas)->fetch(PDO::FETCH_ASSOC);

    // Total de productos y existencias
    $sqlInventario = "
        SELECT
            COUNT(DISTINCT p.id_productos) AS total_productos,
            COALESCE(SUM(s.cantidad), 0) AS unidades_disponibles,
            COUNT(DISTINCT CASE
                WHEN COALESCE(s.cantidad, 0) = 0
                THEN p.id_productos
            END) AS productos_agotados
        FROM productos p
        LEFT JOIN stocks s
            ON p.id_productos = s.productos_id_productos
        WHERE p.estado = 1
    ";

    $inventario = $pdo->query($sqlInventario)->fetch(PDO::FETCH_ASSOC);

    // Total de clientes
    $totalClientes = $pdo->query("
        SELECT COUNT(*) FROM clientes
    ")->fetchColumn();

    // Total de proveedores
    $totalProveedores = $pdo->query("
        SELECT COUNT(*) FROM proveedores
    ")->fetchColumn();

    // Resumen de gastos
    $sqlGastos = "
        SELECT
            COUNT(*) AS total_gastos,
            COALESCE(SUM(monto), 0) AS valor_gastos
        FROM gastos
    ";

    $gastos = $pdo->query($sqlGastos)->fetch(PDO::FETCH_ASSOC);

    // Resumen de compras por estado
    $sqlCompras = "
        SELECT
            COUNT(*) AS total_pedidos,
            COALESCE(SUM(CASE
                WHEN estado = 'RECIBIDO' THEN 1
                ELSE 0
            END), 0) AS pedidos_recibidos,
            COALESCE(SUM(CASE
                WHEN estado = 'PENDIENTE' THEN 1
                ELSE 0
            END), 0) AS pedidos_pendientes,
            COALESCE(SUM(CASE
                WHEN estado = 'CANCELADO' THEN 1
                ELSE 0
            END), 0) AS pedidos_cancelados
        FROM compras
    ";

    $compras = $pdo->query($sqlCompras)->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "ventas" => $ventas,
        "inventario" => $inventario,
        "total_clientes" => (int) $totalClientes,
        "total_proveedores" => (int) $totalProveedores,
        "gastos" => $gastos,
        "compras" => $compras
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar los reportes.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
