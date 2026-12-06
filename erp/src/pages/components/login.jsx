import { useState } from "react";
import "./Login.css";
import { BASE_URL } from "../../services/api";

const API_AUTH = `${BASE_URL}/auth`;

export default function Login({ onAutenticado }) {
  const [usuario, setUsuario] = useState("");
  const [contrasenia, setContrasenia] = useState("");
  const [rol, setRol] = useState("1");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function manejarInicioSesion(e) {
    e.preventDefault();
    setMensaje("");
    setCargando(true);

    try {
      const respuesta = await fetch(
        `${API_AUTH}/login.php`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            usuario: usuario.trim(),
            contrasenia,
            rol: Number(rol),
          }),
        }
      );

      const textoRespuesta = await respuesta.text();

      let datos;

      try {
        datos = JSON.parse(textoRespuesta);
      } catch {
        throw new Error(
          `Respuesta inválida del servidor. HTTP: ${respuesta.status}.`
        );
      }

      if (!respuesta.ok || !datos.success) {
        setMensaje(
          datos.mensaje ||
          datos.message ||
          "No fue posible iniciar sesión."
        );
        return;
      }

      if (!datos.usuario) {
        throw new Error(
          "El servidor no devolvió los datos del usuario."
        );
      }

      // Acceso directo al sistema, sin solicitar MFA.
      onAutenticado(datos.usuario);

    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      setMensaje(
        error.message ||
        "No se pudo conectar con el servidor."
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="login-pagina">
      <section className="login-tarjeta">
        <div className="login-logo">F</div>

        <h1>FARMACARE</h1>

        <p className="login-subtitulo">
          Sistema de gestión farmacéutica
        </p>

        <form onSubmit={manejarInicioSesion}>
          <label htmlFor="login-usuario">
            Usuario
          </label>

          <input
            id="login-usuario"
            type="text"
            autoComplete="username"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            placeholder="Ingresa tu usuario"
            required
          />

          <label htmlFor="login-contrasenia">
            Contraseña
          </label>

          <input
            id="login-contrasenia"
            type="password"
            autoComplete="current-password"
            value={contrasenia}
            onChange={(e) => setContrasenia(e.target.value)}
            placeholder="Ingresa tu contraseña"
            required
          />

          <label htmlFor="login-rol">
            Tipo de usuario
          </label>

          <select
            id="login-rol"
            value={rol}
            onChange={(e) => setRol(e.target.value)}
          >
            <option value="1">Administrador</option>
            <option value="2">Vendedor</option>
          </select>

          {mensaje && (
            <div className="login-mensaje" role="alert">
              {mensaje}
            </div>
          )}

          <button type="submit" disabled={cargando}>
            {cargando ? "Validando..." : "Iniciar sesión"}
          </button>
        </form>

        <p className="login-pie">
          Acceso exclusivo para personal autorizado
        </p>
      </section>
    </main>
  );
}