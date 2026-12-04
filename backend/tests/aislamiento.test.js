import mongoose from 'mongoose';
import { NOMBRE_BASE_TEST, verificarUriDePrueba } from './setup/aislamiento.js';

// Comprueba que los tests no puedan conectarse a MongoDB Atlas ni a la base real "foodtruck".

describe('Control de aislamiento: verificarUriDePrueba', () => {
  test.each([
    ['indefinida', undefined],
    ['vacía', ''],
    ['solo espacios', '   '],
    ['con formato inválido', 'esto no es una dirección'],
  ])('rechaza una dirección %s', (_, uri) => {
    expect(() => verificarUriDePrueba(uri)).toThrow('Conexión de test rechazada');
  });

  test('rechaza una dirección de MongoDB Atlas (mongodb+srv)', () => {
    const atlas = 'mongodb+srv://usuario:clave@cluster0.ejemplo.mongodb.net/foodtruck_test';
    expect(() => verificarUriDePrueba(atlas)).toThrow('no corresponde a una instancia local');
  });

  test('rechaza un servidor remoto aunque la base sea foodtruck_test', () => {
    const remota = 'mongodb://cluster0.ejemplo.net:27017/foodtruck_test';
    expect(() => verificarUriDePrueba(remota)).toThrow('no es local');
  });

  test('rechaza la base real "foodtruck" aunque el servidor sea local', () => {
    expect(() => verificarUriDePrueba('mongodb://127.0.0.1:27017/foodtruck')).toThrow(
      `no es "${NOMBRE_BASE_TEST}"`
    );
  });

  test.each(['mongodb://127.0.0.1:27017/', 'mongodb://127.0.0.1:27017/otra_base', 'mongodb://localhost:27017/foodtruck_test2'])(
    'rechaza cualquier base distinta de foodtruck_test (%s)',
    (uri) => {
      expect(() => verificarUriDePrueba(uri)).toThrow(`no es "${NOMBRE_BASE_TEST}"`);
    }
  );

  test('acepta la dirección local de la instancia temporal', () => {
    const local = 'mongodb://127.0.0.1:51234/foodtruck_test';
    expect(verificarUriDePrueba(local)).toBe(local);
  });
});

describe('Conexión activa durante los tests', () => {
  test('no está definida la cadena de conexión de Atlas', () => {
    expect(process.env.MONGODB_URI).toBeUndefined();
  });

  test('la conexión apunta a foodtruck_test en 127.0.0.1', () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.host).toBe('127.0.0.1');
    expect(mongoose.connection.name).toBe(NOMBRE_BASE_TEST);
  });
});
