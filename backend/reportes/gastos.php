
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

    $fechaInicio = $_GET["fecha_inicio"] ?? "";
    $fechaFin = $_GET["fecha_fin"] ?? "";

    // Validar formato de fechas.
    if (
        ($fechaInicio !== "" &&
            !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaInicio))
        ||
        ($fechaFin !== "" &&
            !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaFin))
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "El formato de las fechas debe ser YYYY-MM-DD."
        ]);

        exit();
    }

    // Validar que la fecha inicial no sea posterior a la final.
    if (
        $fechaInicio !== "" &&
        $fechaFin !== "" &&
        $fechaInicio > $fechaFin
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "La fecha inicial no puede ser posterior a la fecha final."
        ]);

        exit();
    }

    $where = [];
    $params = [];

    if ($fechaInicio !== "") {
        $where[] = "g.fecha_gasto >= :fecha_inicio";
        $params[":fecha_inicio"] = $fechaInicio . " 00:00:00";
    }

    if ($fechaFin !== "") {
        $where[] = "g.fecha_gasto < DATE_ADD(:fecha_fin, INTERVAL 1 DAY)";
        $params[":fecha_fin"] = $fechaFin;
    }

    $condicion = "";

    if (!empty($where)) {
        $condicion = "WHERE " . implode(" AND ", $where);
    }

    // Consultar los gastos.
    $sql = "
        SELECT
            g.id_gasto,
            g.concepto,
            g.categoria,
            g.descripcion,
            g.monto,
            g.fecha_gasto,
            g.metodo_pago,
            g.usuarios_id_usuarios,
            u.nombre AS usuario

        FROM gastos g

        LEFT JOIN usuarios u
            ON g.usuarios_id_usuarios = u.id_usuarios

        $condicion

        ORDER BY g.fecha_gasto DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $gastos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calcular resumen.
    $totalGastos = count($gastos);
    $valorTotal = 0;

    foreach ($gastos as $gasto) {
        $valorTotal += (float) $gasto["monto"];
    }

    echo json_encode([
        "success" => true,

        "resumen" => [
            "total_gastos" => $totalGastos,
            "valor_total_gastos" => round($valorTotal, 2)
        ],

        "filtros" => [
            "fecha_inicio" => $fechaInicio,
            "fecha_fin" => $fechaFin
        ],

        "gastos" => $gastos

    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de gastos.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
