# FARMACARE – Sistema de Gestión Farmacéutica

## 1. Descripción del proyecto

FARMACARE es un sistema de gestión farmacéutica desarrollado como proyecto de formación del programa Análisis y Desarrollo de Software (ADSO) del SENA.

Permite administrar clientes, proveedores, usuarios, productos, inventario, ventas, compras, finanzas y reportes. También cuenta con una aplicación para dispositivos Android desarrollada mediante Capacitor.

Esta versión corresponde al proyecto independiente `farmacare_entrega` y no incluye el proceso de autenticación MFA de la versión original.

## 2. Tecnologías utilizadas

**Frontend**
- React 19
- Vite
- JavaScript
- Bootstrap 5
- React Router

**Backend**
- PHP
- PDO
- API REST
- MySQL / MariaDB

**Aplicación móvil**
- Capacitor 8
- Android Studio
- Android SDK
- Gradle

## 3. Estructura del proyecto

```text
farmacare_entrega/
├── backend/
│   ├── auth/
│   ├── clientes/
│   ├── compras/
│   ├── config/
│   ├── finanzas/
│   ├── inventario/
│   ├── productos/
│   ├── proveedores/
│   ├── reportes/
│   ├── usuarios/
│   ├── ventas/
│   └── dashboard.php
├── database/
│   └── farmacare_estructura.sql
├── erp/
│   ├── android/
│   ├── public/
│   ├── src/
│   ├── capacitor.config.ts
│   └── package.json
├── README.md
└── .gitignore
```

## 4. Requisitos de instalación

- Windows.
- XAMPP con Apache y MySQL o MariaDB.
- PHP 8.2 o compatible.
- Node.js y npm.
- Android Studio y Android SDK para compilar la aplicación Android.
- Teléfono Android y conexión a la misma red Wi-Fi del computador para utilizar la configuración local de esta entrega.

## 5. Instalación de la base de datos

1. Iniciar Apache y MySQL desde XAMPP.
2. Abrir phpMyAdmin.
3. Crear una base de datos llamada `mydb`.
4. Seleccionar la base de datos.
5. Importar `database/farmacare_estructura.sql`.

El archivo contiene la estructura de las tablas del sistema. No contiene los registros privados de la base de datos local.

## 6. Configuración del backend PHP

1. Ubicar el proyecto dentro de `C:\xampp\htdocs\farmacare_entrega`.
2. Entrar en `backend/config`.
3. Copiar el archivo `database.example.php`.
4. Renombrar la copia como `database.php`.
5. Configurar los datos de conexión de MySQL correspondientes al equipo.

La configuración local `database.php` no debe publicarse en GitHub.

## 7. Instalación y ejecución del frontend

Abrir PowerShell en la carpeta `erp`:

```bash
npm install
```

Para iniciar el servidor de desarrollo:

```bash
npm run dev
```

Para generar los archivos de producción:

```bash
npm run build
```

## 8. Conexión con el backend

La conexión se administra desde:

`erp/src/services/api.js`

El servicio utiliza una dirección diferente según el entorno de ejecución:

- En navegador, utiliza la dirección del servidor donde se encuentra publicada la aplicación.
- En Android, utiliza la dirección IP del computador configurada para el entorno local.

La dirección IP debe ajustarse cuando se utilice otro computador o una red diferente.

## 9. Compilación de la aplicación Android

Desde la carpeta `erp`, ejecutar:

```bash
npm run build
```

Después sincronizar el proyecto con Capacitor:

```bash
npx cap sync android
```

Para abrir el proyecto en Android Studio:

```bash
npx cap open android
```

También es posible generar el APK de depuración desde PowerShell, entrando a `erp/android` y ejecutando:

```powershell
.\gradlew.bat assembleDebug
```

El archivo generado se encuentra en:

`erp/android/app/build/outputs/apk/debug/app-debug.apk`

## 10. Ejecución en el celular

La configuración actual utiliza el computador como servidor local.

Para ejecutar la aplicación:

1. Conectar el computador y el celular a la misma red Wi-Fi.
2. Iniciar Apache y MySQL desde XAMPP.
3. Verificar que la dirección IP configurada en Android corresponda a la dirección actual del computador.
4. Abrir FARMACARE en el celular.
5. Iniciar sesión con un usuario configurado en la base de datos.
6. Ingresar a los módulos disponibles según los permisos del usuario.

**Importante:** esta configuración de entrega depende de que el computador esté encendido, que Apache y MySQL estén funcionando y que el celular tenga acceso a la misma red. No corresponde a una aplicación publicada en un servidor de internet ni a una instalación autónoma.

## 11. Módulos del sistema

- Dashboard.
- Clientes.
- Proveedores.
- Usuarios.
- Productos.
- Inventario.
- Pedidos y compras.
- Ventas.
- Finanzas y contabilidad.
- Reportes.

Las operaciones disponibles dependen del rol y los permisos asignados al usuario.

## 12. Seguridad y archivos excluidos

El repositorio no debe contener:

- Credenciales privadas de conexión a MySQL.
- Bases de datos locales con información privada.
- Archivos APK generados.
- Archivos de respaldo.
- Archivos temporales de compilación.

El archivo `backend/config/database.example.php` sirve como referencia para configurar la conexión local.

## 13. Propósito académico

FARMACARE se desarrolla como parte del proceso formativo del programa Análisis y Desarrollo de Software (ADSO) del SENA. Su desarrollo permite aplicar conocimientos de análisis, diseño, programación, bases de datos, servicios API, desarrollo web y aplicaciones móviles.

---

**Proyecto:** FARMACARE – Sistema de Gestión Farmacéutica  
**Programa:** Análisis y Desarrollo de Software (ADSO)  
**Institución:** SENA