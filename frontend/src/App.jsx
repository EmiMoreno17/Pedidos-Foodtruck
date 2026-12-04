import { FormularioPedido } from './components/FormularioPedido.jsx';

// Página única de la aplicación, con sus secciones una debajo de otra.
// "Pedidos pendientes" y "Todos los pedidos" se agregan con HU-06.
function App() {
  return (
    <div className="contenedor">
      <header className="encabezado">
        <h1>Food Truck</h1>
        <p>Gestión de pedidos</p>
      </header>

      <main>
        <section className="seccion" aria-labelledby="titulo-nuevo-pedido">
          <h2 id="titulo-nuevo-pedido">Nuevo pedido</h2>
          <FormularioPedido />
        </section>
      </main>
    </div>
  );
}

export default App;
