
import { useEffect, useState } from "react";
import { Modal } from "bootstrap";
import { BASE_URL } from "../services/api";

const API = `${BASE_URL}/productos/`;

const formularioInicial = {
    codigo_producto: "",
    nombre: "",
    categoria: "",
    precio_costo: "",
    porcentaje_venta: "",
    categorias_id_categoria: "1",
    marca: "",
    peso: "",
    imagen: "",
};

export default function Productos() {
    const [productos, setProductos] = useState([]);
    const [productosInactivos, setProductosInactivos] = useState([]);

    const [formulario, setFormulario] = useState({
        ...formularioInicial,
    });

    const [cargando, setCargando] = useState(true);
    const [cargandoInactivos, setCargandoInactivos] = useState(false);

    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState("");

    const [editandoId, setEditandoId] = useState(null);
    const [mostrarInactivos, setMostrarInactivos] = useState(false);

    // Cargar productos activos
    async function cargarProductos() {
        try {
            setCargando(true);

            const respuesta = await fetch(API + "listar.php");
            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                throw new Error(
                    datos.message || datos.mensaje ||
                    "No fue posible cargar los productos."
                );
            }

            setProductos(datos.productos || []);
            setError("");

        } catch (e) {
            setError(e.message || "Error al cargar los productos.");
        } finally {
            setCargando(false);
        }
    }

    // Cargar productos inactivos
    async function cargarProductosInactivos() {
        try {
            setCargandoInactivos(true);

            const respuesta = await fetch(
                API + "listar_inactivos.php"
            );

            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                throw new Error(
                    datos.message || datos.mensaje ||
                    "No fue posible cargar los productos inactivos."
                );
            }

            setProductosInactivos(datos.productos || []);

        } catch (e) {
            setError(e.message || "Error al cargar productos inactivos.");
        } finally {
            setCargandoInactivos(false);
        }
    }

    useEffect(() => {
        cargarProductos();
    }, []);

    // Mostrar u ocultar productos inactivos
    async function alternarInactivos() {
        const nuevoEstado = !mostrarInactivos;

        setMostrarInactivos(nuevoEstado);
        setMensaje("");
        setError("");

        if (nuevoEstado) {
            await cargarProductosInactivos();
        }
    }

    // Actualizar campos
    function cambiarCampo(e) {
        setFormulario((anterior) => ({
            ...anterior,
            [e.target.name]: e.target.value,
        }));
    }

    // Abrir formulario para registrar un producto nuevo
    function prepararNuevo() {
        setEditandoId(null);
        setFormulario({ ...formularioInicial });
        setMensaje("");
        setError("");

        const elemento = document.getElementById("productoModal");
        if (elemento) {
            Modal.getOrCreateInstance(elemento).show();
        }
    }

    // Cerrar formulario emergente
    function cerrarModal() {
        const elemento = document.getElementById("productoModal");
        if (elemento) {
            Modal.getOrCreateInstance(elemento).hide();
        }
    }

    // Preparar edición
    function prepararEdicion(p) {
        setEditandoId(Number(p.id_productos));

        setFormulario({
            codigo_producto: p.codigo_producto || "",
            nombre: p.nombre || "",
            categoria: p.categoria || "",
            precio_costo: p.precio_costo ?? "",
            porcentaje_venta: p.porcentaje_venta ?? "",
            categorias_id_categoria: String(
                p.categorias_id_categoria || "1"
            ),
            marca: p.marca || "",
            peso: p.peso || "",
            imagen: p.imagen || "",
        });

        setMensaje("");
        setError("");

        const elemento = document.getElementById("productoModal");
        if (elemento) {
            Modal.getOrCreateInstance(elemento).show();
        }
    }

    // Cancelar edición
    function cancelarEdicion() {
        cerrarModal();
        setEditandoId(null);
        setFormulario({ ...formularioInicial });
        setMensaje("");
        setError("");
    }

    // Eliminar producto (eliminación lógica)
    async function eliminarProducto(id) {
        const confirmar = window.confirm(
            "¿Estás seguro de que deseas desactivar este producto?"
        );

        if (!confirmar) return;

        setMensaje("");
        setError("");

        try {
            const respuesta = await fetch(API + "eliminar.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id_productos: id,
                }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                throw new Error(
                    datos.message || datos.mensaje ||
                    "No fue posible desactivar el producto."
                );
            }

            if (Number(editandoId) === Number(id)) {
                setEditandoId(null);
                setFormulario({ ...formularioInicial });
            }

            await cargarProductos();

            if (mostrarInactivos) {
                await cargarProductosInactivos();
            }

            setMensaje(
                datos.message || datos.mensaje ||
                "Producto desactivado correctamente."
            );

        } catch (e) {
            console.error("Error al desactivar producto:", e);
            setError(e.message || "No se pudo conectar con el servidor.");
        }
    }

    // Reactivar producto
    async function reactivarProducto(id) {
        const confirmar = window.confirm(
            "¿Deseas reactivar este producto?"
        );

        if (!confirmar) return;

        setMensaje("");
        setError("");

        try {
            const respuesta = await fetch(API + "reactivar.php", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id_productos: id,
                }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                throw new Error(
                    datos.message || datos.mensaje ||
                    "No fue posible reactivar el producto."
                );
            }

            await cargarProductos();
            await cargarProductosInactivos();

            setMensaje(
                datos.message || datos.mensaje ||
                "Producto reactivado correctamente."
            );

        } catch (e) {
            console.error("Error al reactivar producto:", e);
            setError(e.message || "No se pudo conectar con el servidor.");
        }
    }

    // Registrar o actualizar producto
    async function guardarProducto(e) {
        e.preventDefault();

        setMensaje("");
        setError("");

        const editando = editandoId !== null;

        // Validar precio de costo
        if (
            formulario.precio_costo === "" ||
            !Number.isFinite(Number(formulario.precio_costo)) ||
            Number(formulario.precio_costo) <= 0
        ) {
            setError(
                "Ingresa un precio de costo válido y mayor que cero."
            );
            return;
        }

        const datosProducto = {
            ...formulario,
            precio_costo: Number(formulario.precio_costo),
            porcentaje_venta: Number(formulario.porcentaje_venta),
            categorias_id_categoria: Number(
                formulario.categorias_id_categoria
            ),
        };

        if (editando) {
            datosProducto.id_productos = editandoId;
        }

        try {
            const respuesta = await fetch(
                API + (editando ? "actualizar.php" : "registrar.php"),
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(datosProducto),
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.success) {
                throw new Error(
                    datos.message || datos.mensaje ||
                    "No fue posible guardar el producto."
                );
            }

            cerrarModal();
            setEditandoId(null);
            setFormulario({ ...formularioInicial });

            await cargarProductos();

            setMensaje(
                datos.message || datos.mensaje ||
                "Producto guardado correctamente."
            );

        } catch (e) {
            console.error("Error al guardar producto:", e);
            setError(e.message || "Error al guardar el producto.");
        }
    }

    return (
        <div className="container py-4">

            <h2 className="mb-4">Gestión de Productos</h2>

            {mensaje && (
                <div className="alert alert-success" role="status">
                    {mensaje}
                </div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {/* ACCIONES DEL MÓDULO */}
            <div className="d-flex flex-wrap gap-2 mb-4">
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={prepararNuevo}
                >
                    + Nuevo producto
                </button>

                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={cargarProductos}
                >
                    Actualizar listado
                </button>
            </div>

            {/* FORMULARIO EMERGENTE */}
            <div
                className="modal fade"
                id="productoModal"
                tabIndex="-1"
                aria-labelledby="productoModalLabel"
                aria-hidden="true"
            >
                <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                    <div className="modal-content">

                        {/* ENCABEZADO */}
                        <div className="modal-header">
                            <h5 className="modal-title" id="productoModalLabel">
                                {editandoId !== null
                                    ? "Editar producto"
                                    : "Registrar producto"}
                            </h5>

                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Cerrar"
                                onClick={cancelarEdicion}
                            />
                        </div>

                        {/* FORMULARIO */}
                        <form onSubmit={guardarProducto}>

                            {/* CUERPO DEL MODAL */}
                            <div className="modal-body">

                                <div className="row g-3">

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Código
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="codigo_producto"
                                            value={formulario.codigo_producto}
                                            onChange={cambiarCampo}
                                            maxLength="45"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Nombre
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="nombre"
                                            value={formulario.nombre}
                                            onChange={cambiarCampo}
                                            maxLength="45"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Categoría
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="categoria"
                                            value={formulario.categoria}
                                            onChange={cambiarCampo}
                                            maxLength="60"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Precio de costo ($)
                                        </label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            name="precio_costo"
                                            value={formulario.precio_costo}
                                            onChange={cambiarCampo}
                                            min="0.01"
                                            step="0.01"
                                            placeholder="Ej: 5000"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Porcentaje de venta
                                        </label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            name="porcentaje_venta"
                                            value={formulario.porcentaje_venta}
                                            onChange={cambiarCampo}
                                            min="0"
                                            max="999999.99"
                                            step="0.01"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            ID de categoría
                                        </label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            name="categorias_id_categoria"
                                            value={formulario.categorias_id_categoria}
                                            onChange={cambiarCampo}
                                            min="1"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Marca
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="marca"
                                            value={formulario.marca}
                                            onChange={cambiarCampo}
                                            maxLength="45"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Peso o presentación
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="peso"
                                            value={formulario.peso}
                                            onChange={cambiarCampo}
                                            maxLength="45"
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Imagen (opcional)
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="imagen"
                                            value={formulario.imagen}
                                            onChange={cambiarCampo}
                                            maxLength="255"
                                            placeholder="Ruta o URL de la imagen"
                                        />
                                    </div>

                                </div>
                            </div>

                            {/* PIE DEL MODAL */}
                            <div className="modal-footer">

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={cancelarEdicion}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                >
                                    {editandoId !== null
                                        ? "Guardar cambios"
                                        : "Registrar producto"}
                                </button>

                            </div>
                        </form>

                    </div>
                </div>
            </div>

            {/* BOTÓN PARA MOSTRAR PRODUCTOS INACTIVOS */}
            <div className="d-flex justify-content-between align-items-center mb-3">

                <h5 className="mb-0">
                    Productos registrados
                </h5>

                <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={alternarInactivos}
                >
                    {mostrarInactivos
                        ? "Ocultar productos inactivos"
                        : "Productos inactivos"}
                </button>

            </div>

            {/* TABLA DE PRODUCTOS ACTIVOS */}
            <div className="card shadow-sm mb-4">

                <div className="card-header">
                    <strong>Productos activos</strong>
                </div>

                <div className="table-responsive">

                    <table className="table table-striped table-hover mb-0">

                        <thead className="table-light">
                            <tr>
                                <th>ID</th>
                                <th>Código</th>
                                <th>Nombre</th>
                                <th>Categoría</th>
                                <th>Precio de costo</th>
                                <th>% venta</th>
                                <th>Marca</th>
                                <th>Peso</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>

                        <tbody>

                            {cargando ? (
                                <tr>
                                    <td colSpan="9" className="text-center">
                                        Cargando productos...
                                    </td>
                                </tr>
                            ) : productos.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="text-center">
                                        No hay productos registrados.
                                    </td>
                                </tr>
                            ) : (
                                productos.map((p) => (
                                    <tr key={p.id_productos}>

                                        <td>{p.id_productos}</td>
                                        <td>{p.codigo_producto}</td>
                                        <td>{p.nombre}</td>
                                        <td>{p.categoria}</td>

                                        <td>
                                            ${Number(
                                                p.precio_costo || 0
                                            ).toLocaleString("es-CO")}
                                        </td>

                                        <td>{p.porcentaje_venta}</td>
                                        <td>{p.marca}</td>
                                        <td>{p.peso}</td>

                                        <td>
                                            <div className="d-flex gap-2">

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary"
                                                    onClick={() =>
                                                        prepararEdicion(p)
                                                    }
                                                >
                                                    Editar
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() =>
                                                        eliminarProducto(
                                                            p.id_productos
                                                        )
                                                    }
                                                >
                                                    Desactivar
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

            {/* TABLA DE PRODUCTOS INACTIVOS */}
            {mostrarInactivos && (
                <div className="card shadow-sm mb-4">

                    <div className="card-header d-flex justify-content-between align-items-center">
                        <strong>Productos inactivos</strong>

                        <span className="badge bg-secondary">
                            {productosInactivos.length} productos
                        </span>
                    </div>

                    <div className="table-responsive">

                        <table className="table table-striped table-hover mb-0">

                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Código</th>
                                    <th>Nombre</th>
                                    <th>Categoría</th>
                                    <th>Precio de costo</th>
                                    <th>Marca</th>
                                    <th>Peso</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>

                            <tbody>

                                {cargandoInactivos ? (
                                    <tr>
                                        <td colSpan="8" className="text-center">
                                            Cargando productos inactivos...
                                        </td>
                                    </tr>
                                ) : productosInactivos.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="text-center">
                                            No hay productos inactivos.
                                        </td>
                                    </tr>
                                ) : (
                                    productosInactivos.map((p) => (
                                        <tr key={p.id_productos}>

                                            <td>{p.id_productos}</td>
                                            <td>{p.codigo_producto}</td>
                                            <td>{p.nombre}</td>
                                            <td>{p.categoria}</td>

                                            <td>
                                                ${Number(
                                                    p.precio_costo || 0
                                                ).toLocaleString("es-CO")}
                                            </td>

                                            <td>{p.marca}</td>
                                            <td>{p.peso}</td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-success"
                                                    onClick={() =>
                                                        reactivarProducto(
                                                            p.id_productos
                                                        )
                                                    }
                                                >
                                                    Reactivar
                                                </button>
                                            </td>

                                        </tr>
                                    ))
                                )}

                            </tbody>

                        </table>
                    </div>
                </div>
            )}

        </div>
    );
}
