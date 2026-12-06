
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

// Solo el administrador puede consultar los gastos.
verificarRol([1]);

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ]);
    exit();
}

try {
    $sql = "SELECT
                g.id_gasto,
                g.concepto,
                g.categoria,
                g.descripcion,
                g.monto,
                g.fecha_gasto,
                g.metodo_pago,
                g.usuarios_id_usuarios,
                u.nombre AS usuario_nombre
            FROM gastos g
            INNER JOIN usuarios u
                ON g.usuarios_id_usuarios = u.id_usuarios
            ORDER BY g.fecha_gasto DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();

    $gastos = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "gastos" => $gastos
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al consultar los gastos."
    ], JSON_UNESCAPED_UNICODE);
}
