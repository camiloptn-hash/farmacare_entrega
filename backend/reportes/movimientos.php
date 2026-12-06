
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
    $tipo = strtoupper(trim($_GET["tipo"] ?? ""));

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

    // Validar rango de fechas.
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

    // Validar tipo de movimiento.
    $tiposPermitidos = ["ENTRADA", "SALIDA"];

    if (
        $tipo !== "" &&
        !in_array($tipo, $tiposPermitidos, true)
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "El tipo de movimiento no es válido."
        ]);

        exit();
    }

    $where = [];
    $params = [];

    if ($fechaInicio !== "") {
        $where[] = "m.fecha_movimiento >= :fecha_inicio";
        $params[":fecha_inicio"] = $fechaInicio . " 00:00:00";
    }

    if ($fechaFin !== "") {
        $where[] = "m.fecha_movimiento < DATE_ADD(:fecha_fin, INTERVAL 1 DAY)";
        $params[":fecha_fin"] = $fechaFin;
    }

    if ($tipo !== "") {
        $where[] = "m.tipo_movimiento = :tipo";
        $params[":tipo"] = $tipo;
    }

    $condicion = "";

    if (!empty($where)) {
        $condicion = "WHERE " . implode(" AND ", $where);
    }

    // Consultar movimientos.
    $sql = "
        SELECT
            m.id_movimiento,
            m.tipo_movimiento,
            m.cantidad,
            m.fecha_movimiento,
            m.observacion,
            p.id_productos,
            p.codigo_producto,
            p.nombre AS producto

        FROM movimientos_inventario m

        LEFT JOIN productos p
            ON m.productos_id_productos = p.id_productos

        $condicion

        ORDER BY m.fecha_movimiento DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $movimientos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calcular resumen.
    $totalMovimientos = count($movimientos);
    $totalEntradas = 0;
    $totalSalidas = 0;
    $unidadesEntradas = 0;
    $unidadesSalidas = 0;

    foreach ($movimientos as $movimiento) {

        $cantidad = (int) $movimiento["cantidad"];

        if ($movimiento["tipo_movimiento"] === "ENTRADA") {
            $totalEntradas++;
            $unidadesEntradas += $cantidad;
        }

        if ($movimiento["tipo_movimiento"] === "SALIDA") {
            $totalSalidas++;
            $unidadesSalidas += $cantidad;
        }
    }

    echo json_encode([
        "success" => true,

        "resumen" => [
            "total_movimientos" => $totalMovimientos,
            "total_entradas" => $totalEntradas,
            "total_salidas" => $totalSalidas,
            "unidades_entradas" => $unidadesEntradas,
            "unidades_salidas" => $unidadesSalidas
        ],

        "filtros" => [
            "fecha_inicio" => $fechaInicio,
            "fecha_fin" => $fechaFin,
            "tipo" => $tipo
        ],

        "movimientos" => $movimientos

    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de movimientos.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
