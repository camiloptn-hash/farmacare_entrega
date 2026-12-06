
import { useEffect, useState } from "react";
import { Modal } from "bootstrap";
import { BASE_URL } from "../services/api";

const API_PROVEEDORES = `${BASE_URL}/proveedores`;

const formularioInicial = {
  nombre: "",
  direccion: "",
  telefono: "",
  email: "",
};

function Proveedores() {
  const [proveedores, setProveedores] = useState([]);
  const [formulario, setFormulario] = useState({ ...formularioInicial });
  const [idEditar, setIdEditar] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("success");
  const [busqueda, setBusqueda] = useState("");

  const mostrarMensaje = (texto, tipo = "success") => {
    setMensaje(texto);
    setTipoMensaje(tipo);
  };

  const cargarProveedores = async () => {
    try {
      setCargando(true);

      const respuesta = await fetch(`${API_PROVEEDORES}/listar.php`);
      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No se pudieron cargar los proveedores."
        );
      }

      setProveedores(datos.proveedores || []);
    } catch (error) {
      console.error("Error al consultar proveedores:", error);
      mostrarMensaje(
        error.message || "No fue posible conectar con el servidor PHP.",
        "danger"
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProveedores();
  }, []);

  const abrirModal = (proveedor = null) => {
    setMensaje("");

    if (proveedor) {
      setIdEditar(Number(proveedor.id_proveedor));
      setFormulario({
        nombre: proveedor.nombre || "",
        direccion: proveedor.direccion || "",
        telefono: proveedor.telefono || "",
        email: proveedor.email || "",
      });
    } else {
      setIdEditar(null);
      setFormulario({ ...formularioInicial });
    }

    const elemento = document.getElementById("proveedorModal");

    if (elemento) {
      Modal.getOrCreateInstance(elemento).show();
    }
  };

  const cerrarModal = () => {
    const elemento = document.getElementById("proveedorModal");

    if (elemento) {
      Modal.getOrCreateInstance(elemento).hide();
    }
  };

  const manejarCambio = (evento) => {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  };

  const limpiarFormulario = () => {
    setFormulario({ ...formularioInicial });
    setIdEditar(null);
  };

  const manejarEnvio = async (evento) => {
    evento.preventDefault();

    if (guardando) return;

    setGuardando(true);
    setMensaje("");

    const endpoint = idEditar ? "actualizar.php" : "registrar.php";

    const datosEnviar = idEditar
      ? { ...formulario, id_proveedor: idEditar }
      : formulario;

    try {
      const respuesta = await fetch(`${API_PROVEEDORES}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datosEnviar),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || "No se pudo guardar el proveedor.");
      }

      const mensajeExito =
        datos.message ||
        (idEditar
          ? "Proveedor actualizado correctamente."
          : "Proveedor registrado correctamente.");

      cerrarModal();
      limpiarFormulario();
      mostrarMensaje(mensajeExito);
      await cargarProveedores();

    } catch (error) {
      console.error("Error al guardar proveedor:", error);
      mostrarMensaje(
        error.message || "No fue posible conectar con el servidor.",
        "danger"
      );
    } finally {
      setGuardando(false);
    }
  };

  const eliminarProveedor = async (proveedor) => {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar al proveedor "${proveedor.nombre}"?`
    );

    if (!confirmar) return;

    setMensaje("");

    try {
      const respuesta = await fetch(`${API_PROVEEDORES}/eliminar.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_proveedor: Number(proveedor.id_proveedor),
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || "No se pudo eliminar el proveedor.");
      }

      if (idEditar === Number(proveedor.id_proveedor)) {
        limpiarFormulario();
      }

      mostrarMensaje(datos.message || "Proveedor eliminado correctamente.");
      await cargarProveedores();

    } catch (error) {
      console.error("Error al eliminar proveedor:", error);
      mostrarMensaje(
        error.message || "No fue posible conectar con el servidor.",
        "danger"
      );
    }
  };

  const proveedoresFiltrados = proveedores.filter((proveedor) => {
    const texto = busqueda.trim().toLowerCase();

    return [
      proveedor.nombre,
      proveedor.direccion,
      proveedor.telefono,
      proveedor.email,
      proveedor.id_proveedor,
    ].some((valor) => String(valor || "").toLowerCase().includes(texto));
  });

  return (
    <div className="container-fluid py-3">

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <p className="dashboard-label mb-1">MÓDULO DE GESTIÓN</p>
          <h2 className="mb-1">Gestión de Proveedores</h2>
          <p className="text-muted mb-0">
            Registra, consulta, actualiza y elimina proveedores de FARMACARE.
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => abrirModal()}
          >
            + Nuevo proveedor
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={cargarProveedores}
            disabled={cargando}
          >
            ↻ Actualizar listado
          </button>
        </div>
      </div>

      {mensaje && (
        <div
          className={`alert alert-${tipoMensaje} alert-dismissible`}
          role="alert"
        >
          {mensaje}
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar mensaje"
            onClick={() => setMensaje("")}
          />
        </div>
      )}

      {/* TABLA DE PROVEEDORES */}

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white py-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <h3 className="h5 mb-0">Proveedores registrados</h3>

            <span className="badge text-bg-primary">
              Total: {proveedores.length}
            </span>
          </div>
        </div>

        <div className="card-body">

          <div className="mb-3">
            <input
              type="search"
              className="form-control"
              placeholder="Buscar por nombre, teléfono, correo o ID..."
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar proveedores"
            />
          </div>

          {cargando ? (
            <p className="text-muted">Cargando proveedores...</p>
          ) : proveedoresFiltrados.length === 0 ? (
            <div className="text-center py-5">
              <div style={{ fontSize: "2.5rem" }}>♧</div>

              <h4 className="h6 mt-2">
                {proveedores.length === 0
                  ? "Todavía no hay proveedores registrados"
                  : "No se encontraron proveedores"}
              </h4>

              <p className="text-muted mb-0">
                {proveedores.length === 0
                  ? "Utiliza el botón Nuevo proveedor para registrar el primero."
                  : "Prueba con otro término de búsqueda."}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Dirección</th>
                    <th>Teléfono</th>
                    <th>Correo electrónico</th>
                    <th className="text-center">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {proveedoresFiltrados.map((proveedor) => (
                    <tr key={proveedor.id_proveedor}>
                      <td>{proveedor.id_proveedor}</td>
                      <td className="fw-semibold">{proveedor.nombre}</td>
                      <td>{proveedor.direccion || "—"}</td>
                      <td>{proveedor.telefono || "—"}</td>
                      <td>{proveedor.email || "—"}</td>

                      <td>
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => abrirModal(proveedor)}
                            title="Editar proveedor"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => eliminarProveedor(proveedor)}
                            title="Eliminar proveedor"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* VENTANA EMERGENTE DEL FORMULARIO */}

      <div
        className="modal fade"
        id="proveedorModal"
        tabIndex="-1"
        aria-labelledby="proveedorModalTitulo"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content">

            <form onSubmit={manejarEnvio}>

              <div className="modal-header">
                <h5 className="modal-title" id="proveedorModalTitulo">
                  {idEditar ? "Editar proveedor" : "Registrar proveedor"}
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  aria-label="Cerrar"
                  disabled={guardando}
                  onClick={cerrarModal}
                />
              </div>

              <div className="modal-body">

                <div className="mb-3">
                  <label htmlFor="proveedorNombre" className="form-label">
                    Nombre del proveedor *
                  </label>

                  <input
                    id="proveedorNombre"
                    name="nombre"
                    type="text"
                    className="form-control"
                    maxLength={65}
                    value={formulario.nombre}
                    onChange={manejarCambio}
                    placeholder="Nombre de la empresa o proveedor"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="proveedorDireccion" className="form-label">
                    Dirección
                  </label>

                  <input
                    id="proveedorDireccion"
                    name="direccion"
                    type="text"
                    className="form-control"
                    maxLength={70}
                    value={formulario.direccion}
                    onChange={manejarCambio}
                    placeholder="Dirección del proveedor"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="proveedorTelefono" className="form-label">
                    Teléfono
                  </label>

                  <input
                    id="proveedorTelefono"
                    name="telefono"
                    type="tel"
                    className="form-control"
                    maxLength={20}
                    value={formulario.telefono}
                    onChange={manejarCambio}
                    placeholder="Número de contacto"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="proveedorEmail" className="form-label">
                    Correo electrónico
                  </label>

                  <input
                    id="proveedorEmail"
                    name="email"
                    type="email"
                    className="form-control"
                    maxLength={60}
                    value={formulario.email}
                    onChange={manejarCambio}
                    placeholder="correo@empresa.com"
                  />
                </div>

              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={cerrarModal}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : idEditar
                      ? "Guardar cambios"
                      : "Registrar proveedor"}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>

    </div>
  );
}

export default Proveedores;
