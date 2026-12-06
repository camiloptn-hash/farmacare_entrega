
import { useEffect, useState } from "react";

import Clientes from "./pages/clientes";
import Proveedores from "./pages/proveedores";
import Usuarios from "./pages/usuarios";
import Productos from "./pages/productos";
import Inventario from "./pages/inventario";
import Ventas from "./pages/ventas";
import HistorialVentas from "./pages/historialVentas";
import Login from "./pages/components/login";
import Finanzas from "./pages/finanzas";
import Pedidos from "./pages/pedidos";
import Reportes from "./pages/reportes";
import { BASE_URL } from "./services/api";

// =============================================
// DIRECCIONES DEL BACKEND
// =============================================

const API_DASHBOARD = `${BASE_URL}/dashboard.php`;
const API_SESION = `${BASE_URL}/auth/probar_acceso.php`;
const API_LOGOUT = `${BASE_URL}/auth/logout.php`;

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
// OBTENER LOS ÚLTIMOS SIETE DÍAS
// =============================================

function obtenerUltimosSieteDias(ventas) {
  const hoy = new Date();

  return Array.from({ length: 7 }, (_, indice) => {
    const fecha = new Date(
      hoy.getFullYear(),
      hoy.getMonth(),
      hoy.getDate() - 6 + indice
    );

    const fechaTexto = [
      fecha.getFullYear(),
      String(fecha.getMonth() + 1).padStart(2, "0"),
      String(fecha.getDate()).padStart(2, "0"),
    ].join("-");

    const ventaDia = ventas.find(
      (venta) => String(venta.fecha).slice(0, 10) === fechaTexto
    );

    return {
      fecha: fechaTexto,
      dia: fecha.toLocaleDateString("es-CO", {
        weekday: "short",
        day: "numeric",
      }),
      total: Number(ventaDia?.total) || 0,
    };
  });
}

// =============================================
// MÓDULOS DE GESTIÓN
// =============================================

const modulosGestion = [
  { id: "clientes", icono: "♙", nombre: "Gestión de Clientes" },
  { id: "proveedores", icono: "♧", nombre: "Gestión de Proveedores" },
  { id: "usuarios", icono: "♙", nombre: "Gestión de Usuarios" },
  { id: "finanzas", icono: "$", nombre: "Finanzas y Contabilidad" },
  { id: "pedidos", icono: "▤", nombre: "Gestión de Pedidos" },
  { id: "productos", icono: "▦", nombre: "Gestión de Productos" },
];

// =============================================
// COMPONENTE PRINCIPAL
// =============================================

function App() {
  const [vista, setVista] = useState("inicio");

  const [autenticado, setAutenticado] = useState(false);
  const [usuarioActual, setUsuarioActual] = useState(null);

  const [verificandoSesion, setVerificandoSesion] = useState(true);

  // =============================================
  // CONTROL DE ROLES
  // =============================================

  const esAdministrador = Number(usuarioActual?.rol) === 1;

  const modulosVisibles = esAdministrador
    ? modulosGestion
    : modulosGestion.filter((modulo) =>
        ["clientes", "productos"].includes(modulo.id)
      );

  // =============================================
  // ESTADOS DE LOS SUBMENÚS
  // =============================================

  const [submenuAbierto, setSubmenuAbierto] = useState(true);
  const [submenuVentasAbierto, setSubmenuVentasAbierto] = useState(false);

  // =============================================
  // ESTADOS DEL DASHBOARD
  // =============================================

  const [estadisticas, setEstadisticas] = useState(null);
  const [ventasSemana, setVentasSemana] = useState([]);
  const [alertasInventario, setAlertasInventario] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [errorDashboard, setErrorDashboard] = useState("");

  // =============================================
  // 1. RECUPERAR SESIÓN PHP
  // =============================================

  useEffect(() => {
    const recuperarSesion = async () => {
      try {
        const respuesta = await fetch(API_SESION, {
          method: "GET",
          credentials: "include",
        });

        const datos = await respuesta.json();

        if (respuesta.ok && datos.success && datos.usuario) {
          setUsuarioActual(datos.usuario);
          setAutenticado(true);
          setVista("inicio");
        } else {
          setUsuarioActual(null);
          setAutenticado(false);
        }
      } catch (error) {
        console.error("Error al recuperar la sesión:", error);

        setUsuarioActual(null);
        setAutenticado(false);
      } finally {
        setVerificandoSesion(false);
      }
    };

    recuperarSesion();
  }, []);

  // =============================================
  // 2. CARGAR DASHBOARD
  // =============================================

  useEffect(() => {
    if (!autenticado) {
      setCargando(false);
      return;
    }

    const cargarDashboard = async () => {
      try {
        setCargando(true);
        setErrorDashboard("");

        const respuesta = await fetch(API_DASHBOARD, {
          method: "GET",
          credentials: "include",
        });

        const datos = await respuesta.json();

        if (respuesta.status === 401) {
          setAutenticado(false);
          setUsuarioActual(null);
          setVista("inicio");
          return;
        }

        if (!respuesta.ok || !datos.success) {
          throw new Error(
            datos.mensaje || "No fue posible consultar las estadísticas."
          );
        }

        setEstadisticas(datos.estadisticas);
        setVentasSemana(datos.ventas_semana || []);
        setAlertasInventario(datos.alertas_inventario || []);

      } catch (error) {
        console.error("Error al cargar el dashboard:", error);

        setErrorDashboard(
          "No se pudieron cargar las estadísticas. Verifica que Apache y MySQL estén encendidos."
        );
      } finally {
        setCargando(false);
      }
    };

    cargarDashboard();
  }, [autenticado]);

  // =============================================
  // 3. CAMBIAR VISTA Y CONTROLAR PERMISOS
  // =============================================

  const cambiarVista = (nuevaVista) => {
    const vistasSoloAdministrador = [
      "proveedores",
      "usuarios",
      "finanzas",
      "pedidos",
      "reportes",
    ];

    if (
      !esAdministrador &&
      vistasSoloAdministrador.includes(nuevaVista)
    ) {
      alert("No tienes permisos para acceder a este módulo.");
      return;
    }

    setVista(nuevaVista);
  };

  // =============================================
  // 4. VOLVER AL INICIO
  // =============================================

  const volverAlInicio = () => {
    setVista("inicio");
  };

  // =============================================
  // 5. CERRAR SESIÓN
  // =============================================

  const cerrarSesion = async () => {
    try {
      const respuesta = await fetch(API_LOGOUT, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        alert(datos.mensaje || "No fue posible cerrar la sesión.");
        return;
      }

      setAutenticado(false);
      setUsuarioActual(null);
      setVista("inicio");

      setEstadisticas(null);
      setVentasSemana([]);
      setAlertasInventario([]);
      setErrorDashboard("");

    } catch (error) {
      console.error("Error al cerrar sesión:", error);

      alert(
        "No se pudo conectar con el servidor para cerrar sesión."
      );
    }
  };

  // =============================================
  // 6. PREPARAR DATOS DEL DASHBOARD
  // =============================================

  const diasSemana = obtenerUltimosSieteDias(ventasSemana);

  const mayorVenta = Math.max(
    ...diasSemana.map((dia) => dia.total),
    1
  );

  // =============================================
  // 7. PANTALLA DE VERIFICACIÓN DE SESIÓN
  // =============================================

  if (verificandoSesion) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">

          <div
            className="spinner-border text-primary mb-3"
            role="status"
          >
            <span className="visually-hidden">
              Cargando...
            </span>
          </div>

          <p>Verificando sesión de FARMACARE...</p>

        </div>
      </div>
    );
  }

  // =============================================
  // 8. MOSTRAR LOGIN
  // =============================================

  if (!autenticado) {
    return (
      <Login
        onAutenticado={(datos) => {
          setUsuarioActual(datos);
          setAutenticado(true);
          setVista("inicio");
        }}
      />
    );
  }

  // =============================================
  // 9. APLICACIÓN PRINCIPAL
  // =============================================

  return (
    <div className="farmacare-app">

      {/* ENCABEZADO */}

      <header className="topbar">

        <div className="topbar-brand">

          <img
            src="/logo-farmacare.jpg"
            alt="Logo FARMACARE"
            className="topbar-logo"
          />

          <div className="topbar-text">
            <h1>FARMACARE</h1>
            <span>Gestión farmacéutica</span>
          </div>

        </div>

        <button
          className="topbar-btn logout-btn"
          onClick={cerrarSesion}
        >
          ↪ Cerrar sesión
        </button>

      </header>

      <div className="app-layout">

        {/* =====================================
            MENÚ LATERAL
        ===================================== */}

        <aside className="sidebar">

          <p className="sidebar-heading">
            MENÚ PRINCIPAL
          </p>

          {/* INICIO */}

          <button
            className={`sidebar-link ${
              vista === "inicio" ? "selected" : ""
            }`}
            onClick={volverAlInicio}
          >
            <span className="sidebar-icon">⌂</span>
            <span>Vista general</span>
          </button>

          {/* MÓDULO DE GESTIÓN */}

          <button
            className={`sidebar-link ${
              modulosGestion.some((modulo) => modulo.id === vista)
                ? "selected"
                : ""
            }`}
            onClick={() => setSubmenuAbierto(!submenuAbierto)}
            aria-expanded={submenuAbierto}
          >
            <span className="sidebar-icon">▦</span>

            <span className="sidebar-link-text">
              Módulo de Gestión
            </span>

            <span className="sidebar-chevron">
              {submenuAbierto ? "⌄" : "›"}
            </span>

          </button>

          {submenuAbierto && (
            <div className="sidebar-submenu">

              {modulosVisibles.map((modulo) => (
                <button
                  key={modulo.id}
                  className={`sidebar-sublink ${
                    vista === modulo.id ? "selected" : ""
                  }`}
                  onClick={() => cambiarVista(modulo.id)}
                >
                  <span className="sidebar-icon">
                    {modulo.icono}
                  </span>

                  <span>{modulo.nombre}</span>
                </button>
              ))}

            </div>
          )}

          {/* =====================================
              DESPLEGABLE DE GESTIÓN DE VENTAS
          ===================================== */}

          <button
            className={`sidebar-link ${
              ["ventas", "historial"].includes(vista) ? "selected" : ""
            }`}
            onClick={() =>
              setSubmenuVentasAbierto(!submenuVentasAbierto)
            }
            aria-expanded={submenuVentasAbierto}
          >
            <span className="sidebar-icon">🛒</span>

            <span className="sidebar-link-text">
              Gestión de Ventas
            </span>

            <span className="sidebar-chevron">
              {submenuVentasAbierto ? "⌄" : "›"}
            </span>

          </button>

          {submenuVentasAbierto && (
            <div className="sidebar-submenu">

              {/* REGISTRAR VENTAS */}

              <button
                className={`sidebar-sublink ${
                  vista === "ventas" ? "selected" : ""
                }`}
                onClick={() => cambiarVista("ventas")}
              >
                <span className="sidebar-icon">＋</span>
                <span>Registrar ventas</span>
              </button>

              {/* HISTORIAL DE VENTAS */}

              <button
                className={`sidebar-sublink ${
                  vista === "historial" ? "selected" : ""
                }`}
                onClick={() => cambiarVista("historial")}
              >
                <span className="sidebar-icon">▤</span>
                <span>Historial de ventas</span>
              </button>

            </div>
          )}

          <div className="sidebar-divider" />

          {/* OTROS MÓDULOS */}

          <p className="sidebar-heading">
            OTROS MÓDULOS
          </p>

          <button
            className={`sidebar-link ${
              vista === "inventario" ? "selected" : ""
            }`}
            onClick={() => cambiarVista("inventario")}
          >
            <span className="sidebar-icon">▤</span>
            <span>Inventario</span>
          </button>

          {esAdministrador && (
            <button
              className={`sidebar-link ${
                vista === "reportes" ? "selected" : ""
              }`}
              onClick={() => cambiarVista("reportes")}
            >
              <span className="sidebar-icon">▥</span>
              <span>Reportes e Informes</span>
            </button>
          )}

          <div className="sidebar-footer">
            <span className="sidebar-status-dot" />
            Sistema FARMACARE
          </div>

        </aside>

        {/* =====================================
            CONTENIDO PRINCIPAL
        ===================================== */}

        <main className="main-content">

          {/* =================================
              DASHBOARD
          ================================= */}

          {vista === "inicio" && (
            <section className="dashboard">

              <div className="dashboard-heading-row">

                <div>
                  <p className="dashboard-label">
                    PANEL PRINCIPAL
                  </p>

                  <h2>Resumen del sistema</h2>

                  <p className="dashboard-description">
                    Consulta el estado general de tu gestión farmacéutica.
                  </p>
                </div>

                <div className="dashboard-date">
                  {new Date().toLocaleDateString("es-CO", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>

              </div>

              {/* ERROR DEL DASHBOARD */}

              {errorDashboard && (
                <div className="alert alert-danger" role="alert">

                  {errorDashboard}

                  <button
                    className="btn btn-sm btn-outline-danger ms-3"
                    onClick={() => window.location.reload()}
                  >
                    Reintentar
                  </button>

                </div>
              )}

              {/* TARJETAS DE ESTADÍSTICAS */}

              <div className="stats-grid">

                {/* CLIENTES */}

                <div className="stat-card">

                  <span className="dashboard-icon">♙</span>

                  <p className="stat-card-label">
                    Total de clientes
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : estadisticas?.total_clientes ?? 0}
                  </h3>

                  <button
                    className="card-link card-link-button"
                    onClick={() => cambiarVista("clientes")}
                  >
                    Ver clientes →
                  </button>

                </div>

                {/* PRODUCTOS */}

                <div className="stat-card">

                  <span className="dashboard-icon">▤</span>

                  <p className="stat-card-label">
                    Productos registrados
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : estadisticas?.total_productos ?? 0}
                  </h3>

                  <button
                    className="card-link card-link-button"
                    onClick={() => cambiarVista("inventario")}
                  >
                    Abrir inventario →
                  </button>

                </div>

                {/* PROVEEDORES */}

                <div className="stat-card">

                  <span className="dashboard-icon">♧</span>

                  <p className="stat-card-label">
                    Total de proveedores
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : estadisticas?.total_proveedores ?? 0}
                  </h3>

                  {esAdministrador && (
                    <button
                      className="card-link card-link-button"
                      onClick={() => cambiarVista("proveedores")}
                    >
                      Ver proveedores →
                    </button>
                  )}

                </div>

                {/* VENTAS */}

                <div className="stat-card">

                  <span className="dashboard-icon">▣</span>

                  <p className="stat-card-label">
                    Ventas registradas
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : estadisticas?.total_ventas ?? 0}
                  </h3>

                  {esAdministrador && (
                    <button
                      className="card-link card-link-button"
                      onClick={() => cambiarVista("reportes")}
                    >
                      Consultar reportes →
                    </button>
                  )}

                </div>

              </div>

              {/* INFORMACIÓN FINANCIERA */}

              <div className="stats-grid dashboard-financial-grid">

                <div className="stat-card">

                  <p className="stat-card-label">
                    Ventas de hoy
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : formatoMoneda(estadisticas?.ventas_hoy)}
                  </h3>

                  <p className="stat-card-detail">
                    {estadisticas?.cantidad_ventas_hoy ?? 0} transacciones hoy
                  </p>

                </div>

                <div className="stat-card">

                  <p className="stat-card-label">
                    Compras del mes
                  </p>

                  <h3 className="stat-card-value">
                    {cargando
                      ? "..."
                      : formatoMoneda(estadisticas?.compras_mes)}
                  </h3>

                  <p className="stat-card-detail">
                    Total del mes actual
                  </p>

                </div>

              </div>

              {/* ALERTAS DE INVENTARIO */}

              <section className="mb-4">

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">

                  <div>
                    <h3 className="mb-1">
                      Alertas de inventario
                    </h3>

                    <p className="text-secondary mb-0">
                      Medicamentos que necesitan atención o reposición.
                    </p>
                  </div>

                  <button
                    className="btn btn-outline-primary"
                    onClick={() => cambiarVista("inventario")}
                  >
                    Revisar inventario →
                  </button>

                </div>

                {cargando ? (
                  <div className="alert alert-secondary">
                    Consultando existencias...
                  </div>
                ) : alertasInventario.length === 0 ? (
                  <div className="alert alert-success">
                    <strong>Inventario en buen estado.</strong>
                    {" "}No hay medicamentos agotados ni con existencias bajas.
                  </div>
                ) : (
                  <>

                    <div className="row g-3 mb-3">

                      <div className="col-md-6">

                        <div className="card border-warning h-100">

                          <div className="card-body d-flex align-items-center gap-3">

                            <span className="fs-2" aria-hidden="true">
                              ⚠️
                            </span>

                            <div>
                              <p className="text-secondary mb-1">
                                Medicamentos con inventario bajo
                              </p>

                              <h3 className="mb-0 text-warning">
                                {Number(
                                  estadisticas?.productos_bajo_stock
                                ) || 0}
                              </h3>
                            </div>

                          </div>

                        </div>

                      </div>

                      <div className="col-md-6">

                        <div className="card border-danger h-100">

                          <div className="card-body d-flex align-items-center gap-3">

                            <span className="fs-2" aria-hidden="true">
                              🚨
                            </span>

                            <div>
                              <p className="text-secondary mb-1">
                                Medicamentos agotados
                              </p>

                              <h3 className="mb-0 text-danger">
                                {Number(
                                  estadisticas?.productos_agotados
                                ) || 0}
                              </h3>
                            </div>

                          </div>

                        </div>

                      </div>

                    </div>

                    <div className="card shadow-sm">

                      <div className="card-header bg-light">
                        <strong>
                          Medicamentos que requieren atención
                        </strong>
                      </div>

                      <div className="table-responsive">

                        <table className="table table-hover align-middle mb-0">

                          <thead>
                            <tr>
                              <th>Código</th>
                              <th>Medicamento</th>
                              <th>Existencias</th>
                              <th>Estado</th>
                            </tr>
                          </thead>

                          <tbody>

                            {alertasInventario.map((producto) => {
                              const cantidad =
                                Number(producto.cantidad) || 0;

                              const agotado = cantidad <= 0;

                              return (
                                <tr key={producto.id_productos}>

                                  <td>
                                    {producto.codigo_producto}
                                  </td>

                                  <td>
                                    {producto.medicamento}
                                  </td>

                                  <td>
                                    <strong>{cantidad}</strong> unidades
                                  </td>

                                  <td>

                                    <span
                                      className={`badge ${
                                        agotado
                                          ? "bg-danger"
                                          : "bg-warning text-dark"
                                      }`}
                                    >
                                      {agotado
                                        ? "AGOTADO"
                                        : "INVENTARIO BAJO"}
                                    </span>

                                  </td>

                                </tr>
                              );
                            })}

                          </tbody>

                        </table>

                      </div>

                    </div>

                  </>
                )}

              </section>

              {/* GRÁFICA DE VENTAS */}

              <section className="dashboard-chart">

                <h3>Ventas de los últimos 7 días</h3>

                <p className="dashboard-description">
                  Valores diarios obtenidos de las ventas registradas en la
                  base de datos.
                </p>

                {cargando ? (
                  <p>Cargando gráfica...</p>
                ) : (
                  <div className="weekly-chart">

                    {diasSemana.map((dia) => (
                      <div
                        className="chart-column"
                        key={dia.fecha}
                      >

                        <span className="chart-value">
                          {formatoMoneda(dia.total)}
                        </span>

                        <div className="chart-bar-area">

                          <div
                            className="chart-bar"
                            style={{
                              height: `${Math.max(
                                (dia.total / mayorVenta) * 100,
                                3
                              )}%`,
                            }}
                            title={`${dia.fecha}: ${formatoMoneda(
                              dia.total
                            )}`}
                          />

                        </div>

                        <span className="chart-day">
                          {dia.dia}
                        </span>

                      </div>
                    ))}

                  </div>
                )}

              </section>

              {/* ACCESOS RÁPIDOS */}

              <h3 className="dashboard-section-title">
                Accesos rápidos
              </h3>

              <div className="dashboard-grid">

                {/* CLIENTES */}

                <button
                  className="dashboard-card"
                  onClick={() => cambiarVista("clientes")}
                >

                  <span className="dashboard-icon">♙</span>

                  <h3>Gestión de Clientes</h3>

                  <p>
                    Consultar información de clientes.
                  </p>

                  <span className="card-link">
                    Abrir módulo →
                  </span>

                </button>

                {/* PROVEEDORES */}

                {esAdministrador && (
                  <button
                    className="dashboard-card"
                    onClick={() => cambiarVista("proveedores")}
                  >

                    <span className="dashboard-icon">♧</span>

                    <h3>Gestión de Proveedores</h3>

                    <p>
                      Accede al módulo de proveedores.
                    </p>

                    <span className="card-link">
                      Abrir módulo →
                    </span>

                  </button>
                )}

                {/* INVENTARIO */}

                <button
                  className="dashboard-card"
                  onClick={() => cambiarVista("inventario")}
                >

                  <span className="dashboard-icon">▤</span>

                  <h3>Inventario</h3>

                  <p>
                    Consulta las existencias de productos farmacéuticos.
                  </p>

                  <span className="card-link">
                    Abrir módulo →
                  </span>

                </button>

                {/* VENTAS */}

                <button
                  className="dashboard-card"
                  onClick={() => cambiarVista("ventas")}
                >

                  <span className="dashboard-icon">🛒</span>

                  <h3>Gestión de Ventas</h3>

                  <p>
                    Registrar ventas, consultar productos y generar facturas.
                  </p>

                  <span className="card-link">
                    Abrir módulo →
                  </span>

                </button>

              </div>

            </section>
          )}

          {/* =================================
              MÓDULO CLIENTES
          ================================= */}

          {vista === "clientes" && (
            <section className="module-section">
              <Clientes />
            </section>
          )}

          {/* =================================
              MÓDULO PROVEEDORES
          ================================= */}

          {vista === "proveedores" && esAdministrador && (
            <section className="module-section">
              <Proveedores />
            </section>
          )}

          {/* =================================
              MÓDULO USUARIOS
          ================================= */}

          {vista === "usuarios" && esAdministrador && (
            <section className="module-section">
              <Usuarios />
            </section>
          )}

          {/* =================================
              MÓDULO FINANZAS Y CONTABILIDAD
          ================================= */}

          {vista === "finanzas" && esAdministrador && (
            <section className="module-section">
              <Finanzas />
            </section>
          )}

          {/* =================================
              MÓDULO PEDIDOS
          ================================= */}

          {vista === "pedidos" && esAdministrador && (
            <section className="module-section">
              <Pedidos />
            </section>
          )}

          {/* =================================
              MÓDULO REPORTES E INFORMES
          ================================= */}

          {vista === "reportes" && esAdministrador && (
            <section className="module-section">
              <Reportes />
            </section>
          )}

          {/* =================================
              MÓDULO PRODUCTOS
          ================================= */}

          {vista === "productos" && (
            <section className="module-section">
              <Productos />
            </section>
          )}

          {/* =================================
              MÓDULO INVENTARIO
          ================================= */}

          {vista === "inventario" && (
            <section className="module-section">
              <Inventario />
            </section>
          )}

          {/* =================================
              MÓDULO VENTAS
          ================================= */}

          {vista === "ventas" && (
            <section className="module-section">
              <Ventas />
            </section>
          )}

          {/* =================================
              MÓDULO HISTORIAL DE VENTAS
          ================================= */}

          {vista === "historial" && (
            <section className="module-section">
              <HistorialVentas />
            </section>
          )}

        </main>

      </div>

      {/* PIE DE PÁGINA */}

      <footer className="app-footer">
        FARMACARE - Sistema de gestión farmacéutica
      </footer>

    </div>
  );
}

export default App;
