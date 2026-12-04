import { useRef, useState } from 'react';
import { CampoFormulario } from './CampoFormulario.jsx';
import { FilaItem } from './FilaItem.jsx';
import { Mensaje } from './Mensaje.jsx';
import { crearPedido } from '../services/pedidosService.js';
import { formatearPrecio } from '../utils/formato.js';
import { LARGO_MAXIMO_TEXTO } from '../utils/validaciones.js';
import { totalEstimado, validarPedido } from '../utils/validarPedido.js';

// Identificador para la key de React de cada fila (no se envía al backend).
let ultimoIdItem = 0;
function nuevoItem() {
  ultimoIdItem += 1;
  return { id: ultimoIdItem, nombre: '', cantidad: '1', precioUnitario: '' };
}

// Campos del formulario donde se puede mostrar un error al lado del dato.
const CAMPO_VISIBLE = /^(cliente|items|items\[\d+\]\.(nombre|cantidad|precioUnitario))$/;

// Separa los detalles de error del backend en los que se muestran junto a un campo
// y los que se muestran en el aviso general.
function separarDetalles(detalles) {
  const porCampo = {};
  const generales = [];
  if (Array.isArray(detalles)) {
    for (const { campo, mensaje } of detalles) {
      if (CAMPO_VISIBLE.test(campo)) {
        porCampo[campo] = mensaje;
      } else {
        generales.push(mensaje);
      }
    }
  }
  return { porCampo, generales };
}

// Devuelve una copia de los errores sin los campos que cumplen la condición.
function quitarErrores(errores, debeQuitarse) {
  return Object.fromEntries(Object.entries(errores).filter(([campo]) => !debeQuitarse(campo)));
}

// Quita los errores de los ítems (se usa al agregar o quitar filas, porque cambian las posiciones).
function sinErroresDeItems(errores) {
  return quitarErrores(errores, (campo) => campo.startsWith('items'));
}

// Formulario para registrar un pedido (HU-05).
// onPedidoCreado(pedido) se llama con el pedido que devolvió el backend.
export function FormularioPedido({ onPedidoCreado }) {
  const [cliente, setCliente] = useState('');
  const [items, setItems] = useState(() => [nuevoItem()]);
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  // Evita un segundo envío si se hace doble clic antes de que se actualice la pantalla.
  const enviandoRef = useRef(false);

  function cambiarCliente(valor) {
    setCliente(valor);
    setErrores((actuales) => quitarErrores(actuales, (campo) => campo === 'cliente'));
    setAviso(null);
  }

  function cambiarItem(indice, campo, valor) {
    setItems((actuales) =>
      actuales.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item))
    );
    // Se borra el error de ese campo y el error general de la lista de ítems.
    setErrores((actuales) =>
      quitarErrores(actuales, (clave) => clave === `items[${indice}].${campo}` || clave === 'items')
    );
    setAviso(null);
  }

  function agregarItem() {
    setItems((actuales) => [...actuales, nuevoItem()]);
    setErrores(sinErroresDeItems);
    setAviso(null);
  }

  function quitarItem(indice) {
    setItems((actuales) => actuales.filter((_, i) => i !== indice));
    setErrores(sinErroresDeItems);
    setAviso(null);
  }

  async function registrar(evento) {
    evento.preventDefault();
    if (enviandoRef.current) {
      return;
    }

    const { errores: erroresLocales, datos, valido } = validarPedido({ cliente, items });
    if (!valido) {
      setErrores(erroresLocales);
      setAviso({ tipo: 'error', texto: 'Revisá los datos marcados antes de registrar el pedido.' });
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErrores({});
    setAviso(null);

    try {
      const pedido = await crearPedido(datos);
      setCliente('');
      setItems([nuevoItem()]);
      setAviso({
        tipo: 'exito',
        texto: `Pedido de ${pedido.cliente} registrado. Total: ${formatearPrecio(pedido.total)}`,
      });
      onPedidoCreado?.(pedido);
    } catch (error) {
      // Se conserva lo cargado para que se pueda corregir o reintentar.
      const { porCampo, generales } = separarDetalles(error.detalles);
      setErrores(porCampo);
      setAviso({ tipo: 'error', texto: error.message, lista: generales });
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  const total = totalEstimado(items);

  return (
    <form className="formulario-pedido" onSubmit={registrar} noValidate>
      <fieldset className="formulario-contenido" disabled={enviando}>
        <CampoFormulario
          id="cliente"
          etiqueta="Cliente (nombre y apellido)"
          type="text"
          value={cliente}
          maxLength={LARGO_MAXIMO_TEXTO}
          placeholder="Ej.: Juan Pérez"
          autoComplete="off"
          onChange={(evento) => cambiarCliente(evento.target.value)}
          error={errores.cliente}
        />

        <div className="items">
          {items.map((item, indice) => (
            <FilaItem
              key={item.id}
              numero={indice + 1}
              item={item}
              errores={{
                nombre: errores[`items[${indice}].nombre`],
                cantidad: errores[`items[${indice}].cantidad`],
                precioUnitario: errores[`items[${indice}].precioUnitario`],
              }}
              puedeQuitar={items.length > 1}
              onCambiar={(campo, valor) => cambiarItem(indice, campo, valor)}
              onQuitar={() => quitarItem(indice)}
            />
          ))}
          {errores.items && <p className="campo-error">{errores.items}</p>}
        </div>

        <button type="button" className="boton boton-secundario" onClick={agregarItem}>
          + Agregar ítem
        </button>

        <p className="total-estimado">
          Total estimado: <strong>{total > 0 ? formatearPrecio(total) : '—'}</strong>
          <span>El total final lo calcula el servidor.</span>
        </p>

        <button type="submit" className="boton boton-primario">
          {enviando ? 'Registrando…' : 'Registrar pedido'}
        </button>
      </fieldset>

      {aviso && (
        <Mensaje tipo={aviso.tipo}>
          {aviso.texto}
          {aviso.lista?.length > 0 && (
            <ul>
              {aviso.lista.map((texto) => (
                <li key={texto}>{texto}</li>
              ))}
            </ul>
          )}
        </Mensaje>
      )}
    </form>
  );
}
