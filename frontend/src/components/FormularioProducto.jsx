import { useRef, useState } from 'react';
import { CampoFormulario } from './CampoFormulario.jsx';
import { Mensaje } from './Mensaje.jsx';
import { crearProducto } from '../services/productosService.js';
import { formatearPrecio } from '../utils/formato.js';
import { LARGO_MAXIMO_TEXTO } from '../utils/validaciones.js';
import { validarProducto } from '../utils/validarProducto.js';

// Campos del formulario donde se puede mostrar un error al lado del dato.
const CAMPOS_VISIBLES = ['nombre', 'precio'];

// Separa los detalles de error del backend en los que se muestran junto a un campo
// (por ejemplo, el nombre repetido) y los que se muestran en el aviso general.
function separarDetalles(detalles) {
  const porCampo = {};
  const generales = [];
  if (Array.isArray(detalles)) {
    for (const { campo, mensaje } of detalles) {
      if (CAMPOS_VISIBLES.includes(campo)) {
        porCampo[campo] = mensaje;
      } else {
        generales.push(mensaje);
      }
    }
  }
  return { porCampo, generales };
}

// Formulario para registrar un producto en el catálogo (HU-09).
// onProductoCreado(producto) se llama con el producto que devolvió el backend.
export function FormularioProducto({ onProductoCreado }) {
  const [valores, setValores] = useState({ nombre: '', precio: '' });
  const [errores, setErrores] = useState({});
  const [aviso, setAviso] = useState(null);
  const [enviando, setEnviando] = useState(false);
  // Evita un segundo envío si se hace doble clic antes de que se actualice la pantalla.
  const enviandoRef = useRef(false);

  function cambiar(campo, valor) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) =>
      Object.fromEntries(Object.entries(actuales).filter(([clave]) => clave !== campo))
    );
    setAviso(null);
  }

  async function registrar(evento) {
    evento.preventDefault();
    if (enviandoRef.current) {
      return;
    }

    const { errores: erroresLocales, datos, valido } = validarProducto(valores);
    if (!valido) {
      setErrores(erroresLocales);
      setAviso({ tipo: 'error', texto: 'Revisá los datos marcados antes de registrar el producto.' });
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErrores({});
    setAviso(null);

    try {
      const producto = await crearProducto(datos);
      setValores({ nombre: '', precio: '' });
      setAviso({
        tipo: 'exito',
        texto: `Producto «${producto.nombre}» registrado a ${formatearPrecio(producto.precio)}.`,
      });
      onProductoCreado?.(producto);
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

  return (
    <form className="formulario-producto" onSubmit={registrar} noValidate>
      <fieldset className="formulario-producto-contenido" disabled={enviando}>
        <CampoFormulario
          id="producto-nombre"
          etiqueta="Nombre"
          className="campo-nombre"
          type="text"
          value={valores.nombre}
          maxLength={LARGO_MAXIMO_TEXTO}
          placeholder="Ej.: Hamburguesa completa"
          autoComplete="off"
          onChange={(evento) => cambiar('nombre', evento.target.value)}
          error={errores.nombre}
        />

        <CampoFormulario
          id="producto-precio"
          etiqueta="Precio ($)"
          className="campo-numero"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          value={valores.precio}
          placeholder="Ej.: 5000"
          onChange={(evento) => cambiar('precio', evento.target.value)}
          error={errores.precio}
        />

        <button type="submit" className="boton boton-primario">
          {enviando ? 'Registrando…' : 'Registrar producto'}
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
