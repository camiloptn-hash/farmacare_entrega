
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
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

require_once "../config/database.php";
require_once "../auth/auth_guard.php";

// Solo el administrador puede recibir pedidos.
verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

try {

    $datos = json_decode(file_get_contents("php://input"), true);

    $idCompra = $datos["id_compra"] ?? null;

    if (!filter_var($idCompra, FILTER_VALIDATE_INT) || $idCompra <= 0) {
        throw new Exception("El número del pedido no es válido.");
    }

    $pdo->beginTransaction();

    // Bloquear el pedido para evitar recepciones simultáneas.
    $sqlCompra = "SELECT id_compra, estado
                  FROM compras
                  WHERE id_compra = ?
                  FOR UPDATE";

    $stmtCompra = $pdo->prepare($sqlCompra);
    $stmtCompra->execute([$idCompra]);

    $compra = $stmtCompra->fetch(PDO::FETCH_ASSOC);

    if (!$compra) {
        $pdo->rollBack();
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "El pedido no existe."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    if ($compra["estado"] !== "PENDIENTE") {
        $pdo->rollBack();
        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "Este pedido ya fue recibido o no está pendiente."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    // Consultar los productos del pedido.
    $sqlDetalles = "SELECT
                        productos_id_productos,
                        cantidad,
                        precio_costo
                    FROM detalle_compras
                    WHERE compras_id_compra = ?";

    $stmtDetalles = $pdo->prepare($sqlDetalles);
    $stmtDetalles->execute([$idCompra]);

    $detalles = $stmtDetalles->fetchAll(PDO::FETCH_ASSOC);

    if (count($detalles) === 0) {
        throw new Exception("El pedido no contiene productos.");
    }

    // Preparar actualización o creación de existencias.
    $sqlStock = "INSERT INTO stocks (
                    cantidad,
                    productos_id_productos
                 ) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE
                    cantidad = cantidad + VALUES(cantidad)";

    $stmtStock = $pdo->prepare($sqlStock);

    // Actualizar el último costo de compra.
    $sqlPrecio = "UPDATE productos
                  SET precio_costo = ?
                  WHERE id_productos = ?";

    $stmtPrecio = $pdo->prepare($sqlPrecio);

    // Registrar movimiento de entrada.
    $sqlMovimiento = "INSERT INTO movimientos_inventario (
                        productos_id_productos,
                        tipo_movimiento,
                        cantidad,
                        fecha_movimiento,
                        observacion
                      ) VALUES (?, 'ENTRADA', ?, NOW(), ?)";

    $stmtMovimiento = $pdo->prepare($sqlMovimiento);

    foreach ($detalles as $detalle) {

        $idProducto = (int)$detalle["productos_id_productos"];
        $cantidad = (int)$detalle["cantidad"];
        $precioCosto = (float)$detalle["precio_costo"];

        // Aumentar las existencias.
        $stmtStock->execute([
            $cantidad,
            $idProducto
        ]);

        // Actualizar costo de adquisición del producto.
        $stmtPrecio->execute([
            $precioCosto,
            $idProducto
        ]);



        // Registrar la entrada en el historial de inventario.
        $observacion = "Recepción del pedido #" . $idCompra;

        $stmtMovimiento->execute([
            $idProducto,
            $cantidad,
            $observacion
        ]);
    }

    // Cambiar el estado del pedido.
    $sqlActualizar = "UPDATE compras
                      SET estado = 'RECIBIDO'
                      WHERE id_compra = ? AND estado = 'PENDIENTE'";

    $stmtActualizar = $pdo->prepare($sqlActualizar);
    $stmtActualizar->execute([$idCompra]);

    if ($stmtActualizar->rowCount() !== 1) {
        throw new Exception("No se pudo actualizar el estado del pedido.");
    }

    $pdo->commit();

    echo json_encode([
        "success" => true,
        "message" => "Pedido recibido correctamente. El inventario fue actualizado.",
        "id_compra" => (int)$idCompra,
        "estado" => "RECIBIDO"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($e instanceof PDOException) {
        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Ocurrió un error al recibir el pedido."
        ], JSON_UNESCAPED_UNICODE);

    } else {

        if (http_response_code() < 400) {
            http_response_code(400);
        }

        echo json_encode([
            "success" => false,
            "message" => $e->getMessage()
        ], JSON_UNESCAPED_UNICODE);
    }
}
