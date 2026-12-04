// Indica que el servidor está en funcionamiento.
export function obtenerEstado(req, res) {
  res.status(200).json({ data: { estado: 'ok' } });
}
