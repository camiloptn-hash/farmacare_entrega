
import { useEffect, useMemo, useState } from "react";
import { BASE_URL } from "../services/api";

const API_BASE = BASE_URL;

const API_PEDIDOS = `${API_BASE}/compras`;
const API_PROVEEDORES = `${API_BASE}/proveedores/listar.php`;
const API_PRODUCTOS = `${API_BASE}/productos/listar.php`;

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const formatoFecha = (fecha) => {
  if (!fecha) return "—";

  return new Date(`${String(fecha).slice(0, 10)}T00:00:00`).toLocaleDateString(
    "es-CO"
  );
};

function Pedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [productos, setProductos] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [cargandoFormulario, setCargandoFormulario] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
  const [detalleProductos, setDetalleProductos] = useState([]);

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("success");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("TODOS");

  const [proveedorId, setProveedorId] = useState("");
  const [metodoPago, setMetodoPago] = useState("Efectivo");

  const [productoId, setProductoId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [precioCosto, setPrecioCosto] = useState("");
  const [fechaCaducidad, setFechaCaducidad] = useState("");

  const [productosPedido, setProductosPedido] = useState([]);

  // =============================================
  // CARGAR PEDIDOS
  // =============================================

  const cargarPedidos = async () => {
    try {
      const respuesta = await fetch(`${API_PEDIDOS}/listar.php`, {
        method: "GET",
        credentials: "include",
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible consultar los pedidos."
        );
      }

      setPedidos(datos.compras || []);
    } catch (error) {
      console.error("Error al consultar pedidos:", error);
      setMensaje(error.message || "Error al cargar los pedidos.");
      setTipoMensaje("danger");
    } finally {
      setCargando(false);
    }
  };

  // =============================================
  // CARGAR PROVEEDORES Y PRODUCTOS
  // =============================================

  const cargarDatosFormulario = async () => {
    try {
      setCargandoFormulario(true);

      const [respuestaProveedores, respuestaProductos] = await Promise.all([
        // Este endpoint no tiene habilitado el envío de credenciales CORS.
        fetch(API_PROVEEDORES),

        fetch(API_PRODUCTOS, {
          method: "GET",
          credentials: "include",
        }),
      ]);

      const datosProveedores = await respuestaProveedores.json();
      const datosProductos = await respuestaProductos.json();

      if (!respuestaProveedores.ok || !datosProveedores.success) {
        throw new Error("No fue posible consultar los proveedores.");
      }

      if (!respuestaProductos.ok || !datosProductos.success) {
        throw new Error(
          datosProductos.mensaje || "No fue posible consultar los productos."
        );
      }

      setProveedores(datosProveedores.proveedores || []);
      setProductos(datosProductos.productos || []);
    } catch (error) {
      console.error("Error al cargar los datos del formulario:", error);
      setMensaje(error.message || "No fue posible cargar los datos.");
      setTipoMensaje("danger");
    } finally {
      setCargandoFormulario(false);
    }
  };

  useEffect(() => {
    cargarPedidos();
    cargarDatosFormulario();
  }, []);

  // =============================================
  // CÁLCULO DEL TOTAL DEL PEDIDO
  // =============================================

  const totalPedido = useMemo(
    () =>
      productosPedido.reduce(
        (total, producto) =>
          total +
          Number(producto.cantidad) * Number(producto.precio_costo),
        0
      ),
    [productosPedido]
  );

  // =============================================
  // FILTRAR PEDIDOS
  // =============================================

  const pedidosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return pedidos.filter((pedido) => {
      const coincideBusqueda =
        !texto ||
        String(pedido.id_compra).includes(texto) ||
        String(pedido.proveedor_nombre || "").toLowerCase().includes(texto) ||
        String(pedido.usuario_nombre || "").toLowerCase().includes(texto);

      const coincideEstado =
        filtroEstado === "TODOS" ||
        String(pedido.estado).toUpperCase() === filtroEstado;

      return coincideBusqueda && coincideEstado;
    });
  }, [pedidos, busqueda, filtroEstado]);

  // =============================================
  // LIMPIAR FORMULARIO
  // =============================================

  const limpiarFormulario = () => {
    setProveedorId("");
    setMetodoPago("Efectivo");
    setProductoId("");
    setCantidad("1");
    setPrecioCosto("");
    setFechaCaducidad("");
    setProductosPedido([]);
  };

  const abrirFormulario = () => {
    setMensaje("");
    limpiarFormulario();
    setMostrarFormulario(true);
    setPedidoSeleccionado(null);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    limpiarFormulario();
  };

  // =============================================
  // SELECCIONAR PRODUCTO
  // =============================================

  const seleccionarProducto = (id) => {
    setProductoId(id);

    const producto = productos.find(
      (item) => String(item.id_productos) === String(id)
    );

    setPrecioCosto(producto ? String(producto.precio_costo ?? "") : "");
  };

  // =============================================
  // AGREGAR PRODUCTO AL PEDIDO
  // =============================================

  const agregarProducto = () => {
    const producto = productos.find(
      (item) => String(item.id_productos) === String(productoId)
    );

    const cantidadNumero = Number(cantidad);
    const precioNumero = Number(precioCosto);

    if (!producto) {
      setMensaje("Selecciona un producto.");
      setTipoMensaje("warning");
      return;
    }

    if (!Number.isInteger(cantidadNumero) || cantidadNumero <= 0) {
      setMensaje("La cantidad debe ser un número entero mayor que cero.");
      setTipoMensaje("warning");
      return;
    }

    if (
      precioCosto === "" ||
      !Number.isFinite(precioNumero) ||
      precioNumero < 0 ||
      precioNumero > 999999.99
    ) {
      setMensaje("Ingresa un precio de costo válido.");
      setTipoMensaje("warning");
      return;
    }

    if (!fechaCaducidad) {
      setMensaje("Selecciona la fecha de vencimiento del producto.");
      setTipoMensaje("warning");
      return;
    }

    const fechaSeleccionada = new Date(`${fechaCaducidad}T00:00:00`);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (fechaSeleccionada <= hoy) {
      setMensaje("La fecha de vencimiento debe ser posterior a hoy.");
      setTipoMensaje("warning");
      return;
    }

    const yaExiste = productosPedido.some(
      (item) =>
        String(item.productos_id_productos) === String(productoId)
    );

    if (yaExiste) {
      setMensaje("Este producto ya está agregado al pedido.");
      setTipoMensaje("warning");
      return;
    }

    setProductosPedido((actuales) => [
      ...actuales,
      {
        productos_id_productos: Number(producto.id_productos),
        codigo_producto: producto.codigo_producto,
        nombre: producto.nombre,
        marca: producto.marca,
        peso: producto.peso,
        cantidad: cantidadNumero,
        precio_costo: precioNumero,
        fecha_caducidad: fechaCaducidad,
      },
    ]);

    setProductoId("");
    setCantidad("1");
    setPrecioCosto("");
    setFechaCaducidad("");
    setMensaje("");
  };

  // =============================================
  // ELIMINAR PRODUCTO DEL PEDIDO
  // =============================================

  const eliminarProducto = (idProducto) => {
    setProductosPedido((actuales) =>
      actuales.filter(
        (item) =>
          String(item.productos_id_productos) !== String(idProducto)
      )
    );
  };

  // =============================================
  // REGISTRAR PEDIDO
  // =============================================

  const registrarPedido = async (e) => {
    e.preventDefault();

    if (!proveedorId) {
      setMensaje("Selecciona un proveedor.");
      setTipoMensaje("warning");
      return;
    }

    if (productosPedido.length === 0) {
      setMensaje("Agrega al menos un producto al pedido.");
      setTipoMensaje("warning");
      return;
    }

    const confirmar = window.confirm(
      `¿Deseas registrar este pedido por ${formatoMoneda(totalPedido)}?`
    );

    if (!confirmar) return;

    const datosPedido = {
      proveedores_id_proveedor: Number(proveedorId),
      metodo_pago: metodoPago,
      productos: productosPedido.map((producto) => ({
        productos_id_productos: producto.productos_id_productos,
        cantidad: producto.cantidad,
        precio_costo: producto.precio_costo,
        fecha_caducidad: producto.fecha_caducidad,
      })),
    };

    try {
      setGuardando(true);
      setMensaje("");

      const respuesta = await fetch(`${API_PEDIDOS}/registrar.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datosPedido),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible registrar el pedido."
        );
      }

      setMensaje(
        `Pedido #${datos.id_compra} registrado correctamente. Estado: ${datos.estado}.`
      );
      setTipoMensaje("success");

      cerrarFormulario();
      await cargarPedidos();
    } catch (error) {
      console.error("Error al registrar el pedido:", error);
      setMensaje(error.message || "Error al registrar el pedido.");
      setTipoMensaje("danger");
    } finally {
      setGuardando(false);
    }
  };

  // =============================================
  // CONSULTAR DETALLE
  // =============================================

  const consultarDetalle = async (idCompra) => {
    try {
      setMensaje("");

      const respuesta = await fetch(
        `${API_PEDIDOS}/detalle.php?id_compra=${idCompra}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible consultar el detalle."
        );
      }

      setPedidoSeleccionado(datos.compra);
      setDetalleProductos(datos.productos || []);
      setMostrarFormulario(false);
    } catch (error) {
      console.error("Error al consultar detalle:", error);
      setMensaje(error.message || "Error al consultar el detalle.");
      setTipoMensaje("danger");
    }
  };

  // =============================================
  // RECIBIR PEDIDO
  // =============================================

  const recibirPedido = async (idCompra) => {
    const confirmar = window.confirm(
      `¿Confirmas la recepción del pedido #${idCompra}? Esta acción actualizará las existencias del inventario.`
    );

    if (!confirmar) return;

    try {
      setMensaje("");

      const respuesta = await fetch(`${API_PEDIDOS}/recibir.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_compra: Number(idCompra),
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible recibir el pedido."
        );
      }

      setMensaje(datos.message || "Pedido recibido correctamente.");
      setTipoMensaje("success");

      setPedidoSeleccionado(null);
      setDetalleProductos([]);

      await cargarPedidos();
    } catch (error) {
      console.error("Error al recibir pedido:", error);
      setMensaje(error.message || "Error al recibir el pedido.");
      setTipoMensaje("danger");
    }
  };

  // =============================================
  // CANCELAR PEDIDO
  // =============================================

  const cancelarPedido = async (idCompra) => {
    const confirmar = window.confirm(
      `¿Estás seguro de cancelar el pedido #${idCompra}? Esta acción no modificará el inventario.`
    );

    if (!confirmar) return;

    try {
      setMensaje("");

      const respuesta = await fetch(`${API_PEDIDOS}/cancelar.php`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_compra: Number(idCompra),
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible cancelar el pedido."
        );
      }

      setMensaje(datos.message || "Pedido cancelado correctamente.");
      setTipoMensaje("success");

      setPedidoSeleccionado(null);
      setDetalleProductos([]);

      await cargarPedidos();
    } catch (error) {
      console.error("Error al cancelar pedido:", error);
      setMensaje(error.message || "Error al cancelar el pedido.");
      setTipoMensaje("danger");
    }
  };

  // =============================================
  // ETIQUETA DE ESTADO
  // =============================================

  const claseEstado = (estado) => {
    switch (String(estado).toUpperCase()) {
      case "PENDIENTE":
        return "bg-warning text-dark";
      case "RECIBIDO":
        return "bg-success";
      case "CANCELADO":
        return "bg-danger";
      default:
        return "bg-secondary";
    }
  };

  // =============================================
  // INTERFAZ
  // =============================================

  return (
    <div className="container-fluid py-3">

      {/* ENCABEZADO */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="text-primary fw-semibold mb-1">
            ADMINISTRACIÓN DE COMPRAS
          </p>
          <h2 className="mb-1">Gestión de Pedidos</h2>
          <p className="text-secondary mb-0">
            Registra, consulta y administra los pedidos a proveedores.
          </p>
        </div>

        {!pedidoSeleccionado && !mostrarFormulario && (
          <button
            className="btn btn-primary"
            onClick={abrirFormulario}
          >
            + Registrar pedido
          </button>
        )}
      </div>

      {/* MENSAJES */}

      {mensaje && (
        <div
          className={`alert alert-${tipoMensaje} alert-dismissible`}
          role="alert"
        >
          {mensaje}

          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={() => setMensaje("")}
          />
        </div>
      )}

      {/* =====================================
          FORMULARIO DE REGISTRO
      ===================================== */}

      {mostrarFormulario && (
        <section className="card pedidos-panel pedidos-formulario mb-4">
          <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <div>
              <h5 className="mb-0">Registrar nuevo pedido</h5>
              <small className="text-secondary">
                Completa los datos del proveedor y los productos.
              </small>
            </div>

            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={cerrarFormulario}
              type="button"
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={registrarPedido}>
            <div className="card-body">

              {cargandoFormulario ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" />
                  <p className="mt-2 mb-0">
                    Cargando proveedores y productos...
                  </p>
                </div>
              ) : (
                <>
                  <div className="row g-3 mb-4">

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Proveedor *
                      </label>

                      <select
                        className="form-select"
                        value={proveedorId}
                        onChange={(e) => setProveedorId(e.target.value)}
                        required
                      >
                        <option value="">Seleccionar proveedor</option>

                        {proveedores.map((proveedor) => (
                          <option
                            key={proveedor.id_proveedor}
                            value={proveedor.id_proveedor}
                          >
                            {proveedor.nombre}
                          </option>
                        ))}
                      </select>

                      {proveedores.length === 0 && (
                        <small className="text-danger">
                          No hay proveedores disponibles.
                        </small>
                      )}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Método de pago *
                      </label>

                      <select
                        className="form-select"
                        value={metodoPago}
                        onChange={(e) => setMetodoPago(e.target.value)}
                        required
                      >
                        <option value="Efectivo">Efectivo</option>
                        <option value="Tarjeta">Tarjeta</option>
                        <option value="Transferencia">Transferencia</option>
                      </select>
                    </div>

                  </div>

                  <hr />

                  <h6 className="fw-bold mb-3">
                    Agregar productos al pedido
                  </h6>

                  <div className="row g-3 align-items-end">

                    <div className="col-lg-4 col-md-6">
                      <label className="form-label">
                        Producto *
                      </label>

                      <select
                        className="form-select"
                        value={productoId}
                        onChange={(e) => seleccionarProducto(e.target.value)}
                      >
                        <option value="">Seleccionar medicamento</option>

                        {productos.map((producto) => (
                          <option
                            key={producto.id_productos}
                            value={producto.id_productos}
                          >
                            {producto.codigo_producto} - {producto.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-lg-2 col-md-3">
                      <label className="form-label">
                        Cantidad *
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        min="1"
                        step="1"
                        value={cantidad}
                        onChange={(e) => setCantidad(e.target.value)}
                      />
                    </div>

                    <div className="col-lg-2 col-md-3">
                      <label className="form-label">
                        Costo unitario *
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        min="0"
                        max="999999.99"
                        step="0.01"
                        value={precioCosto}
                        onChange={(e) => setPrecioCosto(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>

                    <div className="col-lg-2 col-md-6">
                      <label className="form-label">
                        Vencimiento *
                      </label>

                      <input
                        type="date"
                        className="form-control"
                        value={fechaCaducidad}
                        onChange={(e) => setFechaCaducidad(e.target.value)}
                        min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                          .toISOString()
                          .slice(0, 10)}
                      />
                    </div>

                    <div className="col-lg-2 col-md-6">
                      <button
                        type="button"
                        className="btn btn-success w-100"
                        onClick={agregarProducto}
                        disabled={productos.length === 0}
                      >
                        + Agregar
                      </button>
                    </div>

                  </div>

                  {productoId && (
                    <div className="mt-2 text-secondary small">
                      {(() => {
                        const producto = productos.find(
                          (item) =>
                            String(item.id_productos) === String(productoId)
                        );

                        return producto
                          ? `Marca: ${producto.marca || "—"} | Presentación: ${producto.peso || "—"}`
                          : "";
                      })()}
                    </div>
                  )}

                  <hr className="my-4" />

                  <h6 className="fw-bold mb-3">
                    Productos agregados
                  </h6>

                  <div className="table-responsive">
                    <table className="table table-bordered table-hover align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Código</th>
                          <th>Producto</th>
                          <th>Marca</th>
                          <th>Cantidad</th>
                          <th>Costo unitario</th>
                          <th>Subtotal</th>
                          <th>Vencimiento</th>
                          <th>Acción</th>
                        </tr>
                      </thead>

                      <tbody>
                        {productosPedido.length === 0 ? (
                          <tr>
                            <td
                              colSpan="8"
                              className="text-center text-secondary py-4"
                            >
                              Todavía no has agregado productos.
                            </td>
                          </tr>
                        ) : (
                          productosPedido.map((producto) => (
                            <tr key={producto.productos_id_productos}>
                              <td>{producto.codigo_producto}</td>
                              <td>{producto.nombre}</td>
                              <td>{producto.marca || "—"}</td>
                              <td>{producto.cantidad}</td>
                              <td>{formatoMoneda(producto.precio_costo)}</td>
                              <td>
                                {formatoMoneda(
                                  producto.cantidad * producto.precio_costo
                                )}
                              </td>
                              <td>{formatoFecha(producto.fecha_caducidad)}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() =>
                                    eliminarProducto(
                                      producto.productos_id_productos
                                    )
                                  }
                                >
                                  Eliminar
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="d-flex justify-content-end mt-3">
                    <div className="text-end">
                      <span className="text-secondary">
                        Total del pedido
                      </span>
                      <h3 className="text-primary fw-bold">
                        {formatoMoneda(totalPedido)}
                      </h3>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="card-footer bg-white d-flex justify-content-end gap-2 py-3">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={cerrarFormulario}
                disabled={guardando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  guardando ||
                  cargandoFormulario ||
                  productosPedido.length === 0 ||
                  proveedores.length === 0
                }
              >
                {guardando ? "Registrando..." : "Registrar pedido"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* =====================================
          DETALLE DEL PEDIDO
      ===================================== */}

      {pedidoSeleccionado && (
        <section className="card pedidos-panel pedidos-detalle mb-4">

          <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
            <div>
              <h5 className="mb-1">
                Detalle del pedido #{pedidoSeleccionado.id_compra}
              </h5>

              <span
                className={`badge ${claseEstado(pedidoSeleccionado.estado)}`}
              >
                {pedidoSeleccionado.estado}
              </span>
            </div>

            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => {
                setPedidoSeleccionado(null);
                setDetalleProductos([]);
              }}
            >
              ← Volver al listado
            </button>
          </div>

          <div className="card-body">

            <div className="row g-3 mb-4">

              <div className="col-md-4">
                <small className="text-secondary">Fecha del pedido</small>
                <p className="fw-semibold mb-0">
                  {formatoFecha(pedidoSeleccionado.fecha_compra)}
                </p>
              </div>

              <div className="col-md-4">
                <small className="text-secondary">Proveedor</small>
                <p className="fw-semibold mb-0">
                  {pedidoSeleccionado.proveedor}
                </p>
              </div>

              <div className="col-md-4">
                <small className="text-secondary">Teléfono</small>
                <p className="fw-semibold mb-0">
                  {pedidoSeleccionado.telefono_proveedor || "—"}
                </p>
              </div>

              <div className="col-md-4">
                <small className="text-secondary">Correo del proveedor</small>
                <p className="fw-semibold mb-0">
                  {pedidoSeleccionado.email_proveedor || "—"}
                </p>
              </div>

              <div className="col-md-4">
                <small className="text-secondary">Registrado por</small>
                <p className="fw-semibold mb-0">
                  {pedidoSeleccionado.usuario}
                </p>
              </div>

              <div className="col-md-4">
                <small className="text-secondary">Método de pago</small>
                <p className="fw-semibold mb-0">
                  {pedidoSeleccionado.metodo_pago}
                </p>
              </div>

            </div>

            <h6 className="fw-bold mb-3">Productos del pedido</h6>

            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Marca</th>
                    <th>Presentación</th>
                    <th>Cantidad</th>
                    <th>Costo unitario</th>
                    <th>Subtotal</th>
                    <th>Vencimiento</th>
                  </tr>
                </thead>

                <tbody>
                  {detalleProductos.map((producto) => (
                    <tr key={producto.id_detalle_compra}>
                      <td>{producto.codigo_producto}</td>
                      <td>{producto.producto}</td>
                      <td>{producto.marca || "—"}</td>
                      <td>{producto.peso || "—"}</td>
                      <td>{producto.cantidad}</td>
                      <td>{formatoMoneda(producto.precio_costo)}</td>
                      <td>{formatoMoneda(producto.subtotal)}</td>
                      <td>{formatoFecha(producto.fecha_caducidad)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex justify-content-end">
              <div className="text-end">
                <span className="text-secondary">Total del pedido</span>
                <h3 className="text-primary fw-bold">
                  {formatoMoneda(pedidoSeleccionado.total_compra)}
                </h3>
              </div>
            </div>

            {String(pedidoSeleccionado.estado).toUpperCase() ===
              "PENDIENTE" && (
              <div className="d-flex flex-wrap justify-content-end gap-2 mt-3">
                <button
                  className="btn btn-outline-danger"
                  onClick={() => cancelarPedido(pedidoSeleccionado.id_compra)}
                >
                  Cancelar pedido
                </button>

                <button
                  className="btn btn-success"
                  onClick={() => recibirPedido(pedidoSeleccionado.id_compra)}
                >
                  Confirmar recepción
                </button>
              </div>
            )}

          </div>
        </section>
      )}

      {/* =====================================
          LISTADO DE PEDIDOS
      ===================================== */}

      {!mostrarFormulario && !pedidoSeleccionado && (
        <section className="card pedidos-panel pedidos-listado">

          <div className="card-header bg-white py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h5 className="mb-1">Pedidos registrados</h5>
                <small className="text-secondary">
                  Consulta y administra las compras realizadas.
                </small>
              </div>

              <button
                className="btn btn-outline-primary btn-sm"
                onClick={() => {
                  setCargando(true);
                  cargarPedidos();
                }}
              >
                ↻ Actualizar
              </button>
            </div>
          </div>

          <div className="card-body border-bottom">
            <div className="row g-3">

              <div className="col-md-7">
                <label className="form-label">
                  Buscar pedido
                </label>

                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por número, proveedor o usuario..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>

              <div className="col-md-5">
                <label className="form-label">
                  Filtrar por estado
                </label>

                <select
                  className="form-select"
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                >
                  <option value="TODOS">Todos los estados</option>
                  <option value="PENDIENTE">Pendientes</option>
                  <option value="RECIBIDO">Recibidos</option>
                  <option value="CANCELADO">Cancelados</option>
                </select>
              </div>

            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">

              <thead className="table-light">
                <tr>
                  <th>N.º pedido</th>
                  <th>Fecha</th>
                  <th>Proveedor</th>
                  <th>Productos</th>
                  <th>Unidades</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5">
                      <div className="spinner-border text-primary" />
                      <p className="text-secondary mt-2 mb-0">
                        Consultando pedidos...
                      </p>
                    </td>
                  </tr>
                ) : pedidosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan="8"
                      className="text-center text-secondary py-5"
                    >
                      No se encontraron pedidos registrados.
                    </td>
                  </tr>
                ) : (
                  pedidosFiltrados.map((pedido) => (
                    <tr key={pedido.id_compra}>
                      <td className="fw-semibold">
                        #{pedido.id_compra}
                      </td>

                      <td>{formatoFecha(pedido.fecha_compra)}</td>

                      <td>{pedido.proveedor_nombre}</td>

                      <td>{pedido.productos_distintos}</td>

                      <td>{pedido.unidades}</td>

                      <td className="fw-semibold">
                        {formatoMoneda(pedido.total_compra)}
                      </td>

                      <td>
                        <span
                          className={`badge ${claseEstado(pedido.estado)}`}
                        >
                          {pedido.estado}
                        </span>
                      </td>

                      <td>
                        <div className="d-flex flex-wrap gap-1">

                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => consultarDetalle(pedido.id_compra)}
                          >
                            Ver detalle
                          </button>

                          {String(pedido.estado).toUpperCase() ===
                            "PENDIENTE" && (
                            <>
                              <button
                                className="btn btn-sm btn-outline-success"
                                onClick={() => recibirPedido(pedido.id_compra)}
                              >
                                Recibir
                              </button>

                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => cancelarPedido(pedido.id_compra)}
                              >
                                Cancelar
                              </button>
                            </>
                          )}

                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

            </table>
          </div>

          <div className="card-footer bg-white text-secondary small">
            Pedidos encontrados: {pedidosFiltrados.length}
          </div>

        </section>
      )}

    </div>
  );
}

export default Pedidos;
