// Cliente HTTP base. Es el único lugar del frontend que usa fetch.
// La URL de la API sale de la variable de entorno VITE_API_URL (archivo frontend/.env).

const API_URL = import.meta.env.VITE_API_URL;

// Error de la API con el formato del backend: { error: { mensaje, detalles } }.
// status es null cuando no hubo respuesta del servidor (por ejemplo, sin conexión).
export class ApiError extends Error {
  constructor(mensaje, { status = null, detalles } = {}) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles;
  }
}

function obtenerUrlBase() {
  if (!API_URL) {
    throw new ApiError('Falta configurar la variable de entorno VITE_API_URL en frontend/.env.');
  }
  return API_URL.replace(/\/+$/, '');
}

// Realiza una solicitud a la API y devuelve el contenido de "data".
// Si la API responde con error, lanza un ApiError con el mensaje y los detalles del backend.
export async function solicitar(ruta, { metodo = 'GET', cuerpo } = {}) {
  const opciones = { method: metodo, headers: {} };
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }

  let respuesta;
  try {
    respuesta = await fetch(`${obtenerUrlBase()}${ruta}`, opciones);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'No se pudo conectar con el servidor. Verificá que el backend esté en funcionamiento.'
    );
  }

  let contenido = null;
  try {
    contenido = await respuesta.json();
  } catch {
    // La respuesta no trae JSON: se informa más abajo según el código HTTP.
  }

  if (!respuesta.ok) {
    const error = contenido?.error;
    throw new ApiError(
      error?.mensaje ?? `El servidor respondió con un error (HTTP ${respuesta.status}).`,
      { status: respuesta.status, detalles: error?.detalles }
    );
  }

  if (!contenido || !('data' in contenido)) {
    throw new ApiError('La respuesta del servidor no tiene el formato esperado.', {
      status: respuesta.status,
    });
  }

  return contenido.data;
}
