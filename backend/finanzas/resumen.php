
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
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

// ============================================
// AUTENTICACION Y CONEXION
// ============================================

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../auth/auth_guard.php";

// Solo el administrador puede consultar las finanzas.
verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);

    exit();
}

// ============================================
// CONSULTAR RESUMEN FINANCIERO
// ============================================

try {

    // 1. INGRESOS, IVA Y DINERO RECIBIDO POR VENTAS

    $sqlVentas = "
        SELECT
            COUNT(*) AS numero_ventas,
            COALESCE(SUM(subtotal), 0) AS ingresos,
            COALESCE(SUM(impuesto), 0) AS iva_recaudado,
            COALESCE(SUM(total), 0) AS dinero_recibido
        FROM ventas
    ";

    $consultaVentas = $pdo->prepare($sqlVentas);
    $consultaVentas->execute();

    $ventas = $consultaVentas->fetch(PDO::FETCH_ASSOC);


    // 2. COMPRAS REGISTRADAS

    $sqlCompras = "
        SELECT
            COALESCE(SUM(total_compra), 0) AS total_compras,
            COUNT(*) AS numero_compras
        FROM compras
    ";

    $consultaCompras = $pdo->prepare($sqlCompras);
    $consultaCompras->execute();

    $compras = $consultaCompras->fetch(PDO::FETCH_ASSOC);


    // 3. GASTOS REGISTRADOS

    $sqlGastos = "
        SELECT
            COALESCE(SUM(monto), 0) AS total_gastos,
            COUNT(*) AS numero_gastos
        FROM gastos
    ";

    $consultaGastos = $pdo->prepare($sqlGastos);
    $consultaGastos->execute();

    $gastos = $consultaGastos->fetch(PDO::FETCH_ASSOC);


    // 4. COSTO DE LOS PRODUCTOS QUE SE HAN VENDIDO

    $sqlCostos = "
        SELECT
            COALESCE(
                SUM(dv.cantidad * p.precio_costo),
                0
            ) AS costo_ventas
        FROM detalle_ventas dv
        INNER JOIN productos p
            ON dv.productos_id_productos = p.id_productos
    ";

    $consultaCostos = $pdo->prepare($sqlCostos);
    $consultaCostos->execute();

    $costos = $consultaCostos->fetch(PDO::FETCH_ASSOC);


    // ============================================
    // CALCULAR RESULTADOS FINANCIEROS
    // ============================================

    $ingresos = (float) $ventas["ingresos"];
    $iva = (float) $ventas["iva_recaudado"];
    $dineroRecibido = (float) $ventas["dinero_recibido"];

    $totalCompras = (float) $compras["total_compras"];
    $totalGastos = (float) $gastos["total_gastos"];
    $costoVentas = (float) $costos["costo_ventas"];

    $gananciaBruta = $ingresos - $costoVentas;

    $gananciaNeta = $gananciaBruta - $totalGastos;


    // ============================================
    // RESPUESTA JSON
    // ============================================

    echo json_encode([
        "success" => true,
        "resumen" => [
            "numero_ventas" => (int) $ventas["numero_ventas"],
            "ingresos" => round($ingresos, 2),
            "iva_recaudado" => round($iva, 2),
            "dinero_recibido" => round($dineroRecibido, 2),

            "numero_compras" => (int) $compras["numero_compras"],
            "total_compras" => round($totalCompras, 2),

            "numero_gastos" => (int) $gastos["numero_gastos"],
            "total_gastos" => round($totalGastos, 2),

            "costo_ventas" => round($costoVentas, 2),
            "ganancia_bruta" => round($gananciaBruta, 2),
            "ganancia_neta" => round($gananciaNeta, 2)
        ]
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    error_log("Error en resumen financiero FARMACARE: " . $e->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "No fue posible consultar el resumen financiero."
    ], JSON_UNESCAPED_UNICODE);
}
