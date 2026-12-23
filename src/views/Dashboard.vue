<script setup>
// 1. IMPORTS
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { useUsuarioStore } from '../stores/usuario';
import { useProveedorStore } from '../stores/proveedor.js';
import { useAprobarPreRegistroStore } from '../stores/aprobarPreRegistro.js';
import { useConfirm } from '../composables/useConfirm.js';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ReenvioCorreo from '../components/ReenvioCorreo.vue';
import { exitoNotify, errorNotify, avisoNotify } from '../composables/Notify';
import { construirUrlDocumento } from '../utils/urlDocumento.js';
import { useProveedoresPaginados } from '../composables/useProveedorPaginado.js';
import apiClient from '../services/axios.js';
import { departamentosColombia, tiposDocumentoColombia, tiposDocumentoExterior, tiposCuentaBancaria } from '../data/catalogos.js';
import { buscarDepartamentosPorNombre, buscarMunicipios, buscarPaisPorNombre, etiquetaConCodigo } from '../data/catalogoDaneDian.js';
import { RESPONSABILIDADES_TRIBUTARIAS_RUT, parsearResponsabilidadesRUT, serializarResponsabilidadesRUT, descripcionResponsabilidadesRUT } from '../data/responsabilidadesTributariasRUT.js';
import logo from '../assets/img/Logo_login.png';

// 2. INSTANCIAS
const $q = useQuasar()
const router = useRouter()
const usuarioStore = useUsuarioStore()
const proveedorStore = useProveedorStore()
const aprobacionPreRegistroStore = useAprobarPreRegistroStore()
const { confirmar, confirmOpen, confirmOptions, handleResolve } = useConfirm()

// 3. ESTADO REACTIVO
// Formulario de creación de usuario
const nombreUsuario = ref('');
const correoUsuario = ref('');
const passwordUsuario = ref('');
const rolUsuario = ref(null);
const loadingCrearUsuario = ref(false);
const creadoConExito = ref(false);  // Controla el paso de "éxito" dentro del modal
const rolChipColor = (rol) => {
    const r = String(rol || '').toLowerCase();
    if (r === 'administradores' || r === 'admin') return '#3454D1';
    if (r === 'oficial_cumplimiento') return '#7B1FA2';
    if (r === 'consulta') return '#6FC33D';
};

// Formulario de invitación
const CorreoElectronico = ref('');
const ccEmail = ref('');

// RESUMEN / estadísticas
const resumen = ref({
    total: 0,
    preRegistro: { count: 0, lista: [] },
    pendientesActualizacion: 0
});
const cargandoResumen = ref(false);

// Modales
const persistentUsuario = ref(false);
const persistent = ref(false);
const persistentView = ref(false);
const persistentEdit = ref(false);
const modalDesdeNotificacion = ref(false);
const loadingInvitacion = ref(false);
const loadingEdicion = ref(false);

const expresionCron = ref('');
const guardandoExpresion = ref(false);
const descargandoReporteProveedores = ref(false);
const persistentCron = ref(false);
const guardadoOk = ref(false);

// Datos de los modales
const formDataView = ref({});
const formDataEdit = ref({});
const nuevosDocumentosEdit = ref([]);

// Filtros / búsqueda
const modelTipo = ref(null);
const modelEstado = ref(null);
const textBusqueda = ref('');
const resultadosBusqueda = ref([]);
const buscando = ref(false);

// 4. DATOS ESTATICOS
const passwordRules = [
    val => !!val || 'El campo contraseña es obligatorio',
    val => val.length >= 6 || 'La contraseña debe tener al menos 6 caracteres'
];
const rolRules = [
    val => !!val || 'El campo rol es obligatorio'
];

const emailRules = [
    val => (val && val.length > 0) || 'El campo email es obligatorio',
    val => {
        const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return !val || pattern.test(val) || 'El formato del email no es válido'
    }
];

const optionsRol = [
    { label: 'Administrador', value: 'administradores' },
    { label: 'Oficial de Cumplimiento', value: 'oficial_cumplimiento' },
    { label: 'Consulta', value: 'consulta' }
];

const optionsTipo = [
    'Ferretería y materiales de construcción',
    'EPP',
    'Aseo, cafetería y servicios generales',
    'Consultoría ambiental',
    'Suministros industriales',
    'Tecnología',
    'Diseño de obras civiles',
    'Transporte y logística',
    'Mantenimiento y reparaciones',
    'Seguridad y vigilancia',
    'Combustibles y lubricantes',
    'Equipos, maquinaria y alquiler',
    'Servicios profesionales y consultoría',
    'Suministros de oficina y papelería',
    'Salud ocupacional y SST',
    'Comunicaciones e impresión',
    'Gestión de residuos y servicios ambientales',
    'Otro'
];

const optionsEstado = [
    'Invitación_enviada', 'Pre-registro', 'Registrado', 'Actualizado', 'Pendiente Actualización', 'Inactivo'
];

const opcionesResponsabilidadesRUTEdit = ref(RESPONSABILIDADES_TRIBUTARIAS_RUT);
function filtrarResponsabilidadesRUTEdit(val, update) {
    update(() => {
        const needle = (val || '').toLowerCase().trim();
        opcionesResponsabilidadesRUTEdit.value = !needle
            ? RESPONSABILIDADES_TRIBUTARIAS_RUT
            : RESPONSABILIDADES_TRIBUTARIAS_RUT.filter(o => o.value.toLowerCase().includes(needle) || o.label.toLowerCase().includes(needle));
    });
}

const optionsFiltroEstadoBase = [
    'Pendientes de revisión',
    ...optionsEstado
];

const optionsFiltroEstadoOficial = [
    'Pendientes de revisión',
    'Registrado',
    'Actualizado',
    'Inactivo'
]

// 5. COLUMNAS DE LA TABLA
const columns = [
    {
        name: 'NIT',
        required: true,
        label: 'NIT',
        align: 'left',
        field: 'NIT',
        sortable: true,
        headerProps: { 'data-th': 'NIT' },
        props: { 'data-th': 'NIT' }
    },
    {
        name: 'RazonSocial',
        align: 'center',
        label: 'Razón Social',
        field: 'RazonSocial',
        sortable: true,
        headerProps: { 'data-th': 'RazonSocial' },
        props: { 'data-th': 'RazonSocial' }
    },
    { 
        name: 'DireccionNotificacion', 
        label: 'Dirección de notificación', 
        field: 'DireccionNotificacion', 
        sortable: true,
        headerProps: { 'data-th': 'DireccionNotificacion' },
        props: { 'data-th': 'DireccionNotificacion' }
    },
    { 
        name: 'Telefono', 
        label: 'Teléfono', 
        field: 'Telefono',
        headerProps: { 'data-th': 'Telefono' },
        props: { 'data-th': 'Telefono' }
    },
    { 
        name: 'Ciudad', 
        label: 'Ciudad', 
        field: 'Ciudad',
        headerProps: { 'data-th': 'Ciudad' },
        props: { 'data-th': 'Ciudad' }
    },
    {
        name: 'CorreoElectronico',
        label: 'Correo Electrónico',
        field: 'CorreoElectronico',
        headerProps: { 'data-th': 'CorreoElectronico' },
        props: { 'data-th': 'CorreoElectronico' }
    },
    {
        name: 'NombreRepresentante',
        label: 'Nombre Representante Legal',
        field: 'NombreRepresentante',
        sortable: true,
        headerProps: { 'data-th': 'NombreRepresentante' },
        props: { 'data-th': 'NombreRepresentante' }
      },
      {
        name: 'NumeroIdentificacion',
        label: 'Número Identificación Representante Legal',
        field: 'NumeroIdentificacion',
        sortable: true,
        headerProps: { 'data-th': 'NumeroIdentificacion' },
        props: { 'data-th': 'NumeroIdentificacion' }
      },
      {
        name: 'TelefonoRepresentante',
        label: 'Teléfono Representante Legal',
        field: 'TelefonoRepresentante',
        sortable: true,
        headerProps: { 'data-th': 'TelefonoRepresentante' },
        props: { 'data-th': 'TelefonoRepresentante' }
      },
      {
        name: 'CorreoElectronicoRepresentante',
        label: 'Correo Electrónico Representante Legal',
        field: 'CorreoElectronicoRepresentante',
        sortable: true,
        headerProps: { 'data-th': 'CorreoElectronicoRepresentante' },
        props: { 'data-th': 'CorreoElectronicoRepresentante' }
      },
      {
        name: 'NombresApellidosResponsable',
        label: 'Nombres Responsable de Facturación',
        field: 'NombresApellidosResponsable',
        sortable: true,
        headerProps: { 'data-th': 'NombresApellidosResponsable' },
        props: { 'data-th': 'NombresApellidosResponsable' }
      },
      {
        name: 'CorreoElectronicoResponsable',
        label: 'Correo Electrónico Responsable de Facturación',
        field: 'CorreoElectronicoResponsable',
        sortable: true,
        headerProps: { 'data-th': 'CorreoElectronicoResponsable' },
        props: { 'data-th': 'CorreoElectronicoResponsable' }
    },
    {
        name: 'estadoEnlace',
        label: 'Estado Enlace',
        field: row => {
            if (row.estado === 'Invitación_enviada') return 'Pendiente';
            if (row.estado === 'Invitación_usada') return 'Completado';
            return '-';
        },
        sortable: true,
        align: 'center',
        style: 'min-width: 120px'
    },
    {
        name: 'estadoProveedor',
        label: 'Estado Proveedor',
        field: 'estadoProveedor',
        sortable: true,
        align: 'center',
        style: 'min-width: 150px',
        headerProps: { 'data-th': 'estadoProveedor' },
        props: { 'data-th': 'estadoProveedor' }
    },
    {
        name: 'tipoRevision',
        label: 'Tipo de revisión',
        field: row => {
            if (row.estadoProveedor === 'Pre-registro') return 'Prerregistro';
            if (row.estadoProveedor === 'Pendiente Actualización') return 'Actualización';
            return '-';
        },
        sortable: true,
        align: 'center',
        style: 'min-width: 140px',
        headerProps: { 'data-th': 'tipoRevision' },
        props: { 'data-th': 'tipoRevision' }
    },
    {
        name: 'Opciones',
        label: 'Opciones',
        field: 'Opciones',
        align: 'center',
        style: 'min-width: 200px; position: sticky; right: 0; z-index: 2; background-color: white;',
        classes: 'celda-opciones',
        headerStyle: 'position: sticky; right: 0; z-index: 3; background-color: #fafafa;',
        headerProps: { 'data-th': 'Opciones' },
        props: { 'data-th': 'Opciones' }
    }
];

// 6. COMPOSABLE DE PAGINA
// Inicializar el composable
const {
    proveedores: proveedoresPaginados,
    loading: loadingPaginado,
    hasMore,
    nextSkipToken,
    cargarPagina,
    cargarSiguiente,
    recargar,
    reset,
} = useProveedoresPaginados(10);

// 7. COMPUTED (derivaciones del estado)
// Búsqueda / tabla

const modoBusqueda = computed(() => {
    return textBusqueda.value.trim() !== '' || modelTipo.value || modelEstado.value;
});

// Prioridad de estado: Registrado y Actualizado aparecen primero
const prioridadEstado = (estado) => {
    if (estado === 'Registrado' || estado === 'Actualizado') return 0;
    return 1;
};

// Computed para la tabla: muestra resultados de búsqueda o lista paginada normal
const proveedorVisibles = computed(() => {
    const lista = modoBusqueda.value
        ? resultadosBusqueda.value
        : proveedoresPaginados.value;

    // Ordenar: Registrado / Actualizado primero, resto después
    return [...lista].sort((a, b) =>
        prioridadEstado(a.estadoProveedor) - prioridadEstado(b.estadoProveedor)
    );
});

// Ajuste: el loading de la tabla debe reflejar tanto la paginación como la búsqueda
const loadingTabla = computed(() => {
    return modoBusqueda.value ? buscando.value : loadingPaginado.value;
});

// Columnas visibles
const columnasVisibles = computed(() => {
    const incluirTipoRevision = esOficialCumplimiento.value;

    // Móvil pequeño:
    if ($q.screen.xs) {
        return ['NIT', 'RazonSocial', ...(incluirTipoRevision ? ['tipoRevision'] : []), 'estadoProveedor', 'Opciones'];
    }

    // Móvil grande / tablet chica
    if ($q.screen.sm) {
        return ['NIT', 'RazonSocial', 'Ciudad', ...(incluirTipoRevision ? ['tipoRevision'] : []), 'estadoProveedor', 'Opciones'];
    }

    // Tablet / laptop chica
    if ($q.screen.md) {
        return [
            'NIT',
            'RazonSocial',
            'Ciudad',
            'CorreoElectronico',
            'estadoEnlace',
            ...(incluirTipoRevision ? ['tipoRevision'] : []),
            'estadoProveedor',
            'Opciones'
        ];
    }

    // Escritorio: todas
    return columns.map(c => c.name)
})

// Resumen / notificaciones
const notificaciones = computed(() => resumen.value.preRegistro.lista);
const totalNotificaciones = computed(() => resumen.value.preRegistro.count);
const totalProveedores = computed(() => resumen.value.total);
const totalProveedoresPendientes = computed(() => resumen.value.pendientesActualizacion);
const cumplimientoGeneral = computed(() => {
    const t = resumen.value.total;
    return t === 0 ? 0 : Math.round((( t - resumen.value.pendientesActualizacion ) / t) * 100);
});

// Roles / permisos
const esAdmin = computed(() => usuarioStore.esAdministrador);
const puedeAprobar = computed(() => usuarioStore.puedeAprobar);
const esConsulta = computed(() => usuarioStore.esConsulta);
const esDocumentoEvaluacionRiesgos = (docOrName) => {
    const tipo = String(docOrName?.tipo || '').trim().toUpperCase();
    const nombre = String(docOrName?.nombre || docOrName || '').trim().toLowerCase();
    return tipo === 'EVALUACIÓN DE RIESGOS'
        || tipo === 'EVALUACION DE RIESGOS'
        || nombre.startsWith('evaluacion-riesgos-');
}
const documentosVisiblesView = computed(() =>
    (formDataView.value?.Documentos || []).filter((d) => !(esConsulta.value && esDocumentoEvaluacionRiesgos(d)))
);
const esOficialCumplimiento = computed(() => usuarioStore.esOficialCumplimiento);
const esSoloLectura = computed(() => usuarioStore.esSoloLectura);
const optionsFiltroEstado = computed(() => 
    esOficialCumplimiento.value ? optionsFiltroEstadoOficial : optionsFiltroEstadoBase
)

// Feedback visual SIN parser: solo detecta campos llenos/vacíos
const CRON_LABELS = ['Minuto', 'Hora', 'Día', 'Mes', 'Día-Sem'];
const cronTokens = computed(() => {
    const p = (expresionCron.value || '').trim().split(/\s+/).filter(Boolean);
    return CRON_LABELS.map((label, i) => ({ label, raw: p[i] ?? '', filled: !!p[i] }));
});
const cronValido = computed(() => cronTokens.value.every(t => t.filled));
const cronCompletos = computed(() => cronTokens.value.filter(t => t.filled).length);

// 8. HELPERS PUROS (sin efectos)
function paisConCodigo(nombre, codigoGuardado) {
    const p = buscarPaisPorNombre(nombre);
    return etiquetaConCodigo(nombre, codigoGuardado || p?.codigo);
}
function departamentoConCodigo(nombre, codigoGuardado) {
    const d = buscarDepartamentosPorNombre(nombre);
    return etiquetaConCodigo(nombre, codigoGuardado || d?.codigo);
}
function ciudadConCodigo(nombreCiudad, nombreDepartamento,  codigoGuardado) {
    const d = buscarDepartamentosPorNombre(nombreDepartamento);
    const m = buscarMunicipios(nombreCiudad, d?.codigo);
    return etiquetaConCodigo(nombreCiudad, codigoGuardado || m?.codigoMunicipio);
}

const formatearRazonSocial = (texto = '') => {
    const limpio = String(texto || '').trim().replace(/\s+/g, ' ');

    if (!limpio) return '';

    return limpio.charAt(0).toUpperCase() + limpio.slice(1).toLowerCase();
}

// Función auxiliar para determinar el color del estado
const getBadgeColor = (estado) => {
    const colores = {
        'Pre-registro': 'orange',
        'Registrado': 'green',
        'Actualizado': 'blue',
        'Pendiente Actualización': 'red',
        'Inactivo': 'grey'
    };
    return colores[estado] || 'grey';
}

const getFormatoDeUrl = (url) => {
    if (!url) return '';
    // La URL de Cloudinary termina en /nombre.extension
    return url.split('.').pop()?.split('?')[0]?.toLowerCase() || '';
};

// Función para determinar el icono según la extensión del archivo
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

// Función para color según tipo de documento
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

// 9. ACCIONES SOBRE DOCUMENTOS
const abrirDocumento = async (razonSocial, nombre) => {
    // FE-007: la URL se construye con el origen fijo de la API; no se usa
    // documento.url, así el JWT nunca se envía a un host externo.
    if (esConsulta.value && esDocumentoEvaluacionRiesgos(nombre)) {
        errorNotify('No tienes permisos para acceder a este documento');
        return;
    }
    const url = construirUrlDocumento(apiClient.defaults.baseURL, razonSocial, nombre)
    if (!url) {
        errorNotify('URL del documento no disponible')
        return;
    }

    try {
        const response = await fetch(url, {
            headers: {
                'x-token': usuarioStore.token
            }
        });
        
        if (!response.ok) throw new Error('Error al obtener el documento');
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank', 'noopener,noreferrer');

        // Limpiar la URL después de un tiempo
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (error) {
        console.error('Error al abrir el documento:', error?.message || 'Error')
        errorNotify('No se pudo abrir el documento');
    }
};

// Función para forzar la descarga del documento
const descargarDocumento = async (razonSocial, nombre) => {
    // FE-007: misma regla que al abrir; nunca se adjunta el JWT a una URL
    // que venga de los datos.
    if (esConsulta.value && esDocumentoEvaluacionRiesgos(nombre)) {
        errorNotify('No tienes permisos para acceder a este documento');
        return;
    }
    const url = construirUrlDocumento(apiClient.defaults.baseURL, razonSocial, nombre)
    if (!url) {
        errorNotify('URL del documento no disponible')
        return;
    }
    try {
        const response = await fetch(url, {
            headers: {
                'x-token': usuarioStore.token
            }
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
        console.error('Error al descargar el documento:', error?.message || 'Error')
        errorNotify('No se pudo descargar el documento');
    }
};

// 10. ACCIONES DE MODALES / NAVEGACION
const tiposPersonaSocioEdit = ['Persona Natural', 'Persona Jurídica'];

const crearBeneficiarioFinalVacioEdit = () => ({
    NombrePersonaNatural: '',
    TipoNumeroIdentificacion: '',
    EstructuraTitularidadControl: '',
    Participacion: null,
    Direccion: '',
    CiudadPais: ''
});

const crearSocioVacioEdit = () => ({
    RazonSocialNombre: '',
    TipoPersonaSocio: '',
    TipoNumeroIdentificacion: '',
    FechaExpedicion: '',
    Participacion: null,
    Direccion: '',
    Ciudad: '',
    BeneficiariosFinales: []
});

function normalizarSocioEdit(socio = {}) {
    const beneficiarios = Array.isArray(socio.BeneficiariosFinales) ? socio.BeneficiariosFinales : [];
    return {
        RazonSocialNombre: socio.RazonSocialNombre ?? '',
        TipoPersonaSocio: socio.TipoPersonaSocio ?? '',
        TipoNumeroIdentificacion: socio.TipoNumeroIdentificacion ?? '',
        FechaExpedicion: socio.FechaExpedicion ?? '',
        Participacion: socio.Participacion ?? null,
        Direccion: socio.Direccion ?? '',
        Ciudad: socio.Ciudad ?? '',
        BeneficiariosFinales: beneficiarios.map(bf => ({ ...crearBeneficiarioFinalVacioEdit(), ...bf }))
    };
}

function esSocioPersonaJuridicaEdit(socio) {
    return (socio?.TipoPersonaSocio || '') === 'Persona Jurídica';
}

function agregarSocioEdit() {
    if (!Array.isArray(formDataEdit.value.AccionistasSocios)) formDataEdit.value.AccionistasSocios = [];
    formDataEdit.value.AccionistasSocios.push(crearSocioVacioEdit());
}

function eliminarSocioEdit(idx) {
    if (!Array.isArray(formDataEdit.value.AccionistasSocios)) return;
    formDataEdit.value.AccionistasSocios.splice(idx, 1);
}

function onCambioTipoPersonaSocioEdit(socio) {
    if (esSocioPersonaJuridicaEdit(socio)) {
        if (!Array.isArray(socio.BeneficiariosFinales) || socio.BeneficiariosFinales.length === 0) {
            socio.BeneficiariosFinales = [crearBeneficiarioFinalVacioEdit()];
        }
    } else {
        socio.BeneficiariosFinales = [];
    }
}

function agregarBeneficiarioFinalEdit(socio) {
    if (!Array.isArray(socio.BeneficiariosFinales)) socio.BeneficiariosFinales = [];
    socio.BeneficiariosFinales.push(crearBeneficiarioFinalVacioEdit());
}

function eliminarBeneficiarioFinalEdit(socio, bIdx) {
    if (!Array.isArray(socio.BeneficiariosFinales)) return;
    socio.BeneficiariosFinales.splice(bIdx, 1);
}

function normalizarProveedorParaAdmin(proveedor = {}) {
    const tipo = proveedor.TipoContribuyente || '';
    const esPJ = tipo === 'Persona Jurídica';
    return {
        ...proveedor,
        TipoEmpresa: proveedor.TipoEmpresa ?? (esPJ ? '' : null),
        BeneficiarioFinal: proveedor.BeneficiarioFinal ?? (tipo === 'Persona Natural' ? (proveedor.RazonSocial || '') : ''),
        PersonaContactoContable: proveedor.PersonaContactoContable ?? '',
        PersonaContactoContableTelefono: proveedor.PersonaContactoContableTelefono ?? '',
        PersonaContactoContableCorreo: proveedor.PersonaContactoContableCorreo ?? '',
        RetencionRenta: proveedor.RetencionRenta ?? 'No',
        TarifaRenta: proveedor.TarifaRenta ?? null,
        RetencionIVA: proveedor.RetencionIVA ?? 'No',
        TarifaIVA: proveedor.TarifaIVA ?? null,
        RetencionICA: proveedor.RetencionICA ?? 'No',
        TarifaICA: proveedor.TarifaICA ?? null,
        TieneAccionistas5: proveedor.TieneAccionistas5 ?? (esPJ ? 'No' : null),
        AccionistasSocios: Array.isArray(proveedor.AccionistasSocios) ? proveedor.AccionistasSocios.map(normalizarSocioEdit) : []
    };
}

function abrirModalVisualizar(proveedor, desdeNotificacion = false) {
    formDataView.value = normalizarProveedorParaAdmin(proveedor);
    modalDesdeNotificacion.value = desdeNotificacion;
    persistentView.value = true;
}

const esColombiaEdit = computed(
    () => (formDataEdit.value.Pais || '').trim().toLowerCase() === 'colombia'
);
const tipoDocumentoOptionsEdit = computed(
    () => esColombiaEdit.value ? tiposDocumentoColombia : tiposDocumentoExterior
);
const requiereDVEdit = computed(
    () => esColombiaEdit.value && formDataEdit.value.TipoDocumentoProveedor === 'NIT'
);

// Función para abrir el modal de edición con datos precargados
function abrirModalEditar(proveedor) {
    const base = normalizarProveedorParaAdmin(proveedor);
    formDataEdit.value = {
        ...base,
        Pais: base.Pais || '',
        TipoDocumentoProveedor: base.TipoDocumentoProveedor || '',
        DV: base.DV || '',
        NombreComercial: base.NombreComercial || '',
        Departamento: base.Departamento || '',
        PersonaContactoContable: base.PersonaContactoContable || '',
        PersonaContactoContableTelefono: base.PersonaContactoContableTelefono || '',
        PersonaContactoContableCorreo: base.PersonaContactoContableCorreo || '',
        CuentaContablePorPagar: base.CuentaContablePorPagar || '',
        CuentaContablePorCobrar: base.CuentaContablePorCobrar || '',
        CuentaContablePorAnticipos: base.CuentaContablePorAnticipos || '',
        ActividadEconomicaCIIU: base.ActividadEconomicaCIIU || '',
        ResponsabilidadesTributariasRUT: parsearResponsabilidadesRUT(base.ResponsabilidadesTributariasRUT),
        Tesoreria_NumeroCuentaBancaria: base.Tesoreria_NumeroCuentaBancaria || '',
        Tesoreria_TipoCuentaBancaria: base.Tesoreria_TipoCuentaBancaria || '',
        Tesoreria_NombreBanco: base.Tesoreria_NombreBanco || '',
        Tesoreria_CodigoSwift: base.Tesoreria_CodigoSwift || '',
        Tesoreria_CodigoABA: base.Tesoreria_CodigoABA || '',
        TipoEmpresa: base.TipoEmpresa ?? '',
        BeneficiarioFinal: base.BeneficiarioFinal ?? '',
        RetencionRenta: base.RetencionRenta ?? 'No',
        TarifaRenta: base.TarifaRenta ?? null,
        RetencionIVA: base.RetencionIVA ?? 'No',
        TarifaIVA: base.TarifaIVA ?? null,
        RetencionICA: base.RetencionICA ?? 'No',
        TarifaICA: base.TarifaICA ?? null,
        TieneAccionistas5: base.TieneAccionistas5 ?? (base.TipoContribuyente === 'Persona Jurídica' ? 'No' : null),
        AccionistasSocios: Array.isArray(base.AccionistasSocios) ? base.AccionistasSocios : []
    };
    persistentEdit.value = true;
}

function cuentasContablesPorDefecto(pais) {
    const colombia = (pais || '').trim().toLowerCase() === 'colombia';
    return colombia
        ? {
            CuentaContablePorPagar: '2003-01-001',
            CuentaContablePorCobrar: '1002-01-001',
            CuentaContablePorAnticipos: '1006-02-001'
        }
        : {
            CuentaContablePorPagar: '2003-02-001',
            CuentaContablePorCobrar: '1002-02-001',
            CuentaContablePorAnticipos: '1006-02-003'
        };
}

watch(() => formDataEdit.value.Pais, (nuevoPais) => {
    if (!persistentEdit.value) return;
    const colombia = (nuevoPais || '').trim().toLowerCase() === 'colombia';
    const cuentas = cuentasContablesPorDefecto(nuevoPais);
    formDataEdit.value.CuentaContablePorPagar = cuentas.CuentaContablePorPagar;
    formDataEdit.value.CuentaContablePorCobrar = cuentas.CuentaContablePorCobrar;
    formDataEdit.value.CuentaContablePorAnticipos = cuentas.CuentaContablePorAnticipos;

    if (!colombia) {
        formDataEdit.value.DV = '';
        formDataEdit.value.Departamento = '';
        formDataEdit.value.Tesoreria_TipoCuentaBancaria = '';
    } else {
        formDataEdit.value.Tesoreria_CodigoSwift = '';
        formDataEdit.value.Tesoreria_CodigoABA = '';
    }
    const opciones = tipoDocumentoOptionsEdit.value;
    if (formDataEdit.value.TipoDocumentoProveedor && !opciones.some(o => o.value === formDataEdit.value.TipoDocumentoProveedor)) {
        formDataEdit.value.TipoDocumentoProveedor = opciones[0]?.value || '';
    }
    if (!requiereDVEdit.value) {
        formDataEdit.value.DV = '';
    }
});

watch(() => formDataEdit.value.TipoDocumentoProveedor, () => {
    if (!persistentEdit.value) return;
    if (!requiereDVEdit.value) {
        formDataEdit.value.DV = '';
    }
});

watch(() => formDataEdit.value.TipoContribuyente, (nuevoTipo) => {
    if (!persistentEdit.value) return;
    if (nuevoTipo === 'Persona Natural') {
        formDataEdit.value.TipoEmpresa = null;
        formDataEdit.value.TieneAccionistas5 = null;
        formDataEdit.value.AccionistasSocios = [];
        if (!formDataEdit.value.BeneficiarioFinal) {
            formDataEdit.value.BeneficiarioFinal = formDataEdit.value.RazonSocial || '';
        }
    } else if (nuevoTipo === 'Persona Jurídica') {
        if (formDataEdit.value.TipoEmpresa === null || formDataEdit.value.TipoEmpresa === undefined) formDataEdit.value.TipoEmpresa = '';
        if (!formDataEdit.value.TieneAccionistas5) formDataEdit.value.TieneAccionistas5 = 'No';
        if (!Array.isArray(formDataEdit.value.AccionistasSocios)) formDataEdit.value.AccionistasSocios = [];
    }
});

watch(() => formDataEdit.value.TieneAccionistas5, (valor) => {
    if (!persistentEdit.value) return;
    if (formDataEdit.value.TipoContribuyente !== 'Persona Jurídica') return;
    if (valor === 'No') {
        formDataEdit.value.AccionistasSocios = [];
    } else if (valor === 'Sí' && (!Array.isArray(formDataEdit.value.AccionistasSocios) || formDataEdit.value.AccionistasSocios.length === 0)) {
        formDataEdit.value.AccionistasSocios = [crearSocioVacioEdit()];
    }
});

watch(() => formDataEdit.value.RetencionRenta, (v) => {
    if ( v !== 'Sí') formDataEdit.value.TarifaRenta === null;
})
watch(() => formDataEdit.value.RetencionIVA, (v) => {
    if ( v !== 'Sí') formDataEdit.value.TarifaIVA === null;
})
watch(() => formDataEdit.value.RetencionICA, (v) => {
    if ( v !== 'Sí') formDataEdit.value.TarifaICA === null;
})

// Función para la navegación de la aprobación del proveedor
function irAAprobarPreRegistro() {
    const prov = formDataView.value;

    // Cerrar el modal de visualización
    persistentView.value = false;

    // Cargar datos en el store
    aprobacionPreRegistroStore.setRazonSocialProveedor(prov.RazonSocial);

    // Navegar con el param
    const { href } = router.resolve({ 
        name: 'AprobarPreRegistro',
        params: { razonSocial: prov.RazonSocial }
    });

    window.open(href, '_blank', 'noopener,noreferrer');
}

function logout() {
    usuarioStore.clearAuth();
    router.push('/')
    console.log("Sesión cerrada");

}

// 11. ACCIONES DE NEGOCIO (API)
async function crearUsuario() {
    if (loadingCrearUsuario.value) return;  // evitar doble envío
    loadingCrearUsuario.value = true;
    try {
        const respuesta = await apiClient.post('api/usuario', {
            nombre: nombreUsuario.value,
            email: correoUsuario.value,
            rol: rolUsuario.value
        }, {
            headers: {
                'x-token': ` ${usuarioStore.token} `
            }
        })

        creadoConExito.value = true;

        // Limpiar campos del formulario
        nombreUsuario.value = '';
        correoUsuario.value = '';
        rolUsuario.value = null;

    } catch (error) {
        console.error('Error al crear el usuario:', error?.message || 'Error');
        errorNotify(error.response?.data?.msg || 'Error al crear el usuario');
    } finally {
        loadingCrearUsuario.value = false;
    }
}

async function enviarInvitacion() {
    if (!esAdmin.value) return errorNotify('No tienes permisos para esta acción');
    if (loadingInvitacion.value) return;  // evitar doble envío
    loadingInvitacion.value = true;
    try {
        const respuesta = await apiClient.post('api/proveedor/registro', {
            CorreoElectronico: CorreoElectronico.value,
            ccEmail: ccEmail.value.trim() || undefined  // solo envía si no está vacío
        }, {
            headers: {
                'x-token': ` ${usuarioStore.token} `
            }
        })

        persistent.value = false

        const token = respuesta.data.token || respuesta.data.data?.token;
        if (!token) {
            console.error('Token no encontrado en la respuesta');
            errorNotify('No se recibió token del servidor al enviar la invitación');
            return;
        }

        proveedorStore.setTokenRegistro(token);

        exitoNotify(`¡Solicitud enviada a ${CorreoElectronico.value}. Link válido por 15 días!`);
        await recargar().catch(() => {});

    } catch (error) {
        console.error('Error al enviar la invitación:', error?.message || 'Error');
        errorNotify(error.response?.data?.msg || 'Error al enviar la invitación');
    } finally {
        loadingInvitacion.value = false;
    }
} 

// función para editar un proveedor
async function editarProveedor() {
    if (!esAdmin.value) return errorNotify('No tienes permisos para esta acción');
    if (loadingEdicion.value) return;  // evitar doble envío
    loadingEdicion.value = true;
    try {
        if (!formDataEdit.value.RazonSocial) {
        errorNotify('Error: No se encontró la razón social del proveedor');
        return;
    }

    // Validación de accionistas/socios en edición
    if (formDataEdit.value.TipoContribuyente === 'Persona Jurídica' && formDataEdit.value.TieneAccionistas5 === 'Sí') {
        const socios = Array.isArray(formDataEdit.value.AccionistasSocios) ? formDataEdit.value.AccionistasSocios : [];
        if (socios.length === 0) {
            errorNotify('Debe agregar al menos un accionista/socio con participación >= 5%.');
            return;
        }
        let suma = 0;
        for (let i = 0; i < socios.length; i++) {
            const s = socios[i];
            const p = Number(s?.Participacion);
            if (!Number.isFinite(p) || p < 5 || p > 100) {
                errorNotify(`La participación del socio ${i + 1} debe estar entre 5% y 100%.`);
                return;
            }
            suma += p;
            if ((s?.TipoPersonaSocio || '') === 'Persona Jurídica') {
                const bfs = Array.isArray(s?.BeneficiariosFinales) ? s.BeneficiariosFinales : [];
                if (bfs.length === 0) {
                    errorNotify(`El socio ${i + 1} es Persona Jurídica: debe agregar al menos un beneficiario final.`);
                    return;
                }
            }
        }
        if (suma > 100) {
            errorNotify('La suma de participaciones de accionistas/socios no puede superar el 100%.');
            return;
        }
    } else if (formDataEdit.value.TipoContribuyente === 'Persona Jurídica' && formDataEdit.value.TieneAccionistas5 === 'No') {
        formDataEdit.value.AccionistasSocios = [];
    } else if (formDataEdit.value.TipoContribuyente !== 'Persona Jurídica') {
        formDataEdit.value.TieneAccionistas5 = null;
        formDataEdit.value.AccionistasSocios = [];
    }

    const { RazonSocial, Documentos, ...datosParaActualizar } = formDataEdit.value;
    datosParaActualizar.ResponsabilidadesTributariasRUT = serializarResponsabilidadesRUT(
        datosParaActualizar.ResponsabilidadesTributariasRUT
    );
    
    /* Si hay archivos, usar FormData; si no, enviar JSON */
    if (nuevosDocumentosEdit.value && nuevosDocumentosEdit.value.length > 0) {
        const formData = new FormData();
        // Agregar los datos JSON como string
        formData.append('datosProveedor', JSON.stringify(datosParaActualizar));
        // Agregar cada archivo al campo 'documentos'
        nuevosDocumentosEdit.value.forEach((file) => {
            formData.append('documentos', file);
        });
        
        // Enviar información sobre los tipos de documentos si es necesario
        const tipos = nuevosDocumentosEdit.value.map((f, index) => ({
            index: index,
            tipo: 'Documento Adicional (Dashboard)'
        }));
        formData.append('tiposDocumentos', JSON.stringify(tipos));
        
        await apiClient.put(`api/proveedor/${RazonSocial}`, formData, 
        {
            headers: {
                'x-token': usuarioStore.token,
                'Content-Type': 'multipart/form-data'
            }
        } );
    } else {
        await apiClient.put(`api/proveedor/${RazonSocial}`, 
        datosParaActualizar,
        {
            headers: { 'x-token': usuarioStore.token }
        }
    );
}

exitoNotify('Proveedor actualizado exitosamente');
persistentEdit.value = false;
nuevosDocumentosEdit.value = [];
await recargar().catch(() => {}); // Recargar la lista
} catch (error) {
    console.error('Error al actualizar proveedor:', error?.message || 'Error');
    errorNotify(error.response?.data?.msg || 'Error al actualizar proveedor');
} finally {
    loadingEdicion.value = false;
}
}

// Función para cambiar el estado del proveedor a inactivo, sin tener que eliminarlo
async function inactivarProveedor(proveedor) {
    if (!esAdmin.value) return errorNotify('No tienes permisos para esta acción');
    const ok = await confirmar({
        title: 'Inactivar proveedor',
        message: 'Esta acción marcará al proveedor como inactivo y dejará de aparecer como activo en el sistema.',
        subject: proveedor.RazonSocial,
        hint: 'Podrás reactivarlo más adelante desde la edición del proveedor.',
        confirmLabel: 'Sí, inactivar',
        cancelLabel: 'Cancelar',
        icon: 'person_off',
        confirmIcon: 'block',
        tone: 'danger'
    })
    if (!ok) return

    $q.loading.show({ message: 'Inactivando proveedor...', spinnerColor: 'white' });
    try {
        await apiClient.put(`/api/proveedor/inactivar-proveedor/${proveedor.RazonSocial}`);
        exitoNotify('Estado del proveedor actualizado a Inactivo')
        await recargar().catch(() => {});
    } catch (error) {
        console.error('Error al actualizar el estado del proveedor:', error?.message || 'Error');
        errorNotify(error.response?.data?.msg || 'Error al actualizar el estado del proveedor');
    } finally {
        $q.loading.hide();
    }
}

// función para solicitar actualización al proveedor
async function solicitarActualizacionProveedor(proveedor) {
    if (!esAdmin.value) return errorNotify('No tienes permisos para esta acción');

    const ok = await confirmar({
        title: 'Solicitar actualización',
        message: 'Se enviará un correo al proveedor para que actualice sus datos y documentos.',
        subject: proveedor.RazonSocial,
        confirmLabel: 'Enviar solicitud',
        cancelLabel: 'Cancelar',
        icon: 'email',
        confirmIcon: 'send',
        tone: 'warning'
    });
    if (!ok) return;

    try {
        await apiClient.put(`api/proveedor/${proveedor.RazonSocial}/solicitar-actualizacion`);
        exitoNotify('Solicitud de actualización enviada al proveedor');

        await recargar().catch(() => {}); // Recargar la lista para reflejar cambios
    } catch (error) {
        console.error('Error al solicitar actualización:', error?.message || 'Error');
        errorNotify(error.response?.data?.msg || 'Error al solicitar actualización');
    }
}

// Búsqueda remota con debounce y cancelación de peticiones anteriores
const SEARCH_DEBOUNCE_MS = 200;
let searchAbortController = null;

// Función para ejecutar búsqueda en el backend
async function ejecutarBusqueda() {
    if (!modoBusqueda.value) return;  // Seguridad

    if (searchAbortController) {
        searchAbortController.abort();
    }
    const controller = new AbortController();
    searchAbortController = controller;

    buscando.value = true;
    try {
        const params = {};
        if (textBusqueda.value.trim()) params.search = textBusqueda.value.trim();
        if (modelEstado.value && modelEstado.value !== 'Pendientes de revisión') {
            params.estadoProveedor = modelEstado.value;
        }
        if (modelTipo.value) params.tipoProveedor = modelTipo.value;
        // FE-004: la búsqueda no debe traer todos los resultados de golpe.
        params.limit = 200;

        const { data } = await apiClient.get('api/proveedor/buscar', {
            params,
            signal: controller.signal,
            __busqueda: true
        });

        if (controller.signal.aborted) return;

        if (data.success) {
            let resultados = Array.isArray(data.data) ? data.data : [];
            if (modelEstado.value === 'Pendientes de revisión') {
                resultados = resultados.filter(p => ['Pre-registro', 'Pendiente Actualización'].includes(p.estadoProveedor));
            }
            resultadosBusqueda.value = resultados;
            if (data.hasMore) {
                avisoNotify('Se muestran los primeros 200 resultados. Afina la búsqueda para ver más.');
            }
        } else {
            errorNotify('Error en la búsqueda');
        }
    } catch (error) {
        const cancelado = controller.signal.aborted
            || error?.name === 'CanceledError'
            || error?.code === 'ERR_CANCELED'
            || error?.name === 'AbortError';
        if (cancelado) return;

        console.error('Error al buscar proveedores:', error?.message || 'Error');
        errorNotify('Error al buscar proveedores');
    } finally {
        if (searchAbortController === controller) {
            buscando.value = false;
        }
    }
}

async function cargarConfigCron() {
    try {
        const { data } = await apiClient.get('api/proveedor/admin/cron-config');
        if (data.success) expresionCron.value = data.expresion;
    } catch (error) {
        console.error('Error al cargar config cron:', error?.message || 'Error');
    }
}

async function guardarExpresion() {
    if (guardandoExpresion.value || !cronValido.value) return;
    guardandoExpresion.value = true;
    try {
        await apiClient.put('api/proveedor/admin/cron-config', {
            expresion: expresionCron.value
        })
        exitoNotify('Expresión guardada correctamente');
        guardadoOk.value = true;
        setTimeout(() => { guardadoOk.value = false; }, 1800)
    } catch (error) {
        errorNotify(error.response?.data?.msg || 'Error al guardar');
    } finally {
        guardandoExpresion.value = false;
    }
}

async function descargarReporteProveedoresAuditoria() {
    if (descargandoReporteProveedores.value) return;
    descargandoReporteProveedores.value = true;
    try {
        const response = await apiClient.get('api/proveedor/admin/reporte-proveedores-auditoria', {
            responseType: 'blob'
        });
        const blob = new Blob([response.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        const fecha = new Date().toISOString().slice(0, 10);
        link.href = url;
        link.download = `reporte-variables-auditoria-${fecha}.xlsx`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        exitoNotify('Reporte de variables descargado correctamente');
    } catch (error) {
        console.error('Error al descargar reporte de variables:', error?.message || 'Error');
        errorNotify(error.response?.data?.msg || 'Error al descargar el reporte de variables');
    } finally {
        descargandoReporteProveedores.value = false;
    }
}

// 12. RESUMEN + POLLING
async function cargarResumen() {
    if (cargandoResumen.value) return;
    cargandoResumen.value = true;
    try {
        const { data } = await apiClient.get('api/proveedor/resumen');
        if (data.success) {
            resumen.value = {
                total: data.total ?? 0,
                preRegistro: data.preRegistro ?? { count: 0, lista: [] },
                pendientesActualizacion: data.pendientesActualizacion ?? 0
            };
        }
    } catch (e) {
        console.error('Error al cargar resumen:', e?.message || 'Error');
    } finally {
        cargandoResumen.value = false;
    }
}

// Polling cada 60s + pausa con la pestaña oculta
let intervaloResumen = null;
const iniciarPolling = () => {
    detenerPolling();  // evitar intervalos duplicados
    intervaloResumen = setInterval(cargarResumen, 60000);
}

const detenerPolling = () => {
    if (intervaloResumen) {
        clearInterval(intervaloResumen);
        intervaloResumen = null;
    }
}

const manejarVisibilidad = () => {
    if (document.hidden) {
        detenerPolling();  // no gastar recursos si no miran la pestaña
    } else {
        cargarResumen();  // refrescar al volver
        iniciarPolling();
    }
}

// 13. WATCHERS
// Watchers para disparar búsqueda automáticamente
let timeoutBusqueda;
function dispararBusqueda() {
    clearTimeout(timeoutBusqueda);
    timeoutBusqueda = setTimeout(() => {
        if (modoBusqueda.value) {
            ejecutarBusqueda();
        } else {
            // Si se limpiaron los filtros, cancelar búsqueda en curso y volver a paginación normal
            if (searchAbortController) {
                searchAbortController.abort();
                searchAbortController = null;
            }
            buscando.value = false;
            resultadosBusqueda.value = [];
            // Reiniciar paginación
            reset();
            cargarPagina().catch(() => {});
        }
    }, SEARCH_DEBOUNCE_MS);
}

// Observar los cambios en los filtros
watch([textBusqueda, modelTipo, modelEstado], () => {
    dispararBusqueda();
});

// 14. CICLO DE VIDA
onMounted(async () => {
    if (esOficialCumplimiento.value) {
        modelEstado.value = 'Pendientes de revisión';
    }

    try {
        if (modoBusqueda.value) {
            await ejecutarBusqueda();
        } else {
            await cargarPagina();
        }
    } catch {
        // FE-012: el error ya se registra en el composable; evitar promesa rechazada.
    }

    // Notificaciones: primera carga + polling + control de visibilidad
    cargarResumen();
    iniciarPolling();
    document.addEventListener('visibilitychange', manejarVisibilidad);

    // FE-003: la configuración del cron es solo para admin (el backend
    // responde 403 a los demás); no se pide para evitar errores innecesarios.
    if (esAdmin.value) {
        cargarConfigCron();
    }
});

onUnmounted(() => {
    clearTimeout(timeoutBusqueda);
    if (searchAbortController) {
        searchAbortController.abort();
        searchAbortController = null;
    }
    detenerPolling();
    document.removeEventListener('visibilitychange', manejarVisibilidad);
});

</script>

<template>
    <div class="pantallaProveedores">
        <section class="contenidoHeader">
            <div class="header">
                <div class="rol-admin" style="display: flex; align-items: center; gap: 10px;">
                    <div class="icono">
                        <img :src="logo" alt="Icono San Bartolomé" style="width: 200px; ">
                    </div>
                    <span class="chip-usuario q-px-md q-py-sm rounded-borders text-no-wrap">{{
                        usuarioStore.usuario?.nombre }}
                        <span v-if="$q.screen.gt.xs"> - {{ usuarioStore.usuario?.rol }}</span>
                    </span>
                </div>
                <div class="btn-logout" style="display: flex; align-items: center; gap: 10px;">
                    <!-- Menú de administración -->
                    <q-btn-dropdown
                        v-if="usuarioStore.usuario?.rol === 'administradores' || usuarioStore.usuario?.rol === 'oficial_cumplimiento'"
                        flat
                        round
                        dense
                        icon="manage_accounts"
                        color="secondary"
                        class="btn-admin"
                        dropdown-icon="expand_more"
                    >
                        <q-list class="menu-admin">
                            <q-item-label header class="menu-admin__header">
                                Administración
                            </q-item-label>
                            <q-separator />

                            <q-item v-if="esAdmin" clickable v-close-popup @click="persistentUsuario = true" class="menu-admin__item">
                                <q-item-section avatar>
                                    <q-icon name="person_add" color="secondary" />
                                </q-item-section>
                                <q-item-section>
                                    <q-item-label class="text-weight-medium">Crear usuario</q-item-label>
                                    <q-item-label caption>Dar de alta un nuevo acceso al sistema</q-item-label>
                                </q-item-section>
                            </q-item>

                            <q-item v-if="esAdmin" clickable v-close-popup @click="persistentCron = true" class="menu-admin__item">
                                <q-item-section avatar>
                                    <q-icon name="schedule" color="secondary" />
                                </q-item-section>
                                <q-item-section>
                                    <q-item-label class="text-weight-medium">Automatización</q-item-label>
                                    <q-item-label caption>Programar la actualización masiva de proveedores</q-item-label>
                                </q-item-section>
                            </q-item>

                            <q-item v-if="usuarioStore.usuario?.rol === 'oficial_cumplimiento' || usuarioStore.usuario?.rol === 'administradores'" clickable v-close-popup @click="router.push('/seguimiento-proveedores')" class="menu-admin__item">
                                <q-item-section avatar>
                                    <q-icon name="fact_check" color="secondary" />
                                </q-item-section>
                                <q-item-section>
                                    <q-item-label class="text-weight-medium">
                                        Seguimiento de proveedores
                                    </q-item-label>
                                    <q-item-label caption>
                                        Ver vencimientos, debida diligencia y alertas
                                    </q-item-label>
                                </q-item-section>
                            </q-item>

                            <!-- H-12: ruta deshabilitada hasta conectar con backend real.
                            <q-item 
                                clickable
                                v-close-popup
                                @click="router.push('/evaluacion-proveedores')"
                                class="menu-admin__item"
                            >
                                <q-item-section avatar>
                                    <q-icon name="assignment_turned_in" color="secondary" />
                                </q-item-section>
                                <q-item-section>
                                    <q-item-label class="text-weight-medium">
                                        Evaluación de proveedores
                                    </q-item-label>
                                    <q-item-label caption>
                                        Diligenciar el formato ADM-FO-06 y consultar historial anual
                                    </q-item-label>
                                </q-item-section>
                            </q-item>
                            -->

                            <q-item v-if="esAdmin" clickable v-close-popup :disable="descargandoReporteProveedores" @click="descargarReporteProveedoresAuditoria" class="menu-admin__item">
                                <q-item-section avatar>
                                    <q-icon :name="descargandoReporteProveedores ? 'hourglass_empty' : 'download'" color="primary" />
                                </q-item-section>
                                <q-item-section>
                                    <q-item-label class="text-weight-medium">
                                        Reporte de proveedores (auditoría)
                                    </q-item-label>
                                    <q-item-label caption>
                                        Descargar Excel con los datos de los proveedores (PN y PJ)
                                    </q-item-label>
                                </q-item-section>
                            </q-item>

                            <!-- A futuro: gestionar / listar usuarios -->
                            
                                <!-- <q-item clickable v-close-popup>
                                    <q-item-section avatar><q-icon name="group" color="primary" /></q-item-section>
                                    <q-item-section><q-item-label>Gestionar usuarios</q-item-label></q-item-section>
                                </q-item> -->
                            
                        </q-list>
                    </q-btn-dropdown>

                    <!-- Campana de notificaciones -->
                    <q-btn
                        v-if="puedeAprobar"
                        flat
                        round
                        dense
                        icon="notifications"
                        color="secondary"
                        class="btn-notificaciones"
                    >
                        <q-badge
                            v-if="totalNotificaciones > 0"
                            color="negative"
                            floating
                            :label="totalNotificaciones"
                        />

                        <q-menu>
                            <q-list style="min-width: 320px; max-width: 90vw;">
                                <q-item-label header class="header-notificaciones">
                                    Pre-registros por revisar ({{ totalNotificaciones }})
                                </q-item-label>
                                <q-separator />

                                <!-- Hay notificaciones -->
                                <template v-if="notificaciones.length > 0">
                                    <q-item
                                        v-for="prov in notificaciones"
                                        :key="prov.NIT || prov.RazonSocial"
                                        clickable
                                        v-close-popup
                                        @click="abrirModalVisualizar(prov, true)"
                                    >
                                        <q-item-section avatar>
                                            <q-icon name="person_add_alt_1" color="secondary" />
                                        </q-item-section>
                                        <q-item-section>
                                            <q-item-label class="text-weight-medium">
                                                {{ prov.RazonSocial }}
                                            </q-item-label>
                                            <q-item-label caption>
                                                NIT: {{ prov.NIT }}
                                            </q-item-label>
                                        </q-item-section>
                                        <q-item-section side>
                                            <q-badge color="warning" label="Nuevo" />
                                        </q-item-section>
                                    </q-item>
                                </template>

                                <!-- Sin notificaciones -->
                                <q-item v-else>
                                    <q-item-section class="text-grey-6 text-center q-pa-md">
                                        <q-icon name="check_circle" size="32px" color="positive" class="q-mb-sm" />
                                        No hay pre-registros pendientes
                                    </q-item-section>
                                </q-item>
                            </q-list>
                        </q-menu>
                    </q-btn>

                    <q-btn @click="logout" class="logout " label="Cerrar sesión" />
                </div>
            </div>
        </section>

        <div class="contenido">
            <section class="estadisticas q-mt-lg">
                <div class="box1 text-body2 q-pl-md q-pt-md">
                    <div class="contenido1">
                        <span class="text-grey-5">TOTAL PROVEEDORES</span>
                        <div class="cuadrito q-mr-md "
                            style="width: 25px; height: 20px; background-color: #3454D1; border-radius: 5px;"></div>
                    </div>

                    <div class="contenido2">
                        <q-skeleton v-if="cargandoResumen && totalProveedores === 0" type="text" width="90px" height="32px" />
                        <span v-else class="numeroTotalProveedores text-h5 text-bold">{{ totalProveedores.toLocaleString('es-CO') }}</span>
                        <!-- <span class="porcentajeMensual text-primary">12% este mes</span> -->
                    </div>
                </div>
                <div class="box2 text-body2 q-pl-md q-pt-md">
                    <div class="contenido1">
                        <span class="text-grey-5">PENDIENTE DE ACTUALIZACION</span>
                        <div class="cuadrito q-mr-md "
                            style="width: 25px; height: 20px; background-color: #6FC33D; border-radius: 5px;"></div>
                    </div>

                    <div class="contenido2">
                        <q-skeleton v-if="cargandoResumen && resumen.total === 0" type="text" width="60px" height="32px" />
                        <span v-else class="numeroTotalProveedores text-h5 text-bold">{{ totalProveedoresPendientes }}</span>
                        <span class="porcentajeMensual text-grey-5" >Requiere atención inmediata</span>
                    </div>
                </div>
                <div class="box3 text-body2 q-pl-md q-pt-md">
                    <div class="contenido1">
                        <span class="text-grey-5">CUMPLIMIENTO GENERAL</span>
                        <div class="cuadrito q-mr-md "
                            style="width: 25px; height: 20px; background-color: #142808; border-radius: 5px;"></div>
                    </div>

                    <div class="contenido2">
                        <q-skeleton v-if="cargandoResumen && resumen.total === 0" type="text" width="70px" height="32px" />
                        <span v-else class="numeroTotalProveedores text-h5 text-bold">{{ cumplimientoGeneral }}%</span>
                        <span class="porcentajeMensual text-grey-5">Requiere atención inmediata</span>
                    </div>
                </div>
            </section>

            <section class="filtros q-mt-lg">
                <div class="inputBusqueda">
                    <q-input 
                        outlined 
                        v-model="textBusqueda" 
                        label="🔍 Buscar proveedor" 
                        class="q-pl-md rounded-borders" 
                    />
                </div>

                <div class="filtroTipo">
                    <q-select 
                        class="selectTipo"
                        outlined 
                        v-model="modelTipo" 
                        :options="optionsTipo" 
                        label="Tipo" 
                        clearable
                    />
                </div>

                <div class="filtroEstado">
                    <q-select 
                        class="selectEstado" 
                        outlined 
                        v-model="modelEstado" 
                        :options="optionsFiltroEstado"
                        label="Estado" 
                        clearable
                    />
                </div>

                <div v-if="esAdmin" class="btnRegistrarProveedor q-pr-lg">
                    <q-btn @click="persistent = true" class="btn-registrar text-white "
                        label="Registrar nuevo proveedor" />
                </div>

                <!-- FE-004: el reenvío es una función de admin; no se muestra
                    a otros roles para que no disparen la carga de la lista. -->
                <ReenvioCorreo v-if="esAdmin" />
            </section>

            <section class="tablaProveedores">
                <div class="q-pa-md">
                    <q-table 
                        title="Proveedores" 
                        :rows="proveedorVisibles" 
                        :columns="columns"
                        :visible-columns="columnasVisibles"
                        virtual-scroll
                        :virtual-scroll-sticky-size-start="48"
                        row-key="NIT" 
                        :loading="loadingTabla"
                        no-data-label="No hay datos disponibles"
                        rows-per-page-label="Registros por página"
                        loading-label="Cargando proveedores..."
                        flat
                        bordered
                        dense
                        separator="horizontal"
                        class="tabla-diseno"
                    >

                        <template v-slot:loading>
                            <div class="full-width q-pa-sm">
                                <q-skeleton
                                    v-for="n in 8"
                                    :key="n"
                                    type="rect"
                                    height="38px"
                                    class="q-mb-sm"
                                />
                            </div>
                        </template>
                        <!-- Personalizar columna Razón Social -->
                        <template v-slot:body-cell-RazonSocial="props">
                            <q-td :props="props">
                                <span class="texto-razon-social">
                                    {{ formatearRazonSocial(props.row.RazonSocial) }}
                                </span>
                            </q-td>
                        </template>

                        <!-- Personalizar columna Tipo de revisión -->
                        <template v-slot:body-cell-tipoRevision="props">
                            <q-td :props="props">
                                <q-badge
                                    v-if="props.row.estadoProveedor === 'Pre-registro' || props.row.estadoProveedor === 'Pendiente Actualización'"
                                    :color="props.row.estadoProveedor === 'Pre-registro' ? 'orange' : 'deep-purple'"
                                    class="q-pa-xs"
                                >
                                    {{ props.row.estadoProveedor === 'Pre-registro' ? 'Prerregistro' : 'Actualización' }}
                                </q-badge>
                                <span v-else>-</span>
                            </q-td>
                        </template>

                        <!-- Personalizar columna de Opciones -->
                        <template v-slot:body-cell-Opciones="props">
                            <q-td :props="props">
                                <!-- Botón para visualizar la información del proveedor -->
                                <div class="row no-wrap q-gutter-xs">
                                    <q-btn
                                        flat
                                        icon="visibility"
                                        color="secondary"
                                        @click="abrirModalVisualizar(props.row)"
                                    >
                                        <q-tooltip transition-show="scale" transition-hide="scale">
                                            Visualizar información del proveedor
                                        </q-tooltip>
                                    </q-btn>
                                    <!-- Botón de editar -->
                                    <q-btn 
                                        v-if="esAdmin"
                                        flat round dense
                                        icon="edit" 
                                        color="primary" 
                                        @click="abrirModalEditar(props.row)"
                                    >
                                        <q-tooltip transition-show="scale" transition-hide="scale">
                                            Editar proveedor
                                        </q-tooltip>
                                    </q-btn>
                                    <!-- Botón de eliminar -->
                                    <q-btn 
                                        v-if="esAdmin"
                                        flat round dense
                                        icon="person_off" 
                                        color="grey" 
                                        @click="inactivarProveedor(props.row)" 
                                    >
                                        <q-tooltip transition-show="flip-right" transition-hide="flip-left">
                                            Inactivar proveedor
                                        </q-tooltip>
                                    </q-btn>
                                    <!-- Botón solicitar actualización -->
                                    <q-btn 
                                        v-if="esAdmin"
                                        flat round dense
                                        icon="email" 
                                        color="warning"
                                        @click="solicitarActualizacionProveedor(props.row)
                                    ">
                                        <q-tooltip transition-show="scale" transition-hide="scale">
                                            Solicitar actualización al proveedor
                                        </q-tooltip>
                                    </q-btn>
                                </div>
                            </q-td>
                        </template>

                        <!-- Diferenciar los estados por medio de colores -->
                        <template v-slot:body-cell-estadoEnlace="props">
                            <q-td :props="props">
                                <q-badge
                                    v-if="props.row.estado === 'Invitación_enviada'"
                                    color="warning"
                                    text-color="black"
                                >
                                    Pendiente
                                </q-badge>
                                <q-badge
                                    v-else-if="props.row.estado === 'Invitación_usada'"
                                    color="positive"
                                >
                                    ✅ Completado
                                </q-badge>
                                <span v-else class="text-grey-6">-</span>
                            </q-td>
                        </template>

                        <template v-slot:body-cell-estadoProveedor="props">
                            <q-td :props="props">
                                <q-badge
                                    :color="getBadgeColor(props.row.estadoProveedor)"
                                    text-color="white"
                                >
                                    {{ props.row.estadoProveedor }}
                                </q-badge>
                            </q-td>
                        </template>

                    </q-table>
                    <!-- Botón de Cargar más proveedores -->
                    <div v-if="!modoBusqueda && hasMore" class="q-pa-md text-center">
                        <q-btn
                            color="primary"
                            label="Cargar más proveedores"
                            :loading="loadingPaginado"
                            @click="cargarSiguiente().catch(() => {})"
                            no-caps
                        />
                    </div>
                    <div v-else-if="!loadingPaginado && proveedoresPaginados.length > 0" class="q-pa-md text-center text-grey-6">
                        No hay más proveedores para mostrar (total: {{ proveedoresPaginados.length }})
                    </div>
                </div>
            </section>

            <!-- MODAL CREAR USUARIO -->
            <section class="dialogoCrearUsuario">
                <q-dialog v-model="persistentUsuario" persistent transition-show="scale"
                    transition-hide="scale" class="">
                    <q-card style="width: 520px; border-radius: 16px; overflow: hidden;">

                        <!-- Franja de marca -->
                        <q-card-section class="q-pa-none"
                            style="background: linear-gradient(125deg,#6FC33D 0%,#4f8f3a 50%,#3454D1 130%);">
                            <div class="row items-center justify-between q-px-lg q-py-md">
                                <div>
                                    <div style="color: #eafbe0; font-size: 11px; letter-spacing: 2px; font-weight: 700;">
                                        ADMINISTRACION
                                    </div>
                                    <div class="text-h6 text-white text-weight-bold" style="letter-spacing: -0.3px;">
                                        {{ creadoConExito ? 'Invitación enviada' : 'Invitar usuario' }}
                                    </div>
                                </div>
                                <q-btn 
                                    flat
                                    round
                                    dense
                                    icon="close"
                                    color="white"
                                    v-close-popup
                                />
                            </div>
                        </q-card-section>

                        <!-- PASO1: datos -->
                        <q-form v-if="!creadoConExito" @submit.prevent="crearUsuario">
                            <q-card-section class="q-pt-lg">
                                <q-input class="q-mb-md" v-model="nombreUsuario" filled lazy-rules
                                    :rules="[val => !!val?.trim() || 'El nombre es requerido']"
                                    label="Nombre completo" />

                                <q-input class="q-mb-md" v-model="correoUsuario" filled lazy-rules
                                    :rules="emailRules" type="email" label="Correo de acceso"
                                    hint="A este correo le llegará el link para crear su contraseña" />

                                <q-select
                                    class="q-mb-sm"
                                    v-model="rolUsuario"
                                    filled
                                    lazy-rules
                                    :rules="[val => !!val || 'Asigna un rol']"
                                    :options="optionsRol"
                                    label="Rol"
                                    emit-value
                                    map-options
                                >
                                    <template #selected-item="scope">
                                        <q-badge
                                            :style="{ backgroundColor: rolChipColor(scope.opt.value), color: '#fff' }"
                                            class="q-px-sm q-py-xs"
                                        >
                                            {{ scope.opt.label }}
                                        </q-badge>
                                    </template>

                                    <template #option="scope">
                                        <q-item v-bind="scope.itemProps">
                                            <q-item-section>
                                                <q-badge
                                                    :style="{ backgroundColor: rolChipColor(scope.opt.value), color: '#fff' }"
                                                >
                                                    {{ scope.opt.label }}
                                                </q-badge>
                                            </q-item-section>
                                        </q-item>
                                    </template>
                                </q-select>

                                <!-- Preview del correo (confirmación visual) -->
                                <div v-if="correoUsuario && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoUsuario)"
                                    class="q-mt-md q-pa-sm rounded-borders"
                                    style="background:#DAEAD0; border-left:4px solid #6FC33D;">
                                    <div class="text-caption" style="color:#142808; opacity:.7;">Se enviará invitación a</div>
                                    <div class="text-weight-bold" style="color:#142808;">{{ correoUsuario }}</div>
                                </div>
                            </q-card-section>

                            <q-card-section class="q-px-lg q-pb-lg row justify-end q-gutter-sm"
                                style="background:#f7fbf4;">
                                <q-btn flat label="Cancelar" color="grey-8" v-close-popup />
                                <q-btn type="submit" unelevated
                                    :loading="loadingCrearUsuario" :disable="loadingCrearUsuario"
                                    style="background:#3454D1; color:#fff; font-weight:600;"
                                    icon="mail_lock" label="Enviar invitación" />
                            </q-card-section>
                        </q-form>

                        <!-- PASO 2: éxito -->
                        <q-card-section v-else class="q-pa-xl text-center">
                            <q-icon name="check_circle" color="positive" size="64px">
                                <q-tooltip>Listo</q-tooltip>
                            </q-icon>
                            <div class="text-h6 text-weight-bold q-mt-md" style="color: #142808;">
                                ¡Listo, {{ nombreUsuario }} fue invitado!
                            </div>
                            <p class="text-body2 q-mt-sm" style="color: #3a4a30;">
                                Le enviamos un correo a <strong>{{ correoUsuario }}</strong> con un enlace seguro
                                para que defina su propia contraseña. El link expira en 24 horas.
                            </p>
                            <q-btn unelevated class="q-mt-md full-width" v-close-popup style="background: #6FC33D; color: #142808; font-weight: 600;" label="Cerrar" />
                        </q-card-section>
                    </q-card>
                </q-dialog>
            </section>

            <!-- MODAL REGISTRO -->
            <section class="dialogoRegistro">
                <q-dialog @submit.prevent="enviarInvitacion" v-model="persistent" persistent transition-show="scale"
                    transition-hide="scale" class="">
                    <q-card class=" text-white" style="width: 500px;">
                        <q-card-section class="bg-primary q-mb-md"
                            style="display: flex; justify-content: space-between; align-items: center;">
                            <div class="text-h6">Invitar a proveedor a registrarse</div>
                            <q-card-actions align="right">
                                <q-btn flat label="X" v-close-popup />
                            </q-card-actions>
                        </q-card-section>

                        <q-form @submit.prevent="enviarInvitacion">
                            <q-card-section class="q-pt-none q-pb-xl">
                                <q-input 
                                    class="q-mb-md bg-white input"
                                    v-model="CorreoElectronico" 
                                    filled lazy-rules
                                    :rules="emailRules" 
                                    type="email"
                                    label="Correo destino:" 
                                />
                                <q-input
                                    class="q-mb-md bg-white input"
                                    v-model="ccEmail"
                                    filled
                                    type="email"
                                    label="Copia a (CC) - opcional"
                                />
                            </q-card-section>

                            <q-card-section class="q-pa-none bg-grey-3"
                                style="display: flex; justify-content: flex-end; gap: 10px;">
                                <q-card-actions align="right">
                                    <q-btn class="bg-white text-black" flat label="Cancelar" v-close-popup />
                                </q-card-actions>
                                <q-card-actions align="right">
                                    <q-btn type="submit" :loading="loadingInvitacion"
                                    :disable="loadingInvitacion"
                                    class="bg-primary text-white" flat
                                        label="Confirmar envio" />
                                </q-card-actions>
                            </q-card-section>
                        </q-form>
                    </q-card>
                </q-dialog>
            </section>

            <!-- SECCIÓN: MODAL DE VISUALIZACIÓN -->
            <section class="dialogoVisualizar">
                <q-dialog v-model="persistentView" persistent transition-show="scale" transition-hide="scale"
                :maximized="$q.screen.lt.md">
                    <q-card class="text-black" style="max-width: 800px; width: 100%;">
                        
                        <!-- Encabezado -->
                        <q-card-section class="bg-green text-secondary row items-center justify-between">
                            <div class="text-h6">Detalles del Proveedor</div>
                            <q-btn flat round dense icon="close" v-close-popup color="white" />
                        </q-card-section>

                        <!-- Cuerpo con Scroll si es necesario -->
                        <q-card-section class="q-pa-md bg-grey-2" style="max-height: 70vh; overflow-y: auto;">
                            
                            <!-- SECCIÓN 1: INFORMACIÓN GENERAL -->
                            <p class="text-subtitle1 text-primary q-mb-sm q-mt-none text-weight-bold">Información General</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NIT" label="NIT" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.RazonSocial" label="Razón Social" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.TipoProveedor" label="Tipo de Proveedor" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.TipoContribuyente" label="Tipo de Contribuyente" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.CorreoElectronico" label="Correo Electrónico" dense type="email" />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.Telefono" label="Teléfono" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.DireccionNotificacion" label="Dirección de Notificación" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input 
                                        filled 
                                        readonly 
                                        :model-value="ciudadConCodigo(formDataView.Ciudad, formDataView.Departamento, formDataView.CodigoMunicipio)"
                                        label="Ciudad / Municipio" 
                                        dense 
                                    />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-select 
                                        filled 
                                        readonly 
                                        v-model="formDataView.estadoProveedor" 
                                        :options="optionsEstado" 
                                        label="Estado Actual" 
                                        dense
                                    />
                                </div>
                            </div>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 2: REPRESENTANTE LEGAL -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Representante Legal</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NombreRepresentante" label="Nombre Completo" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NumeroIdentificacion" label="No. Identificación" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.TipoDocumentoRepresentante" label="Tipo de Documento" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.TelefonoRepresentante" label="Teléfono" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.CorreoElectronicoRepresentante" label="Correo Electrónico" dense type="email" />
                                </div>
                            </div>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 3: REPRESENTANTE COMERCIAL -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Representante Comercial</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NombreRepresentanteComercial" label="Nombre Completo" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.CargoRepresentanteComercial" label="Cargo" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.TelefonoRepresentanteComercial" label="Teléfono" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.CorreoElectronicoRepresentanteComercial" label="Correo Electrónico" dense type="email" />
                                </div>
                            </div>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 4: RESPONSABLE DE FACTURACION -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Responsable de Facturación</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NombresApellidosResponsable" label="Nombre Completo" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.CorreoElectronicoResponsable" label="Correo Electrónico" dense type="email" />
                                </div>
                            </div>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 4.1: INFORMACIÓN DE LA PERSONA CONTABLE -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Información de la persona contable</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.PersonaContactoContable" label="Nombre completo" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.PersonaContactoContableTelefono" label="Número de teléfono" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.PersonaContactoContableCorreo" label="Correo electrónico" dense type="email" />
                                </div>
                            </div>

                            <template v-if="formDataView.TipoContribuyente === 'Persona Jurídica'">
                                <q-separator class="q-my-md" />

                                <p class="text-subtitle2 text-primary q-mb-sm text-weight-bold">Socios / Accionistas y Beneficiarios Finales</p>
                                <div class="row q-col-gutter-md q-mb-md">
                                    <div class="col-12 col-md-6">
                                        <q-input filled readonly v-model="formDataView.TieneAccionistas5" label="Tiene accionistas/socios >= 5%" dense />
                                    </div>
                                    <div class="col-12 col-md-6">
                                        <q-input filled readonly :model-value="(formDataView.AccionistasSocios || []).length" label="Cantidad de socios registrados" dense />
                                    </div>

                                    <div class="col-12" v-if="!(formDataView.AccionistasSocios || []).length">
                                        <q-banner rounded dense class="bg-grey-2 text-grey-8">
                                            No hay socios/accionistas registrados.
                                        </q-banner>
                                    </div>

                                    <div class="col-12" v-else>
                                        <q-card flat bordered class="q-pa-sm bg-grey-1">
                                            <div v-for="(s, i) in (formDataView.AccionistasSocios || [])" :key="`vs-${i}`" class="q-mb-sm">
                                                <div class="text-caption text-weight-bold">Socio {{ i + 1 }}</div>
                                                <div class="text-caption">Nombre/Razón social: {{ s.RazonSocialNombre || 'Sin dato' }}</div>
                                                <div class="text-caption">Tipo persona: {{ s.TipoPersonaSocio || 'Sin dato' }} | Identificación: {{ s.TipoNumeroIdentificacion || 'Sin dato' }}</div>
                                                <div class="text-caption">Participación: {{ s.Participacion ?? 'Sin dato' }}% | Ciudad: {{ s.Ciudad || 'Sin dato' }}</div>

                                                <div class="q-ml-sm q-mt-xs">
                                                    <div class="text-caption text-weight-medium">Beneficiarios finales</div>
                                                    <div v-if="!(s.BeneficiariosFinales || []).length" class="text-caption text-grey-7 q-ml-md">
                                                        Sin beneficiarios finales registrados.
                                                    </div>
                                                    <div
                                                        v-for="(bf, bIdx) in (s.BeneficiariosFinales || [])"
                                                        :key="`vbf-${i}-${bIdx}`"
                                                        class="q-ml-sm q-mb-xs"
                                                    >
                                                        <div class="text-caption">• <strong>{{ bf.NombrePersonaNatural || 'Sin dato' }}</strong></div>
                                                        <div class="text-caption text-grey-8 q-ml-md">Identificación: {{ bf.TipoNumeroIdentificacion || 'Sin dato' }}</div>
                                                        <div class="text-caption text-grey-8 q-ml-md">Participación: {{ bf.Participacion ?? 'Sin dato' }}% | Estructura: {{ bf.EstructuraTitularidadControl || 'Sin dato' }}</div>
                                                        <div class="text-caption text-grey-8 q-ml-md">Dirección: {{ bf.Direccion || 'Sin dato' }} | Ciudad/País: {{ bf.CiudadPais || 'Sin dato' }}</div>
                                                    </div>
                                                </div>

                                                <q-separator class="q-mt-sm" v-if="i < (formDataView.AccionistasSocios || []).length - 1" />
                                            </div>
                                        </q-card>
                                    </div>
                                </div>
                            </template>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 5: DATOS CONTABLES Y TESORERÍA -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Datos contables y tesorería</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-4">
                                    <q-input 
                                        filled 
                                        readonly 
                                        :model-value="paisConCodigo(formDataView.Pais, formDataView.CodigoPais)" 
                                        label="País" 
                                        dense 
                                    />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.TipoDocumentoProveedor" label="Tipo de identificación" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.DV" label="DV" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.NombreComercial" label="Nombre comercial" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input 
                                        filled 
                                        readonly 
                                        :model-value="departamentoConCodigo(formDataView.Departamento, formDataView.CodigoDepartamento)" 
                                        label="Departamento" 
                                        dense 
                                    />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.ActividadEconomicaCIIU" label="Actividad económica (CIIU)" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.CuentaContablePorPagar" label="Cuenta contable por pagar" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.CuentaContablePorCobrar" label="Cuenta contable por cobrar" dense />
                                </div>
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.CuentaContablePorAnticipos" label="Cuenta contable por anticipos" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.Tesoreria_NombreBanco" label="Banco" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.Tesoreria_TipoCuentaBancaria" label="Tipo de cuenta bancaria" dense />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input filled readonly v-model="formDataView.Tesoreria_NumeroCuentaBancaria" label="Número de cuenta bancaria" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.Tesoreria_CodigoSwift" label="Código SWIFT" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.Tesoreria_CodigoABA" label="Código ABA" dense />
                                </div>
                            </div>

                            <q-separator class="q-my-md" />

                            <p class="text-subtitle2 text-primary q-mb-sm text-weight-bold">Información tributaria y empresa</p>
                            <div class="row q-col-gutter-md q-mb-md">
                                <div class="col-12 col-md-4">
                                    <q-input filled readonly v-model="formDataView.TipoEmpresa" label="Tipo de empresa (PJ)" dense />
                                </div>
                                <!-- <div class="col-12 col-md-8">
                                    <q-input filled readonly v-model="formDataView.BeneficiarioFinal" label="Beneficiario final" dense />
                                </div> -->
                                <div class="col-12 col-md-7">
                                    <q-input
                                        filled
                                        readonly
                                        :model-value="(parsearResponsabilidadesRUT(formDataView.ResponsabilidadesTributariasRUT).map(descripcionResponsabilidadesRUT).join(', ')) || 'Sin dato'"
                                        label="Responsabilidades tributarias RUT"
                                        dense
                                        autogrow
                                    />
                                </div>
                                <!-- <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.RetencionRenta" label="Retención renta" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.TarifaRenta" label="Tarifa renta (%)" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.RetencionIVA" label="Retención IVA" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.TarifaIVA" label="Tarifa IVA (%)" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.RetencionICA" label="Retención ICA" dense />
                                </div>
                                <div class="col-12 col-md-3">
                                    <q-input filled readonly v-model="formDataView.TarifaICA" label="Tarifa ICA (%)" dense />
                                </div> -->
                            </div>

                            <q-separator class="q-my-md" v-if="esAdmin || esOficialCumplimiento" />
                            <div v-if="esAdmin || esOficialCumplimiento" class="q-mb-md">
                                <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Comentario interno</p>
                                <q-input
                                    :model-value="formDataView.comentarioAprobacion || 'Sin comentario'"
                                    filled
                                    readonly
                                    type="textarea"
                                    autogrow
                                    label="Comentario / observaciones"
                                    hint="Visible solo para Oficial de Cumplimiento y Administrador."
                                />
                            </div>

                            <q-separator class="q-my-md" />

                            <!-- SECCIÓN 6: DOCUMENTOS -->
                            <p class="text-subtitle1 text-primary q-mb-sm text-weight-bold">Documentos Adjuntos</p>
                            
                            <q-list bordered separator class="rounded-borders bg-white">
                                <q-item v-if="!documentosVisiblesView.length">
                                    <q-item-section class="text-grey-6 text-center">
                                        No hay documentos cargados.
                                    </q-item-section>
                                </q-item>

                                <q-item v-for="(documento, index) in documentosVisiblesView" :key="index">
                                    <q-item-section avatar>
                                        <q-icon 
                                            :name="getIconDocumento(documento.nombre, documento.formato, documento.url)" 
                                            :color="getColorDocumento(documento.tipo)" 
                                            size="28px" 
                                        />
                                    </q-item-section>
                                    
                                    <q-item-section>
                                        <q-item-label class="text-weight-bold">{{ documento.tipo }}</q-item-label>
                                        <q-item-label caption>{{ documento.nombre }}</q-item-label>
                                    </q-item-section>

                                    <q-item-section side>
                                        <div class="row q-gutter-xs">
                                            <q-btn 
                                                flat 
                                                round 
                                                dense 
                                                icon="visibility" 
                                                color="primary" 
                                                @click="abrirDocumento(formDataView.RazonSocial, documento.nombre)"
                                            >
                                                <q-tooltip>Ver</q-tooltip>
                                            </q-btn>
                                            <q-btn 
                                                flat 
                                                round 
                                                dense 
                                                icon="download" 
                                                color="secondary" 
                                                @click="descargarDocumento(formDataView.RazonSocial, documento.nombre)"
                                            >
                                                <q-tooltip>Descargar</q-tooltip>
                                            </q-btn>
                                        </div>
                                    </q-item-section>
                                </q-item>
                            </q-list>

                        </q-card-section>

                        <!-- Pie del Modal -->
                        <q-card-actions align="right" class="bg-grey-3">
                            <q-btn
                                v-if="puedeAprobar && ['Pre-registro', 'Pendiente Actualización'].includes(formDataView.estadoProveedor)"
                                label="Revisar y aprobar/rechazar"
                                color="secondary"
                                icon="fact_check"
                                unelevated
                                class="q-mr-auto"
                                @click="irAAprobarPreRegistro"
                            />
                            <q-btn label="Cerrar" color="primary" v-close-popup unelevated />
                        </q-card-actions>
                    </q-card>
                </q-dialog>
            </section>

            <!-- SECCIÓN: MODAL DE ACTUALIZACION -->
            <section class="dialogoActualizar">
                <q-dialog v-model="persistentEdit" @hide="nuevosDocumentosEdit = []" persistent transition-show="scale" transition-hide="scale">
                    <q-card class="text-white" style="width: 600px;">
                        <q-card-section class="bg-primary q-mb-md"
                            style="display: flex; justify-content: space-between; align-items: center;">
                            <div class="text-h6">Editar Proveedor</div>
                            <q-card-actions align="right">
                                <q-btn flat label="X" v-close-popup />
                            </q-card-actions>
                        </q-card-section>

                        <q-form @submit.prevent="editarProveedor">
                            <q-card-section class="q-pt-none q-pb-xl">
                                <p class="text-h5 text-secondary q-pb-md">Información General</p>

                                <div class="q-mb-md">
                                    <q-select 
                                    filled 
                                    v-model="formDataEdit.TipoContribuyente" 
                                    :options="['Persona Natural', 'Persona Jurídica']"
                                    label="Tipo de Contribuyente" />
                                </div>

                                <div class="q-mb-md">
                                    <q-select 
                                    filled 
                                    v-model="formDataEdit.TipoProveedor"
                                    :options="optionsTipo" 
                                    label="Actividad Económica" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NIT"
                                        label="Número de Identificación Tributaria (NIT)" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.RazonSocial" label="Razón Social" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CorreoElectronico" label="Correo Electrónico" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.DireccionNotificacion" label="Dirección de Notificación" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Telefono" label="Teléfono" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Ciudad" label="Ciudad" :hint="'Código municipio: ' + (formDataEdit.CodigoMunicipio || buscarMunicipios(formDataEdit.Ciudad, buscarDepartamentosPorNombre(formDataEdit.Departamento)?.codigo)?.codigoMunicipio || 'sin código')" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NombreRepresentante" label="Nombre del Representante Legal" />
                                </div>

                                <div class="q-mb-md">
                                    <q-select 
                                        filled 
                                        v-model="formDataEdit.TipoDocumentoRepresentante" 
                                        :options="['Cédula de Ciudadanía', 'Cédula de Extranjería', 'Pasaporte', 'Otro']" 
                                        label="Tipo de Documento del Representante Legal" 
                                        emit-value
                                        map-options
                                    />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NumeroIdentificacion" label="Número de Identificación" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.TelefonoRepresentante" label="Teléfono del Representante Legal" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CorreoElectronicoRepresentante" label="Correo Electrónico del Representante Legal" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NombreRepresentanteComercial" label="Nombres y Apellidos del Representante Comercial" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CargoRepresentanteComercial" label="Cargo del Representante Comercial" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.TelefonoRepresentanteComercial" label="Teléfono del Representante Comercial" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CorreoElectronicoRepresentanteComercial" label="Correo Electrónico del Representante Comercial" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NombresApellidosResponsable" label="Nombres y Apellidos del Responsable" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CorreoElectronicoResponsable" label="Correo Electrónico del Responsable" />
                                </div>

                                <p class="text-subtitle1 text-primary q-pt-md q-pb-sm text-weight-bold">Información de la persona contable</p>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.PersonaContactoContable" label="Nombre completo *" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.PersonaContactoContableTelefono" label="Número de teléfono *" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.PersonaContactoContableCorreo" label="Correo electrónico *" type="email" />
                                </div>

                                <template v-if="formDataEdit.TipoContribuyente === 'Persona Jurídica'">
                                    <q-separator class="q-my-sm" />
                                    <p class="text-subtitle2 text-secondary q-pt-sm q-pb-sm">Socios / Accionistas y Beneficiarios Finales</p>

                                    <div class="q-mb-md">
                                        <q-select filled v-model="formDataEdit.TieneAccionistas5" :options="['Sí','No']" label="Tiene accionistas/socios >= 5%" emit-value map-options />
                                    </div>

                                    <div v-if="formDataEdit.TieneAccionistas5 === 'Sí'" class="q-mb-md">
                                        <q-card flat bordered class="q-pa-md bg-grey-1">
                                            <div class="row items-center justify-between q-mb-md">
                                                <p class="text-subtitle2 text-primary text-weight-bold q-mb-none">Accionistas / socios (participación ≥ 5%)</p>
                                                <q-btn color="secondary" outline dense icon="person_add" label="Agregar socio" @click="agregarSocioEdit" />
                                            </div>

                                            <q-card
                                                v-for="(socio, idx) in (formDataEdit.AccionistasSocios || [])"
                                                :key="`edit-socio-${idx}`"
                                                flat
                                                bordered
                                                class="q-mb-md bg-white"
                                            >
                                                <q-card-section class="row items-center justify-between bg-grey-2">
                                                    <div class="text-subtitle2 text-weight-bold">Socio {{ idx + 1 }}</div>
                                                    <q-btn flat dense color="negative" icon="delete" label="Eliminar" @click="eliminarSocioEdit(idx)" />
                                                </q-card-section>
                                                <q-separator />
                                                <q-card-section>
                                                    <div class="row q-col-gutter-md">
                                                        <div class="col-12 col-md-6">
                                                            <q-input filled dense v-model="socio.RazonSocialNombre" label="Razón social o nombre *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                        </div>
                                                        <div class="col-12 col-md-6">
                                                            <q-select
                                                                filled dense
                                                                v-model="socio.TipoPersonaSocio"
                                                                :options="tiposPersonaSocioEdit"
                                                                label="Tipo de persona del socio *"
                                                                emit-value map-options
                                                                :rules="[val => !!val || 'Seleccione el tipo de persona']"
                                                                @update:model-value="() => onCambioTipoPersonaSocioEdit(socio)"
                                                            />
                                                        </div>
                                                        <div class="col-12 col-md-6">
                                                            <q-input filled dense v-model="socio.TipoNumeroIdentificacion" label="Tipo y número de identificación *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                        </div>
                                                        <div class="col-12 col-md-6">
                                                            <q-input filled dense v-model="socio.FechaExpedicion" type="date" label="Fecha de expedición *" :rules="[val => !!val || 'Campo obligatorio']" />
                                                        </div>
                                                        <div class="col-12 col-md-4">
                                                            <q-input filled dense v-model.number="socio.Participacion" type="number" step="0.01" min="5" max="100" label="Participación (%) *" :rules="[val => (val !== null && val !== '' && !isNaN(Number(val))) || 'Campo obligatorio', val => Number(val) >= 5 || 'Debe ser >= 5%', val => Number(val) <= 100 || 'Debe ser <= 100%']" />
                                                        </div>
                                                        <div class="col-12 col-md-8">
                                                            <q-input filled dense v-model="socio.Direccion" label="Dirección *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                        </div>
                                                        <div class="col-12 col-md-6">
                                                            <q-input filled dense v-model="socio.Ciudad" label="Ciudad *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                        </div>
                                                    </div>

                                                    <div v-if="esSocioPersonaJuridicaEdit(socio)" class="q-mt-md">
                                                        <div class="row items-center justify-between q-mb-sm">
                                                            <p class="text-subtitle2 text-primary text-weight-bold q-mb-none">Beneficiarios finales del socio {{ idx + 1 }}</p>
                                                            <q-btn color="secondary" outline dense icon="person_add" label="Agregar beneficiario final" @click="agregarBeneficiarioFinalEdit(socio)" />
                                                        </div>

                                                        <q-card
                                                            v-for="(bf, bIdx) in (socio.BeneficiariosFinales || [])"
                                                            :key="`edit-bf-${idx}-${bIdx}`"
                                                            flat bordered class="q-mb-sm bg-grey-1"
                                                        >
                                                            <q-card-section class="row items-center justify-between q-py-sm">
                                                                <div class="text-caption text-weight-bold">Beneficiario final {{ bIdx + 1 }}</div>
                                                                <q-btn flat dense color="negative" icon="delete" @click="eliminarBeneficiarioFinalEdit(socio, bIdx)" />
                                                            </q-card-section>
                                                            <q-separator />
                                                            <q-card-section>
                                                                <div class="row q-col-gutter-md">
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model="bf.NombrePersonaNatural" label="Nombre persona natural *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                                    </div>
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model="bf.TipoNumeroIdentificacion" label="Tipo y número de identificación *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                                    </div>
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model="bf.EstructuraTitularidadControl" label="Estructura de titularidad y control *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                                    </div>
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model.number="bf.Participacion" type="number" step="0.01" min="0" max="100" label="Participación (%) *" :rules="[val => (val !== null && val !== '' && !isNaN(Number(val))) || 'Campo obligatorio', val => Number(val) >= 0 || 'Debe ser >= 0%', val => Number(val) <= 100 || 'Debe ser <= 100%']" />
                                                                    </div>
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model="bf.Direccion" label="Dirección *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                                    </div>
                                                                    <div class="col-12 col-md-6">
                                                                        <q-input filled dense v-model="bf.CiudadPais" label="Ciudad / País *" :rules="[val => !!String(val || '').trim() || 'Campo obligatorio']" />
                                                                    </div>
                                                                </div>
                                                            </q-card-section>
                                                        </q-card>
                                                    </div>
                                                </q-card-section>
                                            </q-card>

                                            <p v-if="!formDataEdit.AccionistasSocios?.length" class="text-caption text-grey-7 q-mb-none">
                                                No hay socios registrados. Agrega al menos uno si la respuesta es "Sí".
                                            </p>
                                        </q-card>
                                    </div>

                                    <div v-else class="q-mb-md">
                                        <q-banner rounded dense class="bg-grey-2 text-grey-8">
                                            No se registran socios/accionistas con participación mayor o igual al 5%.
                                        </q-banner>
                                    </div>
                                </template>

                                <p class="text-h5 text-secondary q-pt-md q-pb-md">Datos contables y tesorería</p>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Pais" label="País" :hint="'Código país: ' + (formDataEdit.CodigoPais || buscarPaisPorNombre(formDataEdit.Pais)?.codigo || 'sin código')" />
                                </div>

                                <div class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.TipoDocumentoProveedor"
                                        :options="tipoDocumentoOptionsEdit"
                                        label="Tipo de identificación"
                                        emit-value
                                        map-options
                                    />
                                </div>

                                <div v-if="requiereDVEdit" class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.DV"
                                        :options="['0','1','2','3','4','5','6','7','8','9']"
                                        label="DV"
                                        emit-value
                                        map-options
                                    />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.NombreComercial" label="Nombre comercial" />
                                </div>

                                <div v-if="esColombiaEdit" class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.Departamento"
                                        :options="departamentosColombia"
                                        label="Departamento"
                                        use-input
                                        fill-input
                                        hide-selected
                                        input-debounce="0"
                                        :hint="'Código departamento: ' + (formDataEdit.CodigoDepartamento || buscarDepartamentosPorNombre(formDataEdit.Departamento)?.codigo || 'sin código')"
                                    />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.ActividadEconomicaCIIU" label="Código (CIIU)" maxlength="4" />
                                </div>

                                <div v-if="formDataEdit.TipoContribuyente === 'Persona Jurídica'" class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.TipoEmpresa"
                                        :options="['Pública', 'Privada', 'Mixta']"
                                        label="Tipo de empresa"
                                        emit-value
                                        map-options
                                    />
                                </div>

                                <!-- <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.BeneficiarioFinal" label="Beneficiario final" />
                                </div> -->

                                <p class="text-subtitle2 text-secondary q-pt-sm q-pb-sm">Información tributaria</p>

                                <div class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.ResponsabilidadesTributariasRUT"
                                        :options="opcionesResponsabilidadesRUTEdit"
                                        label="Responsabilidades tributarias del RUT"
                                        multiple
                                        use-chips
                                        use-input
                                        input-debounce="0"
                                        emit-value
                                        map-options
                                        option-value="value"
                                        option-label="label"
                                        @filter="filtrarResponsabilidadesRUTEdit"
                                        clearable
                                        hint="Seleccione una o varias responsabilidades (código o descripción)"
                                    />
                                </div>

                                <!-- <div class="q-mb-md">
                                    <q-select filled v-model="formDataEdit.RetencionRenta" :options="['Sí','No']" label="Retención de renta" emit-value map-options />
                                </div>
                                <div v-if="formDataEdit.RetencionRenta === 'Sí'" class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.TarifaRenta" type="number" step="0.01" min="0" max="100" label="Tarifa retención de renta (%)" />
                                </div>

                                <div class="q-mb-md">
                                    <q-select filled v-model="formDataEdit.RetencionIVA" :options="['Sí','No']" label="Retención de IVA" emit-value map-options />
                                </div>
                                <div v-if="formDataEdit.RetencionIVA === 'Sí'" class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.TarifaIVA" type="number" step="0.01" min="0" max="100" label="Tarifa retención de IVA (%)" />
                                </div>

                                <div class="q-mb-md">
                                    <q-select filled v-model="formDataEdit.RetencionICA" :options="['Sí','No']" label="Retención de ICA" emit-value map-options />
                                </div>
                                <div v-if="formDataEdit.RetencionICA === 'Sí'" class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.TarifaICA" type="number" step="0.01" min="0" max="100" label="Tarifa retención de ICA (%)" />
                                </div> -->

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CuentaContablePorPagar" label="Cuenta contable por pagar" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CuentaContablePorCobrar" label="Cuenta contable por cobrar" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.CuentaContablePorAnticipos" label="Cuenta contable por anticipos" />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Tesoreria_NombreBanco" label="Banco" />
                                </div>

                                <div v-if="esColombiaEdit" class="q-mb-md">
                                    <q-select
                                        filled
                                        v-model="formDataEdit.Tesoreria_TipoCuentaBancaria"
                                        :options="tiposCuentaBancaria"
                                        label="Tipo de cuenta bancaria"
                                        emit-value
                                        map-options
                                    />
                                </div>

                                <div class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Tesoreria_NumeroCuentaBancaria" label="Número de cuenta bancaria" />
                                </div>

                                <div v-if="!esColombiaEdit" class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Tesoreria_CodigoSwift" label="Código SWIFT" />
                                </div>

                                <div v-if="!esColombiaEdit" class="q-mb-md">
                                    <q-input filled v-model="formDataEdit.Tesoreria_CodigoABA" label="Código ABA (opcional)" />
                                </div>

                                <div class="q-mb-md">
                                    <p class="text-subtitle2 text-secondary q-mb-sm">Documentos Cargados</p>

                                    <!-- Lista de documentos -->
                                    <q-list bordered separator class="rounded-borders bg-grey-1">
                                        <!-- Caso: No hay documentos -->
                                        <q-item v-if="!formDataEdit.Documentos || formDataEdit.Documentos.length === 0">
                                            <q-item-section>
                                                <q-item-label class="text-grey-7">Sin documentos cargados</q-item-label>
                                            </q-item-section>
                                        </q-item>

                                         <!-- Caso: Si hay documentos -->
                                        <q-item
                                            v-for="(doc, index) in formDataEdit.Documentos"
                                            :key="index"
                                            class="q-py-sm"
                                            >
                                            <!-- Icono según tipo de archivo -->
                                            <q-item-section avatar>
                                                <q-icon
                                                    :name="getIconDocumento(doc.nombre, doc.formato, doc.url)"
                                                    :color="getColorDocumento(doc.tipo)"
                                                    size="24px"
                                                />
                                            </q-item-section>

                                            <!-- Info del documento -->
                                            <q-item-section>
                                                <q-item-label class="text-weight-bold text-dark">{{ doc.tipo }}</q-item-label>
                                                <q-item-label caption class="text-grey-7">{{ doc.nombre }}</q-item-label>
                                            </q-item-section>

                                             <!-- Acciones: Ver/Descargar -->
                                            <q-item-section side>
                                                <q-btn-group flat>
                                                    <q-btn
                                                        flat
                                                        round
                                                        dense
                                                        icon="visibility"
                                                        color="primary"
                                                        @click="abrirDocumento(formDataEdit.RazonSocial, doc.nombre)"
                                                    >
                                                    <q-tooltip>Ver documento</q-tooltip>
                                                    </q-btn>
                                                    <q-btn
                                                        flat
                                                        round
                                                        dense
                                                        icon="download"
                                                        color="secondary"
                                                        @click="descargarDocumento(formDataEdit.RazonSocial, doc.nombre)"
                                                    >
                                                    <q-tooltip>Descargar</q-tooltip>
                                                    </q-btn>
                                                </q-btn-group>
                                            </q-item-section>
                                        </q-item>

                                    </q-list>

                                    <!-- Nota informativa -->
                                    <p class="text-caption text-grey-6 q-mt-xs">
                                    💡 Para modificar documentos, contacta al proveedor.
                                    Puedes adjuntar documentos adicionales aquí.
                                    </p>
                                </div>

                                <!-- Subir nuevos documentos -->
                                 <div class="q-mb-md">
                                    <p class="text-subtitle2 text-secondary q-mb-sm">Subir nuevos documentos</p>
                                    <q-file
                                        v-model="nuevosDocumentosEdit"
                                        multiple
                                        outlined
                                        label="Seleccionar archivos PDF"
                                        accept=".pdf"
                                        counter
                                    >
                                        <template v-slot:prepend>
                                            <q-icon name="attach_file" />
                                        </template>
                                    </q-file>
                                    <div v-if="nuevosDocumentosEdit.length > 0" class="q-mt-sm">
                                        <p class="text-caption text-grey-7">Archivos listos para subir:</p>
                                        <ul class="q-pl-md">
                                            <li v-for="(file, idx) in nuevosDocumentosEdit" :key="idx" class="text-caption">
                                                {{ file.name }} ({{ (file.size / 1024).toFixed(0) }} KB)
                                            </li>
                                        </ul>
                                    </div>
                                </div>

                                <div class="q-mb-md">
                                    <q-select filled v-model="formDataEdit.estadoProveedor" :options="optionsEstado" label="Estado" />
                                </div>
                            </q-card-section>

                            <q-card-section class="q-pa-none bg-grey-3"
                                style="display: flex; justify-content: flex-end; gap: 10px;">
                                <q-card-actions align="right">
                                    <q-btn class="bg-white text-black" flat label="Cancelar" v-close-popup />
                                </q-card-actions>
                                <q-card-actions align="right">
                                    <q-btn type="submit" :loading="loadingEdicion" :disable="loadingEdicion" class="bg-primary text-white" flat
                                        label="Guardar Cambios" />
                                </q-card-actions>
                            </q-card-section>
                        </q-form>
                    </q-card>
                </q-dialog>
            </section>

            <!-- Dialogo: Automatización (CRON) -->
            <q-dialog
                v-model="persistentCron"
                persistent
                transition-show="scale"
                transition-hide="scale"
                :maximized="$q.screen.lt.sm"
            >
                <q-card class="cron-dialog">
                    <div class="cron-dialog__glow" aria-hidden="true"></div>

                    <!-- Franja de marca -->
                    <div class="cron-dialog__franja">
                        <div class="cron-dialog__franja-left">
                            <div class="cron-dialog__icon">
                                <q-icon name="schedule" />
                                <span class="cron-dialog__pulse" aria-hidden="true"></span>
                            </div>
                            <div class="cron-dialog__titles">
                                <div class="cron-dialog__eyebrow">Automatización</div>
                                <div class="cron-dialog__title">Actualización masiva programada</div>
                            </div>
                        </div>
                        <div class="cron-dialog__franja-right">
                            <div class="cron-status" :class="cronValido ? 'is-ok' : 'is-bad'">
                                <q-icon :name="cronValido ? 'check_circle' : 'radio_button_unchecked'" />
                                <span class="gt-xs">{{ cronValido ? 'Completa' : `${cronCompletos}/5 campos` }}</span>
                            </div>
                            <q-btn flat round dense icon="close" color="white" v-close-popup />
                        </div>
                    </div>

                    <p class="cron-dialog__sub">
                        Define cada cuánto el sistema enviará, sin intervención manual, las solicitudes de actualización a los proveedores.
                    </p>

                    <q-card-section class="cron-body">
                        <div class="cron-editor">
                            <label class="cron-editor__label">Expresión cron</label>
                            <q-input v-model="expresionCron" filled dense class="cron-editor__input" :class="{ 'is-invalid': expresionCron.trim() && !cronValido }" placeholder="0 8 1 5 *" hint="min · hora · día · mes · día-sem">
                                <template #prepend><q-icon name="terminal" /></template>
                            </q-input>

                            <!-- Stepper: 5 puntos que se encienden al completar -->
                             <div class="cron-steps" aria-hidden="true">
                                <template v-for="(seg, i) in cronTokens" :key="i">
                                    <span class="cron-step" :class="{ 'is-on': seg.filled }"></span>
                                    <span v-if="i < cronTokens.length - 1" class="cron-step__line" :class="{ 'is-on': seg.filled && cronTokens[i + 1].filled }"></span>
                                </template>
                             </div>
                        </div>

                        <div class="cron-read">
                            <div class="cron-tokens">
                                <div v-for="(seg, i) in cronTokens" :key="i" class="cron-token" :class="seg.filled ? 'is-on' : 'is empty'">
                                    <span class="cron-token__raw">{{ seg.raw || '' }}</span>
                                    <span class="cron-token__label">{{ seg.label }}</span>
                                </div>
                            </div>
                            <p class="cron-hint-line">
                                <q-icon name="info" />
                                <span v-if="cronValido">Los 5 campos están definidos. Guarda para aplicar.</span>
                                <span v-else>Completa los 5 campos separados por espacio para activar el guardado.</span>
                            </p>
                        </div>
                    </q-card-section>

                    <q-card-section class="cron-dialog__foot">
                        <div class="cron-examples">
                            <span class="cron-examples__k">Probar:</span>
                            <button type="button" class="cron-chip" @click="expresionCron = '0 8 1 5 *'">1 de mayo · 08:00</button>
                            <button type="button" class="cron-chip" @click="expresionCron = '0 9 * * 1'">Lunes · 09:00</button>
                            <button type="button" class="cron-chip" @click="expresionCron = '30 7 1 * *'">Día 1 · 07:30</button>
                            <button type="button" class="cron-chip" @click="expresionCron = '0 8 * * *'">Diario · 08:00</button>
                        </div>
                        <q-btn 
                            unelevated 
                            no-caps 
                            class="cron-save" 
                            :class="{ 'is-saved': guardadoOk }"
                            :loading="guardandoExpresion"
                            :disable="guardandoExpresion || !cronValido"
                            :icon="guardadoOk ? 'check' : 'save'"
                            :label="guardandoExpresion ? 'Guardando...' : guardadoOk ? 'Guardado' : 'Guardar cambios'"
                            @click="guardarExpresion" />
                    </q-card-section>
                </q-card>
            </q-dialog>

            <!-- Dialogo de confirmación global -->
            <ConfirmDialog 
                :model-value="confirmOpen"
                :options="confirmOptions"
                @resolve="handleResolve"
            />
        </div>
    </div>
</template>

<style scoped lang="scss">
$verde: #6FC33D;
$azul: #3454D1;
$verde-claro: #DAEAD0;
$verde-oscuro: #142808;

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

.pantallaProveedores {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background-color: #f7fbf4;
    color: $verde-oscuro;
}

/* HEADER */
.contenidoHeader {
    display: flex;
    align-items: center;
    min-height: 70px;
    background-color: white;
    padding: 10px 0;
    border-bottom: 2px solid $verde-claro;
}

.contenidoHeader .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    margin: 0px auto;
    gap: 10px;
    flex-wrap: wrap;
}

.rol-admin {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
}

.rol-admin img {
    max-width: 100px;
}

.chip-usuario {
    background-color: $verde-claro;
    color: $verde-oscuro;
    border: 1px solid $verde;
    font-weight: 500;
}

/* Menú de administración */
.btn-admin {
    transition: background-color 0.2s ease, transform 0.15s ease;

    &:hover {
        background-color: $verde-claro;
        transform: translateY(-1px);
    }
}

.menu-admin {
    min-width: 260px;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 8px 24px rgba(20, 40, 8, 0.12);

    &__header {
        background-color: $verde-claro;
        color: $verde-oscuro;
        font-weight: 700;
        letter-spacing: 0.3px;
        text-transform: uppercase;
        font-size: 0.72rem;
    }

    &__item {
        transition: background-color 0.18s ease, padding-left 0.18s ease;

        &:hover {
            background-color: rgba(111, 195, 61, 0.10);
            padding-left: 22px;  /* pequeño deslizamiento al pasar el mouse */
        }
    }
}

/* NOTIFICACIONES */
.btn-notificaciones {
    position: relative;

    :deep(.q-badge) {
        font-weight: 700;
        padding: 2px 6px;
    }
}

.header-notificaciones {
    background-color: $verde-claro;
    color: $verde-oscuro;
    font-weight: 600;
}

.logout {
    color: $verde-oscuro;
    border: 1px solid $verde;
    border-radius: 12px;
    white-space: nowrap;
    background-color: white;
    transition: all 0.2s ease;
}

.logout:hover {
    background-color: $verde-claro;
}

.contenido {
    margin: 0px auto;
    width: 95%;
}

/* DIALOGO DE AUTOMATIZACION */
.cron-dialog {
    position: relative;
    width: 100%;
    max-width: 740px;
    border-radius: 22px;
    overflow: hidden;
    border: 1px solid $verde-claro;
    box-shadow: 0 30px 80px rgba(20, 40, 8, 0.30);
}
.cron-dialog__glow {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    background: 
        radial-gradient(460px 240px at 8% -8%, rgba(111, 195, 61, 0.16), transparent 70%),
        radial-gradient(420px 260px at 100% 0%, rgba(52, 84, 209, 0.12), transparent 70%);
}
.cron-dialog > *:not(.cron-dialog__glow) {
    position: relative;
    z-index: 1;
}

.cron-dialog__franja {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 20px 22px;
    background: linear-gradient(125deg, $verde 0%, #4f8f3a 50%, $azul 130%);
}

.cron-dialog__franja-left {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
}

.cron-dialog__icon {
    position: relative;
    flex: 0 0 auto;
    width: 50px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    color: #fff;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(255, 255, 255, 0.35);
    .q-icon {
        font-size: 28px;
    }
}

.cron-dialog__pulse {
    position: absolute;
    inset: 0;
    border-radius: 14px;
    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.5);
    animation: cron-pulse 2.6s ease-out infinite;
}
.cron-dialog__eyebrow {
    letter-spacing: 2.5px;
    text-transform: uppercase;
    color: #eafbe0;
}
.cron-dialog__title {
    font-size: 1.3rem;
    line-height: 1.1;
    letter-spacing: -0.5px;
    margin-top: 2px;
}
.cron-dialog__franja-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 0 0 auto;
}
.cron-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 0.74rem;
    white-space: nowrap;
    border: 1px solid transparent;
    transition: all 0.25s ease;
    &.is-ok {
        background: rgba(255, 255, 255, .18);
        color: #fff;
        border-color: rgba(255, 255, 255, .45);
    }
    &.is-bad {
        background: rgba(255, 255, 255, .10);
        color: #eafbe0;
        border-color: rgba(255, 255, 255, .30);
    }
}
.cron-dialog__sub {
    margin: 0;
    padding: 16px 26px 0;
    color: #5a6b50;
    font-size: 0.86rem;
    line-height: 1.5;
}

.cron-body {
    display: grid;
    grid-template-columns: minmax(200px, 0.85fr) 1.3fr;
    gap: 20px;
    padding-top: 18px !important;
}
.cron-editor {
    display: flex;
    flex-direction: column;
    gap: 14px;
}
.cron-editor__label {
    letter-spacing: 0.4px;
    color: $verde-oscuro;
}
.cron-editor__input {
    :deep(.q-field__control) {
        border-radius: 12px;
    }
    :depp(input) {
        font-size: 1.05rem;
        letter-spacing: 1px;
        color: $verde-oscuro;
    }
    &.is-invalid :deep(.qfield__control) {
        box-shadow: 0 0 0 2px rgba(198, 40, 40, .45);
    }
}

/* Stepper de 5 pasos */
.cron-steps {
    display: flex;
    align-items: center;
    gap: 0;
    padding: 2px 4px;
}
.cron-step {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex: 0 0 auto;
    background: #d8e3cf;
    border: 2px solid #fff;
    box-shadow: 0 0 0 1px #d8e3cf;
    transition: all 0.3s ease;
    &.is-on {
        background: $verde;
        box-shadow: 0 0 0 1px $verde, 0 0 10px rgba(111, 195, 61, .6);
        transform: scale(1.15);
    }
}
.cron-step__line {
    flex: 1 1 auto;
    height: 2px;
    background: #d8e3cf;
    transition: background 0.3s ease;
    &.is-on {
        background: $verde;
    }
}

.cron-read {
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: #f7fbf4;
    border: 1px solid $verde-claro;
    border-radius: 16px;
    padding: 16px;
}
.cron-tokens {
    display: flex;
    gap: 7px;
    flex-wrap: wrap;
}
.cron-token {
    flex: 1 1 0;
    min-width: 52px;
    text-align: center;
    border-radius: 12px;
    padding: 10px 5px;
    border: 1.5px dashed #cdd9c4;
    background: #fff;
    transition: transform 0.18s ease, border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
    &:hover {
        transform: translateY(-3px);
    }
    &.is-empty {
        opacity: 0.55;
    }
}
.cron-token__raw {
    display: block;
    color: #9aa890;
    word-break: break-all;
    .is-on & {
        color: $verde-oscuro;
    }
}
.cron-token__label {
    display: block;
    margin-top: 3px;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #8a9a80;
}
.cron-hint-line {
  display: flex; 
  align-items: center; 
  gap: 8px; 
  margin: 0;
  font-size: 0.82rem; 
  color: #6b7a60; 
  line-height: 1.5;
  .q-icon { 
        color: $azul; 
        flex: 0 0 auto; 
    }
}

.cron-dialog__foot {
  display: flex; 
  align-items: center; 
  justify-content: space-between; 
  gap: 14px; 
  flex-wrap: wrap;
  padding-top: 6px !important; 
  border-top: 1px dashed $verde-claro; 
  margin-top: 4px;
}
.cron-examples { 
    display: flex; 
    align-items: center; 
    gap: 8px; 
    flex-wrap: wrap; 
}
.cron-examples__k { 
    font-size: 0.72rem; 
    font-weight: 700; 
    letter-spacing: 0.5px; 
    text-transform: uppercase; 
    color: #8a9a80; 
}
.cron-chip {
  cursor: pointer; 
  font: inherit; 
  font-size: 0.76rem; 
  font-weight: 600;
  color: $verde-oscuro; 
  background: #fff; border: 1px solid $verde-claro;
  border-radius: 999px; 
  padding: 6px 13px; 
  transition: all 0.18s ease;
  &:hover { 
        background: $verde; 
        color: $verde-oscuro; 
        border-color: $verde; 
        transform: translateY(-2px); 
        box-shadow: 0 6px 14px rgba(111,195,61,.25); 
    }
  &:active { 
        transform: translateY(0); 
    }
}
.cron-save {
  background: $azul !important; 
  color: #fff !important; 
  font-weight: 700;
  border-radius: 12px; 
  padding: 9px 22px; 
  letter-spacing: 0.2px;
  box-shadow: 0 6px 16px rgba(52, 84, 209, 0.28);
  transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.25s ease;
  &:hover:not(.q-btn--disable) { 
        transform: translateY(-2px); 
        box-shadow: 0 10px 22px rgba(52,84,209,.34); 
    }
  &:active:not(.q-btn--disable) { 
        transform: translateY(0); 
    }
  &.is-saved { 
        background: $verde !important; 
        color: $verde-oscuro !important; 
        box-shadow: 0 6px 16px rgba(111,195,61,.34); 
    }
}

@keyframes cron-pulse {
  0%   { 
        box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.45); 
    }
  70%  { 
        box-shadow: 0 0 0 12px rgba(255, 255, 255, 0); 
    }
  100% { 
        box-shadow: 0 0 0 12px rgba(255, 255, 255, 0); 
    }
}

@media (max-width: 640px) {
  .cron-body { 
        grid-template-columns: 1fr; 
    }
  .cron-dialog__foot { 
        flex-direction: column; 
        align-items: stretch; 
}
  .cron-save { 
        width: 100%; 
    }
}

/* ESTADISTICAS */
.estadisticas {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 20px;
    margin-top: 20px;
}

.estadisticas .box1,
.estadisticas .box2,
.estadisticas .box3 {
    display: grid;
    border-radius: 12px;
    background-color: white;
    padding: 15px;
    border: 1px solid $verde-claro;
    box-shadow: 0px 2px 8px rgba(20, 40, 8, 0.05);
}

.estadisticas .box1 {
    border-top: 4px solid $azul;
}

.estadisticas .box2 {
    border-top: 4px solid $verde;
}

.estadisticas .box3 {
    border-top: 4px solid $verde-oscuro;
}

.estadisticas .contenido1 {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.estadisticas .contenido2 {
    display: flex;
    flex-direction: column;
    padding: 15px 0px 10px 0px;
}

/* FILTROS */
.filtros {
    display: flex;
    flex-wrap: wrap;
    gap: 15px;
    align-items: center;
    min-height: auto;
    background-color: white;
    border-radius: 15px;
    margin-top: 20px;
    border: 1px solid $verde-claro;
    padding: 15px;
}

.filtros .inputBusqueda {
    flex: 1 1 300px;
    min-width: 200px;
}

.filtros .filtroTipo,
.filtros .filtroEstado {
    flex: 1 1 100px;
    min-width: 140px;
}

.filtros .filtroTipo :deep(.q-field__control),
.filtros .filtroEstado :deep(.q-field__control) {
    border-radius: 12px;
}

.filtros .btnRegistrarProveedor {
    margin-left: auto;
    flex: 0 0 auto;
    width: 100%;
}

.btn-registrar {
    background-color: $verde;
    color: $verde-oscuro;
    font-weight: 600;
    border-radius: 12px;
    transition: all 0.2s ease;
}

.btn-registrar:hover {
    background-color: $verde-claro;
}

@media (min-width: 768px) {
    .filtros .btnRegistrarProveedor {
        width: auto;
    }
}

/* TABLA */
.tablaProveedores {
    margin-top: 20px;
    background-color: white;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid $verde-claro;
}

.tabla-diseño :deep(.celda-opciones) {
    background-color: #ffffff;
    box-shadow: -6px 0 8px -6px rgba(0, 0, 0, 0.12);
}

.tabla-diseño :deep(.q-table tbody tr:hover .celda-opciones) {
    background-color: rgba(218, 234, 208, 0.35);
}

:deep(.q-table__top) {
    background-color: white;
    border-bottom: 2px solid $verde-claro;
}

:deep(.q-table__title) {
    color: $verde-oscuro;
    font-weight: 600;
}

:deep(.q-table) {
    overflow-x: auto;
}

:deep(.q-table th) {
    background-color: $verde-claro;
    color: $verde-oscuro;
    font-weight: 600;
}

:deep(.q-table__middle) {
    min-width: 100%;
}

@media (min-width: 1024px) {
  :deep(.q-table__middle) {
    min-width: 1200px; /* solo en escritorio, para que no se aplasten */
  }
}

:deep(.q-table tbody tr) {
    transition: background-color 0.2s ease;
}

:deep(.q-table tbody tr:hover) {
    background-color: rgba(218, 234, 208, 0.35);
}

:deep(.q-badge) {
    border-radius: 8px;
    padding: 4px 8px;
    font-weight: 500;
}

// MODALES
:deep(.q-dialog__inner) {
    max-width: 95vw !important;
    width: auto !important;
}

@media (max-width: 600px) {
    :deep(.q-dialog__inner > .q-card) {
        width: 100vw !important;
        max-width: 100vw !important;
        max-height: 100vh !important;
        border-radius: 0 !important;
    }
}

// ITEMS Y LISTAS
:deep(.q-item) {
    transition: background-color 0.2s ease;
}

:deep(.q-item:hover) {
    background-color: rgba(218, 234, 208, 0.35) !important;
}

:deep(.q-item__section--avatar) {
    min-width: 40px;
}

:deep(.q-item__label--caption) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 200px;
}

// BREAKPOINTS ADICIONALES
@media (max-width: 1024px) {
    .estadisticas {
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    }
}

// Móvil pequeño
@media (max-width: 480px) {
    .estadisticas {
        grid-template-columns: 1fr;
        gap: 15px;
    }

    .filtros {
        flex-direction: column;
        align-items: stretch;
    }

    .filtros .inputBusqueda,
    .filtros .filtroEstado,
    .filtros .filtroTipo,
    .filtros .btnRegistrarProveedor {
        width: 100%;
        flex: 1 1 100%;
    }

    .rol-admin span {
        font-size: 0.85rem;
    }
}
</style>