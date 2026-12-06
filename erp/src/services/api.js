

/*
 * Servicio API de FARMACARE.
 * Compatible con navegador y aplicación Android.
 */

import { Capacitor } from "@capacitor/core";

// =============================================
// CONFIGURACIÓN DEL SERVIDOR
// =============================================

const ES_ANDROID = Capacitor.isNativePlatform();

const SERVIDOR = window.location.port === "5175"
  ? "http://localhost"
  : window.location.origin;

export const BASE_URL = ES_ANDROID
  ? "http://10.204.83.159/farmacare_entrega/backend"
  : `${SERVIDOR}/farmacare_entrega/backend`;
// =============================================
// FUNCIÓN PARA CONSULTAR CLIENTES
// =============================================

export async function obtenerClientes() {
  const response = await fetch(
    `${BASE_URL}/clientes/listar.php`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  if (!response.ok) {
    throw new Error("No se pudieron consultar los clientes.");
  }

  return await response.json();
}

// =============================================
// REGISTRAR UN CLIENTE NUEVO
// =============================================

export async function guardarCliente(cliente) {
  const response = await fetch(
    `${BASE_URL}/clientes/guardar.php`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cliente),
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo registrar el cliente.");
  }

  return await response.json();
}

// =============================================
// ACTUALIZAR UN CLIENTE
// =============================================

export async function actualizarCliente(cliente) {
  const response = await fetch(
    `${BASE_URL}/clientes/actualizar.php`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cliente),
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo actualizar el cliente.");
  }

  return await response.json();
}

// =============================================
// EDITAR UN CLIENTE
// =============================================

export async function editarCliente(cliente) {
  const response = await fetch(
    `${BASE_URL}/clientes/editar.php`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cliente),
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo editar el cliente.");
  }

  return await response.json();
}

// =============================================
// ELIMINAR UN CLIENTE
// =============================================

export async function eliminarCliente(id) {
  const response = await fetch(
    `${BASE_URL}/clientes/eliminar.php`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id }),
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo eliminar el cliente.");
  }

  return await response.json();
}

