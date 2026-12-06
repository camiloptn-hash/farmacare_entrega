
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

verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

$datos = json_decode(file_get_contents("php://input"), true);

if (!is_array($datos)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Datos no válidos."
    ]);
    exit();
}

$id = filter_var($datos["id_gasto"] ?? null, FILTER_VALIDATE_INT);
$concepto = trim($datos["concepto"] ?? "");
$categoria = trim($datos["categoria"] ?? "");
$descripcion = trim($datos["descripcion"] ?? "");
$monto = $datos["monto"] ?? 0;
$metodoPago = trim($datos["metodo_pago"] ?? "");

if (
    !$id || $id <= 0 ||
    $concepto === "" ||
    $categoria === "" ||
    !is_numeric($monto) ||
    !is_finite((float)$monto) ||
    (float)$monto <= 0 ||
    $metodoPago === ""
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Verifica los datos del gasto."
    ]);
    exit();
}

try {
    $sql = "UPDATE gastos SET
                concepto = :concepto,
                categoria = :categoria,
                descripcion = :descripcion,
                monto = :monto,
                metodo_pago = :metodo_pago
            WHERE id_gasto = :id";

    $stmt = $pdo->prepare($sql);

    $stmt->execute([
        ":concepto" => $concepto,
        ":categoria" => $categoria,
        ":descripcion" => $descripcion !== "" ? $descripcion : null,
        ":monto" => $monto,
        ":metodo_pago" => $metodoPago,
        ":id" => $id
    ]);

    if ($stmt->rowCount() === 0) {
        $consulta = $pdo->prepare(
            "SELECT id_gasto FROM gastos WHERE id_gasto = ?"
        );
        $consulta->execute([$id]);

        if (!$consulta->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "El gasto no existe."
            ]);
            exit();
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Gasto actualizado correctamente."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Error al actualizar el gasto."
    ], JSON_UNESCAPED_UNICODE);
}
