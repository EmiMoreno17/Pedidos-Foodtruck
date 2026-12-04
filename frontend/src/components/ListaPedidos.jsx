import { useState } from 'react';
import { Mensaje } from './Mensaje.jsx';
import { TarjetaPedido } from './TarjetaPedido.jsx';
import { etiquetaEstado } from '../utils/estados.js';

// Listado de pedidos con sus estados de carga, vacío y error (HU-06).
// Recibe el resultado de useConsulta: { pedidos, cargando, error, onRecargar }.
// - textoVacio: aviso cuando no hay pedidos para mostrar.
// - permitirAvance: muestra en cada pedido el botón para pasar al estado siguiente.
export function ListaPedidos({ pedidos, cargando, error, onRecargar, textoVacio, permitirAvance = false }) {
  const [aviso, setAviso] = useState(null);

  function estadoAvanzado(pedido) {
    setAviso(`El pedido de ${pedido.cliente} pasó a «${etiquetaEstado(pedido.estado)}».`);
    onRecargar();
  }

  // Primera carga: todavía no hay datos para mostrar.
  if (pedidos === null && cargando) {
    return <Mensaje>Cargando pedidos…</Mensaje>;
  }

  return (
    <div className="lista-pedidos">
      {error && (
        <Mensaje tipo="error">
          {error.message}{' '}
          <button type="button" className="boton boton-secundario boton-chico" onClick={onRecargar}>
            Reintentar
          </button>
        </Mensaje>
      )}

      {cargando && <p className="texto-suave" role="status">Actualizando…</p>}

      {aviso && <Mensaje tipo="exito">{aviso}</Mensaje>}

      {pedidos?.length === 0 && <Mensaje>{textoVacio}</Mensaje>}

      {pedidos?.length > 0 && (
        <div className="tarjetas-pedidos">
          {pedidos.map((pedido) => (
            <TarjetaPedido
              key={pedido._id}
              pedido={pedido}
              permitirAvance={permitirAvance}
              onIniciarAvance={() => setAviso(null)}
              onEstadoAvanzado={estadoAvanzado}
              onAvanceRechazado={onRecargar}
            />
          ))}
        </div>
      )}
    </div>
  );
}
