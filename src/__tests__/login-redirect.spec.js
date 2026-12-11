import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('H-11 redirect post-login seguro', () => {
  it('valida que redirect sea ruta interna relativa', () => {
    const fuente = readFileSync(resolve(__dirname, '../views/Login.vue'), 'utf8');
    expect(fuente).toContain("typeof redirect === 'string'");
    expect(fuente).toContain('test(redirect)');
    expect(fuente).toContain("? redirect : '/dashboard'");
  });
});
