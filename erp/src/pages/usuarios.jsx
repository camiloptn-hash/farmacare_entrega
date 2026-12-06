
import { useEffect, useState } from "react";

import { BASE_URL } from "../services/api";

const API = `${BASE_URL}/usuarios/`;

const formularioInicial = {
  nombre: "",
  usuario: "",
  contrasenia: "",
  correo_electronico: "",
  estado: "1",
  roles_id_rol: "2",
};

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [editandoId, setEditandoId] = useState(null);
  const [formulario, setFormulario] = useState(formularioInicial);

  async function cargarUsuarios() {
    try {
      setCargando(true);

      const respuesta = await fetch(API + "listar.php");
      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error("No fue posible cargar los usuarios.");
      }

      setUsuarios(datos.usuarios);
      setError("");
    } catch (e) {
      setError(
        e.message ||
          "No se pudieron cargar los usuarios. Verifica Apache y MySQL."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarUsuarios();
  }, []);

  function cambiarCampo(e) {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value,
    });
  }

  function cancelarEdicion() {
    setEditandoId(null);
    setFormulario({ ...formularioInicial });
  }

  function prepararEdicion(u) {
    setEditandoId(Number(u.id_usuarios));

    setFormulario({
      nombre: u.nombre || "",
      usuario: u.usuario || "",
      contrasenia: "",
      correo_electronico: u.correo_electronico || "",
      estado: String(u.estado),
      roles_id_rol: String(u.roles_id_rol),
    });

    setMensaje("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function registrarUsuario(e) {
    e.preventDefault();
    setMensaje("");
    setError("");

    const editando = editandoId !== null;

    const datosUsuario = {
      nombre: formulario.nombre.trim(),
      usuario: formulario.usuario.trim(),
      correo_electronico: formulario.correo_electronico.trim(),
      estado: Number(formulario.estado),
      roles_id_rol: Number(formulario.roles_id_rol),
    };

    if (editando) {
      datosUsuario.id_usuarios = Number(editandoId);
    } else {
      datosUsuario.contrasenia = formulario.contrasenia;
    }

    try {
      const respuesta = await fetch(
  API + (editando ? "actualizar.php" : "registrar.php"),
  {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(datosUsuario),
  }
);

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible guardar el usuario."
        );
      }

      setMensaje(datos.message);
      cancelarEdicion();
      await cargarUsuarios();
    } catch (e) {
      setError(e.message || "Ocurrió un error al guardar.");
    }
  }

  async function eliminarUsuario(u) {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar al usuario "${u.nombre}"? Esta acción no se puede deshacer.`
    );

    if (!confirmar) return;

    setMensaje("");
    setError("");

    try {
      const respuesta = await fetch(API + "eliminar.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_usuarios: Number(u.id_usuarios),
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible eliminar el usuario."
        );
      }

      if (editandoId === Number(u.id_usuarios)) {
        cancelarEdicion();
      }

      setMensaje(datos.message);
      await cargarUsuarios();
    } catch (e) {
      setError(e.message || "Ocurrió un error al eliminar.");
    }
  }

  return (
    <div className="container py-4 usuarios-contenedor">
      <h2 className="mb-4">Gestión de Usuarios</h2>

      {mensaje && (
        <div className="alert alert-success" role="status">
          {mensaje}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="card shadow-sm mb-4">
        <div className="card-header">
          <strong>
            {editandoId !== null ? "Editar usuario" : "Registrar usuario"}
          </strong>
        </div>

        <div className="card-body">
          <form onSubmit={registrarUsuario}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Nombre completo</label>
                <input
                  className="form-control"
                  name="nombre"
                  value={formulario.nombre}
                  onChange={cambiarCampo}
                  maxLength="45"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Nombre de usuario</label>
                <input
                  className="form-control"
                  name="usuario"
                  value={formulario.usuario}
                  onChange={cambiarCampo}
                  maxLength="20"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Correo electrónico</label>
                <input
                  type="email"
                  className="form-control"
                  name="correo_electronico"
                  value={formulario.correo_electronico}
                  onChange={cambiarCampo}
                  maxLength="60"
                  required
                />
              </div>

              {editandoId === null && (
                <div className="col-md-6">
                  <label className="form-label">Contraseña</label>
                  <input
                    type="password"
                    className="form-control"
                    name="contrasenia"
                    value={formulario.contrasenia}
                    onChange={cambiarCampo}
                    minLength="8"
                    required
                  />
                </div>
              )}

              <div className="col-md-6">
                <label className="form-label">Rol</label>
                <select
                  className="form-select"
                  name="roles_id_rol"
                  value={formulario.roles_id_rol}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="1">Administrador</option>
                  <option value="2">Vendedor</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">Estado</label>
                <select
                  className="form-select"
                  name="estado"
                  value={formulario.estado}
                  onChange={cambiarCampo}
                  required
                >
                  <option value="1">Activo</option>
                  <option value="0">Inactivo</option>
                </select>
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-primary">
                {editandoId !== null
                  ? "Guardar cambios"
                  : "Registrar usuario"}
              </button>

              {editandoId !== null && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cancelarEdicion}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header">
          <strong>Usuarios registrados</strong>
        </div>

        <div className="table-responsive">
          <table className="table table-striped table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    Cargando usuarios...
                  </td>
                </tr>
              ) : usuarios.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    No hay usuarios registrados.
                  </td>
                </tr>
              ) : (
                usuarios.map((u) => (
                  <tr key={u.id_usuarios}>
                    <td>{u.id_usuarios}</td>
                    <td>{u.nombre}</td>
                    <td>{u.usuario}</td>
                    <td>{u.correo_electronico}</td>
                    <td>
                      {Number(u.roles_id_rol) === 1
                        ? "Administrador"
                        : Number(u.roles_id_rol) === 2
                        ? "Vendedor"
                        : "Sin rol"}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          Number(u.estado) === 1
                            ? "text-bg-success"
                            : "text-bg-secondary"
                        }`}
                      >
                        {Number(u.estado) === 1 ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => prepararEdicion(u)}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => eliminarUsuario(u)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
