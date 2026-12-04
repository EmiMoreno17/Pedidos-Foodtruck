import { useRef, useState } from 'react';
import { actualizarPrecio } from '../services/productosService.js';
import { formatearPrecio } from '../utils/formato.js';
import { validarPrecio } from '../utils/validarProducto.js';

// Una fila del catálogo: nombre y precio, con la opción de modificar el precio.
// - onEditar() se llama al empezar a editar (por ejemplo, para ocultar avisos anteriores).
// - onPrecioActualizado(producto) se llama con el producto que devolvió el backend.
export function FilaProducto({ producto, onEditar, onPrecioActualizado }) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  // Evita un segundo envío si se hace doble clic antes de que se actualice la pantalla.
  const guardandoRef = useRef(false);

  const idCampo = `precio-${producto._id}`;
  const idError = `${idCampo}-error`;

  function empezarEdicion() {
    setValor(String(producto.precio));
    setError(null);
    setEditando(true);
    onEditar?.();
  }

  function cancelar() {
    setEditando(false);
    setError(null);
  }

  async function guardar() {
    if (guardandoRef.current) {
      return;
    }

    const { precio, error: errorLocal } = validarPrecio(valor);
    if (errorLocal) {
      setError(errorLocal);
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setError(null);

    try {
      const actualizado = await actualizarPrecio(producto._id, precio);
      setEditando(false);
      onPrecioActualizado?.(actualizado);
    } catch (errorApi) {
      // Si el backend indica el problema del precio, se muestra ese; si no, el mensaje general.
      const detallePrecio = Array.isArray(errorApi.detalles)
        ? errorApi.detalles.find((detalle) => detalle.campo === 'precio')
        : undefined;
      setError(detallePrecio?.mensaje ?? errorApi.message);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  function manejarTeclas(evento) {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      guardar();
    } else if (evento.key === 'Escape') {
      cancelar();
    }
  }

  return (
    <tr>
      <td>{producto.nombre}</td>
      <td className="columna-precio">
        {editando ? (
          <div className="campo campo-precio-edicion">
            <label htmlFor={idCampo} className="solo-lectores">
              Nuevo precio de {producto.nombre}
            </label>
            <input
              id={idCampo}
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={valor}
              disabled={guardando}
              autoFocus
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? idError : undefined}
              onChange={(evento) => {
                setValor(evento.target.value);
                setError(null);
              }}
              onKeyDown={manejarTeclas}
            />
            {error && (
              <p id={idError} className="campo-error" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          formatearPrecio(producto.precio)
        )}
      </td>
      <td className="columna-acciones">
        {editando ? (
          <>
            <button type="button" className="boton boton-primario" onClick={guardar} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
            <button type="button" className="boton boton-secundario" onClick={cancelar} disabled={guardando}>
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            className="boton boton-secundario"
            onClick={empezarEdicion}
            aria-label={`Cambiar precio de ${producto.nombre}`}
          >
            Cambiar precio
          </button>
        )}
      </td>
    </tr>
  );
}
