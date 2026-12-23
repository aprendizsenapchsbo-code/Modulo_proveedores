<script setup>
import { useAprobarPreRegistroStore } from '../stores/aprobarPreRegistro.js';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { ROLES, useUsuarioStore } from '../stores/usuario.js';
import { errorNotify, exitoNotify } from '../composables/Notify.js';
import apiClient from '../services/axios.js';
import { construirUrlDocumento } from '../utils/urlDocumento.js';
import { parsearResponsabilidadesRUT, descripcionResponsabilidadesRUT } from '../data/responsabilidadesTributariasRUT.js';

const route = useRoute();
const router = useRouter();
const $q = useQuasar();
const aprobarPreRegistro = useAprobarPreRegistroStore();
const usuarioStore = useUsuarioStore();
const esOficialCumplimiento = computed(() => usuarioStore.rol === ROLES.OFICIAL_CUMPLIMIENTO);

const evaluaciones = ref([]);
const loadingAprobar = ref(false);
const loadingRechazar = ref(false);
const loadingSolicitarCambios = ref(false);
const loading = computed(() => loadingAprobar.value || loadingRechazar.value || loadingSolicitarCambios.value);
const comentario = ref('');
const archivoEvaluacionRiesgos = ref(null);

const proveedor = computed(() => aprobarPreRegistro.preRegistroAprobar?.data || null);

const responsabilidadesRutTexto = computed(() => {
    const raw = aprobarPreRegistro.preRegistroAprobar?.data?.ResponsabilidadesTributariasRUT;
    const lista = parsearResponsabilidadesRUT(raw).map(descripcionResponsabilidadesRUT);
    return lista.length ? lista.join(', ') : 'Sin dato';
});
const estadoProveedor = computed(() => proveedor.value?.estadoProveedor || '');
const esPrerregistro = computed(() => estadoProveedor.value === 'Pre-registro');
const esActualizacion = computed(() => estadoProveedor.value === 'Pendiente Actualización');
const tipoRevision = computed(() => {
    if (esPrerregistro.value) return 'Prerregistro';
    if (esActualizacion.value) return 'Actualización';
    return 'Revisión';
});

watch(
    () => aprobarPreRegistro.preRegistroAprobar,
    (newData) => {
        if (newData?.data?.Documentos) {
            evaluaciones.value = newData.data.Documentos.map(() => null);
        } else {
            evaluaciones.value = [];
        }
        archivoEvaluacionRiesgos.value = null;
        comentario.value = '';
    },
    { immediate: true }
);

function validarDocumentos() {
    if (!evaluaciones.value.length) {
        return { valido: false, mensaje: 'No hay documentos para evaluar' };
    }
    if (!evaluaciones.value.every(val => val === 'cumple' || val === 'noCumple')) {
        return { valido: false, mensaje: 'Debe evaluar todos los documentos' };
    }
    if (evaluaciones.value.every(val => val === 'cumple')) {
        return { valido: true, aprobar: true };
    }
    return { valido: true, aprobar: false };
}

const optionsEstado = [
    'Pre-registro', 'Actualizado', 'Pendiente Actualización', 'Inactivo'
];

function validarArchivoEvaluacion(file) {
    if (!file) return 'Debe adjuntar el archivo de Evaluación de Riesgos';
    const nombre = String(file.name || '').toLowerCase();
    const esPdf = nombre.endsWith('.pdf');
    if (!esPdf) return 'El archivo de Evaluación de Riesgos debe ser PDF';
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) return 'El archivo de Evaluación de Riesgos supera los 10 MB permitidos';
    if (file.size < 1 * 1024) return 'El archivo de Evaluación de Riesgos es demasiado pequeño (mínimo 1 KB)';
    return null;
}

const puedeConfirmarAprobacion = computed(() => {
    if (loading.value) return false;
    if (!archivoEvaluacionRiesgos.value) return false;
    if (validarArchivoEvaluacion(archivoEvaluacionRiesgos.value)) return false;
    const resultado = validarDocumentos();
    return resultado.valido && resultado.aprobar === true;
});

const puedeConfirmarRechazo = computed(() => {
    if (loading.value) return false;
    return true;
});

const puedeConfirmarSolicitudCambios = computed(() => {
    if (loading.value) return false;
    return String(comentario.value || '').trim().length > 0;
});

async function enviarDecision(tipo) {
    const razonSocial = route.params.razonSocial;
    if (!razonSocial) {
        errorNotify('No se proporcionó Razón Social de proveedor');
        return;
    }

    if (tipo === 'rechazar') {
        const comentarioTexto = String(comentario.value || '').trim();
        loadingRechazar.value = true;
        try {
            const url = `api/proveedor/rechazar/pre-registro/${encodeURIComponent(razonSocial)}`;
            const response = await apiClient.post(url, { comentario: comentarioTexto });
            exitoNotify(response.data?.msg || 'Registro rechazado');

            await router.push('/dashboard');
        } catch (error) {
            errorNotify(error.response?.data?.msg || 'Error al rechazar el registro');
        } finally {
            loadingRechazar.value = false;
        }
        return;
    }

    if (tipo === 'solicitar-cambios') {
        const comentarioTexto = String(comentario.value || '').trim();
        if (!comentarioTexto) {
            errorNotify('Debe ingresar un comentario para solicitar cambios');
            return;
        }
        loadingSolicitarCambios.value = true;
        try {
            const url = `api/proveedor/solicitar-cambios/pre-registro/${encodeURIComponent(razonSocial)}`;
            const response = await apiClient.post(url, { comentario: comentarioTexto });
            exitoNotify(response.data?.msg || 'Solicitud de cambios enviada');
            await router.push('/dashboard');
        } catch (error) {
            errorNotify(error.response?.data?.msg || 'Error al solicitar cambios');
        } finally {
            loadingSolicitarCambios.value = false;
        }
        return
    }

    // Aprobar
    const resultado = validarDocumentos();
    if (!resultado.valido) {
        errorNotify(resultado.mensaje);
        return;
    }
    if (!resultado.aprobar) {
        errorNotify('No todos los documentos cumplen. Si no se aprueba, debe solicitar cambios o rechazar el registro');
        return;
    }

    const errorArchivo = validarArchivoEvaluacion(archivoEvaluacionRiesgos.value);
    if (errorArchivo) {
        errorNotify(errorArchivo);
        return;
    }

    loadingAprobar.value = true;
    try {
        const url = `api/proveedor/aprobar/pre-registro/${encodeURIComponent(razonSocial)}`;
        const formData = new FormData();
        formData.append('comentario', String(comentario.value || '').trim());
        formData.append('evaluacion_riesgos', archivoEvaluacionRiesgos.value);

        const response = await apiClient.post(url, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        exitoNotify(response.data?.msg || 'Registro aprobado exitosamente');
        
        await router.push('/dashboard');
    } catch (error) {
        errorNotify(error.response?.data?.msg || 'Error al aprobar el registro');
    } finally {
        loadingAprobar.value = false;
    }
}

function procesarAprobacion() {
    enviarDecision('aprobar');
}


function procesarSolicitudCambios() {
    enviarDecision('solicitar-cambios')
}

function procesarRechazo() {
    enviarDecision('rechazar');
}

// Función para cargar el pre-registro
const cargaData = () => {
    const razonSocial = route.params.razonSocial;
    if (razonSocial) {
        aprobarPreRegistro.proveedorData(razonSocial);
    } else {
        aprobarPreRegistro.error = "No se proporcionó la Razón Social de proveedor válido.";
    }
};

const recargar = () => {
    cargaData();
};

onMounted(() => {
    if (!esOficialCumplimiento.value) {
        errorNotify('No tienes permisos para aprobar o rechazar prerregistros.')
        router.replace('/dashboard')
        return
    }
    cargaData();
});

const getFormatoDeUrl = (url) => {
    if (!url) return '';
    return url.split('.').pop()?.split('?')[0]?.toLowerCase() || '';
};

const getIconDocumento = (nombreArchivo, formato = '', url = '') => {
    const extensionNombre = nombreArchivo?.split('.').pop()?.toLowerCase();
    const extensionUrl = getFormatoDeUrl(url);
    const extension = formato || extensionNombre || extensionUrl;
    const iconos = {
        pdf: 'picture_as_pdf',
        jpg: 'image', jpeg: 'image', png: 'image', webp: 'image',
        doc: 'description', docx: 'description',
        xls: 'table_chart', xlsx: 'table_chart',
        zip: 'folder_zip', rar: 'folder_zip'
    };
    return iconos[extension] || 'attach_file';
};

const getColorDocumento = (tipo) => {
    const colores = {
        'COPIA DE RUT COMPLETO': 'primary',
        'COPIA DE CÁMARA COMERCIO VIGENTE (Menor a 90 días)': 'secondary',
        'CERTIFICACION BANCARIA': 'positive',
        'COPIA DE DOCUMENTO DE IDENTIFICACION': 'warning',
        'COPIA DE DOCUMENTO DE IDENTIFICACION DEL REPRESENTANTE LEGAL': 'warning',
        '2 CERTIFICADOS COMERCIALES': 'info',
        'ESTADOS FINANCIEROS COMPARATIVOS DE LOS (2) ÚLTIMOS AÑOS.': 'negative',
        'EVALUACIÓN DE RIESGOS': 'deep-orange'
    };
    return colores[tipo] || 'grey-7';
};

const abrirDocumento = async (nombre) => {
    const razonSocial = proveedor.value?.RazonSocial || route.params.razonSocial;
    const url = construirUrlDocumento(apiClient.defaults.baseURL, razonSocial, nombre);
    if (!url) {
        errorNotify('URL del documento no disponible');
        return;
    }
    try {
        const response = await fetch(url, {
            headers: { 'x-token': usuarioStore.token }
        });
        if (!response.ok) throw new Error('Error al obtener el documento');
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (error) {
        console.error('Error al abrir el documento:', error?.message || 'Error');
        errorNotify('No se pudo abrir el documento');
    }
};

const descargarDocumento = async (nombre) => {
    const razonSocial = proveedor.value?.RazonSocial || route.params.razonSocial;
    const url = construirUrlDocumento(apiClient.defaults.baseURL, razonSocial, nombre);
    if (!url) {
        errorNotify('URL del documento no disponible');
        return;
    }
    try {
        const response = await fetch(url, {
            headers: { 'x-token': usuarioStore.token }
        });
        if (!response.ok) throw new Error('Error al obtener el documento');
        const blob = await response.blob();
        const link = document.createElement('a');
        const blobUrl = URL.createObjectURL(blob);
        link.href = blobUrl;
        link.download = nombre || 'documento';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
    } catch (error) {
        console.error('Error al descargar el documento:', error?.message || 'Error');
        errorNotify('No se pudo descargar el documento');
    }
};


</script>

<template>
    <div class="pantalla">
        <div class="text-center q-mb-sm">
            <h1 class="text-h4 text-secondary q-mb-xs">Validación del proveedor</h1>
            <q-badge
                v-if="proveedor"
                :color="esPrerregistro ? 'orange' : (esActualizacion ? 'deep-purple' : 'grey')"
                class="q-pa-sm text-subtitle2"
            >
                {{ tipoRevision }}
            </q-badge>
        </div>

        <div v-if="aprobarPreRegistro.loading" class="q-mt-md" style="max-width: 90%; margin: 0 auto;">
            <q-skeleton type="text" width="30%" height="28px" class="q-mb-md" />

            <q-skeleton type="text" width="220px" class="q-mb-sm" />
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-4"><q-skeleton type="QInput" /></div>
                <div class="col-12 col-md-2"><q-skeleton type="QInput" /></div>
                <div class="col-12 col-md-6"><q-skeleton type="QInput" /></div>
            </div>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-6"><q-skeleton type="QInput" /></div>
                <div class="col-12 col-md-6"><q-skeleton type="QInput" /></div>
            </div>

            <q-skeleton type="text" width="260px" class="q-mb-sm q-mt-lg" />
            <q-skeleton type="rect" height="110px" class="q-mb-md" />

            <q-skeleton type="text" width="220px" class="q-mb-sm" />
            <q-skeleton type="rect" height="140px" />
        </div>

        <div v-else-if="aprobarPreRegistro.error" class="text-center">
            <p>{{ aprobarPreRegistro.error }}</p>
            <q-btn label="Reintentar" @click="recargar" class="q-p-sm" />
        </div>

        <!-- Datos -->
        <div class="datos" v-else-if="aprobarPreRegistro.preRegistroAprobar" style="max-width: 90%; margin: 0 auto;">
            <q-separator class="q-my-md" />

            <div class="">
                <p class="text-subtitle1 text-primary q-mb-sm q-mt-none text-weight-bold">Información General</p>
                <div class="row q-col-gutter-md q-mb-md">
                    <div class="col-12 col-md-4">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Pais" label="Pais"
                            dense />
                    </div>
                    <div class="col-12 col-md-2">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoPais" label="Código país"
                            dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.NIT" label="NIT"
                            dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.DV" label="DV"
                            dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.RazonSocial"
                            label="Razón Social" dense />
                    </div>
                </div>
                <div class="row q-col-gutter-md q-mb-md">
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TipoProveedor"
                            label="Tipo de Proveedor" dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TipoContribuyente"
                            label="Tipo de Contribuyente" dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CorreoElectronico"
                            label="Correo Electrónico" dense type="email" />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Telefono"
                            label="Teléfono" dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input filled readonly
                            v-model="aprobarPreRegistro.preRegistroAprobar.data.DireccionNotificacion"
                            label="Dirección de Notificación" dense />
                    </div>
                    <div class="col-12 col-md-4">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Departamento"
                            label="Departamento" dense />
                    </div>
                    <div class="col-12 col-md-2">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoDepartamento"
                            label="Código depto." dense />
                    </div>
                    <div class="col-12 col-md-4">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Ciudad"
                            label="Ciudad" dense />
                    </div>
                    <div class="col-12 col-md-2">
                        <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoMunicipio"
                            label="Código municipio" dense />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-select filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.estadoProveedor"
                            :options="optionsEstado" label="Estado Actual" dense />
                    </div>
                </div>
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Representante Legal</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.NombreRepresentante"
                        label="Nombre Representante Legal" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.NumeroIdentificacion"
                        label="No. Identificación Representante Legal" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.TipoDocumentoRepresentante"
                        label="Tipo de Documento Representante Legal" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TelefonoRepresentante"
                        label="Teléfono Representante Legal" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.CorreoElectronicoRepresentante"
                        label="Correo Electrónico Representante Legal" dense type="email" />
                </div>
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Representante Comercial</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.NombreRepresentanteComercial"
                        label="Nombre Completo" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.CargoRepresentanteComercial" label="Cargo"
                        dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.TelefonoRepresentanteComercial"
                        label="Teléfono" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.CorreoElectronicoRepresentanteComercial"
                        label="Correo Electrónico" dense type="email" />
                </div>
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Responsable de Facturación</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.NombresApellidosResponsable"
                        label="Nombre Completo" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.CargoResponsableFacturacion" label="Cargo"
                        dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly
                        v-model="aprobarPreRegistro.preRegistroAprobar.data.CorreoElectronicoResponsable"
                        label="Correo Electrónico" dense type="email" />
                </div>
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Información de la persona contable</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.PersonaContactoContable" label="Nombre completo" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.PersonaContactoContableTelefono" label="Número de teléfono" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.PersonaContactoContableCorreo" label="Correo electrónico" dense type="email" />
                </div>
            </div>

            <template v-if="aprobarPreRegistro.preRegistroAprobar.data.TipoContribuyente === 'Persona Jurídica'">
                <q-separator class="q-my-md" />

                <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Socios / Accionistas y Beneficiarios Finales</p>
                <div class="row q-col-gutter-md q-mb-md">
                    <div class="col-12 col-md-6">
                        <q-input
                            filled
                            readonly
                            v-model="aprobarPreRegistro.preRegistroAprobar.data.TieneAccionistas5"
                            label="Tiene accionistas/socios >= 5%"
                            dense
                        />
                    </div>
                    <div class="col-12 col-md-6">
                        <q-input
                            filled
                            readonly
                            :model-value="(aprobarPreRegistro.preRegistroAprobar.data.AccionistasSocios || []).length"
                            label="Cantidad de socios registrados"
                            dense
                        />
                    </div>

                    <div class="col-12" v-if="!(aprobarPreRegistro.preRegistroAprobar.data.AccionistasSocios || []).length">
                        <q-banner rounded dense class="bg-grey-2 text-grey-8">
                            No hay socios/accionistas registrados.
                        </q-banner>
                    </div>

                    <div class="col-12" v-else>
                        <q-card flat bordered class="q-pa-sm bg-grey-1">
                            <div
                                v-for="(s, i) in (aprobarPreRegistro.preRegistroAprobar.data.AccionistasSocios || [])"
                                :key="`ap-s-${i}`"
                                class="q-mb-md"
                            >
                                <div class="text-caption text-weight-bold">Socio {{ i + 1 }}</div>
                                <div class="text-caption">Nombre/Razón Social: {{ s.RazonSocialNombre || 'Sin dato' }}</div>
                                <div class="text-caption">Tipo Persona: {{ s.TipoPersonaSocio || 'Sin dato' }} | Identificación: {{ s.TipoNumeroIdentificacion || 'Sin dato' }}</div>
                                <div class="text-caption">Participación: {{ s.Participacion ?? 'Sin dato' }}% | Ciudad: {{ s.Ciudad || 'Sin dato' }}</div>

                                <div class="q-ml-sm q-mt-xs">
                                    <div class="text-caption text-weight-medium">Beneficiarios finales</div>
                                    <div 
                                        v-if="!(s.BeneficiariosFinales || []).length"
                                        class="text-caption text-grey-7 q-ml-md"
                                    >
                                        Sin beneficiarios finales registrados.
                                    </div>
                                    <div
                                        v-for="(bf, bIdx) in (s.BeneficiariosFinales || [])"
                                        :key="`ap-bf-${i}-${bIdx}`"
                                        class="q-ml-md q-mb-xs"
                                    >
                                        <div class="text-caption">
                                            • <strong>{{ bf.NombrePersonaNatural || 'Sin dato' }}</strong>
                                        </div>
                                        <div 
                                            class="text-caption text-grey-8 q-ml-md">Identificación: {{ bf.TipoNumeroIdentificacion || 'Sin dato' }}
                                        </div>
                                        <div 
                                            class="text-caption text-grey-8 q-ml-md">Participación: {{ bf.Participacion ?? 'Sin dato' }}% | Estructura: {{ bf.EstructuraTitularidadControl || 'Sin dato' }}
                                        </div>
                                        <div 
                                            class="text-caption text-grey-8 q-ml-md">Dirección: {{ bf.Direccion || 'Sin dato' }} | Ciudad/País: {{ bf.CiudadPais || 'Sin dato' }}
                                        </div>
                                    </div>
                                </div>
                                <q-separator class="q-mt-sm" v-if="i < (aprobarPreRegistro.preRegistroAprobar.data.AccionistasSocios || []).length - 1" />
                            </div>
                        </q-card>
                    </div>
                </div>
            </template>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Datos contables y tesorería</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Pais" label="País" dense />
                </div>
                <div class="col-12 col-md-1">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoPais" label="Cód. país" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TipoDocumentoProveedor" label="Tipo de identificación" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.DV" label="DV" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.NombreComercial" label="Nombre comercial" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Departamento" label="Departamento" dense />
                </div>
                <div class="col-12 col-md-2">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoDepartamento" label="Cód. depto." dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Ciudad" label="Ciudad" dense />
                </div>
                <div class="col-12 col-md-2">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CodigoMunicipio" label="Cód. municipio" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.ActividadEconomicaCIIU" label="Actividad económica (CIIU)" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CuentaContablePorPagar" label="Cuenta contable por pagar" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CuentaContablePorCobrar" label="Cuenta contable por cobrar" dense />
                </div>
                <div class="col-12 col-md-4">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.CuentaContablePorAnticipos" label="Cuenta contable por anticipos" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Tesoreria_NombreBanco" label="Banco" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Tesoreria_TipoCuentaBancaria" label="Tipo de cuenta bancaria" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Tesoreria_NumeroCuentaBancaria" label="Número de cuenta bancaria" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Tesoreria_CodigoSwift" label="Código SWIFT" dense />
                </div>
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.Tesoreria_CodigoABA" label="Código ABA" dense />
                </div>
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Información tributaria</p>
            <div class="row q-col-gutter-md q-mb-md">
                <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TipoEmpresa" label="Tipo de empresa" dense />
                </div>
                <!-- <div class="col-12 col-md-6">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.BeneficiarioFinal" label="Beneficiario final" dense />
                </div> -->
                <div class="col-12">
                    <q-input filled readonly :model-value="responsabilidadesRutTexto" label="Responsabilidades tributarias del RUT" dense autogrow />
                </div>
                <!-- <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.RetencionRenta" label="Retención de renta" dense />
                </div>
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TarifaRenta" label="Tarifa renta (%)" dense />
                </div>
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.RetencionIVA" label="Retención de IVA" dense />
                </div>
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TarifaIVA" label="Tarifa IVA (%)" dense />
                </div>
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.RetencionICA" label="Retención de ICA" dense />
                </div>
                <div class="col-12 col-md-3">
                    <q-input filled readonly v-model="aprobarPreRegistro.preRegistroAprobar.data.TarifaICA" label="Tarifa ICA (%)" dense />
                </div> -->
            </div>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Documentos Adjuntos</p>
            <q-list bordered separator class="rounded-borders bg-white">
                <q-item v-if="!aprobarPreRegistro.preRegistroAprobar.data.Documentos || aprobarPreRegistro.preRegistroAprobar.data.Documentos.length === 0">
                    <q-item-section class="text-grey-6 text-center">
                        No hay documentos cargados.
                    </q-item-section>
                </q-item>

                <q-item v-for="(doc, index) in (aprobarPreRegistro.preRegistroAprobar.data.Documentos || [])" :key="index">
                    <q-item-section avatar>
                        <q-icon :name="getIconDocumento(doc.nombre, doc.formato, doc.url)"
                            :color="getColorDocumento(doc.tipo)" size="28px" />
                    </q-item-section>

                    <q-item-section>
                        <q-item-label class="text-weight-bold">{{ doc.tipo }}</q-item-label>
                        <q-item-label caption>{{ doc.nombre }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                        <div class="row q-gutter-xs">
                            <q-btn flat round dense icon="visibility" color="primary" @click="abrirDocumento(doc.nombre)">
                                <q-tooltip>Ver</q-tooltip>
                            </q-btn>
                            <q-btn flat round dense icon="download" color="secondary"
                                @click="descargarDocumento(doc.nombre)">
                                <q-tooltip>Descargar</q-tooltip>
                            </q-btn>
                        </div>
                    </q-item-section>

                    <q-option-group
                        v-model="evaluaciones[index]"
                        type="radio"
                        inline
                        :options="[
                            { label: 'Cumple', value: 'cumple' },
                            { label: 'No cumple', value: 'noCumple' }
                        ]"
                    />
                </q-item>
            </q-list>

            <q-separator class="q-my-md" />

            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Revisión del Oficial de Cumplimiento</p>

            <div class="q-mb-md">
                <q-file
                    v-model="archivoEvaluacionRiesgos"
                    filled
                    label="Evaluación de Riesgos (PDF) *"
                    accept=".pdf,application/pdf"
                    clearable
                    :hint="archivoEvaluacionRiesgos ? 'Archivo cargado. Puedes reemplazarlo o quitarlo.' : 'Obligatorio para aprobar. Formato PDF, tamaño permitido hasta 10 MB.'"
                >
                    <template v-slot:prepend>
                        <q-icon name="upload_file" />
                    </template>
                </q-file>
                <div class="text-caption text-grey-7 q-mt-xs">
                    Al <strong>aprobar</strong>, este archivo es obligatorio. Al <strong>rechazar</strong>, no se requiere.
                </div>
            </div>

            <div class="q-mb-md">
                <q-input
                    v-model="comentario"
                    filled
                    type="textarea"
                    autogrow
                    maxlength="1000"
                    label="Comentario / observaciones"
                    hint="Opcional para aprobar/rechazar. Obligatorio para solicitar cambios."
                />
            </div>

            <q-banner rounded class="bg-blue-1 text-dark q-mb-md">
                <template v-slot:avatar>
                    <q-icon name="info" color="primary" />
                </template>
                <div><strong>Aprobar:</strong> exige adjuntar "Evaluación de Riesgos" y que todos los documentos cumplan.</div>
                <div><strong>Solicitar cambios:</strong> requiere comentario y envía correo al proveedor con el motivo.</div>
                <div><strong>Rechazar:</strong> marca el registro como inactivo (sin envío de correo). Comentario opcional.</div>
            </q-banner>

            <div v-if="esOficialCumplimiento" class="q-mb-md" style="display: flex; justify-content: space-evenly; gap: 12px; flex-wrap: wrap;">
                <q-btn
                    label="Aprobar"
                    color="positive"
                    icon="check_circle"
                    :loading="loadingAprobar"
                    :disable="!puedeConfirmarAprobacion"
                    @click="procesarAprobacion"
                />
                <q-btn
                    label="Solicitar cambios"
                    color="warning"
                    text-color="dark"
                    icon="rate_review"
                    :loading="loadingSolicitarCambios"
                    :disable="!puedeConfirmarSolicitudCambios"
                    @click="procesarSolicitudCambios"
                />
                <q-btn
                    label="Rechazar"
                    color="negative"
                    icon="cancel"
                    :loading="loadingRechazar"
                    :disable="!puedeConfirmarRechazo"
                    @click="procesarRechazo"
                />
            </div>

        </div>
    </div>
</template>