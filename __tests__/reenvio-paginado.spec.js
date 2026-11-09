import { beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * FE-004: el diálogo de reenvío de correos ya no debe pedir la lista completa
 * de proveedores en una sola llamada. Ahora recorre /buscar por páginas
 * (limit=200) hasta que el backend dice que no hay más.
 */

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock('../src/services/axios.js', () => ({
    default: {
        get: mockGet,
        post: vi.fn()
    }
}));

const { useReenvioCorreo } = await import('../src/composables/useReenvioCorreo.js');

describe('FE-004: reenvío de correos paginado', () => {
    beforeEach(() => {
        mockGet.mockReset();
    });

    it('pide /buscar por páginas con limit y acumula los correos', async () => {
        mockGet
            .mockResolvedValueOnce({
                data: {
                    data: [
                        { CorreoElectronico: 'a@example.test', estadoProveedor: 'Invitacion enviada' }
                    ],
                    hasMore: true,
                    nextSkipToken: '1'
                }
            })
            .mockResolvedValueOnce({
                data: {
                    data: [
                        { CorreoElectronico: 'b@example.test', estadoProveedor: 'Pendiente Actualización' }
                    ],
                    hasMore: false,
                    nextSkipToken: null
                }
            });

        const { cargarCorreos, correos, error } = useReenvioCorreo();
        await cargarCorreos();

        expect(error.value).toBeNull();
        expect(mockGet).toHaveBeenCalledTimes(2);
        expect(mockGet.mock.calls[0][1].params).toEqual({ limit: 200 });
        expect(mockGet.mock.calls[1][1].params).toEqual({ limit: 200, skipToken: '1' });
        expect(correos.value.map((c) => c.correo)).toEqual([
            'a@example.test',
            'b@example.test'
        ]);
    });

    it('si no hay hasMore, hace una sola petición', async () => {
        mockGet.mockResolvedValueOnce({
            data: { data: [], hasMore: false, nextSkipToken: null }
        });

        const { cargarCorreos } = useReenvioCorreo();
        await cargarCorreos();

        expect(mockGet).toHaveBeenCalledTimes(1);
    });
});
