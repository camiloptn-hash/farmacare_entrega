
import { useEffect, useState } from "react";
import { BASE_URL } from "../services/api";


function Inventario() {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Estados del formulario de entradas
  const [mostrarModal, setMostrarModal] = useState(false);
  const [idProducto, setIdProducto] = useState("");
  const [cantidadEntrada, setCantidadEntrada] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensajeEntrada, setMensajeEntrada] = useState("");
  const [errorEntrada, setErrorEntrada] = useState("");

  // Estados del historial
  const [movimientos, setMovimientos] = useState([]);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(true);
  const [errorMovimientos, setErrorMovimientos] = useState("");

  // Consultar inventario
  const cargarInventario = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch(
        `${BASE_URL}/inventario/listar.php`,
        {
          credentials: "include"
        }
      );

      if (!respuesta.ok) {
        throw new Error("No se pudo consultar el inventario.");
      }

      const datos = await respuesta.json();

      if (!datos.success) {
        throw new Error(
          datos.mensaje || "Error al cargar el inventario."
        );
      }

      setProductos(datos.productos || []);
    } catch (err) {
      console.error("Error al cargar inventario:", err);
      setError(
        "No se pudo conectar con el inventario. Verifica Apache y la ruta del archivo PHP."
      );
    } finally {
      setCargando(false);
    }
  };

  // Consultar historial de movimientos
  const cargarMovimientos = async () => {
    try {
      setCargandoMovimientos(true);
      setErrorMovimientos("");

      const respuesta = await fetch(
        `${BASE_URL}/inventario/listar_movimientos.php`,
        {
          credentials: "include"
        }
      );

      if (!respuesta.ok) {
        throw new Error("No se pudo consultar el historial.");
      }

      const datos = await respuesta.json();

      if (!datos.success) {
        throw new Error(
          datos.mensaje || "Error al consultar los movimientos."
        );
      }

      setMovimientos(datos.movimientos || []);
    } catch (err) {
      console.error("Error al cargar movimientos:", err);
      setErrorMovimientos(
        "No se pudo cargar el historial. Verifica el archivo listar_movimientos.php."
      );
    } finally {
      setCargandoMovimientos(false);
    }
  };

  // Actualizar inventario e historial
  const actualizarTodo = async () => {
    await Promise.all([
      cargarInventario(),
      cargarMovimientos(),
    ]);
  };

  // Registrar una entrada
  const registrarEntrada = async (e) => {
    e.preventDefault();

    const cantidad = Number(cantidadEntrada);

    if (
      !idProducto ||
      !Number.isInteger(cantidad) ||
      cantidad < 1
    ) {
      setErrorEntrada(
        "Selecciona un medicamento e ingresa una cantidad entera mayor que cero."
      );
      return;
    }

    try {
      setGuardando(true);
      setErrorEntrada("");
      setMensajeEntrada("");

      const respuesta = await fetch(
  `${BASE_URL}/inventario/registrar_entrada.php`,
  {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id_productos: Number(idProducto),
      cantidad,
    }),
  }
);

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.mensaje || "No se pudo registrar la entrada."
        );
      }

      setMensajeEntrada(
        `Entrada registrada. Existencias actuales de ${datos.producto}: ${datos.cantidad_actual} unidades.`
      );

      setCantidadEntrada("");

      // Actualizar ambas tablas de la interfaz
      await actualizarTodo();

      window.setTimeout(() => {
        setMostrarModal(false);
        setMensajeEntrada("");
        setErrorEntrada("");
        setIdProducto("");
      }, 1800);
    } catch (err) {
      console.error("Error al registrar entrada:", err);
      setErrorEntrada(
        err.message || "Ocurrió un error al registrar la entrada."
      );
    } finally {
      setGuardando(false);
    }
  };

  // Cargar los datos al abrir el módulo
  useEffect(() => {
    actualizarTodo();
  }, []);

  // Buscar medicamentos
  const productosFiltrados = productos.filter((producto) => {
    const texto = busqueda.toLowerCase();

    return (
      String(producto.nombre || "").toLowerCase().includes(texto) ||
      String(producto.codigo_producto || "").toLowerCase().includes(texto) ||
      String(producto.categoria || "").toLowerCase().includes(texto)
    );
  });

  // Resumen del inventario
  const totalUnidades = productos.reduce(
    (total, producto) => total + Number(producto.cantidad || 0),
    0
  );

  const productosAgotados = productos.filter(
    (producto) => Number(producto.cantidad || 0) === 0
  ).length;

  const productosConExistencias = productos.filter(
    (producto) => Number(producto.cantidad || 0) > 0
  ).length;

  const productoSeleccionado = productos.find(
    (producto) =>
      String(producto.id_productos) === String(idProducto)
  );

  // Mostrar fecha y hora de forma legible
  const formatearFecha = (fecha) => {
    if (!fecha) return "Sin fecha";

    const fechaValida = new Date(fecha.replace(" ", "T"));

    if (Number.isNaN(fechaValida.getTime())) {
      return fecha;
    }

    return fechaValida.toLocaleString("es-CO", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <main className="inventario-container">
      {/* Encabezado */}
      <div className="inventario-encabezado">
        <div>
          <p className="inventario-etiqueta">FARMACARE</p>
          <h1>Gestión de Inventario</h1>
          <p className="inventario-descripcion">
            Consulta y controla las existencias de tus medicamentos.
          </p>
        </div>

        <div className="inventario-acciones">
          <button
            type="button"
            className="inventario-btn-entrada"
            onClick={() => {
              setErrorEntrada("");
              setMensajeEntrada("");
              setMostrarModal(true);
            }}
          >
            + Registrar entrada
          </button>

          <button
            type="button"
            className="inventario-btn-actualizar"
            onClick={actualizarTodo}
            disabled={cargando || cargandoMovimientos}
          >
            {cargando || cargandoMovimientos
              ? "Cargando..."
              : "↻ Actualizar"}
          </button>
        </div>
      </div>

      {/* Tarjetas de resumen */}
      <section className="inventario-resumen">
        <article className="inventario-tarjeta">
          <span>Productos registrados</span>
          <strong>{productos.length}</strong>
        </article>

        <article className="inventario-tarjeta">
          <span>Unidades disponibles</span>
          <strong>{totalUnidades}</strong>
        </article>

        <article className="inventario-tarjeta">
          <span>Con existencias</span>
          <strong>{productosConExistencias}</strong>
        </article>

        <article className="inventario-tarjeta inventario-tarjeta-alerta">
          <span>Agotados</span>
          <strong>{productosAgotados}</strong>
        </article>
      </section>

      {/* Tabla de existencias */}
      <section className="inventario-panel">
        <div className="inventario-panel-encabezado">
          <div>
            <h2>Existencias de medicamentos</h2>
            <p>Consulta los productos registrados en el sistema.</p>
          </div>

          <input
            type="search"
            className="inventario-busqueda"
            placeholder="Buscar por nombre, código o categoría..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        {cargando ? (
          <p className="inventario-mensaje">
            Cargando inventario...
          </p>
        ) : error ? (
          <div className="inventario-error">
            <p>{error}</p>
            <button type="button" onClick={cargarInventario}>
              Intentar de nuevo
            </button>
          </div>
        ) : (
          <div className="inventario-tabla-contenedor">
            <table className="inventario-tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Medicamento</th>
                  <th>Categoría</th>
                  <th>Marca</th>
                  <th>Presentación</th>
                  <th>Cantidad</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {productosFiltrados.length > 0 ? (
                  productosFiltrados.map((producto) => {
                    const cantidad = Number(producto.cantidad || 0);

                    return (
                      <tr key={producto.id_productos}>
                        <td>{producto.codigo_producto}</td>
                        <td className="inventario-nombre">
                          {producto.nombre}
                        </td>
                        <td>{producto.categoria}</td>
                        <td>{producto.marca}</td>
                        <td>{producto.peso}</td>
                        <td>{cantidad}</td>
                        <td>
                          <span
                            className={`inventario-estado ${
                              cantidad === 0
                                ? "agotado"
                                : "disponible"
                            }`}
                          >
                            {cantidad === 0
                              ? "Agotado"
                              : "Disponible"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="inventario-vacio">
                      {busqueda
                        ? "No se encontraron productos con esa búsqueda."
                        : "No hay productos registrados."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <p className="inventario-pie">
          Mostrando {productosFiltrados.length} de {productos.length} productos.
        </p>
      </section>

      {/* Historial de movimientos */}
      <section className="inventario-panel inventario-historial">
        <div className="inventario-panel-encabezado">
          <div>
            <h2>Historial de movimientos</h2>
            <p>
              Consulta las entradas registradas y las fechas de cada movimiento.
            </p>
          </div>

          <button
            type="button"
            className="inventario-btn-actualizar"
            onClick={cargarMovimientos}
            disabled={cargandoMovimientos}
          >
            {cargandoMovimientos
              ? "Cargando..."
              : "↻ Actualizar historial"}
          </button>
        </div>

        {cargandoMovimientos ? (
          <p className="inventario-mensaje">
            Cargando historial de movimientos...
          </p>
        ) : errorMovimientos ? (
          <div className="inventario-error">
            <p>{errorMovimientos}</p>
            <button
              type="button"
              onClick={cargarMovimientos}
            >
              Intentar de nuevo
            </button>
          </div>
        ) : (
          <div className="inventario-tabla-contenedor">
            <table className="inventario-tabla">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Código</th>
                  <th>Medicamento</th>
                  <th>Movimiento</th>
                  <th>Cantidad</th>
                  <th>Observación</th>
                </tr>
              </thead>

              <tbody>
                {movimientos.length > 0 ? (
                  movimientos.map((movimiento) => (
                    <tr key={movimiento.id_movimiento}>
                      <td>
                        {formatearFecha(movimiento.fecha_movimiento)}
                      </td>
                      <td>{movimiento.codigo_producto}</td>
                      <td className="inventario-nombre">
                        {movimiento.medicamento}
                      </td>
                      <td>
                        <span
                          className={`inventario-estado ${
                            movimiento.tipo_movimiento === "ENTRADA"
                              ? "disponible"
                              : "agotado"
                          }`}
                        >
                          {movimiento.tipo_movimiento}
                        </span>
                      </td>
                      <td>{movimiento.cantidad}</td>
                      <td>
                        {movimiento.observacion || "Sin observación"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="inventario-vacio">
                      Todavía no hay movimientos registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <p className="inventario-pie">
          Total de movimientos: {movimientos.length}
        </p>
      </section>

      {/* Ventana para registrar entradas */}
      {mostrarModal && (
        <div
          className="inventario-modal-fondo"
          onClick={() => {
            if (!guardando) {
              setMostrarModal(false);
            }
          }}
        >
          <section
            className="inventario-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-entrada"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inventario-modal-encabezado">
              <div>
                <span className="inventario-etiqueta">
                  FARMACARE
                </span>
                <h2 id="titulo-modal-entrada">
                  Registrar entrada
                </h2>
                <p>
                  Registra las unidades recibidas de un medicamento.
                </p>
              </div>

              <button
                type="button"
                className="inventario-modal-cerrar"
                onClick={() => setMostrarModal(false)}
                disabled={guardando}
                aria-label="Cerrar ventana"
              >
                ×
              </button>
            </div>

            <form onSubmit={registrarEntrada}>
              <label htmlFor="producto-entrada">
                Medicamento
              </label>

              <select
                id="producto-entrada"
                value={idProducto}
                onChange={(e) => setIdProducto(e.target.value)}
                required
              >
                <option value="">
                  Selecciona un medicamento
                </option>

                {productos.map((producto) => (
                  <option
                    key={producto.id_productos}
                    value={producto.id_productos}
                  >
                    {producto.codigo_producto} - {producto.nombre}
                  </option>
                ))}
              </select>

              {idProducto && (
                <div className="inventario-stock-actual">
                  <span>Existencias actuales</span>
                  <strong>
                    {productoSeleccionado?.cantidad ?? 0} unidades
                  </strong>
                </div>
              )}

              <label htmlFor="cantidad-entrada">
                Cantidad recibida
              </label>

              <input
                id="cantidad-entrada"
                type="number"
                min="1"
                step="1"
                value={cantidadEntrada}
                onChange={(e) => setCantidadEntrada(e.target.value)}
                placeholder="Ej. 10"
                required
              />

              {errorEntrada && (
                <p className="inventario-modal-error">
                  {errorEntrada}
                </p>
              )}

              {mensajeEntrada && (
                <p className="inventario-modal-exito">
                  {mensajeEntrada}
                </p>
              )}

              <div className="inventario-modal-acciones">
                <button
                  type="button"
                  className="inventario-btn-cancelar"
                  onClick={() => setMostrarModal(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="inventario-btn-entrada"
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "Guardar entrada"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Inventario;

