import { CampoFormulario } from './CampoFormulario.jsx';
import { formatearPrecio } from '../utils/formato.js';
import { LARGO_MAXIMO_TEXTO } from '../utils/validaciones.js';
import { subtotalItem } from '../utils/validarPedido.js';

// Una fila del formulario: nombre, cantidad y precio unitario de un ítem, con su subtotal.
// errores: { nombre, cantidad, precioUnitario } con el mensaje de cada campo, si lo hay.
export function FilaItem({ numero, item, errores, puedeQuitar, onCambiar, onQuitar }) {
  const id = (campo) => `item-${item.id}-${campo}`;
  const subtotal = subtotalItem(item);

  return (
    <fieldset className="fila-item">
      <legend>Ítem {numero}</legend>

      <CampoFormulario
        id={id('nombre')}
        etiqueta="Producto"
        className="campo-nombre"
        type="text"
        value={item.nombre}
        maxLength={LARGO_MAXIMO_TEXTO}
        placeholder="Ej.: Hamburguesa"
        onChange={(evento) => onCambiar('nombre', evento.target.value)}
        error={errores.nombre}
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

      <CampoFormulario
        id={id('precioUnitario')}
        etiqueta="Precio unitario ($)"
        className="campo-numero"
        type="number"
        min="1"
        step="1"
        inputMode="numeric"
        value={item.precioUnitario}
        placeholder="Ej.: 5000"
        onChange={(evento) => onCambiar('precioUnitario', evento.target.value)}
        error={errores.precioUnitario}
      />

      <div className="fila-item-subtotal">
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
