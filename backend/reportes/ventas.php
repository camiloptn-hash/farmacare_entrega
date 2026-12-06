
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

verificarRol([1]);

try {

    $fechaInicio = $_GET["fecha_inicio"] ?? null;
    $fechaFin = $_GET["fecha_fin"] ?? null;

    // Validar formato de fechas
    if (
        ($fechaInicio && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaInicio)) ||
        ($fechaFin && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaFin))
    ) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El formato de las fechas debe ser YYYY-MM-DD."
        ]);
        exit();
    }

    if ($fechaInicio && $fechaFin && $fechaInicio > $fechaFin) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "La fecha inicial no puede ser posterior a la fecha final."
        ]);
        exit();
    }

    $sql = "
        SELECT
            v.id_Ventas AS id_venta,
            v.fecha,
            c.nombre_completo AS cliente,
            c.documento,
            u.nombre AS vendedor,
            v.medio_pago,
            v.subtotal,
            v.impuesto,
            v.total
        FROM ventas v
        INNER JOIN clientes c
            ON v.CLIENTES_id_cliente = c.id
        INNER JOIN usuarios u
            ON v.usuarios_id_usuarios = u.id_usuarios
        WHERE 1 = 1
    ";

    $parametros = [];

    if ($fechaInicio) {
        $sql .= " AND v.fecha >= :fecha_inicio";
        $parametros[":fecha_inicio"] = $fechaInicio . " 00:00:00";
    }

    if ($fechaFin) {
        $sql .= " AND v.fecha < DATE_ADD(:fecha_fin, INTERVAL 1 DAY)";
        $parametros[":fecha_fin"] = $fechaFin;
    }

    $sql .= " ORDER BY v.fecha DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($parametros);

    $ventas = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calcular totales del reporte filtrado
    $totalVentas = count($ventas);
    $subtotal = 0;
    $impuestos = 0;
    $ingresos = 0;

    foreach ($ventas as $venta) {
        $subtotal += (float) $venta["subtotal"];
        $impuestos += (float) $venta["impuesto"];
        $ingresos += (float) $venta["total"];
    }

    echo json_encode([
        "success" => true,
        "resumen" => [
            "total_ventas" => $totalVentas,
            "subtotal" => round($subtotal, 2),
            "impuestos" => round($impuestos, 2),
            "ingresos_totales" => round($ingresos, 2)
        ],
        "ventas" => $ventas
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al consultar el reporte de ventas.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
