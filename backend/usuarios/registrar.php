
<?php

// Configuración de acceso desde el frontend React.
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
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Permitir solicitudes de verificación CORS.
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

// Verificar el método HTTP permitido.
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Método no permitido."
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Verificar que exista una sesión autenticada
// y que el usuario tenga rol de administrador.
require_once __DIR__ . "/../auth/auth_guard.php";
verificarRol([1]);

// Conectar con la base de datos.
require_once __DIR__ . "/../config/database.php";

// Recibir los datos enviados en formato JSON.
$datos = json_decode(file_get_contents("php://input"), true);

$nombre = trim($datos["nombre"] ?? "");
$usuario = trim($datos["usuario"] ?? "");
$contrasenia = $datos["contrasenia"] ?? "";
$correo = trim($datos["correo_electronico"] ?? "");
$estado = isset($datos["estado"]) ? (int)$datos["estado"] : 1;

$rol = filter_var(
    $datos["roles_id_rol"] ?? null,
    FILTER_VALIDATE_INT
);

// Validar los campos recibidos.
if (
    $nombre === "" ||
    $usuario === "" ||
    !is_string($contrasenia) ||
    strlen($contrasenia) < 8 ||
    !filter_var($correo, FILTER_VALIDATE_EMAIL) ||
    $rol === false ||
    $rol === null ||
    $rol <= 0 ||
    !in_array($estado, [0, 1], true)
) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Verifica los campos. La contraseña debe tener al menos 8 caracteres y el correo debe ser válido."
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Validar las longitudes permitidas por la base de datos.
if (
    strlen($usuario) > 20 ||
    strlen($nombre) > 45 ||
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

    // Comprobar que el rol seleccionado exista.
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

    // Encriptar la contraseña mediante un hash seguro.
    $hash = password_hash($contrasenia, PASSWORD_DEFAULT);

    // Preparar la consulta para registrar el usuario.
    $sql = "INSERT INTO usuarios
            (nombre, usuario, contrasenia, correo_electronico, estado, roles_id_rol)
            VALUES
            (:nombre, :usuario, :contrasenia, :correo, :estado, :rol)";

    $consulta = $pdo->prepare($sql);

    // Ejecutar el registro con parámetros preparados.
    $consulta->execute([
        ":nombre" => $nombre,
        ":usuario" => $usuario,
        ":contrasenia" => $hash,
        ":correo" => $correo,
        ":estado" => $estado,
        ":rol" => $rol
    ]);

    // Responder que el registro fue exitoso.
    echo json_encode([
        "success" => true,
        "message" => "Usuario registrado correctamente.",
        "id_usuarios" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {

    // Manejar errores de la base de datos.
    http_response_code(500);

    $mensaje = $e->getCode() === "23000"
        ? "El usuario o correo puede estar duplicado, o el rol no es válido."
        : "No fue posible registrar el usuario. Verifica la estructura de la base de datos.";

    echo json_encode([
        "success" => false,
        "message" => $mensaje
    ], JSON_UNESCAPED_UNICODE);
}
?>
