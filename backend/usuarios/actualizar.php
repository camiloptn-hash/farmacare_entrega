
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
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once "../config/database.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$id = filter_var(
    $datos["id_usuarios"] ?? null,
    FILTER_VALIDATE_INT
);

$nombre = trim($datos["nombre"] ?? "");
$usuario = trim($datos["usuario"] ?? "");
$correo = trim($datos["correo_electronico"] ?? "");
$estado = isset($datos["estado"]) ? (int)$datos["estado"] : -1;
$rol = filter_var(
    $datos["roles_id_rol"] ?? null,
    FILTER_VALIDATE_INT
);

if (
    $id === false || $id === null || $id <= 0 ||
    $nombre === "" ||
    $usuario === "" ||
    !filter_var($correo, FILTER_VALIDATE_EMAIL) ||
    $rol === false || $rol === null || $rol <= 0 ||
    !in_array($estado, [0, 1], true)
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Verifica el ID y los datos del usuario."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (
    strlen($nombre) > 45 ||
    strlen($usuario) > 20 ||
    strlen($correo) > 60
) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Uno de los campos supera la longitud permitida."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $verificarRol = $pdo->prepare(
        "SELECT id_rol FROM roles WHERE id_rol = ?"
    );
    $verificarRol->execute([$rol]);

    if (!$verificarRol->fetch()) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "El rol seleccionado no existe."
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $sql = "UPDATE usuarios
            SET nombre = :nombre,
                usuario = :usuario,
                correo_electronico = :correo,
                estado = :estado,
                roles_id_rol = :rol
            WHERE id_usuarios = :id";

    $consulta = $pdo->prepare($sql);

    $consulta->execute([
        ":nombre" => $nombre,
        ":usuario" => $usuario,
        ":correo" => $correo,
        ":estado" => $estado,
        ":rol" => $rol,
        ":id" => $id
    ]);

    if ($consulta->rowCount() === 0) {
        $verificarUsuario = $pdo->prepare(
            "SELECT id_usuarios FROM usuarios WHERE id_usuarios = ?"
        );
        $verificarUsuario->execute([$id]);

        if (!$verificarUsuario->fetch()) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "message" => "El usuario no existe."
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Usuario actualizado correctamente."
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "No fue posible actualizar el usuario. Verifica si el usuario o correo están duplicados."
    ], JSON_UNESCAPED_UNICODE);
}
?>
