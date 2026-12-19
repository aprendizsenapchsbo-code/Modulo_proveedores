import { createRouter, createWebHashHistory } from "vue-router";
// import { useProveedorStore } from '../stores/proveedor.js';
import { useUsuarioStore, normalizarRol, ROLES } from "../stores/usuario.js";

import { errorNotify } from "../composables/Notify.js";

// import Login from "../views/Login.vue";
import Dashboard from "../views/Dashboard.vue";
import ViewProveedor from "../views/ViewProveedor.vue";
import ViewTokenExpirado from "../views/ViewTokenExpirado.vue";
import registroExitoso from "../views/RegistroExitoso.vue";
import AprobacionPreRegistro from "../views/AprobarPreRegistro.vue"
import ActivarCuenta from "../views/ActivarCuenta.vue";
import SeguimientoProveedores from "../views/SeguimientoProveedores.vue";
// H-12: ruta deshabilitada hasta conectar con backend real (vista en progreso).
// import EvaluacionProveedores from "../views/EvaluacionProveedores.vue";

const routes = [
    {path: '/', component: () => import('../views/Login.vue')},
    {path: '/dashboard', component: Dashboard, meta: {requiresAuth: true, roles: [ROLES.ADMINISTRADORES, ROLES.OFICIAL_CUMPLIMIENTO, ROLES.CONSULTA]}},
    {path: '/seguimiento-proveedores', component: SeguimientoProveedores, meta: {requiresAuth: true, roles: [ROLES.ADMINISTRADORES]}},
    {path: '/formulario-proveedor/:token', component: ViewProveedor},
    {path: '/token-invalido', component: ViewTokenExpirado},
    {path: '/registro-exitoso', component: registroExitoso},
    {path: '/aprobacion-pre-registro/:razonSocial', name: 'AprobarPreRegistro', component: AprobacionPreRegistro, meta: {requiresAuth: true, roles: [ROLES.OFICIAL_CUMPLIMIENTO]}},
    {path: '/activar-cuenta', component: ActivarCuenta},
    // H-12: deshabilitada hasta conectar con backend real.
    // {path: '/evaluacion-proveedores', component: EvaluacionProveedores,
    // meta: {
    //     requiresAuth: true,
    //     roles: [ROLES.ADMINISTRADORES, ROLES.OFICIAL_CUMPLIMIENTO]
    // }
    // }
]

export const router = createRouter({
    history: createWebHashHistory(),
    routes
})

router.beforeEach((to, from, next) => {
    const usuarioStore = useUsuarioStore();
    const estaAutenticado = usuarioStore.estaAutenticado;

    if (to.meta.requiresAuth && !estaAutenticado){
        //Guardar la ruta completa a la que el usuario queria ir
        next({
            path: '/',
            query: { redirect: to.fullPath } // Ej: /login?redirect=/proveedor/pre-registro/123
        })
        return
    }

    if (to.meta.roles && estaAutenticado) {
        const rol = normalizarRol(usuarioStore.usuario?.rol)
        if (!to.meta.roles.includes(rol)) {
            errorNotify('No tienes permisos para acceder a esta sección.')
            return next('/dashboard')
        }
    }

    next()
})
