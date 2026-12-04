import { useRef, useState } from 'react';
import { avanzarEstado } from '../services/pedidosService.js';
import { estadoSiguiente, etiquetaEstado } from '../utils/estados.js';
import { formatearFecha, formatearPrecio } from '../utils/formato.js';

// Un pedido con su cliente, fecha, estado, ítems y total (HU-06).
// Si permitirAvance es true, muestra el botón para pasar al estado siguiente:
// - onIniciarAvance() se llama al presionar el botón (por ejemplo, para ocultar avisos anteriores);
// - onEstadoAvanzado(pedido) se llama con el pedido actualizado que devolvió el backend;
// - onAvanceRechazado() se llama si el backend rechazó el avance, para volver a consultar el estado real.
export function TarjetaPedido({
  pedido,
  permitirAvance = false,
  onIniciarAvance,
  onEstadoAvanzado,
  onAvanceRechazado,
}) {
  const [avanzando, setAvanzando] = useState(false);
  const [error, setError] = useState(null);
  // Evita un segundo envío si se hace doble clic antes de que se actualice la pantalla.
  const avanzandoRef = useRef(false);

  const siguiente = estadoSiguiente(pedido.estado);

  async function avanzar() {
    if (avanzandoRef.current || siguiente === null) {
      return;
    }
    avanzandoRef.current = true;
    setAvanzando(true);
    setError(null);
    onIniciarAvance?.();

    try {
      const actualizado = await avanzarEstado(pedido._id, siguiente);
      onEstadoAvanzado?.(actualizado);
    } catch (errorApi) {
      setError(errorApi.message);
      // Un 409 o 404 indica que el pedido cambió o ya no está: se vuelve a consultar.
      if (errorApi.status !== null) {
        onAvanceRechazado?.();
      }
    } finally {
      avanzandoRef.current = false;
      setAvanzando(false);
    }
  }

  return (
    <article className="tarjeta-pedido">
      <header className="tarjeta-pedido-encabezado">
        <h3>{pedido.cliente}</h3>
        <span className={`estado estado-${pedido.estado}`}>{etiquetaEstado(pedido.estado)}</span>
        <time dateTime={pedido.createdAt}>{formatearFecha(pedido.createdAt)}</time>
      </header>

      <ul className="tarjeta-pedido-items">
        {pedido.items.map((item, indice) => (
          <li key={indice}>
            <span>
              {item.cantidad} × {item.nombre}
            </span>
            <span className="texto-suave">{formatearPrecio(item.precioUnitario)} c/u</span>
            <span>{formatearPrecio(item.cantidad * item.precioUnitario)}</span>
          </li>
        ))}
      </ul>

      <p className="tarjeta-pedido-total">
        Total: <strong>{formatearPrecio(pedido.total)}</strong>
      </p>

      {permitirAvance && siguiente !== null && (
        <button type="button" className="boton boton-primario" onClick={avanzar} disabled={avanzando}>
          {avanzando ? 'Actualizando…' : `Pasar a «${etiquetaEstado(siguiente)}»`}
        </button>
      )}

      {error && (
        <p className="campo-error" role="alert">
          {error}
        </p>
      )}
    </article>
  );
}
