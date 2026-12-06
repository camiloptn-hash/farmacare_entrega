
<?php
// ==========================================
// CONFIGURACIÓN CORS
// ==========================================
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

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// ==========================================
// SOLICITUD OPTIONS
// ==========================================
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// ==========================================
// VALIDAR MÉTODO
// ==========================================
if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "error" => "Método no permitido. Utiliza GET."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// ==========================================
// VALIDAR SESIÓN
// ==========================================
require_once __DIR__ . "/auth/auth_guard.php";

verificarAutenticacion();

// ==========================================
// CONEXIÓN A BASE DE DATOS
// ==========================================
require_once __DIR__ . "/config/database.php";

try {

    // 1. Estadísticas generales del Dashboard
    $sql = "
        SELECT
            (SELECT COUNT(*) FROM clientes) AS total_clientes,
            (SELECT COUNT(*) FROM productos) AS total_productos,
            (SELECT COUNT(*) FROM proveedores) AS total_proveedores,
            (SELECT COUNT(*) FROM usuarios) AS total_usuarios,
            (SELECT COUNT(*) FROM ventas) AS total_ventas,

            (SELECT COALESCE(SUM(total), 0)
                FROM ventas
                WHERE DATE(fecha) = CURDATE()
            ) AS ventas_hoy,

            (SELECT COUNT(*)
                FROM ventas
                WHERE DATE(fecha) = CURDATE()
            ) AS cantidad_ventas_hoy,

            (SELECT COALESCE(SUM(total_compra), 0)
                FROM compras
                WHERE YEAR(fecha_compra) = YEAR(CURDATE())
                  AND MONTH(fecha_compra) = MONTH(CURDATE())
            ) AS compras_mes,

            (
                SELECT COUNT(*)
                FROM productos p
                LEFT JOIN stocks s
                    ON s.productos_id_productos = p.id_productos
                WHERE COALESCE(s.cantidad, 0) BETWEEN 1 AND 10
            ) AS productos_bajo_stock,

            (
                SELECT COUNT(*)
                FROM productos p
                LEFT JOIN stocks s
                    ON s.productos_id_productos = p.id_productos
                WHERE COALESCE(s.cantidad, 0) <= 0
            ) AS productos_agotados
    ";

    $consulta = $pdo->query($sql);
    $estadisticas = $consulta->fetch(PDO::FETCH_ASSOC);


    // 2. Ventas de los últimos siete días
    $sqlVentas = "
        SELECT
            DATE(fecha) AS fecha,
            COUNT(*) AS cantidad,
            COALESCE(SUM(total), 0) AS total
        FROM ventas
        WHERE fecha >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
          AND fecha < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        GROUP BY DATE(fecha)
        ORDER BY fecha ASC
    ";

    $consultaVentas = $pdo->query($sqlVentas);
    $ventasSemana = $consultaVentas->fetchAll(PDO::FETCH_ASSOC);


    // 3. Medicamentos con inventario bajo o agotado
    $sqlAlertas = "
        SELECT
            p.id_productos,
            p.codigo_producto,
            p.nombre AS medicamento,
            COALESCE(s.cantidad, 0) AS cantidad,
            CASE
                WHEN COALESCE(s.cantidad, 0) <= 0
                    THEN 'AGOTADO'
                ELSE 'INVENTARIO BAJO'
            END AS estado
        FROM productos p
        LEFT JOIN stocks s
            ON s.productos_id_productos = p.id_productos
        WHERE COALESCE(s.cantidad, 0) <= 10
        ORDER BY
            COALESCE(s.cantidad, 0) ASC,
            p.nombre ASC
    ";

    $consultaAlertas = $pdo->query($sqlAlertas);
    $alertasInventario = $consultaAlertas->fetchAll(PDO::FETCH_ASSOC);


    // 4. Respuesta para React
    echo json_encode([
        "success" => true,
        "estadisticas" => $estadisticas,
        "ventas_semana" => $ventasSemana,
        "alertas_inventario" => $alertasInventario
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log("Error en dashboard.php: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "error" => "No fue posible consultar las estadísticas del Dashboard."
    ], JSON_UNESCAPED_UNICODE);
}
?>
