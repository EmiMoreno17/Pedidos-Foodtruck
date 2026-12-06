import { hayConexionDB } from '../config/db.js';
import { HttpError } from '../utils/HttpError.js';

// Indica que el servidor está en funcionamiento y conectado a MongoDB.
// Sin conexión con la base responde 503 (el manejador de errores arma la respuesta).
export function obtenerEstado(req, res) {
  if (!hayConexionDB()) {
    throw new HttpError(503, 'El servidor funciona, pero no hay conexión con la base de datos.');
  }
  res.status(200).json({ data: { estado: 'ok' } });
}
