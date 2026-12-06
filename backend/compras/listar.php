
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

// Solo el administrador puede consultar los pedidos.
verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

try {

    $sql = "SELECT
                c.id_compra,
                c.fecha_compra,
                c.total_compra,
                c.metodo_pago,
                c.estado,
                c.proveedores_id_proveedor,
                p.nombre AS proveedor_nombre,
                c.usuarios_id_usuarios,
                u.nombre AS usuario_nombre,
                COALESCE(d.productos_distintos, 0) AS productos_distintos,
                COALESCE(d.unidades, 0) AS unidades

            FROM compras c

            INNER JOIN proveedores p
                ON c.proveedores_id_proveedor = p.id_proveedor

            INNER JOIN usuarios u
                ON c.usuarios_id_usuarios = u.id_usuarios

            LEFT JOIN (
                SELECT
                    compras_id_compra,
                    COUNT(DISTINCT productos_id_productos) AS productos_distintos,
                    SUM(cantidad) AS unidades
                FROM detalle_compras
                GROUP BY compras_id_compra
            ) d
                ON c.id_compra = d.compras_id_compra

            ORDER BY c.id_compra DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();

    $compras = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "compras" => $compras
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al consultar los pedidos."
    ], JSON_UNESCAPED_UNICODE);
}
