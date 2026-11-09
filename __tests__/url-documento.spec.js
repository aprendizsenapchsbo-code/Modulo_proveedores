import { describe, expect, it } from 'vitest';
import { construirUrlDocumento } from '../src/utils/urlDocumento.js';

/*
 * FE-007: la URL del documento se arma siempre contra el origen de la API.
 * Así el JWT (x-token) nunca viaja a un host externo aunque el dato
 * `documento.url` venga manipulado.
 */

describe('FE-007: URL de documento con origen fijo', () => {
    const base = 'https://api.example.test/';

    it('construye la URL en el origen de la API', () => {
        expect(construirUrlDocumento(base, 'ACME S.A.', 'Factura 2026.pdf'))
            .toBe('https://api.example.test/api/proveedor/ACME%20S.A./documentos/Factura%202026.pdf');
    });

    it('no cambia de host aunque el nombre intente inyectar otra URL', () => {
        const url = construirUrlDocumento(base, 'ACME', 'https://evil.test/robo');

        expect(new URL(url).origin).toBe('https://api.example.test');
        expect(url.startsWith('https://api.example.test/api/proveedor/')).toBe(true);
    });

    it('devuelve null si faltan datos o la base no es válida', () => {
        expect(construirUrlDocumento(base, '', 'x.pdf')).toBeNull();
        expect(construirUrlDocumento(base, 'ACME', '')).toBeNull();
        expect(construirUrlDocumento('no-es-url', 'ACME', 'x.pdf')).toBeNull();
    });
});
