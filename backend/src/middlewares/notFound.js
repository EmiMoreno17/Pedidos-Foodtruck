// Responde a cualquier ruta que no coincida con las definidas.
export function notFound(req, res) {
  res.status(404).json({
    error: { mensaje: `No existe la ruta ${req.method} ${req.originalUrl}.` },
  });
}
