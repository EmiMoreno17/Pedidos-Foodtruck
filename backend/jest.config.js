// Configuración de Jest para los tests de integración del backend.
// Los tests usan una instancia temporal de MongoDB (mongodb-memory-server),
// independiente de MongoDB Atlas. Ver tests/setup/.
export default {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],

  // Sin transformaciones: el proyecto usa módulos ES nativos de Node.
  transform: {},

  // Inicia la instancia temporal antes de todos los tests y la detiene al final.
  globalSetup: '<rootDir>/tests/setup/globalSetup.js',
  globalTeardown: '<rootDir>/tests/setup/globalTeardown.js',

  // Conexión, control de aislamiento y limpieza de datos para cada archivo de test.
  setupFilesAfterEnv: ['<rootDir>/tests/setup/baseDeDatos.js'],

  testTimeout: 20000,
};
