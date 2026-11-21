import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';

/*
 * FE-001 / FE-003: ni el token ni el usuario/rol deben quedar en localStorage.
 * El rol que usa la UI viene del login y vive solo en memoria; la autoridad
 * real es el backend.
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

const { limpiarAuthPersistida, useUsuarioStore } = await import('../src/stores/usuario.js');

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

describe('FE-001 / FE-003: nada de auth en localStorage', () => {
    beforeEach(() => {
        almacen.clear();
    });

    it('borra la clave auth.store completa (token y usuario/rol)', () => {
        localStorage.setItem(
            'auth.store',
            JSON.stringify({ usuario: { nombre: 'Ana', rol: 'admin' }, token: 'jwt-viejo' })
        );

        limpiarAuthPersistida();

        expect(localStorage.getItem('auth.store')).toBeNull();
    });

    it('borra también una clave corrupta', () => {
        localStorage.setItem('auth.store', '{no-es-json');

        limpiarAuthPersistida();

        expect(localStorage.getItem('auth.store')).toBeNull();
    });

    it('no persiste nada al guardar usuario o token', async () => {
        crearPinia();
        const store = useUsuarioStore();

        store.setUsuario({ nombre: 'Ana', rol: 'admin' });
        store.setToken('jwt-en-memoria');
        await nextTick();

        expect(localStorage.getItem('auth.store')).toBeNull();
        expect(store.token).toBe('jwt-en-memoria');
        expect(store.usuario.rol).toBe('administradores');
    });
});
