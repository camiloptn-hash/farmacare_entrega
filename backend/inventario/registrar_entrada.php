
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
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "mensaje" => "Método no permitido. Utiliza POST."
    ], JSON_UNESCAPED_UNICODE);

    exit();
}

require_once "../config/database.php";

try {
    $datos = json_decode(file_get_contents("php://input"), true);

    $idProducto = filter_var(
        $datos["id_productos"] ?? null,
        FILTER_VALIDATE_INT
    );

    $cantidadEntrada = filter_var(
        $datos["cantidad"] ?? null,
        FILTER_VALIDATE_INT
    );

    if (
        !$idProducto ||
        $idProducto < 1 ||
        $cantidadEntrada === false ||
        $cantidadEntrada === null ||
        $cantidadEntrada < 1
    ) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "mensaje" => "Debes enviar un producto válido y una cantidad mayor que cero."
        ], JSON_UNESCAPED_UNICODE);

        exit();
    }

    // Iniciar una transacción.
    $pdo->beginTransaction();

    // Verificar que el medicamento exista.
    $consultaProducto = $pdo->prepare(
        "SELECT id_productos, nombre
         FROM productos
         WHERE id_productos = ?"
    );

    $consultaProducto->execute([$idProducto]);
    $producto = $consultaProducto->fetch(PDO::FETCH_ASSOC);

    if (!$producto) {
        $pdo->rollBack();

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "mensaje" => "El medicamento seleccionado no existe."
        ], JSON_UNESCAPED_UNICODE);

        exit();
    }

    // Consultar las existencias actuales.
    $consultaStock = $pdo->prepare(
        "SELECT id_stocks, cantidad
         FROM stocks
         WHERE productos_id_productos = ?
         FOR UPDATE"
    );

    $consultaStock->execute([$idProducto]);
    $stock = $consultaStock->fetch(PDO::FETCH_ASSOC);

    if ($stock) {
        // Actualizar la cantidad existente.
        $actualizar = $pdo->prepare(
            "UPDATE stocks
             SET cantidad = cantidad + ?
             WHERE id_stocks = ?"
        );

        $actualizar->execute([
            $cantidadEntrada,
            $stock["id_stocks"]
        ]);

        $cantidadAnterior = (int) $stock["cantidad"];
    } else {
        // Crear las existencias si aún no hay registro.
        $insertarStock = $pdo->prepare(
            "INSERT INTO stocks
                (cantidad, productos_id_productos)
             VALUES (?, ?)"
        );

        $insertarStock->execute([
            $cantidadEntrada,
            $idProducto
        ]);

        $cantidadAnterior = 0;
    }

    // Guardar el movimiento en el historial.
    $insertarMovimiento = $pdo->prepare(
        "INSERT INTO movimientos_inventario
            (
                productos_id_productos,
                tipo_movimiento,
                cantidad,
                observacion
            )
         VALUES (?, 'ENTRADA', ?, ?)"
    );

    $insertarMovimiento->execute([
        $idProducto,
        $cantidadEntrada,
        "Entrada registrada desde el módulo de inventario"
    ]);

    // Confirmar la actualización y el movimiento.
    $pdo->commit();

    echo json_encode([
        "success" => true,
        "mensaje" => "Entrada de inventario registrada correctamente y guardada en el historial.",
        "producto" => $producto["nombre"],
        "cantidad_anterior" => $cantidadAnterior,
        "cantidad_ingresada" => $cantidadEntrada,
        "cantidad_actual" => $cantidadAnterior + $cantidadEntrada
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log(
        "Error al registrar entrada de inventario: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "mensaje" => "No fue posible registrar la entrada de inventario. Verifica la configuración de la base de datos."
    ], JSON_UNESCAPED_UNICODE);
}
?>
