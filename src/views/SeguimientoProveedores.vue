<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import apiClient from '../services/axios.js';
import { useUsuarioStore } from '../stores/usuario.js';
import { errorNotify } from '../composables/Notify.js';
import logo from '../assets/img/Logo_login.png';

const $q = useQuasar();
const router = useRouter();
const usuarioStore = useUsuarioStore();

const cargando = ref(false);
const filas = ref([]);
const filtro = ref('');

const esAdmin = computed(() => usuarioStore.esAdministrador);

const columns = [
    { name: 'RazonSocial', label: 'Razón social', field: 'RazonSocial', align: 'left', sortable: true },
    { name: 'Identificacion', label: 'Identificación', field: 'Identificacion', align: 'left', sortable: true },
    { name: 'DireccionDomicilio', label: 'Dirección / domicilio', field: 'DireccionDomicilio', align: 'left', sortable: true },
    { name: 'BeneficiarioFinal', label: 'Beneficiario final', field: 'BeneficiarioFinal', align: 'left', sortable: true },
    { name: 'RepresentanteLegal', label: 'Representante legal', field: 'RepresentanteLegal', align: 'left', sortable: true },
    { name: 'PersonaContacto', label: 'Persona de contacto', field: 'PersonaContacto', align: 'left', sortable: true },
    { name: 'FechaRegistro', label: 'Fecha registro', field: 'FechaRegistro', align: 'left', sortable: true },
    { name: 'FechaDebidaDiligencia', label: 'Fecha debida diligencia', field: 'FechaDebidaDiligencia', align: 'left', sortable: true },
    { name: 'ProximaActualizacion', label: 'Próxima actualización', field: 'ProximaActualizacion', align: 'left', sortable: true },
    { name: 'DiasParaVencimiento', label: 'Días para vencimiento', field: 'DiasParaVencimiento', align: 'center', sortable: true },
    { name: 'EstadoAlerta', label: 'Estado alerta', field: 'EstadoAlerta', align: 'center', sortable: true }
];

function formatFecha(valor) {
    if (!valor) return 'Sin dato';
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) return String(valor);
    return d.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function colorEstado(estado) {
    if (estado === 'Vencido') return 'negative';
    if (estado === 'Vigente') return 'positive';
    return 'grey';
}

function iconoEstado(estado) {
    if (estado === 'Vencido') return 'warning';
    if (estado === 'Vigente') return 'check_circle';
    return 'help';
}

function claseFila(row) {
    if (row?.EstadoAlerta === 'Vencido') return 'fila-vencida';
    if (typeof row?.DiasParaVencimiento === 'number' && row.DiasParaVencimiento >= 0 && row.DiasParaVencimiento <= 30) {
        return 'fila-proxima';
    }
    return '';
}

async function cargarSeguimiento() {
    if (!isAdmin.value) {
        errorNotify('No tienes permisos para acceder a esta vista');
        router.push('/dashboard');
        return;
    }

    cargando.value = true;
    try {
        const { data } = await apiClient.get('api/proveedor/admin/seguimiento', {
            headers: { 'x-token': usuarioStore.token }
        });
        filas.value = Array.isArray(data?.data) ? data.data : [];
    } catch (error) {
        console.error('Error al cargar seguimiento:', error?.message || error);
        errorNotify(error.message?.data?.msg || 'Error al cargar el seguimiento de proveedores');
    } finally {
        cargando.value = false;
    }
}

function volver() {
    router.push('/dashboard');
}

onMounted(cargarSeguimiento);
</script>

<template>
    <div class="seguimiento-page q-pa-md bg-grey-2">
        <div class="row items-center justify-between q-mb-md">
            <div class="row items-center q-gutter-sm">
                <img :src="logo" alt="logo" style="height: 42px; width: auto;"/>
                <div>
                    <div class="text-h5 text-primary text-weight-bold">Seguimiento de proveedores</div>
                    <div class="text-caption text-grey-7">
                        Control de debida diligencia, vencimientos y alertas
                    </div>
                </div>
            </div>

            <div class="row q-gutter-sm">
                <q-btn
                    outline 
                    color="primary"
                    icon="refresh"
                    label="Actualizar"
                    :loading="cargando"
                    @click="cargarSeguimiento"
                />
                <q-btn
                    color="primary"
                    icon="arrow_back"
                    label="Volver al dashboard"
                    @click="volver"
                />
            </div>
        </div>

        <q-card flat bordered>
            <q-card-section class="row items-center q-col-gutter-md">
                <div class="col-12 col-md-4">
                    <q-input
                        v-model="filtro"
                        dense
                        outlined
                        clearable
                        debounce="200"
                        label="Buscar por razón social, identificación, contacto..."
                    >
                        <template #append><q-icon name="search" /></template>
                    </q-input>
                </div>
                <div class="col-12 col-md-8">
                    <div class="row q-gutter-sm justify-end">
                        <q-badge color="positive" outline class="q-pa-sm">
                            Vigente: {{ filas.filter(f => f.EstadoAlerta === 'Vigente').length }}
                        </q-badge>
                        <q-badge color="orange" outline class="q-pa-sm">
                            Próximo a vencer (<= 30 días): {{ filas.filter(f => typeof f.DiasParaVencimiento === 'number' && f.DiasParaVencimiento > 0 && f.DiasParaVencimiento <= 30).length }}
                        </q-badge>
                        <q-badge color="negative" outline class="q-pa-sm">
                            Vencido: {{ filas.filter(f => f.EstadoAlerta === 'Vencido').length }}
                        </q-badge>
                    </div>
                </div>
            </q-card-section>

            <q-separator />

            <q-card-section class="q-pa-none">
                <q-table
                flat
                :rows="filas"
                :columns="columns"
                row-key="RazonSocial"
                :loading="cargando"
                :filter="filtro"
                :pagination="{ rowsPerPage: 10 }"
                :rows-per-page-options="[10, 20, 50, 0]"
                no-data-label="No hay proveedores para seguimiento"
                loading-label="Cargando seguimiento..."
                >
                <template #body="props">
                    <q-tr :props="props" :class="claseFila(props.row)">
                    <q-td v-for="col in props.cols" :key="col.name" :props="props">
                        <template v-if="col.name === 'EstadoAlerta'">
                        <q-badge :color="colorEstado(props.row.EstadoAlerta)" class="q-pa-xs">
                            <q-icon :name="iconoEstado(props.row.EstadoAlerta)" size="14px" class="q-mr-xs" />
                            {{ props.row.EstadoAlerta || 'Sin dato' }}
                        </q-badge>
                        </template>
                        <template v-else-if="col.name === 'DiasParaVencimiento'">
                        <q-chip
                            dense
                            square
                            :color="props.row.EstadoAlerta === 'Vencido' ? 'red-1' : (typeof props.row.DiasParaVencimiento === 'number' && props.row.DiasParaVencimiento <= 30 ? 'orange-1' : 'green-1')"
                            :text-color="props.row.EstadoAlerta === 'Vencido' ? 'negative' : (typeof props.row.DiasParaVencimiento === 'number' && props.row.DiasParaVencimiento <= 30 ? 'orange-9' : 'positive')"
                        >
                            {{ props.row.DiasParaVencimiento ?? 'Sin dato' }}
                        </q-chip>
                        </template>
                        <template v-else-if="['FechaRegistro', 'FechaDebidaDiligencia', 'ProximaActualizacion'].includes(col.name)">
                        {{ formatFecha(props.row[col.field]) }}
                        </template>
                        <template v-else>
                        {{ props.row[col.field] ?? 'Sin dato' }}
                        </template>
                    </q-td>
                    </q-tr>
                </template>
                </q-table>
            </q-card-section>
        </q-card>
    </div>
</template>

<style scoped>
.seguimiento-page {
    min-height: 100vh;
}

.fila-vencida {
    background: rgba(211, 47, 47, 0.06);
}

.fila-proxima {
    background: rgba(245, 124, 0, 0.08);
}
</style>