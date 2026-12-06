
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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

// Verificar que el usuario haya completado el inicio de sesión MFA.
require_once __DIR__ . "/../auth/auth_guard.php";

// Conexión a la base de datos.
require_once __DIR__ . "/../config/database.php";

$datos = json_decode(file_get_contents("php://input"), true);

if (!is_array($datos)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Los datos enviados no son válidos."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

$campos = [
    "codigo_producto",
    "nombre",
    "categoria",
    "precio_costo",
    "porcentaje_venta",
    "categorias_id_categoria",
    "marca",
    "peso"
];

foreach ($campos as $campo) {
    if (!isset($datos[$campo]) ||
        trim((string) $datos[$campo]) === "") {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El campo $campo es obligatorio."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
}

if (
    !is_numeric($datos["precio_costo"]) ||
    (float) $datos["precio_costo"] <= 0 ||
    !is_numeric($datos["porcentaje_venta"]) ||
    (int) $datos["porcentaje_venta"] != $datos["porcentaje_venta"] ||
    (int) $datos["porcentaje_venta"] < 0 ||
    !is_numeric($datos["categorias_id_categoria"]) ||
    (int) $datos["categorias_id_categoria"] <= 0
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "El costo debe ser mayor que cero y el porcentaje debe ser un número entero válido."
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    $sql = "INSERT INTO productos (
                codigo_producto,
                nombre,
                categoria,
                precio_costo,
                porcentaje_venta,
                categorias_id_categoria,
                marca,
                peso,
                imagen
            ) VALUES (
                :codigo,
                :nombre,
                :categoria,
                :precio_costo,
                :porcentaje,
                :id_categoria,
                :marca,
                :peso,
                :imagen
            )";

    $consulta = $pdo->prepare($sql);

    $consulta->execute([
        ":codigo" => trim($datos["codigo_producto"]),
        ":nombre" => trim($datos["nombre"]),
        ":categoria" => trim($datos["categoria"]),
        ":precio_costo" => $datos["precio_costo"],
        ":porcentaje" => $datos["porcentaje_venta"],
        ":id_categoria" => (int) $datos["categorias_id_categoria"],
        ":marca" => trim($datos["marca"]),
        ":peso" => trim($datos["peso"]),
        ":imagen" => isset($datos["imagen"]) &&
            trim((string) $datos["imagen"]) !== ""
                ? trim($datos["imagen"])
                : null
    ]);

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Producto registrado correctamente.",
        "id_productos" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    error_log("Error al registrar producto: " . $e->getMessage());

    if ($e->getCode() === "23000") {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "message" => "El código del producto ya existe o hay una restricción de base de datos."
        ], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(500);
        echo json_encode([
            "success" => false,
            "message" => "Error al registrar el producto."
        ], JSON_UNESCAPED_UNICODE);
    }
}
?>
