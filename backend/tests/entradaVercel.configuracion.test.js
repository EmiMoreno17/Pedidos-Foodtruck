// Prueba de index.js sin la variable MONGODB_URI: debe fallar con un mensaje claro
// antes de intentar cualquier conexión. Va en un archivo aparte porque cada archivo de
// test carga sus propios módulos y index.js se evalúa una sola vez por archivo.
describe('index.js sin configuración', () => {
  test('sin MONGODB_URI falla al cargarse y no exporta la app', async () => {
    // tests/setup/baseDeDatos.js ya borró MONGODB_URI; se confirma antes de importar.
    expect(process.env.MONGODB_URI).toBeUndefined();

    await expect(import('../index.js')).rejects.toThrow('Falta la variable de entorno MONGODB_URI');
  });
});
