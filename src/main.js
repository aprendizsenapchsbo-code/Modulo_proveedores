import { createApp } from 'vue'
import App from './App.vue'
import { Quasar, Notify, Dialog, Loading } from 'quasar'
import { router } from './routes/router.js'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { limpiarTokenPersistido } from './stores/usuario.js'

// import './style.css'

import '@quasar/extras/material-icons/material-icons.css'

import 'quasar/src/css/index.sass'

// FE-001: borrar el token que versiones anteriores dejaban en localStorage
// antes de crear el store (el plugin hidrata al primer uso).
limpiarTokenPersistido();

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate)
const myApp = createApp(App)

myApp.use(Quasar, {
    plugins: { Notify, Dialog, Loading },
})

myApp.use(pinia)
myApp.use(router)
myApp.mount('#app')
