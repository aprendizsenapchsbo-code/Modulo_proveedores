import { describe, expect, it } from 'vitest';
import { esNombrePdfUnico } from '../src/utils/archivoPdf.js';

/*
 * FE-009: el frontend avisa antes de enviar usando la misma regla que el
 * backend (VULN-014): un solo .pdf, sin rutas ni dobles extensiones.
 */

describe('FE-009: nombre de archivo PDF', () => {
    it('acepta nombres con una sola extensión .pdf', () => {
        expect(esNombrePdfUnico('documento.pdf')).toBe(true);
        expect(esNombrePdfUnico('DOCUMENTO.PDF')).toBe(true);
        expect(esNombrePdfUnico('Cámara de Comercio.pdf')).toBe(true);
    });

    it('rechaza dobles extensiones y rutas', () => {
        expect(esNombrePdfUnico('documento.pdf.exe')).toBe(false);
        expect(esNombrePdfUnico('documento.exe.pdf')).toBe(false);
        expect(esNombrePdfUnico('carpeta/documento.pdf')).toBe(false);
        expect(esNombrePdfUnico('..pdf')).toBe(false);
    });

    it('rechaza nombres vacíos, con espacios extremos o extensión distinta', () => {
        expect(esNombrePdfUnico('')).toBe(false);
        expect(esNombrePdfUnico(' documento.pdf')).toBe(false);
        expect(esNombrePdfUnico('documento.docx')).toBe(false);
        expect(esNombrePdfUnico(null)).toBe(false);
    });
});
