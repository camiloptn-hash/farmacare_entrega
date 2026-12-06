
import { useEffect, useState } from "react";
import { BASE_URL } from "../services/api";

const API_BASE = BASE_URL;

const API_PRODUCTOS = `${API_BASE}/ventas/listar_productos.php`;
const API_REGISTRAR = `${API_BASE}/ventas/registrar.php`;
const API_HISTORIAL = `${API_BASE}/ventas/historial.php`;

const IVA = 0.19;

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const formatoFecha = (fecha) => {
  if (!fecha) return "No disponible";

  const fechaValida = new Date(String(fecha).replace(" ", "T"));

  if (Number.isNaN(fechaValida.getTime())) {
    return fecha;
  }

  return fechaValida.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function Ventas() {
  const [productos, setProductos] = useState([]);
  const [carrito, setCarrito] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [medioPago, setMedioPago] = useState("Efectivo");
  const [cargando, setCargando] = useState(true);
  const [registrando, setRegistrando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ventaRegistrada, setVentaRegistrada] = useState(null);

  // Cargar productos disponibles
  const cargarProductos = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch(API_PRODUCTOS, {
        method: "GET",
        credentials: "include",
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible cargar los productos."
        );
      }

      setProductos(
        (datos.productos || []).map((producto) => ({
          ...producto,
          cantidad: Number(producto.stock ?? producto.cantidad ?? 0),
          precio_venta: Number(producto.precio_venta ?? 0),
        }))
      );
    } catch (err) {
      console.error("Error al cargar productos:", err);
      setError(err.message || "Error al cargar los productos.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  // Filtrar productos por nombre o código
  const productosFiltrados = productos.filter((producto) => {
    const texto = busqueda.toLowerCase().trim();

    return (
      String(producto.nombre || "").toLowerCase().includes(texto) ||
      String(producto.codigo_producto || "").toLowerCase().includes(texto)
    );
  });

  // Agregar producto al carrito
  const agregarProducto = (producto) => {
    setError("");
    setMensaje("");

    const existente = carrito.find(
      (item) =>
        Number(item.id_productos) === Number(producto.id_productos)
    );

    if (existente) {
      if (existente.cantidad_vender >= producto.cantidad) {
        setError("No hay suficientes existencias de este producto.");
        return;
      }

      setCarrito((actual) =>
        actual.map((item) =>
          Number(item.id_productos) === Number(producto.id_productos)
            ? { ...item, cantidad_vender: item.cantidad_vender + 1 }
            : item
        )
      );

      return;
    }

    if (producto.cantidad <= 0) {
      setError("Este producto no tiene existencias disponibles.");
      return;
    }

    setCarrito((actual) => [
      ...actual,
      {
        ...producto,
        cantidad_vender: 1,
      },
    ]);
  };

  // Cambiar cantidad de un producto del carrito
  const cambiarCantidad = (idProducto, nuevaCantidad) => {
    const cantidad = Number(nuevaCantidad);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      return;
    }

    setCarrito((actual) =>
      actual.map((item) => {
        if (Number(item.id_productos) !== Number(idProducto)) {
          return item;
        }

        if (cantidad > item.cantidad) {
          setError(
            `Solo hay ${item.cantidad} unidades disponibles de ${item.nombre}.`
          );
          return item;
        }

        setError("");

        return {
          ...item,
          cantidad_vender: cantidad,
        };
      })
    );
  };

  // Eliminar producto del carrito
  const eliminarProducto = (idProducto) => {
    setCarrito((actual) =>
      actual.filter(
        (item) => Number(item.id_productos) !== Number(idProducto)
      )
    );

    setError("");
  };

  // Calcular valores de la venta
  const subtotal = carrito.reduce(
    (total, item) =>
      total +
      Number(item.precio_venta) * Number(item.cantidad_vender),
    0
  );

  const impuesto = subtotal * IVA;
  const total = subtotal + impuesto;

  // Registrar venta
  const registrarVenta = async () => {
    setError("");
    setMensaje("");

    if (carrito.length === 0) {
      setError("Agrega al menos un producto para registrar la venta.");
      return;
    }

    for (const item of carrito) {
      if (item.cantidad_vender > item.cantidad) {
        setError(
          `No hay existencias suficientes de ${item.nombre}.`
        );
        return;
      }
    }

    try {
      setRegistrando(true);

      const respuesta = await fetch(API_REGISTRAR, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productos: carrito.map((item) => ({
            id_productos: Number(item.id_productos),
            cantidad: Number(item.cantidad_vender),
          })),
          medio_pago: medioPago,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(datos.message || "No se pudo registrar la venta.");
      }

      // Conservar los datos que devuelve el registro
      let ventaCompleta = {
        ...datos.venta,
      };

      // Consultar el detalle del historial para completar la factura
      if (datos.venta?.id_venta) {
        try {
          const respuestaDetalle = await fetch(
            `${API_HISTORIAL}?id_venta=${encodeURIComponent(
              datos.venta.id_venta
            )}`,
            {
              method: "GET",
              credentials: "include",
            }
          );

          const detalleDatos = await respuestaDetalle.json();

          if (
            respuestaDetalle.ok &&
            detalleDatos.success &&
            detalleDatos.venta
          ) {
            ventaCompleta = {
              ...ventaCompleta,
              ...detalleDatos.venta,
              productos: detalleDatos.productos || [],
            };
          }
        } catch (errorDetalle) {
          console.error(
            "No fue posible consultar el detalle de la factura:",
            errorDetalle
          );
        }
      }

      setVentaRegistrada(ventaCompleta);
      setMensaje(datos.message || "Venta registrada correctamente.");
      setCarrito([]);

      await cargarProductos();
    } catch (err) {
      console.error("Error al registrar la venta:", err);
      setError(err.message || "Ocurrió un error al registrar la venta.");
    } finally {
      setRegistrando(false);
    }
  };

  return (
    <div className="ventas-page">

      {/* Estilos exclusivos para imprimir la factura */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          body * {
            visibility: hidden !important;
          }

          #factura-imprimir,
          #factura-imprimir * {
            visibility: visible !important;
          }

          #factura-imprimir {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          #factura-imprimir .card {
            border: none !important;
            box-shadow: none !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10px !important;
          }

          #factura-imprimir table {
            width: 100% !important;
            border-collapse: collapse !important;
          }

          #factura-imprimir th,
          #factura-imprimir td {
            border: 1px solid #bfcbd5 !important;
            padding: 7px !important;
            font-size: 11px !important;
            color: #000 !important;
          }

          #factura-imprimir th {
            background: #eaf2fb !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          #factura-imprimir .factura-encabezado {
            border-bottom: 2px solid #17416f !important;
            padding-bottom: 12px !important;
          }

          .no-imprimir {
            display: none !important;
            visibility: hidden !important;
          }
        }
      `}</style>

      {/* Encabezado del módulo */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Gestión de Ventas</h2>
          <p className="text-muted">
            Registro y facturación de productos farmacéuticos.
          </p>
        </div>
      </div>

      {/* Mensajes */}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="alert alert-success" role="alert">
          {mensaje}
        </div>
      )}

      {/* Catálogo y carrito */}
      <div className="row g-4 no-imprimir">

        {/* Productos */}
        <div className="col-lg-7">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <h4 className="mb-3">Productos disponibles</h4>

              <input
                type="text"
                className="form-control mb-3"
                placeholder="Buscar por nombre o código del producto..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />

              {cargando ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" />
                  <p className="mt-2">Cargando productos...</p>
                </div>
              ) : productosFiltrados.length === 0 ? (
                <div className="alert alert-info">
                  No se encontraron productos disponibles.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Stock</th>
                        <th>Acción</th>
                      </tr>
                    </thead>

                    <tbody>
                      {productosFiltrados.map((producto) => (
                        <tr key={producto.id_productos}>
                          <td>{producto.codigo_producto}</td>

                          <td>
                            <strong>{producto.nombre}</strong>
                            <br />
                            <small className="text-muted">
                              {producto.marca || ""}
                            </small>
                          </td>

                          <td>
                            {formatoMoneda(producto.precio_venta)}
                          </td>

                          <td>
                            <span
                              className={`badge ${
                                producto.cantidad > 5
                                  ? "bg-success"
                                  : "bg-warning text-dark"
                              }`}
                            >
                              {producto.cantidad}
                            </span>
                          </td>

                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => agregarProducto(producto)}
                              disabled={producto.cantidad <= 0}
                            >
                              <i className="bi bi-plus-circle me-1"></i>
                              Agregar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Carrito de compra */}
        <div className="col-lg-5">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h4 className="mb-3">
                <i className="bi bi-cart3 me-2"></i>
                Carrito de venta
              </h4>

              {carrito.length === 0 ? (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-cart-x fs-1"></i>
                  <p className="mt-2">
                    No hay productos agregados.
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Subtotal</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
                      {carrito.map((item) => (
                        <tr key={item.id_productos}>
                          <td>
                            <strong>{item.nombre}</strong>
                            <br />
                            <small className="text-muted">
                              {formatoMoneda(item.precio_venta)}
                            </small>
                          </td>

                          <td style={{ minWidth: "75px" }}>
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              min="1"
                              max={item.cantidad}
                              value={item.cantidad_vender}
                              onChange={(e) =>
                                cambiarCantidad(
                                  item.id_productos,
                                  e.target.value
                                )
                              }
                            />
                          </td>

                          <td>
                            {formatoMoneda(
                              item.precio_venta * item.cantidad_vender
                            )}
                          </td>

                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() =>
                                eliminarProducto(item.id_productos)
                              }
                              title="Eliminar producto"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <hr />

              {/* Totales */}
              <div className="d-flex justify-content-between mb-2">
                <span>Subtotal:</span>
                <strong>{formatoMoneda(subtotal)}</strong>
              </div>

              <div className="d-flex justify-content-between mb-2">
                <span>IVA (19 %):</span>
                <strong>{formatoMoneda(impuesto)}</strong>
              </div>

              <div className="d-flex justify-content-between fs-5 mb-3">
                <strong>Total:</strong>
                <strong className="text-success">
                  {formatoMoneda(total)}
                </strong>
              </div>

              {/* Medio de pago */}
              <label className="form-label fw-bold">
                Medio de pago
              </label>

              <select
                className="form-select mb-3"
                value={medioPago}
                onChange={(e) => setMedioPago(e.target.value)}
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>

              <button
                type="button"
                className="btn btn-success w-100"
                onClick={registrarVenta}
                disabled={registrando || carrito.length === 0}
              >
                {registrando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Registrando venta...
                  </>
                ) : (
                  <>
                    <i className="bi bi-receipt me-2"></i>
                    Facturar / Registrar venta
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FACTURA DE VENTA */}
      {ventaRegistrada && (
        <section className="ventas-comprobante mt-4">

          <div id="factura-imprimir">
            <div
              className="card shadow-sm border-0"
              style={{
                maxWidth: "900px",
                margin: "0 auto",
                padding: "25px",
                background: "#fff",
              }}
            >
              {/* Encabezado y logo */}
              <div className="factura-encabezado text-center mb-4">
                <img
                  src="/logo-farmacare.jpg"
                  alt="Logo FARMACARE"
                  style={{
                    width: "110px",
                    height: "110px",
                    objectFit: "contain",
                    marginBottom: "10px",
                  }}
                />

                <h2
                  style={{
                    color: "#17416f",
                    fontWeight: "bold",
                    marginBottom: "3px",
                  }}
                >
                  FARMACARE
                </h2>

                <p className="text-muted mb-2">
                  Sistema de gestión farmacéutica
                </p>

                <h4 className="mt-3 fw-bold">
                  COMPROBANTE DE VENTA
                </h4>

                <h5 className="text-primary">
                  Factura N.º {ventaRegistrada.id_venta}
                </h5>
              </div>

              {/* Información de la venta */}
              <div className="row mb-4">
                <div className="col-md-6 mb-2">
                  <strong>Fecha:</strong>{" "}
                  {formatoFecha(
                    ventaRegistrada.fecha ||
                    ventaRegistrada.fecha_venta
                  )}
                </div>

                <div className="col-md-6 mb-2">
                  <strong>Cliente:</strong>{" "}
                  {ventaRegistrada.cliente || "Consumidor final"}
                </div>

                <div className="col-md-6 mb-2">
                  <strong>Documento:</strong>{" "}
                  {ventaRegistrada.documento_cliente || "No disponible"}
                </div>

                <div className="col-md-6 mb-2">
                  <strong>Vendedor:</strong>{" "}
                  {ventaRegistrada.vendedor || "No disponible"}
                </div>

                <div className="col-md-6 mb-2">
                  <strong>Medio de pago:</strong>{" "}
                  {ventaRegistrada.medio_pago || "No disponible"}
                </div>
              </div>

              {/* Detalle de productos */}
              <h5 className="fw-bold mb-3">
                Detalle de productos vendidos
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
                    {(ventaRegistrada.productos || []).map(
                      (producto, index) => (
                        <tr
                          key={
                            producto.id_productos ||
                            producto.codigo_producto ||
                            index
                          }
                        >
                          <td>
                            {producto.codigo_producto || "N/A"}
                          </td>

                          <td>
                            {producto.nombre || "Producto"}
                            {producto.peso && (
                              <>
                                <br />
                                <small className="text-muted">
                                  {producto.peso}
                                </small>
                              </>
                            )}
                          </td>

                          <td>{producto.marca || "N/A"}</td>

                          <td>{producto.cantidad}</td>

                          <td>
                            {formatoMoneda(producto.precio_unitario)}
                          </td>

                          <td>
                            {formatoMoneda(producto.subtotal_item)}
                          </td>
                        </tr>
                      )
                    )}

                    {(!ventaRegistrada.productos ||
                      ventaRegistrada.productos.length === 0) && (
                      <tr>
                        <td colSpan="6" className="text-center">
                          No hay productos disponibles para mostrar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totales de factura */}
              <div className="row justify-content-end mt-4">
                <div className="col-md-5">
                  <div className="d-flex justify-content-between mb-2">
                    <span>Subtotal:</span>
                    <strong>
                      {formatoMoneda(ventaRegistrada.subtotal)}
                    </strong>
                  </div>

                  <div className="d-flex justify-content-between mb-2">
                    <span>IVA (19 %):</span>
                    <strong>
                      {formatoMoneda(ventaRegistrada.impuesto)}
                    </strong>
                  </div>

                  <hr />

                  <div className="d-flex justify-content-between fs-5">
                    <strong>Total:</strong>
                    <strong style={{ color: "#17416f" }}>
                      {formatoMoneda(ventaRegistrada.total)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Pie de factura */}
              <div className="text-center mt-5 pt-3 border-top">
                <h6 className="fw-bold">
                  ¡Gracias por su compra!
                </h6>

                <p className="text-muted mb-0">
                  FARMACARE - Gestión farmacéutica
                </p>

                <small className="text-muted">
                  Conserve este comprobante como soporte de su compra.
                </small>
              </div>
            </div>
          </div>

          {/* Botón de impresión */}
          <div className="text-center mt-3 no-imprimir">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
            >
              <i className="bi bi-printer me-2"></i>
              Imprimir comprobante
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export default Ventas;
