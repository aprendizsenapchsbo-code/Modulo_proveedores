import { defineStore } from 'pinia'
import { ref } from 'vue'

const CLAVE_PERSISTENCIA = 'proveedor'

/*
 * FE-002: `persist: true` guardaba todo el estado, incluido `tokenRegistro`
 * (el enlace mágico de invitación/actualización) en localStorage. Ahora solo
 * se persiste `razonSocialProveedor`. Esta limpieza borra el token que hayan
 * dejado versiones anteriores; si el JSON está corrupto, se descarta la clave.
 */
export function limpiarTokenProveedorPersistido() {
    if (typeof localStorage === 'undefined') return
    try {
        const crudo = localStorage.getItem(CLAVE_PERSISTENCIA)
        if (!crudo) return
        const datos = JSON.parse(crudo)
        if (datos && Object.prototype.hasOwnProperty.call(datos, 'tokenRegistro')) {
            delete datos.tokenRegistro
            localStorage.setItem(CLAVE_PERSISTENCIA, JSON.stringify(datos))
        }
    } catch {
        localStorage.removeItem(CLAVE_PERSISTENCIA)
    }
}

export const useProveedorStore = defineStore('proveedor', () => {
    const tokenRegistro = ref(null);
    const razonSocialProveedor = ref(null);

    function setTokenRegistro(data) {
        // console.log('Guardando token:', data);
        tokenRegistro.value = data;
    }

    function setRazonSocialProveedor(data) {
        console.log('Guardando razonSocialProveedor:', data);
        razonSocialProveedor.value = data;
    }

    function getRazonSocialProveedor() {
        return razonSocialProveedor.value;
    }

    function clearRazonSocialProveedor() {
        razonSocialProveedor.value = null;
    }

    return { 
        tokenRegistro, 
        setTokenRegistro, 
        razonSocialProveedor, 
        setRazonSocialProveedor,
        getRazonSocialProveedor,
        clearRazonSocialProveedor
    }

}, {
    persist: {
        key: 'proveedor',
        storage: localStorage,
        pick: ['razonSocialProveedor']  // FE-002: nunca tokenRegistro
    }
})