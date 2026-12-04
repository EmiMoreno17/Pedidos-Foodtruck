import mongoose from 'mongoose';
import { HttpError } from '../utils/HttpError.js';

// Manejo central de errores. Todas las respuestas de error usan el formato:
// { error: { mensaje, detalles? } }
// Express reconoce un manejador de errores porque recibe 4 parámetros.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Errores previstos, lanzados por los services con su código HTTP.
  if (err instanceof HttpError) {
    const error = { mensaje: err.message };
    if (err.detalles !== undefined) {
      error.detalles = err.detalles;
    }
    return res.status(err.status).json({ error });
  }

  // Red de seguridad: datos que el service no rechazó pero no cumplen el esquema de Mongoose.
  if (err instanceof mongoose.Error.ValidationError) {
    const detalles = Object.values(err.errors).map((e) => ({ campo: e.path, mensaje: e.message }));
    return res.status(400).json({
      error: { mensaje: 'Los datos no son válidos.', detalles },
    });
  }

  // Cuerpo de la solicitud con JSON mal formado (lo detecta express.json()).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { mensaje: 'El cuerpo de la solicitud no es un JSON válido.' },
    });
  }

  // Otros errores de la solicitud detectados por Express (por ejemplo, cuerpo demasiado grande).
  if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      error: { mensaje: 'La solicitud no es válida.' },
    });
  }

  // Error no previsto: se registra el detalle en la consola y no se expone al cliente.
  console.error(err);
  return res.status(500).json({
    error: { mensaje: 'Error interno del servidor.' },
  });
}
