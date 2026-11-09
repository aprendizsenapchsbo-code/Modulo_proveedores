import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

/*
 * FE-001: el JWT no debe quedar en localStorage.
 * - La opción `paths` se ignora en pinia-plugin-persistedstate v4; se usa `pick`.
 * - El token vive solo en memoria.
 * - Se borra el token que hayan dejado versiones anteriores.
 */

// El setup global mockea localStorage con vi.fn sin almacenamiento real.
// Aquí se instala uno funcional antes de importar el store.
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

const { limpiarTokenPersistido, useUsuarioStore } = await import('../src/stores/usuario.js');

function crearPinia() {
    // Pinia difiere los plugins hasta que una app la instala; en pruebas sin
    // app hay que crear una para que el plugin de persistencia se active.
    const app = createApp({});
    const pinia = createPinia();
    pinia.use(piniaPluginPersistedstate);
    app.use(pinia);
    setActivePinia(pinia);
    return pinia;
}

describe('FE-001: el token no se persiste', () => {
    beforeEach(() => {
        almacen.clear();
    });

    it('limpia el token viejo y conserva el usuario', () => {
        localStorage.setItem(
            'auth.store',
            JSON.stringify({ usuario: { nombre: 'Ana' }, token: 'jwt-viejo' })
        );

        limpiarTokenPersistido();

        expect(JSON.parse(localStorage.getItem('auth.store'))).toEqual({
            usuario: { nombre: 'Ana' }
        });
    });

    it('descarta la clave si el contenido está corrupto', () => {
        localStorage.setItem('auth.store', '{no-es-json');

        limpiarTokenPersistido();

        expect(localStorage.getItem('auth.store')).toBeNull();
    });

    it('solo persiste el usuario y deja el token en memoria', async () => {
        crearPinia();
        const store = useUsuarioStore();

        store.setUsuario({ nombre: 'Ana', rol: 'admin' });
        store.setToken('jwt-en-memoria');
        store.$persist();
        await nextTick();

        const guardado = JSON.parse(localStorage.getItem('auth.store'));
        expect(guardado.usuario).toEqual({ nombre: 'Ana', rol: 'admin' });
        expect(guardado).not.toHaveProperty('token');
        expect(store.token).toBe('jwt-en-memoria');
    });
});
