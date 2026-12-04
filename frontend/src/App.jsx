import { useCallback, useState } from 'react';
import { FormularioPedido } from './components/FormularioPedido.jsx';
import { FormularioProducto } from './components/FormularioProducto.jsx';
import { ListaPedidos } from './components/ListaPedidos.jsx';
import { ListaProductos } from './components/ListaProductos.jsx';
import { useConsulta } from './hooks/useConsulta.js';
import { listarPedidos, listarPendientes } from './services/pedidosService.js';
import { listarProductos } from './services/productosService.js';

// Página única de la aplicación, con sus secciones una debajo de otra.
function App() {
  // El catálogo se consulta una sola vez aquí, para compartirlo entre las secciones.
  const catalogo = useConsulta(listarProductos);

  // Las dos listas de pedidos se recargan juntas (al registrar un pedido, al avanzar
  // un estado o al presionar "Actualizar"), para que nunca muestren datos distintos.
  const [versionPedidos, setVersionPedidos] = useState(0);
  const actualizarPedidos = useCallback(() => setVersionPedidos((version) => version + 1), []);
  const pendientes = useConsulta(listarPendientes, versionPedidos);
  const todos = useConsulta(listarPedidos, versionPedidos);

  return (
    <div className="contenedor">
      <header className="encabezado">
        <h1>Food Truck</h1>
        <p>Gestión de pedidos</p>
      </header>

      <main>
        <section className="seccion" aria-labelledby="titulo-productos">
          <h2 id="titulo-productos">Productos</h2>
          <FormularioProducto onProductoCreado={catalogo.recargar} />
          <h3 className="subtitulo">Catálogo</h3>
          <ListaProductos
            productos={catalogo.datos}
            cargando={catalogo.cargando}
            error={catalogo.error}
            onRecargar={catalogo.recargar}
          />
        </section>

        <section className="seccion" aria-labelledby="titulo-nuevo-pedido">
          <h2 id="titulo-nuevo-pedido">Nuevo pedido</h2>
          <FormularioPedido
            productos={catalogo.datos}
            cargandoProductos={catalogo.cargando}
            errorProductos={catalogo.error}
            onRecargarProductos={catalogo.recargar}
            onPedidoCreado={actualizarPedidos}
          />
        </section>

        <section className="seccion" aria-labelledby="titulo-pendientes">
          <div className="seccion-encabezado">
            <h2 id="titulo-pendientes">Pedidos pendientes</h2>
            <button type="button" className="boton boton-secundario" onClick={actualizarPedidos}>
              Actualizar
            </button>
          </div>
          <ListaPedidos
            pedidos={pendientes.datos}
            cargando={pendientes.cargando}
            error={pendientes.error}
            onRecargar={actualizarPedidos}
            textoVacio="No hay pedidos pendientes."
            permitirAvance
          />
        </section>

        <section className="seccion" aria-labelledby="titulo-todos">
          <div className="seccion-encabezado">
            <h2 id="titulo-todos">Todos los pedidos</h2>
            <button type="button" className="boton boton-secundario" onClick={actualizarPedidos}>
              Actualizar
            </button>
          </div>
          <ListaPedidos
            pedidos={todos.datos}
            cargando={todos.cargando}
            error={todos.error}
            onRecargar={actualizarPedidos}
            textoVacio="Todavía no hay pedidos registrados."
          />
        </section>
      </main>
    </div>
  );
}

export default App;
