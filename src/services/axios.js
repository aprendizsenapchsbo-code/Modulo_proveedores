import axios from "axios";
import { useUsuarioStore } from "../stores/usuario.js"
import { router } from "../routes/router.js";
import { errorNotify } from "../composables/Notify";

// FE-013: la URL de la API viene de VITE_API_URL; el valor por defecto
// mantiene el comportamiento actual si no se define la variable.
const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_LOCAL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Interceptor de Petición 
apiClient.interceptors.request.use(
    (config) => {
        const usuarioStore = useUsuarioStore();
        if (usuarioStore.token) {
            config.headers['x-token'] = usuarioStore.token;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
)

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        // FE-003/FE-012: mensajes genéricos según el tipo de error.
        if (error.response) {
            const estado = error.response.status;
            if (estado === 403) {
                errorNotify(error.response?.data?.msg || 'No tienes permisos para esta acción');
            } else if (estado === 404) {
                errorNotify(error.response?.data?.msg || 'No se encontró el recurso solicitado');
            } else if (estado === 409) {
                errorNotify(error.response?.data?.msg || 'La operación no se pudo completar por un conflicto');
            } else if (estado === 429) {
                errorNotify('Demasiadas solicitudes. Intenta de nuevo en unos minutos');
            } else if (estado >= 500) {
                errorNotify('Ocurrió un error en el servidor. Intenta de nuevo');
            }
        } else if (error.request) {
            const esBusquedaCancelada = error?.config?.__busqueda === true
                && (error?.code === 'ERR_CANCELED'
                    || error?.name === 'CanceledError'
                    || error?.name === 'AbortError'
                    || error?.config?.signal?.aborted === true);
            if (!esBusquedaCancelada) {
                errorNotify('No se pudo conectar con el servidor. Revisa tu conexión');
            }
        }

        if (error.response && error.response.status === 401) {
            
            // Obtener la ruta actual antes de limpiar el store
            const currentPath = router.currentRoute.value.fullPath;
            
            // Evitar bucle infinito: Si ya estamos en login no redirigir
            if (currentPath !== '/') {
                const usuarioStore = useUsuarioStore();

                // Limpiar el store
                usuarioStore.clearAuth();

                // Redirige al login guarando la ruta actual
                router.push({
                    path: '/',
                    query: { redirect: currentPath }
                });
            }
        }
        return Promise.reject(error);
    }
);

export default apiClient;