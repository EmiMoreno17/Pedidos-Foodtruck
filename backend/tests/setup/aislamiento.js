// Control de aislamiento: los tests solo pueden conectarse a la base temporal local.
// Nunca a MongoDB Atlas ni a la base real "foodtruck".

export const NOMBRE_BASE_TEST = 'foodtruck_test';

const SERVIDORES_LOCALES = ['127.0.0.1', 'localhost'];

function rechazar(motivo) {
  throw new Error(`Conexión de test rechazada: ${motivo}. Los tests solo usan la instancia temporal de MongoDB.`);
}

// Devuelve la dirección si es segura para los tests; si no, lanza un error.
export function verificarUriDePrueba(uri) {
  if (typeof uri !== 'string' || uri.trim() === '') {
    rechazar('no se recibió la dirección de la instancia temporal');
  }

  let url;
  try {
    url = new URL(uri);
  } catch {
    rechazar('la dirección no tiene un formato válido');
  }

  // mongodb+srv:// es el formato de MongoDB Atlas.
  if (url.protocol !== 'mongodb:') {
    rechazar(`el protocolo "${url.protocol}" no corresponde a una instancia local`);
  }

  if (!SERVIDORES_LOCALES.includes(url.hostname)) {
    rechazar(`el servidor "${url.hostname}" no es local`);
  }

  const base = url.pathname.replace(/^\//, '');
  if (base !== NOMBRE_BASE_TEST) {
    rechazar(`la base "${base}" no es "${NOMBRE_BASE_TEST}"`);
  }

  return uri;
}
