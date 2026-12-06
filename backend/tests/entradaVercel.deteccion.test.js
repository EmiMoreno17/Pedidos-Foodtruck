import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Reproduce cómo Vercel elige la entrada de una app Express (paquete @vercel/express,
// packages/express/src/build.ts): recorre los nombres en este orden y se queda con el
// primero que existe y cuyo texto importa "express". Debe elegir index.js, que es el que
// abre la conexión con MongoDB; si eligiera src/app.js, la API funcionaría sin base.
const CARPETA_BACKEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOMBRES = ['app', 'index', 'server', 'src/app', 'src/index', 'src/server'];
const EXTENSIONES = ['js', 'cjs', 'mjs', 'ts', 'cts', 'mts'];
const IMPORTA_EXPRESS = /(?:from|require|import)\s*(?:\(\s*)?["']express["']\s*(?:\))?/;

function candidatosValidos() {
  return NOMBRES.flatMap((nombre) => EXTENSIONES.map((extension) => `${nombre}.${extension}`))
    .filter((archivo) => existsSync(join(CARPETA_BACKEND, archivo)))
    .filter((archivo) => IMPORTA_EXPRESS.test(readFileSync(join(CARPETA_BACKEND, archivo), 'utf8')));
}

describe('Detección de la entrada en Vercel', () => {
  test('index.js importa express directamente', () => {
    expect(candidatosValidos()).toContain('index.js');
  });

  test('Vercel elige index.js y no src/app.js', () => {
    expect(candidatosValidos()[0]).toBe('index.js');
  });
});
