
import { useEffect, useState } from "react";
import { Modal } from "bootstrap";
import { obtenerClientes, eliminarCliente } from "../services/api";
import ClienteModal from "./components/ClienteModal";

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);

  const cargarDatosClientes = async () => {
    setLoading(true);

    try {
      const data = await obtenerClientes();
      setClientes(data || []);
    } catch (error) {
      console.error("Error al cargar clientes:", error);
      setClientes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatosClientes();
  }, []);

  const abrirModal = (cliente = null) => {
    setClienteSeleccionado(cliente);

    const modal = document.getElementById("clienteModal");

    if (modal) {
      Modal.getOrCreateInstance(modal).show();
    }
  };

  const handleEliminar = async (id, nombre) => {
    const confirmar = window.confirm(
      `¿Estás seguro de que deseas eliminar a ${nombre}?`
    );

    if (!confirmar) return;

    const res = await eliminarCliente(id);

    if (res.success) {
      await cargarDatosClientes();
    } else {
      alert(res.message || "No se pudo eliminar el cliente");
    }
  };

  return (
    <div className="container py-4 clientes-contenedor">

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Gestión de Clientes</h2>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => abrirModal(null)}
        >
          + Nuevo Cliente
        </button>
      </div>

      <div className="card shadow-sm">

        <div className="card-header">
          <strong>Clientes registrados</strong>
        </div>

        <div className="clientes-tabla-scroll">

          <table className="table table-striped table-hover mb-0">

            <thead className="table-light">
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Documento</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Dirección</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    Cargando clientes...
                  </td>
                </tr>
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    No hay clientes registrados.
                  </td>
                </tr>
              ) : (
                clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td>{cliente.id}</td>
                    <td>{cliente.nombre_completo}</td>
                    <td>{cliente.documento}</td>
                    <td>{cliente.email === 0 ? "" : cliente.email}</td>
                    <td>{cliente.telefono}</td>
                    <td>{cliente.direccion}</td>

                    <td>
                      <div className="d-flex gap-2 clientes-acciones">

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => abrirModal(cliente)}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() =>
                            handleEliminar(
                              cliente.id,
                              cliente.nombre_completo
                            )
                          }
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

      <ClienteModal
        clienteSeleccionado={clienteSeleccionado}
        onClienteGuardado={async () => {
          await cargarDatosClientes();
          setClienteSeleccionado(null);
        }}
      />

    </div>
  );
}

export default Clientes;
