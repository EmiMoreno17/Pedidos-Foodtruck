// Manejo central de errores. Todas las respuestas de error usan el formato:
// { error: { mensaje, detalles? } }
// Express reconoce un manejador de errores porque recibe 4 parámetros.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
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
