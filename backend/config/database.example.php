<?php
// Configuración de ejemplo para FARMACARE.
// Copiar este archivo como database.php y ajustar los datos locales.

$host = "localhost";
$db = "mydb";
$user = "root";
$pass = "";

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$db;charset=utf8",
        $user,
        $pass
    );

    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

} catch (PDOException $e) {
    echo json_encode([
        "error" => "Error de conexión"
    ]);
    exit;
}
?>
