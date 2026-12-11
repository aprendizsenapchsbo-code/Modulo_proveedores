import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('H-01 AprobarPreRegistro usa URL construida por API', () => {
  it('no usa doc.url directamente y usa construirUrlDocumento', () => {
    const fuente = readFileSync(resolve(__dirname, '../views/AprobarPreRegistro.vue'), 'utf8');
    expect(fuente).toContain("import { construirUrlDocumento } from '../utils/urlDocumento.js'");
    expect(fuente).toContain('construirUrlDocumento(apiClient.defaults.baseURL');
    expect(fuente).not.toContain('abrirDocumento(doc.url)');
    expect(fuente).not.toContain('descargarDocumento(doc.url');
  });
});
