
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

try {

    $datos = json_decode(file_get_contents("php://input"), true);

    $idCompra = $datos["id_compra"] ?? null;

    if (!filter_var($idCompra, FILTER_VALIDATE_INT) || $idCompra <= 0) {
        throw new Exception("El número del pedido no es válido.");
    }

    $pdo->beginTransaction();

    $sql = "SELECT estado
            FROM compras
            WHERE id_compra = ?
            FOR UPDATE";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([$idCompra]);

    $compra = $stmt->fetch(PDO::FETCH_ASSOC);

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
            "message" => "Solo se pueden cancelar pedidos pendientes."
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $sqlActualizar = "UPDATE compras
                      SET estado = 'CANCELADO'
                      WHERE id_compra = ?
                      AND estado = 'PENDIENTE'";

    $stmtActualizar = $pdo->prepare($sqlActualizar);
    $stmtActualizar->execute([$idCompra]);

    if ($stmtActualizar->rowCount() !== 1) {
        throw new Exception("No se pudo cancelar el pedido.");
    }

    $pdo->commit();

    echo json_encode([
        "success" => true,
        "message" => "Pedido cancelado correctamente.",
        "id_compra" => (int)$idCompra,
        "estado" => "CANCELADO"
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if ($e instanceof PDOException) {
        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Error al cancelar el pedido."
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
