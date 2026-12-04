import { CampoFormulario } from './CampoFormulario.jsx';
import { CampoSeleccion } from './CampoSeleccion.jsx';
import { formatearPrecio } from '../utils/formato.js';
import { subtotalItem } from '../utils/validarPedido.js';

// Una fila del formulario: producto del catálogo y cantidad, con el precio unitario
// (solo lectura, tomado del catálogo) y el subtotal.
// - opcionesProductos: [{ valor, texto }] para la lista de productos.
// - productosPorId: Map { id → producto } para obtener el precio.
// - errores: { productoId, cantidad } con el mensaje de cada campo, si lo hay.
export function FilaItem({
  numero,
  item,
  opcionesProductos,
  productosPorId,
  errores,
  puedeQuitar,
  onCambiar,
  onQuitar,
}) {
  const id = (campo) => `item-${item.id}-${campo}`;
  const producto = productosPorId.get(item.productoId);
  const subtotal = subtotalItem(item, productosPorId);

  return (
    <fieldset className="fila-item">
      <legend>Ítem {numero}</legend>

      <CampoSeleccion
        id={id('productoId')}
        etiqueta="Producto"
        className="campo-nombre"
        value={item.productoId}
        opciones={opcionesProductos}
        textoVacio="Elegí un producto…"
        onChange={(evento) => onCambiar('productoId', evento.target.value)}
        error={errores.productoId}
      />

      <CampoFormulario
        id={id('cantidad')}
        etiqueta="Cantidad"
        className="campo-numero"
        type="number"
        min="1"
        step="1"
        inputMode="numeric"
        value={item.cantidad}
        onChange={(evento) => onCambiar('cantidad', evento.target.value)}
        error={errores.cantidad}
      />

      <div className="fila-item-dato">
        <span>Precio unitario</span>
        <strong>{producto ? formatearPrecio(producto.precio) : '—'}</strong>
      </div>

      <div className="fila-item-dato">
        <span>Subtotal</span>
        <strong>{subtotal === null ? '—' : formatearPrecio(subtotal)}</strong>
      </div>

      <button
        type="button"
        className="boton boton-secundario"
        onClick={onQuitar}
        disabled={!puedeQuitar}
        aria-label={`Quitar ítem ${numero}`}
      >
        Quitar
      </button>
    </fieldset>
  );
}
