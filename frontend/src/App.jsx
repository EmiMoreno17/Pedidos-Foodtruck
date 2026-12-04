// Página única de la aplicación. Las secciones se agregan con cada historia de usuario:
// "Nuevo pedido" (HU-05) y "Pedidos pendientes" y "Todos los pedidos" (HU-06).
function App() {
  return (
    <div className="contenedor">
      <header className="encabezado">
        <h1>Food Truck</h1>
        <p>Gestión de pedidos</p>
      </header>
      <main />
    </div>
  );
}

export default App;
