import { useEffect, useState } from "react";
import { BASE_URL } from "../services/api";
import { Capacitor, registerPlugin } from "@capacitor/core";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

const PdfDownloads = registerPlugin("PdfDownloads");

const API_BASE = BASE_URL;
const REPORTES = {
  general: {
    titulo: "Resumen general",
    endpoint: "reportes.php",
    arreglo: null,
  },
  ventas: {
    titulo: "Reporte de ventas",
    endpoint: "ventas.php",
    arreglo: "ventas",
  },
  inventario: {
    titulo: "Reporte de inventario",
    endpoint: "inventario.php",
    arreglo: "productos",
  },
  clientes: {
    titulo: "Reporte de clientes",
    endpoint: "clientes.php",
    arreglo: "clientes",
  },
  proveedores: {
    titulo: "Reporte de proveedores",
    endpoint: "proveedores.php",
    arreglo: "proveedores",
  },
  gastos: {
    titulo: "Reporte de gastos",
    endpoint: "gastos.php",
    arreglo: "gastos",
  },
  compras: {
    titulo: "Reporte de compras",
    endpoint: "compras.php",
    arreglo: "compras",
  },
  movimientos: {
    titulo: "Reporte de movimientos de inventario",
    endpoint: "movimientos.php",
    arreglo: "movimientos",
  },
};

const ETIQUETAS = {
  total_ventas: "Cantidad de ventas",
  subtotal_ventas: "Subtotal de ventas",
  subtotal: "Subtotal",
  impuestos: "Impuestos",
  impuesto: "Impuesto",
  ingresos_totales: "Ingresos totales",
  total_productos: "Productos registrados",
  unidades_disponibles: "Unidades disponibles",
  productos_agotados: "Productos agotados",
  total_clientes: "Total de clientes",
  clientes_compradores: "Clientes compradores",
  total_compras: "Compras realizadas",
  ingresos_generados: "Ingresos generados",
  total_proveedores: "Total de proveedores",
  total_pedidos: "Total de pedidos",
  pedidos_recibidos: "Pedidos recibidos",
  pedidos_pendientes: "Pedidos pendientes",
  pedidos_cancelados: "Pedidos cancelados",
  total_comprado: "Total comprado",
  total_gastos: "Cantidad de gastos",
  valor_gastos: "Valor de gastos",
  valor_total_gastos: "Valor total de gastos",
  valor_recibido: "Valor recibido",
  valor_pendiente: "Valor pendiente",
  valor_cancelado: "Valor cancelado",
  total_movimientos: "Total de movimientos",
  total_entradas: "Entradas registradas",
  total_salidas: "Salidas registradas",
  unidades_entradas: "Unidades ingresadas",
  unidades_salidas: "Unidades retiradas",
};

const ETIQUETAS_COLUMNAS = {
  id_ventas: "N.º de venta",
  id_venta: "N.º de venta",
  id_productos: "ID producto",
  codigo_producto: "Código",
  nombre: "Nombre",
  nombre_producto: "Producto",
  categoria: "Categoría",
  marca: "Marca",
  peso: "Presentación",
  cantidad: "Cantidad",
  stock: "Existencias",
  estado: "Estado",
  precio_costo: "Precio de costo",
  precio_venta: "Precio de venta",
  porcentaje_venta: "Porcentaje de venta",
  fecha: "Fecha",
  fecha_compra: "Fecha de compra",
  fecha_gasto: "Fecha del gasto",
  fecha_movimiento: "Fecha del movimiento",
  cliente: "Cliente",
  nombre_cliente: "Cliente",
  documento: "Documento",
  telefono: "Teléfono",
  email: "Correo electrónico",
  direccion: "Dirección",
  proveedor: "Proveedor",
  nombre_proveedor: "Proveedor",
  vendedor: "Vendedor",
  usuario: "Usuario",
  medio_pago: "Medio de pago",
  tipo_pago: "Tipo de pago",
  subtotal: "Subtotal",
  impuesto: "Impuesto",
  total: "Total",
  total_compra: "Total de compra",
  metodo_pago: "Método de pago",
  concepto: "Concepto",
  descripcion: "Descripción",
  monto: "Monto",
  tipo_movimiento: "Tipo de movimiento",
  observacion: "Observación",
  fecha_caducidad: "Fecha de caducidad",
};

const FORMATO_MONEDA = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

function etiqueta(campo) {
  if (ETIQUETAS_COLUMNAS[campo]) {
    return ETIQUETAS_COLUMNAS[campo];
  }

  return campo
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function esCampoMonetario(campo) {
  return /(subtotal|impuesto|ingresos|valor|monto|precio|costo|comprado|total_compra)/i.test(
    campo
  );
}

function formatoValor(valor, campo = "") {
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }

  if (esCampoMonetario(campo) && !isNaN(Number(valor))) {
    return FORMATO_MONEDA.format(Number(valor));
  }

  if (
    typeof valor === "string" &&
    /^\d{4}-\d{2}-\d{2}/.test(valor)
  ) {
    return valor.replace("T", " ").substring(0, 19);
  }

  if (typeof valor === "object") {
    return JSON.stringify(valor);
  }

  return String(valor);
}

function tarjetasResumen(resumen) {
  if (!resumen || typeof resumen !== "object") {
    return [];
  }

  return Object.entries(resumen).map(([campo, valor]) => ({
    titulo: ETIQUETAS[campo] || etiqueta(campo),
    valor: formatoValor(valor, campo),
  }));
}

function obtenerFilas(respuesta, arreglo) {
  if (!arreglo) return [];

  return Array.isArray(respuesta?.[arreglo])
    ? respuesta[arreglo]
    : [];
}

export default function Reportes() {
  const [tipoReporte, setTipoReporte] = useState("general");
  const [respuesta, setRespuesta] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const [filtros, setFiltros] = useState({
    fecha_inicio: "",
    fecha_fin: "",
    buscar: "",
    estado: "",
    tipo: "",
  });

  const configuracion = REPORTES[tipoReporte];

  const filas = obtenerFilas(
    respuesta,
    configuracion.arreglo
  );

  const resumen = tarjetasResumen(
    tipoReporte === "general"
      ? null
      : respuesta?.resumen
  );

  async function cargarReporte(tipo = tipoReporte, filtrosActuales = filtros) {
    setCargando(true);
    setError("");
    setRespuesta(null);

    try {
      const configuracionActual = REPORTES[tipo];

      const parametros = new URLSearchParams();

      Object.entries(filtrosActuales).forEach(([campo, valor]) => {
        if (valor.trim() !== "") {
          parametros.append(campo, valor);
        }
      });

      const consulta = parametros.toString();

      const url = `${API_BASE}/reportes/${configuracionActual.endpoint}${
        consulta ? `?${consulta}` : ""
      }`;

      const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "No fue posible consultar el reporte."
        );
      }

      setRespuesta(data);
    } catch (err) {
      console.error("Error al consultar reporte:", err);
      setError(
        err.message ||
          "Ocurrió un error al cargar el reporte. Verifica la conexión con el servidor."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarReporte("general", {
      fecha_inicio: "",
      fecha_fin: "",
      buscar: "",
      estado: "",
      tipo: "",
    });
  }, []);

  function cambiarReporte(evento) {
    const nuevoTipo = evento.target.value;

    setTipoReporte(nuevoTipo);

    const filtrosVacios = {
      fecha_inicio: "",
      fecha_fin: "",
      buscar: "",
      estado: "",
      tipo: "",
    };

    setFiltros(filtrosVacios);
    cargarReporte(nuevoTipo, filtrosVacios);
  }

  function cambiarFiltro(evento) {
    const { name, value } = evento.target;

    setFiltros((anteriores) => ({
      ...anteriores,
      [name]: value,
    }));
  }

  function limpiarFiltros() {
    const filtrosVacios = {
      fecha_inicio: "",
      fecha_fin: "",
      buscar: "",
      estado: "",
      tipo: "",
    };

    setFiltros(filtrosVacios);
    cargarReporte(tipoReporte, filtrosVacios);
  }

  
async function exportarPDF() {
  const elemento = document.getElementById("reporte-para-imprimir");

  if (!elemento) {
    alert("No se encontró el contenido del reporte.");
    return;
  }

  try {
    await document.fonts.ready;

    const canvas = await html2canvas(elemento, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const anchoPagina = pdf.internal.pageSize.getWidth();
    const altoPagina = pdf.internal.pageSize.getHeight();

    const altoPorPagina = Math.floor(
      (canvas.width * altoPagina) / anchoPagina
    );

    let desplazamiento = 0;
    let numeroPagina = 0;

    while (desplazamiento < canvas.height) {
      const altoRecorte = Math.min(
        altoPorPagina,
        canvas.height - desplazamiento
      );

      const paginaCanvas = document.createElement("canvas");
      paginaCanvas.width = canvas.width;
      paginaCanvas.height = altoRecorte;

      const contexto = paginaCanvas.getContext("2d");

      contexto.drawImage(
        canvas,
        0,
        desplazamiento,
        canvas.width,
        altoRecorte,
        0,
        0,
        canvas.width,
        altoRecorte
      );

      if (numeroPagina > 0) {
        pdf.addPage("a4", "landscape");
      }

      const imagen = paginaCanvas.toDataURL("image/jpeg", 0.92);
      const altoImagen = (altoRecorte * anchoPagina) / canvas.width;

      pdf.addImage(
        imagen,
        "JPEG",
        0,
        0,
        anchoPagina,
        altoImagen
      );

      desplazamiento += altoRecorte;
      numeroPagina++;
    }

    const fecha = new Date().toISOString().slice(0, 10);

    const nombreReporte = configuracion.titulo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

    const nombreArchivo = `FARMACARE_${nombreReporte}_${fecha}.pdf`;

    if (Capacitor.isNativePlatform()) {
      const base64 = pdf.output("datauristring").split(",")[1];

      await PdfDownloads.savePdf({
        data: base64,
        fileName: nombreArchivo,
      });

      alert(`PDF guardado correctamente en Descargas:\n${nombreArchivo}`);
    } else {
      pdf.save(nombreArchivo);
    }
  } catch (err) {
    console.error("Error al exportar PDF:", err);
    alert("No se pudo generar o guardar el PDF. Revisa la consola para más detalles.");
  }
}

  function renderResumenGeneral() {
    if (!respuesta) return null;

    const grupos = [
      {
        titulo: "Ventas",
        datos: respuesta.ventas,
      },
      {
        titulo: "Inventario",
        datos: respuesta.inventario,
      },
      {
        titulo: "Gastos",
        datos: respuesta.gastos,
      },
      {
        titulo: "Compras y pedidos",
        datos: respuesta.compras,
      },
      {
        titulo: "Otros registros",
        datos: {
          total_clientes: respuesta.total_clientes,
          total_proveedores: respuesta.total_proveedores,
        },
      },
    ];

    return (
      <div className="row g-3">
        {grupos.map((grupo) => (
          <div className="col-12 col-md-6" key={grupo.titulo}>
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-header bg-light">
                <strong>{grupo.titulo}</strong>
              </div>

              <div className="card-body">
                {Object.entries(grupo.datos || {}).map(
                  ([campo, valor]) => (
                    <div
                      key={campo}
                      className="d-flex justify-content-between align-items-center border-bottom py-2 gap-3"
                    >
                      <span className="text-secondary">
                        {ETIQUETAS[campo] || etiqueta(campo)}
                      </span>

                      <strong className="text-end">
                        {formatoValor(valor, campo)}
                      </strong>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderTabla() {
    if (filas.length === 0) {
      return (
        <div className="alert alert-info text-center mt-3">
          No se encontraron registros para este reporte.
        </div>
      );
    }

    const columnas = Object.keys(filas[0]);

    return (
      <div className="table-responsive mt-3">
        <table className="table table-bordered table-striped table-hover align-middle">
          <thead className="table-light">
            <tr>
              {columnas.map((columna) => (
                <th key={columna}>{etiqueta(columna)}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filas.map((fila, indice) => (
              <tr key={fila.id || fila.id_ventas || fila.id_productos || indice}>
                {columnas.map((columna) => (
                  <td key={columna}>
                    {formatoValor(fila[columna], columna)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="container-fluid py-3">
      
<style>{`
  @page {
    size: A4 landscape;
    margin: 15mm;
  }

  @media print {
    html, body {
      width: 100%;
      background: #fff !important;
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 11pt !important;
      color: #222 !important;
    }

    body * {
      visibility: hidden !important;
    }

    #reporte-para-imprimir,
    #reporte-para-imprimir * {
      visibility: visible !important;
    }

    #reporte-para-imprimir {
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      background: #fff !important;
      color: #222 !important;
      font-size: 11pt !important;
    }

    #reporte-para-imprimir h2 {
      font-size: 21pt !important;
      margin-bottom: 8px !important;
    }

    #reporte-para-imprimir h4 {
      font-size: 16pt !important;
      margin-bottom: 6px !important;
    }

    #reporte-para-imprimir h5 {
      font-size: 12pt !important;
      font-weight: bold !important;
    }

    #reporte-para-imprimir p,
    #reporte-para-imprimir small {
      font-size: 10pt !important;
    }

    #reporte-para-imprimir .table-responsive {
      overflow: visible !important;
    }

    #reporte-para-imprimir table {
      width: 100% !important;
      border-collapse: collapse !important;
      font-size: 10pt !important;
      table-layout: auto !important;
    }

    #reporte-para-imprimir thead {
      display: table-header-group !important;
    }

    #reporte-para-imprimir tr {
      break-inside: avoid !important;
    }

    #reporte-para-imprimir th,
    #reporte-para-imprimir td {
      padding: 7px 6px !important;
      border: 1px solid #999 !important;
      color: #222 !important;
      vertical-align: middle !important;
      overflow-wrap: anywhere !important;
    }

    #reporte-para-imprimir th {
      font-weight: bold !important;
      background: #eaf2fb !important;
    }

    #reporte-para-imprimir .card {
      break-inside: avoid !important;
      box-shadow: none !important;
      border: 1px solid #ccc !important;
    }

    .no-imprimir {
      display: none !important;
    }

    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`}</style>


      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4 no-imprimir">
        <div>
          <h2 className="mb-1" style={{ color: "#17416f" }}>
            Reportes e Informes
          </h2>

          <p className="text-secondary mb-0">
            Consulta y exporta la información de FARMACARE.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-success"
          onClick={exportarPDF}
          disabled={!respuesta || cargando}
        >
          <i className="bi bi-file-earmark-pdf me-2"></i>
          Exportar a PDF
        </button>
      </div>

      <div className="card border-0 shadow-sm mb-4 no-imprimir">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-5">
              <label className="form-label fw-semibold">
                Seleccionar reporte
              </label>

              <select
                className="form-select"
                value={tipoReporte}
                onChange={cambiarReporte}
              >
                {Object.entries(REPORTES).map(([clave, reporte]) => (
                  <option key={clave} value={clave}>
                    {reporte.titulo}
                  </option>
                ))}
              </select>
            </div>

            {(tipoReporte === "ventas" ||
              tipoReporte === "gastos" ||
              tipoReporte === "compras" ||
              tipoReporte === "movimientos") && (
              <>
                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold">
                    Fecha inicial
                  </label>

                  <input
                    type="date"
                    className="form-control"
                    name="fecha_inicio"
                    value={filtros.fecha_inicio}
                    onChange={cambiarFiltro}
                  />
                </div>

                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold">
                    Fecha final
                  </label>

                  <input
                    type="date"
                    className="form-control"
                    name="fecha_fin"
                    value={filtros.fecha_fin}
                    onChange={cambiarFiltro}
                  />
                </div>
              </>
            )}

            {(tipoReporte === "clientes" ||
              tipoReporte === "proveedores") && (
              <div className="col-12 col-md-5">
                <label className="form-label fw-semibold">
                  Buscar
                </label>

                <input
                  type="text"
                  className="form-control"
                  name="buscar"
                  value={filtros.buscar}
                  onChange={cambiarFiltro}
                  placeholder={
                    tipoReporte === "clientes"
                      ? "Nombre o documento del cliente"
                      : "Nombre, teléfono o correo del proveedor"
                  }
                />
              </div>
            )}

            {tipoReporte === "inventario" && (
              <div className="col-12 col-md-3">
                <label className="form-label fw-semibold">
                  Estado del inventario
                </label>

                <select
                  className="form-select"
                  name="estado"
                  value={filtros.estado}
                  onChange={cambiarFiltro}
                >
                  <option value="">Todos</option>
                  <option value="DISPONIBLE">Disponible</option>
                  <option value="AGOTADO">Agotado</option>
                </select>
              </div>
            )}

            {tipoReporte === "compras" && (
              <div className="col-12 col-md-3">
                <label className="form-label fw-semibold">
                  Estado del pedido
                </label>

                <select
                  className="form-select"
                  name="estado"
                  value={filtros.estado}
                  onChange={cambiarFiltro}
                >
                  <option value="">Todos</option>
                  <option value="RECIBIDO">Recibido</option>
                  <option value="PENDIENTE">Pendiente</option>
                  <option value="CANCELADO">Cancelado</option>
                </select>
              </div>
            )}

            {tipoReporte === "movimientos" && (
              <div className="col-12 col-md-3">
                <label className="form-label fw-semibold">
                  Tipo de movimiento
                </label>

                <select
                  className="form-select"
                  name="tipo"
                  value={filtros.tipo}
                  onChange={cambiarFiltro}
                >
                  <option value="">Todos</option>
                  <option value="ENTRADA">Entrada</option>
                  <option value="SALIDA">Salida</option>
                </select>
              </div>
            )}

            <div className="col-12 d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => cargarReporte()}
                disabled={cargando}
              >
                <i className="bi bi-search me-2"></i>
                Consultar reporte
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={limpiarFiltros}
                disabled={cargando}
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        </div>
      </div>

      {cargando && (
        <div className="text-center py-5">
          <div
            className="spinner-border"
            role="status"
            style={{ color: "#17416f" }}
          ></div>

          <p className="mt-2 text-secondary">
            Consultando información...
          </p>
        </div>
      )}

      {error && !cargando && (
        <div className="alert alert-danger" role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      {respuesta && !cargando && !error && (
        <div id="reporte-para-imprimir">
          <div className="text-center mb-4">
            <img
              src="/logo-farmacare.jpg"
              alt="Logo FARMACARE"
              style={{
                maxWidth: "130px",
                maxHeight: "75px",
                objectFit: "contain",
                marginBottom: "10px",
              }}
              onError={(evento) => {
                evento.currentTarget.style.display = "none";
              }}
            />

            <h2 style={{ color: "#17416f" }}>FARMACARE</h2>

            <h4>{configuracion.titulo}</h4>

            <p className="text-secondary mb-1">
              Sistema de gestión farmacéutica
            </p>

            <small>
              Fecha de generación: {new Date().toLocaleString("es-CO")}
            </small>
          </div>

          {tipoReporte === "general" ? (
            renderResumenGeneral()
          ) : (
            <>
              {resumen.length > 0 && (
                <div className="row g-3 mb-3">
                  {resumen.map((tarjeta, indice) => (
                    <div
                      className="col-12 col-sm-6 col-lg-3"
                      key={`${tarjeta.titulo}-${indice}`}
                    >
                      <div className="card h-100 border-0 shadow-sm">
                        <div className="card-body">
                          <p className="text-secondary mb-2">
                            {tarjeta.titulo}
                          </p>

                          <h5
                            className="mb-0"
                            style={{ color: "#17416f" }}
                          >
                            {tarjeta.valor}
                          </h5>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <h5 className="mt-4 mb-2">
                Detalle del reporte
              </h5>

              {renderTabla()}
            </>
          )}

          <div className="text-center mt-4">
            <small className="text-secondary">
              FARMACARE - Reporte generado por el sistema.
            </small>
          </div>
        </div>
      )}

      <div className="text-secondary small mt-3 no-imprimir">
        Para guardar el reporte en PDF, selecciona «Exportar a PDF» y,
        en la ventana de impresión del navegador, elige «Guardar como PDF».
      </div>
    </div>
  );
}