import { useState } from 'react';
import { FilaProducto } from './FilaProducto.jsx';
import { Mensaje } from './Mensaje.jsx';
import { formatearPrecio } from '../utils/formato.js';

// Listado del catálogo con sus estados de carga, vacío y error (HU-09).
// Recibe el resultado de useConsulta(listarProductos): { productos, cargando, error, onRecargar }.
export function ListaProductos({ productos, cargando, error, onRecargar }) {
  const [aviso, setAviso] = useState(null);

  function precioActualizado(producto) {
    setAviso(`Precio de «${producto.nombre}» actualizado a ${formatearPrecio(producto.precio)}.`);
    onRecargar();
  }

  // Primera carga: todavía no hay datos para mostrar.
  if (productos === null && cargando) {
    return <Mensaje>Cargando productos…</Mensaje>;
  }

  return (
    <div className="lista-productos">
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

      {productos?.length === 0 && <Mensaje>Todavía no hay productos en el catálogo.</Mensaje>}

      {productos?.length > 0 && (
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Producto</th>
              <th scope="col" className="columna-precio">
                Precio
              </th>
              <th scope="col" className="columna-acciones">
                <span className="solo-lectores">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => (
              <FilaProducto
                key={producto._id}
                producto={producto}
                onEditar={() => setAviso(null)}
                onPrecioActualizado={precioActualizado}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
