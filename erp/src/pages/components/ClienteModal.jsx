
import { useEffect, useState } from "react";
import { Modal } from "bootstrap";
import { guardarCliente, editarCliente } from "../../services/api";

function ClienteModal({ clienteSeleccionado, onClienteGuardado }) {
  const formularioInicial = {
    id: null,
    nombre: "",
    documento: "",
    email: "",
    telefono: "",
    direccion: "",
  };

  const [form, setForm] = useState({ ...formularioInicial });
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (clienteSeleccionado) {
      setForm({
        id: clienteSeleccionado.id,
        nombre: clienteSeleccionado.nombre_completo ?? clienteSeleccionado.nombre ?? "",
        documento: clienteSeleccionado.documento ?? "",
        email: clienteSeleccionado.email === 0 ? "" : String(clienteSeleccionado.email ?? ""),
        telefono: clienteSeleccionado.telefono ?? "",
        direccion: clienteSeleccionado.direccion ?? "",
      });
    } else {
      setForm({ ...formularioInicial });
    }

    setError(null);
  }, [clienteSeleccionado]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
  };

  const cerrarModal = () => {
    const elemento = document.getElementById("clienteModal");

    if (elemento) {
      Modal.getOrCreateInstance(elemento).hide();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (guardando) return;

    if (!form.nombre.trim() || !form.documento.trim()) {
      setError("El nombre y el documento son obligatorios.");
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const res = form.id
        ? await editarCliente(form)
        : await guardarCliente(form);

      console.log("Respuesta del servidor:", res);
      console.log("ID del formulario:", form.id);

      if (!res || (res.status !== "success" && res.success !== true)) {
        setError(res?.message || "No fue posible guardar el cliente.");
        return;
      }

      cerrarModal();
      await onClienteGuardado();

      setForm({ ...formularioInicial });
      setError(null);

    } catch (err) {
      console.error("Error al guardar el cliente:", err);
      setError("Ocurrió un error al guardar o actualizar el listado.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="modal fade"
      id="clienteModal"
      tabIndex="-1"
      aria-labelledby="clienteModalTitulo"
      aria-hidden="true"
    >
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <form onSubmit={handleSubmit}>
            <div className="modal-header">
              <h5 className="modal-title" id="clienteModalTitulo">
                {form.id ? "Editar cliente" : "Registrar nuevo cliente"}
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
              <p className="text-muted small mb-4">
                Complete la información del cliente. Los campos con * son obligatorios.
              </p>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="clienteNombre" className="form-label">
                  Nombre completo *
                </label>
                <input
                  id="clienteNombre"
                  type="text"
                  className="form-control"
                  name="nombre"
                  placeholder="Ingrese el nombre completo"
                  value={form.nombre}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="clienteDocumento" className="form-label">
                  Documento *
                </label>
                <input
                  id="clienteDocumento"
                  type="text"
                  className="form-control"
                  name="documento"
                  placeholder="Ingrese el documento"
                  value={form.documento}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="clienteEmail" className="form-label">
                  Correo electrónico
                </label>
                <input
                  id="clienteEmail"
                  type="email"
                  className="form-control"
                  name="email"
                  placeholder="ejemplo@correo.com"
                  value={form.email}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="clienteTelefono" className="form-label">
                  Teléfono
                </label>
                <input
                  id="clienteTelefono"
                  type="text"
                  className="form-control"
                  name="telefono"
                  placeholder="Ingrese el teléfono"
                  value={form.telefono}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-2">
                <label htmlFor="clienteDireccion" className="form-label">
                  Dirección
                </label>
                <input
                  id="clienteDireccion"
                  type="text"
                  className="form-control"
                  name="direccion"
                  placeholder="Ingrese la dirección"
                  value={form.direccion}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={guardando}
                onClick={cerrarModal}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : form.id ? "Guardar cambios" : "Registrar cliente"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ClienteModal;
