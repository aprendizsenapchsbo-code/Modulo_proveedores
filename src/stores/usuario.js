import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const CLAVE_PERSISTENCIA = 'auth.store'

/*
 * FE-001: en pinia-plugin-persistedstate v4 la opción `paths` se ignora y el
 * token terminaba guardado en localStorage. Con `pick: ['usuario']` solo se
 * persiste el usuario. Esta limpieza borra el token que haya quedado de
 * versiones anteriores; si el JSON está corrupto, se descarta la clave entera.
 */
export function limpiarTokenPersistido() {
    if (typeof localStorage === 'undefined') return
    try {
        const crudo = localStorage.getItem(CLAVE_PERSISTENCIA)
        if (!crudo) return
        const datos = JSON.parse(crudo)
        if (datos && Object.prototype.hasOwnProperty.call(datos, 'token')) {
            delete datos.token
            localStorage.setItem(CLAVE_PERSISTENCIA, JSON.stringify(datos))
        }
    } catch {
        localStorage.removeItem(CLAVE_PERSISTENCIA)
    }
}

export const useUsuarioStore = defineStore('usuario', () => {
    let usuario = ref(null);
    let token = ref(null);

    const estaAutenticado = computed(() => !!token.value)

    function setUsuario(data) {
        usuario.value = data;
    }

    function setToken(data) {
        token.value = data;
    }

    function clearAuth() {
        usuario.value = null;
        token.value = null;
    }

    return { usuario, token, estaAutenticado, setUsuario, setToken, clearAuth  }
}, {
    persist: {
        key: 'auth.store',
        storage: localStorage,
        pick: ['usuario']  // FE-001: nunca el token
    }
})