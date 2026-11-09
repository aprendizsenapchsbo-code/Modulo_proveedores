import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const CLAVE_PERSISTENCIA = 'auth.store'

/*
 * FE-001 / FE-003: el JWT y el rol no deben quedar en localStorage. FE-001
 * dejó de persistir el token; FE-003 quita también el usuario/rol. Esta
 * limpieza borra lo que hayan dejado versiones anteriores.
 */
export function limpiarAuthPersistida() {
    if (typeof localStorage === 'undefined') return
    localStorage.removeItem(CLAVE_PERSISTENCIA)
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
})
