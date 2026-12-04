// Preparación de los tests del frontend.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Desmonta lo renderizado en cada test, para que no afecte al siguiente.
afterEach(() => {
  cleanup();
});
