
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

    $busqueda = trim($_GET["buscar"] ?? "");

    $sql = "
        SELECT
            p.id_proveedor,
            p.nombre,
            p.direccion,
            p.telefono,
            p.email,

            COUNT(c.id_compra) AS total_pedidos,

            SUM(
                CASE WHEN c.estado = 'RECIBIDO'
                THEN 1 ELSE 0 END
            ) AS pedidos_recibidos,

            SUM(
                CASE WHEN c.estado = 'PENDIENTE'
                THEN 1 ELSE 0 END
            ) AS pedidos_pendientes,

            SUM(
                CASE WHEN c.estado = 'CANCELADO'
                THEN 1 ELSE 0 END
            ) AS pedidos_cancelados,

            COALESCE(
                SUM(
                    CASE WHEN c.estado = 'RECIBIDO'
                    THEN c.total_compra ELSE 0 END
                ), 0
            ) AS total_comprado

        FROM proveedores p

        LEFT JOIN compras c
            ON p.id_proveedor = c.proveedores_id_proveedor

        WHERE (
            :buscar = ''
            OR p.nombre LIKE :nombre
            OR p.telefono LIKE :telefono
            OR p.email LIKE :email
        )

        GROUP BY
            p.id_proveedor,
            p.nombre,
            p.direccion,
            p.telefono,
            p.email

        ORDER BY p.nombre ASC
    ";

    $stmt = $pdo->prepare($sql);

    $filtro = "%" . $busqueda . "%";

    $stmt->execute([
        ":buscar" => $busqueda,
        ":nombre" => $filtro,
        ":telefono" => $filtro,
        ":email" => $filtro
    ]);

    $proveedores = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $totalProveedores = count($proveedores);
    $totalPedidos = 0;
    $pedidosRecibidos = 0;
    $pedidosPendientes = 0;
    $pedidosCancelados = 0;
    $totalComprado = 0;

    foreach ($proveedores as $proveedor) {

        $totalPedidos += (int) $proveedor["total_pedidos"];

        $pedidosRecibidos += (int) $proveedor["pedidos_recibidos"];

        $pedidosPendientes += (int) $proveedor["pedidos_pendientes"];

        $pedidosCancelados += (int) $proveedor["pedidos_cancelados"];

        $totalComprado += (float) $proveedor["total_comprado"];
    }

    echo json_encode([
        "success" => true,

        "resumen" => [
            "total_proveedores" => $totalProveedores,
            "total_pedidos" => $totalPedidos,
            "pedidos_recibidos" => $pedidosRecibidos,
            "pedidos_pendientes" => $pedidosPendientes,
            "pedidos_cancelados" => $pedidosCancelados,
            "total_comprado" => round($totalComprado, 2)
        ],

        "proveedores" => $proveedores

    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de proveedores.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
