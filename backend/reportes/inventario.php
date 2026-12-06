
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

    $estado = $_GET["estado"] ?? "TODOS";

    $estadosPermitidos = ["TODOS", "DISPONIBLE", "AGOTADO"];

    if (!in_array($estado, $estadosPermitidos, true)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El filtro de estado no es válido."
        ]);
        exit();
    }

    $sql = "
        SELECT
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
            COALESCE(s.cantidad, 0) AS cantidad,
            CASE
                WHEN COALESCE(s.cantidad, 0) <= 0
                THEN 'AGOTADO'
                ELSE 'DISPONIBLE'
            END AS estado_inventario
        FROM productos p
        LEFT JOIN stocks s
            ON p.id_productos = s.productos_id_productos
        WHERE p.estado = 1
    ";

    if ($estado === "DISPONIBLE") {
        $sql .= " AND COALESCE(s.cantidad, 0) > 0";
    }

    if ($estado === "AGOTADO") {
        $sql .= " AND COALESCE(s.cantidad, 0) <= 0";
    }

    $sql .= " ORDER BY p.nombre ASC";

    $stmt = $pdo->query($sql);
    $productos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Indicadores generales del inventario activo
    $sqlResumen = "
        SELECT
            COUNT(*) AS total_productos,
            COALESCE(SUM(COALESCE(s.cantidad, 0)), 0)
                AS unidades_disponibles,
            SUM(
                CASE
                    WHEN COALESCE(s.cantidad, 0) <= 0
                    THEN 1
                    ELSE 0
                END
            ) AS productos_agotados
        FROM productos p
        LEFT JOIN stocks s
            ON p.id_productos = s.productos_id_productos
        WHERE p.estado = 1
    ";

    $resumen = $pdo->query($sqlResumen)->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "resumen" => $resumen,
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de inventario.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
