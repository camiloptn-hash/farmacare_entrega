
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

// Solo el administrador puede registrar pedidos.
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

    // Obtener los datos enviados desde React o Postman.
    $datos = json_decode(file_get_contents("php://input"), true);

    if (!is_array($datos)) {
        throw new Exception("Los datos enviados no tienen un formato válido.");
    }

    $proveedor = $datos["proveedores_id_proveedor"] ?? null;
    $metodoPago = trim($datos["metodo_pago"] ?? "");
    $productos = $datos["productos"] ?? [];

    // Identificar al administrador que registra el pedido.
    $usuario = $_SESSION["usuario_id"] ?? null;

    if (!$usuario) {
        http_response_code(401);
        throw new Exception("No se pudo identificar al usuario de la sesión.");
    }

    // Validar proveedor.
    if (!filter_var($proveedor, FILTER_VALIDATE_INT) || $proveedor <= 0) {
        throw new Exception("Debes seleccionar un proveedor válido.");
    }

    $stmtProveedor = $pdo->prepare(
        "SELECT id_proveedor FROM proveedores WHERE id_proveedor = ?"
    );
    $stmtProveedor->execute([$proveedor]);

    if (!$stmtProveedor->fetch(PDO::FETCH_ASSOC)) {
        throw new Exception("El proveedor seleccionado no existe.");
    }

    // Validar método de pago.
    $metodosPermitidos = ["Efectivo", "Tarjeta", "Transferencia"];

    if (!in_array($metodoPago, $metodosPermitidos, true)) {
        throw new Exception("El método de pago seleccionado no es válido.");
    }

    // Validar productos.
    if (!is_array($productos) || count($productos) === 0) {
        throw new Exception("Debes agregar al menos un producto al pedido.");
    }

    $totalCompra = 0;
    $detalles = [];
    $productosAgregados = [];

    foreach ($productos as $producto) {

        $idProducto = $producto["productos_id_productos"] ?? null;
        $cantidad = $producto["cantidad"] ?? null;
        $precioCosto = $producto["precio_costo"] ?? null;
        $fechaCaducidad = $producto["fecha_caducidad"] ?? "";

        if (!filter_var($idProducto, FILTER_VALIDATE_INT) || $idProducto <= 0) {
            throw new Exception("Uno de los productos tiene un identificador inválido.");
        }

        if (!filter_var($cantidad, FILTER_VALIDATE_INT) || $cantidad <= 0) {
            throw new Exception("La cantidad de cada producto debe ser mayor que cero.");
        }

        if (
            !is_numeric($precioCosto) ||
            !is_finite((float)$precioCosto) ||
            (float)$precioCosto <= 0 ||
            (float)$precioCosto > 999999.99
        ) {
            throw new Exception("El precio de compra de un producto no es válido.");
        }

        // Validar fecha de caducidad.
        $fecha = DateTime::createFromFormat("!Y-m-d", $fechaCaducidad);

        if (
            !$fecha ||
            $fecha->format("Y-m-d") !== $fechaCaducidad
        ) {
            throw new Exception("Debes ingresar una fecha de caducidad válida.");
        }

        // Evitar que un producto aparezca repetido en el mismo pedido.
        if (in_array($idProducto, $productosAgregados)) {
            throw new Exception("No repitas el mismo producto en el pedido.");
        }

        $productosAgregados[] = $idProducto;

        // Comprobar que el producto existe y está activo.
        $stmtProducto = $pdo->prepare(
            "SELECT id_productos
             FROM productos
             WHERE id_productos = ? AND estado = 1"
        );

        $stmtProducto->execute([$idProducto]);

        if (!$stmtProducto->fetch(PDO::FETCH_ASSOC)) {
            throw new Exception("Uno de los productos no existe o está inactivo.");
        }

        $subtotal = round(
            (int)$cantidad * (float)$precioCosto,
            2
        );

        $totalCompra = round($totalCompra + $subtotal, 2);

        $detalles[] = [
            "producto" => (int)$idProducto,
            "cantidad" => (int)$cantidad,
            "precio_costo" => round((float)$precioCosto, 2),
            "subtotal" => $subtotal,
            "fecha_caducidad" => $fechaCaducidad
        ];
    }

    // Validar límite de los campos DECIMAL(8,2).
    if ($totalCompra <= 0 || $totalCompra > 999999.99) {
        throw new Exception("El total del pedido supera el valor permitido.");
    }

    // Guardar el pedido y sus detalles en una transacción.
    $pdo->beginTransaction();

    $sqlCompra = "INSERT INTO compras (
                    fecha_compra,
                    total_compra,
                    metodo_pago,
                    proveedores_id_proveedor,
                    usuarios_id_usuarios,
                    estado
                  ) VALUES (
                    CURDATE(), ?, ?, ?, ?, 'PENDIENTE'
                  )";

    $stmtCompra = $pdo->prepare($sqlCompra);

    $stmtCompra->execute([
        $totalCompra,
        $metodoPago,
        $proveedor,
        $usuario
    ]);

    $idCompra = $pdo->lastInsertId();

    $sqlDetalle = "INSERT INTO detalle_compras (
                    cantidad,
                    precio_costo,
                    subtotal,
                    compras_id_compra,
                    productos_id_productos,
                    fecha_caducidad
                   ) VALUES (?, ?, ?, ?, ?, ?)";

    $stmtDetalle = $pdo->prepare($sqlDetalle);

    foreach ($detalles as $detalle) {

        $stmtDetalle->execute([
            $detalle["cantidad"],
            $detalle["precio_costo"],
            $detalle["subtotal"],
            $idCompra,
            $detalle["producto"],
            $detalle["fecha_caducidad"]
        ]);
    }

    // Confirmar todas las operaciones.
    $pdo->commit();

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Pedido registrado correctamente.",
        "id_compra" => $idCompra,
        "total_compra" => $totalCompra,
        "estado" => "PENDIENTE"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($e instanceof PDOException) {
        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Ocurrió un error al registrar el pedido."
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
