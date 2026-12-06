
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
    $estado = strtoupper(trim($_GET["estado"] ?? ""));

    // Validar fechas.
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

    // Validar estado.
    $estadosPermitidos = [
        "RECIBIDO",
        "PENDIENTE",
        "CANCELADO"
    ];

    if (
        $estado !== "" &&
        !in_array($estado, $estadosPermitidos, true)
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "El estado indicado no es válido."
        ]);

        exit();
    }

    $where = [];
    $params = [];

    if ($fechaInicio !== "") {
        $where[] = "c.fecha_compra >= :fecha_inicio";
        $params[":fecha_inicio"] = $fechaInicio . " 00:00:00";
    }

    if ($fechaFin !== "") {
        $where[] = "c.fecha_compra < DATE_ADD(:fecha_fin, INTERVAL 1 DAY)";
        $params[":fecha_fin"] = $fechaFin;
    }

    if ($estado !== "") {
        $where[] = "c.estado = :estado";
        $params[":estado"] = $estado;
    }

    $condicion = "";

    if (!empty($where)) {
        $condicion = "WHERE " . implode(" AND ", $where);
    }

    // Consultar compras.
    $sql = "
        SELECT
            c.id_compra,
            c.fecha_compra,
            c.total_compra,
            c.metodo_pago,
            c.estado,
            p.nombre AS proveedor,
            u.nombre AS usuario

        FROM compras c

        LEFT JOIN proveedores p
            ON c.proveedores_id_proveedor = p.id_proveedor

        LEFT JOIN usuarios u
            ON c.usuarios_id_usuarios = u.id_usuarios

        $condicion

        ORDER BY c.fecha_compra DESC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $compras = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Calcular resumen.
    $totalPedidos = count($compras);
    $recibidos = 0;
    $pendientes = 0;
    $cancelados = 0;
    $valorRecibido = 0;
    $valorPendiente = 0;
    $valorCancelado = 0;

    foreach ($compras as $compra) {

        $total = (float) $compra["total_compra"];

        switch ($compra["estado"]) {

            case "RECIBIDO":
                $recibidos++;
                $valorRecibido += $total;
                break;

            case "PENDIENTE":
                $pendientes++;
                $valorPendiente += $total;
                break;

            case "CANCELADO":
                $cancelados++;
                $valorCancelado += $total;
                break;
        }
    }

    echo json_encode([
        "success" => true,

        "resumen" => [
            "total_pedidos" => $totalPedidos,
            "pedidos_recibidos" => $recibidos,
            "pedidos_pendientes" => $pendientes,
            "pedidos_cancelados" => $cancelados,
            "valor_recibido" => round($valorRecibido, 2),
            "valor_pendiente" => round($valorPendiente, 2),
            "valor_cancelado" => round($valorCancelado, 2)
        ],

        "filtros" => [
            "fecha_inicio" => $fechaInicio,
            "fecha_fin" => $fechaFin,
            "estado" => $estado
        ],

        "compras" => $compras

    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de compras.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
