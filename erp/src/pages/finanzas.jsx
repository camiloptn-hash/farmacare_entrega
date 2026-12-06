
import React, { useEffect, useState } from "react";
import { BASE_URL } from "../services/api";

const API_BASE = BASE_URL;

const Finanzas = () => {
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // ============================================
  // CONSULTAR RESUMEN FINANCIERO
  // ============================================

  const obtenerResumen = async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch(
        `${API_BASE}/finanzas/resumen.php`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.success) {
        throw new Error(
          datos.message || "No fue posible consultar las finanzas."
        );
      }

      setResumen(datos.resumen);

    } catch (error) {
      console.error("Error al consultar finanzas:", error);
      setError(error.message || "Error al conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  // Consultar al abrir el módulo
  useEffect(() => {
    obtenerResumen();
  }, []);

  // ============================================
  // FORMATO DE MONEDA
  // ============================================

  const formatoMoneda = (valor) =>
    Number(valor || 0).toLocaleString("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    });

  // ============================================
  // MOSTRAR CARGA
  // ============================================

  if (cargando) {
    return (
      <div className="finanzas-container">
        <div className="finanzas-header">
          <div>
            <h2>Finanzas y Contabilidad</h2>
            <p>Control financiero de FARMACARE</p>
          </div>
        </div>

        <p>Consultando información financiera...</p>
      </div>
    );
  }

  // ============================================
  // MOSTRAR ERROR
  // ============================================

  if (error) {
    return (
      <div className="finanzas-container">
        <div className="finanzas-header">
          <div>
            <h2>Finanzas y Contabilidad</h2>
            <p>Control financiero de FARMACARE</p>
          </div>
        </div>

        <p className="sin-movimientos">
          {error}
        </p>

        <button
  className="btn btn-primary"
  onClick={obtenerResumen}
  disabled={cargando}
>
  Reintentar consulta
</button>
      </div>
    );
  }

  // ============================================
  // DATOS FINANCIEROS
  // ============================================

  return (
    <div className="finanzas-container">

      <div className="finanzas-header">
        <div>
          <h2>Finanzas y Contabilidad</h2>
          <p>Control financiero de FARMACARE</p>
        </div>

     <button
  className="btn btn-primary"
  onClick={obtenerResumen}
  disabled={cargando}
>
  {cargando ? "Actualizando..." : "↻ Actualizar información"}
</button>
      </div>

      {/* RESUMEN PRINCIPAL */}

      <div className="finanzas-resumen">

        <div className="finanzas-card ingresos">
          <h3>Ingresos</h3>
          <h2>{formatoMoneda(resumen.ingresos)}</h2>
          <p>Subtotal de ventas sin IVA</p>
        </div>

        <div className="finanzas-card compras">
          <h3>Compras</h3>
          <h2>{formatoMoneda(resumen.total_compras)}</h2>
          <p>Inversión en productos</p>
        </div>

        <div className="finanzas-card gastos">
          <h3>Gastos</h3>
          <h2>{formatoMoneda(resumen.total_gastos)}</h2>
          <p>Gastos registrados</p>
        </div>

        <div className="finanzas-card ganancias">
          <h3>Ganancia neta</h3>
          <h2>{formatoMoneda(resumen.ganancia_neta)}</h2>
          <p>Resultado después de gastos</p>
        </div>

      </div>

      {/* INFORMACIÓN COMPLEMENTARIA */}

      <div className="finanzas-movimientos">

        <h3>Detalle financiero</h3>

        <div className="finanzas-resumen">

          <div className="finanzas-card">
            <h3>IVA recaudado (19 %)</h3>
            <h2>{formatoMoneda(resumen.iva_recaudado)}</h2>
          </div>

          <div className="finanzas-card">
            <h3>Dinero recibido</h3>
            <h2>{formatoMoneda(resumen.dinero_recibido)}</h2>
            <p>Ventas incluido IVA</p>
          </div>

          <div className="finanzas-card">
            <h3>Costo de ventas</h3>
            <h2>{formatoMoneda(resumen.costo_ventas)}</h2>
            <p>Costo de productos vendidos</p>
          </div>

          <div className="finanzas-card">
            <h3>Ganancia bruta</h3>
            <h2>{formatoMoneda(resumen.ganancia_bruta)}</h2>
            <p>Ingresos menos costo de ventas</p>
          </div>

        </div>

      </div>

      {/* MOVIMIENTOS REGISTRADOS */}

      <div className="finanzas-movimientos">

        <h3>Resumen de movimientos</h3>

        <div className="tabla-finanzas">

          <table>
            <thead>
              <tr>
                <th>Movimiento</th>
                <th>Cantidad de registros</th>
                <th>Valor</th>
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>Ventas</td>
                <td>{resumen.numero_ventas}</td>
                <td>{formatoMoneda(resumen.dinero_recibido)}</td>
              </tr>

              <tr>
                <td>Compras</td>
                <td>{resumen.numero_compras}</td>
                <td>{formatoMoneda(resumen.total_compras)}</td>
              </tr>

              <tr>
                <td>Gastos</td>
                <td>{resumen.numero_gastos}</td>
                <td>{formatoMoneda(resumen.total_gastos)}</td>
              </tr>
            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
};

export default Finanzas;
