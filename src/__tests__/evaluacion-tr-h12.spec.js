import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('H-12 plantilla de evaluación', () => {
  it('no tiene etiqueta </tr sin cerrar', () => {
    const fuente = readFileSync(resolve(__dirname, '../views/EvaluacionProveedores.vue'), 'utf8');
    expect(fuente).not.toContain('</tr`;');
    expect(fuente).toContain('</tr>`;');
  });
});
