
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

// Obtener el identificador del pedido.
$idCompra = isset($_GET["id_compra"])
    ? filter_var($_GET["id_compra"], FILTER_VALIDATE_INT)
    : false;

if (!$idCompra || $idCompra <= 0) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Debe proporcionar un ID de pedido válido."
    ]);
    exit();
}

try {
    // Consultar información general del pedido.
    $sqlCompra = "SELECT
                    c.id_compra,
                    c.fecha_compra,
                    c.total_compra,
                    c.metodo_pago,
                    c.estado,
                    c.proveedores_id_proveedor,
                    p.nombre AS proveedor,
                    p.telefono AS telefono_proveedor,
                    p.email AS email_proveedor,
                    c.usuarios_id_usuarios,
                    u.nombre AS usuario
                  FROM compras c
                  INNER JOIN proveedores p
                    ON c.proveedores_id_proveedor = p.id_proveedor
                  INNER JOIN usuarios u
                    ON c.usuarios_id_usuarios = u.id_usuarios
                  WHERE c.id_compra = ?";

    $stmtCompra = $pdo->prepare($sqlCompra);
    $stmtCompra->execute([$idCompra]);

    $compra = $stmtCompra->fetch(PDO::FETCH_ASSOC);

    if (!$compra) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "El pedido solicitado no existe."
        ]);
        exit();
    }

    // Consultar los productos incluidos en el pedido.
    $sqlProductos = "SELECT
                        dc.id_detalle_compra,
                        dc.productos_id_productos,
                        pr.codigo_producto,
                        pr.nombre AS producto,
                        pr.marca,
                        pr.peso,
                        dc.cantidad,
                        dc.precio_costo,
                        dc.subtotal,
                        dc.fecha_caducidad
                     FROM detalle_compras dc
                     INNER JOIN productos pr
                        ON dc.productos_id_productos = pr.id_productos
                     WHERE dc.compras_id_compra = ?
                     ORDER BY dc.id_detalle_compra ASC";

    $stmtProductos = $pdo->prepare($sqlProductos);
    $stmtProductos->execute([$idCompra]);

    $productos = $stmtProductos->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "compra" => $compra,
        "productos" => $productos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Error al consultar el detalle del pedido."
    ], JSON_UNESCAPED_UNICODE);
}
