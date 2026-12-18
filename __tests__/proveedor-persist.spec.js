import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

/*
 * FE-002: el token de invitación/actualización no debe quedar en localStorage.
 * - Solo se persiste `razonSocialProveedor`.
 * - Se borra el `tokenRegistro` que hayan dejado versiones anteriores.
 */

const almacen = vi.hoisted(() => {
    const datos = new Map();
    globalThis.localStorage = {
        getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
        setItem: (clave, valor) => datos.set(clave, String(valor)),
        removeItem: (clave) => datos.delete(clave),
        clear: () => datos.clear()
    };
    return datos;
});

const { limpiarTokenProveedorPersistido, useProveedorStore } = await import('../src/stores/proveedor.js');

function crearPinia() {
    const app = createApp({});
    const pinia = createPinia();
    pinia.use(piniaPluginPersistedstate);
    app.use(pinia);
    setActivePinia(pinia);
    return pinia;
}

describe('FE-002: el token de proveedor no se persiste', () => {
    beforeEach(() => {
        almacen.clear();
    });

    it('limpia el tokenRegistro viejo y conserva la razón social', () => {
        localStorage.setItem(
            'proveedor',
            JSON.stringify({ tokenRegistro: 'token-magico', razonSocialProveedor: 'ACME' })
        );

        limpiarTokenProveedorPersistido();

        expect(JSON.parse(localStorage.getItem('proveedor'))).toEqual({
            razonSocialProveedor: 'ACME'
        });
    });

    it('descarta la clave si el contenido está corrupto', () => {
        localStorage.setItem('proveedor', '{no-es-json');

        limpiarTokenProveedorPersistido();

        expect(localStorage.getItem('proveedor')).toBeNull();
    });

    it('solo persiste la razón social, nunca tokenRegistro', async () => {
        crearPinia();
        const store = useProveedorStore();

        store.setRazonSocialProveedor('ACME');
        store.setTokenRegistro('token-magico');
        await nextTick();

        const guardado = JSON.parse(localStorage.getItem('proveedor'));
        expect(guardado.razonSocialProveedor).toBe('ACME');
        expect(guardado).not.toHaveProperty('tokenRegistro');
        expect(store.tokenRegistro).toBe('token-magico');
    });
});
