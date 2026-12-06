import { useEffect, useState } from "react";
import { BASE_URL } from "../services/api";

// =============================================
// DIRECCIÓN DEL BACKEND
// =============================================

const API_HISTORIAL = `${BASE_URL}/ventas/historial.php`;
// =============================================
// FORMATO DE MONEDA
// =============================================

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

// =============================================
// FORMATO DE FECHA
// =============================================

const formatoFecha = (fecha) => {
  if (!fecha) return "No disponible";

  const fechaValida = new Date(fecha.replace(" ", "T"));

  if (Number.isNaN(fechaValida.getTime())) {
    return fecha;
  }

  return fechaValida.toLocaleString("es-CO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// =============================================
// COMPONENTE HISTORIAL DE VENTAS
// =============================================

function HistorialVentas() {
  const [ventas, setVentas] = useState([]);
  const [busqueda, setBusqueda] = useState("");

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [ventaSeleccionada, setVentaSeleccionada] = useState(null);
  const [productos, setProductos] = useState([]);

  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");

  // =============================================
  // 1. CONSULTAR TODAS LAS FACTURAS
  // =============================================

  const cargarHistorial = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch(API_HISTORIAL, {
        method: "GET",
        credentials: "include",
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.mensaje || "No fue posible consultar el historial."
        );
      }

      setVentas(datos.ventas || []);
    } catch (error) {
      console.error("Error al consultar historial:", error);

      setError(
        error.message || "No se pudo conectar con el servidor."
      );
    } finally {
      setCargando(false);
    }
  };

  // =============================================
  // 2. CARGAR HISTORIAL AL ABRIR EL MÓDULO
  // =============================================

  useEffect(() => {
    cargarHistorial();
  }, []);

  // =============================================
  // 3. CONSULTAR DETALLE DE UNA FACTURA
  // =============================================

  const consultarDetalle = async (idVenta) => {
    try {
      setCargandoDetalle(true);
      setErrorDetalle("");

      setVentaSeleccionada(null);
      setProductos([]);

      const respuesta = await fetch(
        `${API_HISTORIAL}?id_venta=${encodeURIComponent(idVenta)}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.mensaje || "No fue posible consultar la factura."
        );
      }

      setVentaSeleccionada(datos.venta);
      setProductos(datos.productos || []);
    } catch (error) {
      console.error("Error al consultar factura:", error);

      setErrorDetalle(
        error.message || "No se pudo consultar el detalle."
      );
    } finally {
      setCargandoDetalle(false);
    }
  };

  // =============================================
  // 4. FILTRAR FACTURAS
  // =============================================

  const ventasFiltradas = ventas.filter((venta) => {
    const texto = busqueda.toLowerCase().trim();

    return (
      String(venta.id_venta).includes(texto) ||
      String(venta.cliente || "").toLowerCase().includes(texto) ||
      String(venta.vendedor || "").toLowerCase().includes(texto) ||
      String(venta.medio_pago || "").toLowerCase().includes(texto)
    );
  });

  // =============================================
  // 5. CALCULAR TOTALES DEL HISTORIAL
  // =============================================

  const totalFacturado = ventas.reduce(
    (acumulado, venta) =>
      acumulado + Number(venta.total || 0),
    0
  );

  // CORREGIDO: nombre de variable
  const totalUnidades = ventas.reduce(
    (acumulado, venta) =>
      acumulado + Number(venta.unidades || 0),
    0
  );

  // =============================================
  // 6. CERRAR DETALLE
  // =============================================

  const cerrarDetalle = () => {
    setVentaSeleccionada(null);
    setProductos([]);
    setErrorDetalle("");
  };

  // =============================================
  // 7. IMPRIMIR FACTURA
  // =============================================

  const imprimirFactura = () => {
    if (!ventaSeleccionada) return;

    window.print();
  };

  // =============================================
  // 8. INTERFAZ
  // =============================================

  return (
    <div className="historial-page">

      {/* ESTILOS DE IMPRESIÓN */}

      <style>{`
        @page {
          size: A4 portrait;
          margin: 12mm;
        }

        @media print {

          html,
          body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
          }

          body * {
            visibility: hidden !important;
          }

          #comprobante-farmacare,
          #comprobante-farmacare * {
            visibility: visible !important;
          }

          #comprobante-farmacare {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 10px !important;
            overflow: visible !important;
            background: white !important;
            color: black !important;
            box-sizing: border-box !important;
            font-size: 11px !important;
          }

          #comprobante-farmacare .row {
            display: flex !important;
            flex-wrap: wrap !important;
          }

          #comprobante-farmacare .col-md-6 {
            width: 50% !important;
          }

          #comprobante-farmacare .col-md-5 {
            width: 41.666667% !important;
            margin-left: auto !important;
          }

          #comprobante-farmacare table {
            width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }

          #comprobante-farmacare th,
          #comprobante-farmacare td {
            padding: 6px 4px !important;
            border: 1px solid #cccccc !important;
            white-space: normal !important;
            overflow-wrap: anywhere !important;
            color: black !important;
            text-align: left !important;
          }

          #comprobante-farmacare h1,
          #comprobante-farmacare h2,
          #comprobante-farmacare h3,
          #comprobante-farmacare h4,
          #comprobante-farmacare h5,
          #comprobante-farmacare p,
          #comprobante-farmacare span,
          #comprobante-farmacare strong,
          #comprobante-farmacare small {
            color: black !important;
          }

          #comprobante-farmacare tr {
            page-break-inside: avoid !important;
          }

          #comprobante-farmacare .text-end {
            text-align: right !important;
          }

          .no-imprimir {
            display: none !important;
          }

          button,
          .btn,
          .sidebar,
          .navbar,
          .modal-backdrop {
            display: none !important;
          }
        }
      `}</style>

      {/* ENCABEZADO */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-imprimir">
        <div>
          <p className="text-primary fw-semibold mb-1">
            GESTIÓN DE VENTAS
          </p>

          <h2 className="mb-1">
            Historial de Ventas
          </h2>

          <p className="text-secondary mb-0">
            Consulta las facturas y transacciones registradas en FARMACARE.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={cargarHistorial}
          disabled={cargando}
        >
          {cargando ? "Actualizando..." : "↻ Actualizar historial"}
        </button>
      </div>

      {/* TARJETAS RESUMEN */}

      <div className="row g-3 mb-4 no-imprimir">
        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">
                Facturas registradas
              </p>

              <h3 className="fw-bold mb-0">
                {ventas.length}
              </h3>

              <small className="text-secondary">
                Total de transacciones
              </small>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">
                Total facturado
              </p>

              <h3 className="fw-bold text-success mb-0">
                {formatoMoneda(totalFacturado)}
              </h3>

              <small className="text-secondary">
                Incluye IVA
              </small>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-secondary mb-2">
                Unidades vendidas
              </p>

              <h3 className="fw-bold mb-0">
                {totalUnidades}
              </h3>

              <small className="text-secondary">
                Total de unidades registradas
              </small>
            </div>
          </div>
        </div>
      </div>

      {/* MENSAJE DE ERROR */}

      {error && (
        <div className="alert alert-danger no-imprimir">
          <strong>Error:</strong> {error}

          <button
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={cargarHistorial}
          >
            Reintentar
          </button>
        </div>
      )}

      {/* BUSCADOR */}

      <div className="card shadow-sm mb-4 no-imprimir">
        <div className="card-body">
          <label className="form-label fw-semibold">
            Buscar factura
          </label>

          <div className="input-group">
            <span className="input-group-text">
              🔎
            </span>

            <input
              type="text"
              className="form-control"
              placeholder="Buscar por número de factura, cliente o vendedor..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            {busqueda && (
              <button
                className="btn btn-outline-secondary"
                onClick={() => setBusqueda("")}
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TABLA DE FACTURAS */}

      <div className="card shadow-sm mb-4 no-imprimir">
        <div className="card-header bg-white py-3">
          <h5 className="mb-0">
            Facturas registradas
          </h5>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>N.º factura</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Vendedor</th>
                <th>Unidades</th>
                <th>Medio de pago</th>
                <th>Total</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="8" className="text-center py-4">
                    <div className="spinner-border text-primary" />
                    <p className="mt-2 mb-0">
                      Consultando facturas...
                    </p>
                  </td>
                </tr>
              ) : ventasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-4">
                    {ventas.length === 0
                      ? "Todavía no hay ventas registradas."
                      : "No se encontraron facturas con esa búsqueda."}
                  </td>
                </tr>
              ) : (
                ventasFiltradas.map((venta) => (
                  <tr key={venta.id_venta}>
                    <td>
                      <strong>
                        #{venta.id_venta}
                      </strong>
                    </td>

                    <td>
                      {formatoFecha(venta.fecha)}
                    </td>

                    <td>
                      {venta.cliente || "No disponible"}
                    </td>

                    <td>
                      {venta.vendedor || "No disponible"}
                    </td>

                    <td>
                      {Number(venta.unidades) || 0}
                    </td>

                    <td>
                      <span className="badge bg-light text-dark border">
                        {venta.medio_pago}
                      </span>
                    </td>

                    <td className="fw-semibold">
                      {formatoMoneda(venta.total)}
                    </td>

                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() =>
                          consultarDetalle(venta.id_venta)
                        }
                      >
                        Ver factura
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!cargando && ventasFiltradas.length > 0 && (
          <div className="card-footer bg-white text-secondary">
            Mostrando {ventasFiltradas.length} de {ventas.length} facturas.
          </div>
        )}
      </div>

      {/* CARGANDO DETALLE */}

      {cargandoDetalle && (
        <div className="alert alert-info no-imprimir">
          Consultando información de la factura...
        </div>
      )}

      {/* ERROR DETALLE */}

      {errorDetalle && (
        <div className="alert alert-danger no-imprimir">
          {errorDetalle}
        </div>
      )}

      {/* DETALLE Y COMPROBANTE */}

      {ventaSeleccionada && (
        <div className="card shadow-sm mb-4">

          {/* BOTONES */}

          <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2 no-imprimir">
            <h5 className="mb-0">
              Detalle de factura #{ventaSeleccionada.id_venta}
            </h5>

            <div className="d-flex gap-2">
              <button
                className="btn btn-success"
                onClick={imprimirFactura}
              >
                🖨️ Imprimir factura
              </button>

              <button
                className="btn btn-outline-secondary"
                onClick={cerrarDetalle}
              >
                Cerrar
              </button>
            </div>
          </div>

          {/* COMPROBANTE IMPRIMIBLE */}

          <div
            className="card-body p-4"
            id="comprobante-farmacare"
          >

            {/* ENCABEZADO DE FACTURA */}

            <div className="text-center mb-4">
              <h2 className="fw-bold">
                FARMACARE
              </h2>

              <p className="mb-1">
                Sistema de gestión farmacéutica
              </p>

              <h4 className="mt-3">
                COMPROBANTE DE VENTA
              </h4>

              <h5>
                Factura N.º {ventaSeleccionada.id_venta}
              </h5>
            </div>

            <hr />

            {/* INFORMACIÓN DE LA VENTA */}

            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <p className="mb-1">
                  <strong>Fecha:</strong>
                </p>

                <p>
                  {formatoFecha(ventaSeleccionada.fecha)}
                </p>

                <p className="mb-1">
                  <strong>Cliente:</strong>
                </p>

                <p>
                  {ventaSeleccionada.cliente}
                </p>
              </div>

              <div className="col-md-6">
                <p className="mb-1">
                  <strong>Documento:</strong>
                </p>

                <p>
                  {ventaSeleccionada.documento_cliente || "No disponible"}
                </p>

                <p className="mb-1">
                  <strong>Vendedor:</strong>
                </p>

                <p>
                  {ventaSeleccionada.vendedor}
                </p>

                <p className="mb-1">
                  <strong>Medio de pago:</strong>
                </p>

                <p>
                  {ventaSeleccionada.medio_pago}
                </p>
              </div>
            </div>

            {/* PRODUCTOS VENDIDOS */}

            <h5 className="mb-3">
              Productos vendidos
            </h5>

            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Marca</th>
                    <th>Cantidad</th>
                    <th>Precio unitario</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {productos.map((producto) => (
                    <tr key={producto.id_productos}>
                      <td>
                        {producto.codigo_producto}
                      </td>

                      <td>
                        {producto.nombre}

                        {producto.peso && (
                          <small className="d-block text-secondary">
                            {producto.peso}
                          </small>
                        )}
                      </td>

                      <td>
                        {producto.marca}
                      </td>

                      <td>
                        {producto.cantidad}
                      </td>

                      <td>
                        {formatoMoneda(producto.precio_unitario)}
                      </td>

                      <td>
                        {formatoMoneda(producto.subtotal_item)}
                      </td>
                    </tr>
                  ))}

                  {productos.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center">
                        No hay productos registrados en esta factura.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* TOTALES */}

            <div className="row justify-content-end mt-4">
              <div className="col-md-5">
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal:</span>

                  <strong>
                    {formatoMoneda(ventaSeleccionada.subtotal)}
                  </strong>
                </div>

                <div className="d-flex justify-content-between mb-2">
                  <span>IVA (19 %):</span>

                  <strong>
                    {formatoMoneda(ventaSeleccionada.impuesto)}
                  </strong>
                </div>

                <hr />

                <div className="d-flex justify-content-between fs-5">
                  <strong>TOTAL:</strong>

                  <strong className="text-success">
                    {formatoMoneda(ventaSeleccionada.total)}
                  </strong>
                </div>
              </div>
            </div>

            {/* PIE DE FACTURA */}

            <hr className="mt-4" />

            <div className="text-center mt-4">
              <p className="fw-semibold mb-1">
                ¡Gracias por su compra!
              </p>

              <small>
                FARMACARE - Gestión farmacéutica
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HistorialVentas;