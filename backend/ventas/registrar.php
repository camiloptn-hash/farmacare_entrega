
<?php

// ============================================
// CONFIGURACION CORS
// ============================================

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

// Responder solicitudes OPTIONS
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

// Solo permitir POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Metodo no permitido."
    ]);
    exit;
}

// ============================================
// AUTENTICACION Y CONEXION
// ============================================

require_once __DIR__ . "/../auth/auth_guard.php";
require_once __DIR__ . "/../config/database.php";

// Permitir Administrador (1) y Vendedor (2)
verificarRol([1, 2]);

// ============================================
// FUNCION PARA RESPUESTAS JSON
// ============================================

function responder($codigo, $datos)
{
    http_response_code($codigo);
    echo json_encode(
        $datos,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

try {

    // Verificar conexion PDO
    if (!isset($pdo)) {
        throw new Exception("No se encontro la conexion a la base de datos.");
    }

    // Obtener usuario autenticado
    $usuarioId = (int) $_SESSION["usuario_id"];

    if ($usuarioId <= 0) {
        responder(401, [
            "success" => false,
            "message" => "No se pudo identificar al usuario."
        ]);
    }

    // ============================================
    // LEER DATOS RECIBIDOS DESDE REACT
    // ============================================

    $datos = json_decode(file_get_contents("php://input"), true);

    if (!is_array($datos)) {
        responder(400, [
            "success" => false,
            "message" => "Los datos enviados no tienen un formato JSON valido."
        ]);
    }

    $productosRecibidos = $datos["productos"] ?? [];
    $medioPago = trim($datos["medio_pago"] ?? "");

    if (!is_array($productosRecibidos) || count($productosRecibidos) === 0) {
        responder(400, [
            "success" => false,
            "message" => "Debes agregar al menos un producto a la venta."
        ]);
    }

    // Validar medio de pago
    $mediosPermitidos = [
        "Efectivo",
        "Tarjeta",
        "Transferencia"
    ];

    if (!in_array($medioPago, $mediosPermitidos, true)) {
        responder(400, [
            "success" => false,
            "message" => "El medio de pago seleccionado no es valido."
        ]);
    }

    // ============================================
    // VALIDAR Y AGRUPAR PRODUCTOS
    // ============================================

    $cantidades = [];

    foreach ($productosRecibidos as $producto) {

        if (!is_array($producto)) {
            responder(400, [
                "success" => false,
                "message" => "Hay un producto con datos incorrectos."
            ]);
        }

        $idProducto = filter_var(
            $producto["id_productos"] ?? null,
            FILTER_VALIDATE_INT
        );

        $cantidad = filter_var(
            $producto["cantidad"] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($idProducto === false || $idProducto <= 0 ||
            $cantidad === false || $cantidad <= 0) {

            responder(400, [
                "success" => false,
                "message" => "El identificador y la cantidad deben ser validos."
            ]);
        }

        if (!isset($cantidades[$idProducto])) {
            $cantidades[$idProducto] = 0;
        }

        $cantidades[$idProducto] += $cantidad;
    }

    // ============================================
    // INICIAR TRANSACCION
    // ============================================

    $pdo->beginTransaction();

    // ============================================
    // BUSCAR CLIENTE CONSUMIDOR FINAL
    // ============================================

    $consultaCliente = $pdo->prepare("
        SELECT id
        FROM clientes
        WHERE nombre_completo = 'Consumidor final'
        ORDER BY id ASC
        LIMIT 1
    ");

    $consultaCliente->execute();

    $cliente = $consultaCliente->fetch(PDO::FETCH_ASSOC);

    if (!$cliente) {
        throw new Exception(
            "No se encontro el cliente Consumidor final."
        );
    }

    $clienteId = (int) $cliente["id"];

    // ============================================
    // PREPARAR CONSULTAS
    // ============================================

    $consultaProducto = $pdo->prepare("
        SELECT
            p.id_productos,
            p.codigo_producto,
            p.nombre,
            p.precio_costo,
            p.porcentaje_venta,
            p.estado,
            s.cantidad AS stock
        FROM productos p
        INNER JOIN stocks s
            ON s.productos_id_productos = p.id_productos
        WHERE p.id_productos = :id_producto
          AND p.estado = 1
        FOR UPDATE
    ");

    $actualizarStock = $pdo->prepare("
        UPDATE stocks
        SET cantidad = cantidad - :cantidad
        WHERE productos_id_productos = :id_producto
          AND cantidad >= :cantidad_validar
    ");

    $insertarDetalle = $pdo->prepare("
        INSERT INTO detalle_ventas (
            cantidad,
            precio_unitario,
            subtotal_item,
            Ventas_id_Ventas,
            productos_id_productos
        ) VALUES (
            :cantidad,
            :precio_unitario,
            :subtotal_item,
            :id_venta,
            :id_producto
        )
    ");

    $insertarMovimiento = $pdo->prepare("
        INSERT INTO movimientos_inventario (
            productos_id_productos,
            tipo_movimiento,
            cantidad,
            observacion
        ) VALUES (
            :id_producto,
            'SALIDA',
            :cantidad,
            :observacion
        )
    ");

    // ============================================
    // VALIDAR PRODUCTOS Y CALCULAR SUBTOTALES
    // ============================================

    $detalles = [];
    $subtotalCentavos = 0;

    foreach ($cantidades as $idProducto => $cantidad) {

        $consultaProducto->execute([
            ":id_producto" => $idProducto
        ]);

        $producto = $consultaProducto->fetch(PDO::FETCH_ASSOC);

        if (!$producto) {
            throw new Exception(
                "El producto con ID {$idProducto} no existe, esta inactivo o no tiene registro de stock."
            );
        }

        $stockDisponible = (int) $producto["stock"];

        if ($stockDisponible < $cantidad) {
            throw new Exception(
                "Existencias insuficientes para " .
                $producto["nombre"] .
                ". Disponible: " . $stockDisponible .
                ", solicitado: " . $cantidad . "."
            );
        }

        // Calcular precio de venta con el porcentaje configurado
       $costo = (float) $producto["precio_costo"];
$porcentaje = (float) $producto["porcentaje_venta"];

// Validar que el costo sea mayor que cero.
if ($costo <= 0) {
    throw new Exception(
        "El producto " . $producto["nombre"] .
        " no tiene un precio de costo válido."
    );
}

// Calcular precio de venta.
$precioVenta = round(
    $costo * (1 + ($porcentaje / 100)),
    2
);

        if ($precioVenta <= 0 || $precioVenta > 999999.99) {
            throw new Exception(
                "El precio de venta de " .
                $producto["nombre"] .
                " no es valido."
            );
        }

        $subtotalItem = round($precioVenta * $cantidad, 2);

        if ($subtotalItem > 999999.99) {
            throw new Exception(
                "El subtotal del producto " .
                $producto["nombre"] .
                " supera el limite permitido."
            );
        }

        // Trabajar en centavos para sumar valores monetarios
        $subtotalCentavos += (int) round($subtotalItem * 100);

        $detalles[] = [
            "id_productos" => (int) $producto["id_productos"],
            "codigo_producto" => $producto["codigo_producto"],
            "nombre" => $producto["nombre"],
            "cantidad" => $cantidad,
            "precio_unitario" => $precioVenta,
            "subtotal_item" => $subtotalItem
        ];
    }

    // ============================================
    // CALCULAR IVA DEL 19 %
    // ============================================

    $subtotal = $subtotalCentavos / 100;

    $impuesto = round($subtotal * 0.19, 2);

    $total = round($subtotal + $impuesto, 2);

    // impuesto y total son DECIMAL(8,2)
    if ($impuesto > 999999.99 || $total > 999999.99) {
        throw new Exception(
            "El total de la venta supera el limite permitido por la base de datos."
        );
    }

    // ============================================
    // REGISTRAR ENCABEZADO DE LA VENTA
    // ============================================

    $insertarVenta = $pdo->prepare("
        INSERT INTO ventas (
            subtotal,
            impuesto,
            total,
            medio_pago,
            CLIENTES_id_cliente,
            usuarios_id_usuarios
        ) VALUES (
            :subtotal,
            :impuesto,
            :total,
            :medio_pago,
            :cliente_id,
            :usuario_id
        )
    ");

    $insertarVenta->execute([
        ":subtotal" => number_format($subtotal, 2, ".", ""),
        ":impuesto" => number_format($impuesto, 2, ".", ""),
        ":total" => number_format($total, 2, ".", ""),
        ":medio_pago" => $medioPago,
        ":cliente_id" => $clienteId,
        ":usuario_id" => $usuarioId
    ]);

    $idVenta = (int) $pdo->lastInsertId();

    // ============================================
    // REGISTRAR DETALLES Y DESCONTAR INVENTARIO
    // ============================================

    foreach ($detalles as $detalle) {

        // Guardar detalle de la venta
        $insertarDetalle->execute([
            ":cantidad" => $detalle["cantidad"],
            ":precio_unitario" => number_format(
                $detalle["precio_unitario"],
                2,
                ".",
                ""
            ),
            ":subtotal_item" => number_format(
                $detalle["subtotal_item"],
                2,
                ".",
                ""
            ),
            ":id_venta" => $idVenta,
            ":id_producto" => $detalle["id_productos"]
        ]);

        // Descontar existencias
        $actualizarStock->execute([
            ":cantidad" => $detalle["cantidad"],
            ":id_producto" => $detalle["id_productos"],
            ":cantidad_validar" => $detalle["cantidad"]
        ]);

        if ($actualizarStock->rowCount() !== 1) {
            throw new Exception(
                "No fue posible actualizar el stock del producto " .
                $detalle["nombre"] . "."
            );
        }

        // Registrar movimiento de salida
        $insertarMovimiento->execute([
            ":id_producto" => $detalle["id_productos"],
            ":cantidad" => $detalle["cantidad"],
            ":observacion" => "Salida por venta #" . $idVenta
        ]);
    }

    // ============================================
    // CONFIRMAR TRANSACCION
    // ============================================

    $pdo->commit();

    responder(201, [
        "success" => true,
        "message" => "Venta registrada correctamente.",
        "venta" => [
            "id_venta" => $idVenta,
            "cliente" => "Consumidor final",
            "subtotal" => $subtotal,
            "porcentaje_iva" => 19,
            "impuesto" => $impuesto,
            "total" => $total,
            "medio_pago" => $medioPago,
            "productos" => $detalles
        ]
    ]);

} catch (Throwable $e) {

    // Revertir todos los cambios si ocurre un error
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log("Error al registrar venta FARMACARE: " . $e->getMessage());

    responder(500, [
        "success" => false,
        "message" => "No fue posible registrar la venta.",
        "detalle" => $e->getMessage()
    ]);
}
