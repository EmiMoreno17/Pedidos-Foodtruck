import { FormularioPedido } from './components/FormularioPedido.jsx';
import { FormularioProducto } from './components/FormularioProducto.jsx';
import { ListaProductos } from './components/ListaProductos.jsx';
import { useConsulta } from './hooks/useConsulta.js';
import { listarProductos } from './services/productosService.js';

// Página única de la aplicación, con sus secciones una debajo de otra.
// "Pedidos pendientes" y "Todos los pedidos" se agregan con HU-06.
function App() {
  // El catálogo se consulta una sola vez aquí, para compartirlo entre las secciones.
  const catalogo = useConsulta(listarProductos);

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
          />
        </section>
      </main>
    </div>
  );
}

export default App;
