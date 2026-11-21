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

export const ROLES = {
    ADMINISTRADORES: 'administradores',
    OFICIAL_CUMPLIMIENTO: 'oficial_cumplimiento',
    CONSULTA: 'consulta',
    USUARIO: 'usuario'
}

export function normalizarRol(rol) {
    const r = String(rol || '').trim().toLowerCase()
    if (r === 'admin' || r === 'administrador' || r === 'administradores') return ROLES.ADMINISTRADORES
    if (r === 'oficial_cumplimiento' || r === 'oficial cumplimiento' || r === 'oficialcumplimiento') return ROLES.OFICIAL_CUMPLIMIENTO
    if (r === 'consulta') return ROLES.CONSULTA
    if (r === 'usuario' || r === 'user') return ROLES.USUARIO
    return r || ROLES.USUARIO
}

export const useUsuarioStore = defineStore('usuario', () => {
    let usuario = ref(null);
    let token = ref(null);

    const estaAutenticado = computed(() => !!token.value)
    const rol = computed(() => normalizarRol(usuario.value?.rol))
    const esAdministrador = computed(() => rol.value === ROLES.ADMINISTRADORES)
    const esOficialCumplimiento = computed(() => rol.value === ROLES.OFICIAL_CUMPLIMIENTO)
    const esConsulta = computed(() => rol.value === ROLES.CONSULTA)
    const esUsuario = computed(() => rol.value === ROLES.USUARIO)
    const esSoloLectura = computed(() => esConsulta.value || esUsuario.value)
    const puedeAprobar = computed(() => esAdministrador.value || esOficialCumplimiento.value)
    const puedeGestionar = computed(() => esAdministrador.value)
    const puedeVerAdministracion = computed(() => esAdministrador.value)

    function setUsuario(data) {
        if (!data) {
            usuario.value = null
            return
        }
        usuario.value = { ...data, rol: normalizarRol(data.rol) }
    }

    function setToken(data) {
        token.value = data;
    }

    function clearAuth() {
        usuario.value = null;
        token.value = null;
    }

    return {
        usuario,
        token,
        estaAutenticado,
        rol,
        esAdministrador,
        esOficialCumplimiento,
        esConsulta,
        esUsuario,
        esSoloLectura,
        puedeAprobar,
        puedeGestionar,
        puedeVerAdministracion,
        setUsuario,
        setToken,
        clearAuth
    }
})
