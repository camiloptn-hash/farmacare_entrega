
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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

require_once __DIR__ . "/../auth/auth_guard.php";
require_once __DIR__ . "/../config/database.php";

// Administrador y Vendedor pueden consultar el historial.
verificarRol([1, 2]);

try {

    // Si llega un ID, consultar el detalle de esa factura.
    if (isset($_GET["id_venta"])) {

        $idVenta = filter_var(
            $_GET["id_venta"],
            FILTER_VALIDATE_INT
        );

        if (!$idVenta || $idVenta <= 0) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "mensaje" => "Número de factura inválido."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        // Consultar información general de la factura.
        $sqlVenta = "SELECT
                        v.id_Ventas AS id_venta,
                        v.fecha,
                        v.subtotal,
                        v.impuesto,
                        v.total,
                        v.medio_pago,
                        c.nombre_completo AS cliente,
                        c.documento AS documento_cliente,
                        COALESCE(NULLIF(u.nombre, ''), u.usuario)
                            AS vendedor
                    FROM ventas v
                    LEFT JOIN clientes c
                        ON v.CLIENTES_id_cliente = c.id
                    LEFT JOIN usuarios u
                        ON v.usuarios_id_usuarios = u.id_usuarios
                    WHERE v.id_Ventas = :id_venta";

        $consultaVenta = $pdo->prepare($sqlVenta);
        $consultaVenta->execute([
            ":id_venta" => $idVenta
        ]);

        $venta = $consultaVenta->fetch(PDO::FETCH_ASSOC);

        if (!$venta) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "mensaje" => "No se encontró la factura."
            ], JSON_UNESCAPED_UNICODE);
            exit();
        }

        // Consultar los productos incluidos en la factura.
        $sqlProductos = "SELECT
                            p.id_productos,
                            p.codigo_producto,
                            p.nombre,
                            p.marca,
                            p.peso,
                            dv.cantidad,
                            dv.precio_unitario,
                            dv.subtotal_item
                        FROM detalle_ventas dv
                        INNER JOIN productos p
                            ON dv.productos_id_productos =
                               p.id_productos
                        WHERE dv.Ventas_id_Ventas = :id_venta
                        ORDER BY p.nombre ASC";

        $consultaProductos = $pdo->prepare($sqlProductos);
        $consultaProductos->execute([
            ":id_venta" => $idVenta
        ]);

        $productos = $consultaProductos->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "venta" => $venta,
            "productos" => $productos
        ], JSON_UNESCAPED_UNICODE);

        exit();
    }

    // Si no llega un ID, consultar todas las ventas.
    $sql = "SELECT
                v.id_Ventas AS id_venta,
                v.fecha,
                v.subtotal,
                v.impuesto,
                v.total,
                v.medio_pago,
                c.nombre_completo AS cliente,
                c.documento AS documento_cliente,
                COALESCE(NULLIF(u.nombre, ''), u.usuario)
                    AS vendedor,
                COALESCE(d.productos_distintos, 0)
                    AS productos_distintos,
                COALESCE(d.unidades, 0) AS unidades
            FROM ventas v

            LEFT JOIN clientes c
                ON v.CLIENTES_id_cliente = c.id

            LEFT JOIN usuarios u
                ON v.usuarios_id_usuarios = u.id_usuarios

            LEFT JOIN (
                SELECT
                    Ventas_id_Ventas,
                    COUNT(*) AS productos_distintos,
                    SUM(cantidad) AS unidades
                FROM detalle_ventas
                GROUP BY Ventas_id_Ventas
            ) d
                ON d.Ventas_id_Ventas = v.id_Ventas

            ORDER BY v.fecha DESC, v.id_Ventas DESC";

    $consulta = $pdo->query($sql);
    $ventas = $consulta->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "ventas" => $ventas
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {

    error_log("Error en historial de ventas: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "No fue posible consultar el historial de ventas."
    ], JSON_UNESCAPED_UNICODE);
}
?>
