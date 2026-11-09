import { createApp } from 'vue'
import App from './App.vue'
import { Quasar, Notify, Dialog, Loading } from 'quasar'
import { router } from './routes/router.js'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { limpiarAuthPersistida } from './stores/usuario.js'
import { limpiarTokenProveedorPersistido } from './stores/proveedor.js'

// import './style.css'

import '@quasar/extras/material-icons/material-icons.css'

import 'quasar/src/css/index.sass'

// FE-001 / FE-002 / FE-003: borrar los datos que versiones anteriores dejaban
// en localStorage antes de crear los stores (token, usuario/rol y token de proveedor).
limpiarAuthPersistida();
limpiarTokenProveedorPersistido();

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate)
const myApp = createApp(App)

// FE-012: manejador global de errores para evitar excepciones no capturadas.
myApp.config.errorHandler = (err) => {
    console.error('Error no controlado:', err?.message || 'Error');
};

myApp.use(Quasar, {
    plugins: { Notify, Dialog, Loading },
})

myApp.use(pinia)
myApp.use(router)
myApp.mount('#app')
