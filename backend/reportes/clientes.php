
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

verificarRol([1]);

try {

    $busqueda = trim($_GET["buscar"] ?? "");

    $sql = "
        SELECT
            c.id,
            c.nombre_completo,
            c.documento,
            c.telefono,
            c.email,
            c.direccion,
            COUNT(v.id_Ventas) AS cantidad_compras,
            COALESCE(SUM(v.total), 0) AS total_comprado
        FROM clientes c
        LEFT JOIN ventas v
            ON c.id = v.CLIENTES_id_cliente
        WHERE (
            :buscar = ''
            OR c.nombre_completo LIKE :nombre
            OR c.documento LIKE :documento
            OR c.telefono LIKE :telefono
            OR c.email LIKE :email
        )
        GROUP BY
            c.id,
            c.nombre_completo,
            c.documento,
            c.telefono,
            c.email,
            c.direccion
        ORDER BY c.nombre_completo ASC
    ";

    $stmt = $pdo->prepare($sql);

    $filtro = "%" . $busqueda . "%";

    $stmt->execute([
        ":buscar" => $busqueda,
        ":nombre" => $filtro,
        ":documento" => $filtro,
        ":telefono" => $filtro,
        ":email" => $filtro
    ]);

    $clientes = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $totalClientes = count($clientes);
    $clientesCompradores = 0;
    $totalCompras = 0;
    $totalIngresos = 0;

    foreach ($clientes as $cliente) {

        if ((int) $cliente["cantidad_compras"] > 0) {
            $clientesCompradores++;
        }

        $totalCompras += (int) $cliente["cantidad_compras"];
        $totalIngresos += (float) $cliente["total_comprado"];
    }

    echo json_encode([
        "success" => true,
        "resumen" => [
            "total_clientes" => $totalClientes,
            "clientes_compradores" => $clientesCompradores,
            "total_compras" => $totalCompras,
            "ingresos_generados" => round($totalIngresos, 2)
        ],
        "clientes" => $clientes
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Error al generar el reporte de clientes.",
        "error" => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
