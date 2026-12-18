<script setup>
// 1. IMPORTS
import { ref, onMounted, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProveedorStore } from '../stores/proveedor.js';
import { useAprobarPreRegistroStore } from '../stores/aprobarPreRegistro.js';
import { exitoNotify, errorNotify } from '../composables/Notify.js';
import apiClient from '../services/axios.js';
import { esNombrePdfUnico } from '../utils/archivoPdf.js';
import { departamentosColombia, tiposDocumentoColombia, tiposDocumentoExterior, tiposCuentaBancaria, normalizarDepartamento, tiposEmpresa, opcionesSiNo, tiposPersonaSocio } from '../data/catalogos.js';
import { paises, departamentos, municipiosPorDepartamento, buscarPaisPorNombre, buscarDepartamentosPorNombre, buscarMunicipios } from '../data/catalogoDaneDian.js';
import { sanitizarTextoGeneral, sanitizarDireccion, sanitizarNumero, sanitizarCorreo } from '../utils/sanitizarCampos.js';
import { RESPONSABILIDADES_TRIBUTARIAS_RUT, parsearResponsabilidadesRUT, serializarResponsabilidadesRUT } from '../data/responsabilidadesTributariasRUT.js';
import logo from '../assets/img/Logo_login.png'

// 2. INSTANCIAS (ruta, router, stores)
const route = useRoute();
const router = useRouter();
const proveedorStore = useProveedorStore();
const aprobacionPreRegistroStore = useAprobarPreRegistroStore();

// 3. MODO Y TOKENS
const modo = ref('preregistro'); // preregistro o actualización
const tokenActualizacion = ref(null);
const tokenValido = ref(false);
const cargando = ref(true);
const documentosExistentes = ref([]);

// 4. ESTADO REACTIVO - Datos del formulario
const pais = ref('');
const nit = ref('');
const dv = ref('');
const razonSocial = ref('');
const direccionNotificacion = ref('');
const telefono = ref('');
const ciudad = ref('');
const paisSeleccionado = ref(null);
const departamentoSeleccionado = ref(null);
const municipioSeleccionado = ref(null);
const codigoPais = ref('');
const codigoDepartamento = ref('');
const codigoMunicipio = ref('');

// Representante legal
const nombreRepresentante = ref('');
const tipoDocumentoRepresentante = ref('');
const numeroIdentificacion = ref('');
const telefonoRepresentante = ref('');
const correoElectronicoRepresentante = ref('');

// Representante comercial
const nombreRepresentanteComercial = ref('');
const cargoRepresentanteComercial = ref('');
const telefonoRepresentanteComercial = ref('');
const correoElectronicoRepresentanteComercial = ref('');

// Representante responsable de facturación
const nombresApellidosResponsable = ref('');
const cargoResponsableFacturacion = ref('');
const correoElectronicoResponsable = ref('');

// Datos adicionales
const tipoContribuyente = ref('');
const tipoProveedor = ref('');
const otroTipoProveedor = ref('');

// Datos nuevos
const tipoDocumentoProveedor = ref('');
const nombreComercial = ref('');
const departamento = ref('');
const personaContactoContable = ref('');
const personaContactoContableTelefono = ref('');
const personaContactoContableCorreo = ref('');
const cuentaContablePorPagar = ref('');
const cuentaContablePorCobrar = ref('');
const cuentaContablePorAnticipos = ref('');
const actividadEconomicaCIIU = ref('');
const numeroCuentaBancaria = ref('');
const tipoCuentaBancaria = ref('');
const nombreBanco = ref('');
const codigoSwift = ref('');
const codigoABA = ref('');
const correoElectronico = ref('');
const tipoEmpresa = ref('');
const beneficiarioFinal = ref('');
const retencionRenta = ref('');
const tarifaRenta = ref(null);
const responsableIVA = ref('');
const retencionIVA = ref('');
const tarifaIVA = ref(null);
const retencionICA = ref('');
const tarifaICA = ref(null);
const responsabilidadesTributariasRUT = ref([]);
const opcionesResponsabilidadesRUT = ref(RESPONSABILIDADES_TRIBUTARIAS_RUT);
const tieneAccionistas5 = ref('');
const accionistasSocios = ref([]);

// Wizard
const paso = ref(1);
const refFormEmpresa = ref(null);
const refFormContactos = ref(null);
const refFormComercial = ref(null);
const refFormTributaria = ref(null);
const refFormTesoreria = ref(null);
const refFormAccionistas = ref(null);
const refFormDocumentos = ref(null);

// 5. ESTADO REACTIVO - Autorizaciones y diálogos
const autorizaDatosPersonales = ref(false);
const autorizaConflictos = ref(false);
const firmaAceptadaDatosPersonales = ref(false);
const firmaAceptadaConflictos = ref(false);
const fechaFirmaDatos = ref('');
const fechaFirmaConflictos = ref('');
const dialogDatos = ref(false);
const dialogConflictos = ref(false);
const dialogDatosAbierto = ref(false);
const dialogConflictosAbierto = ref(false);

// 6. ESTADO REACTIVO - Documentos y carga
const documentosRequeridos = ref([]);
const loading = ref(false);
const intentoEnviar = ref(false);

// 7. DATOS ESTATICOS
const dvOpciones = [
    { label: '0', value: '0' },
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '7', value: '7' },
    { label: '8', value: '8' },
    { label: '9', value: '9' },
];
const tipoDocumentoOptions = [
    { label: 'Cédula de Ciudadanía', value: 'Cédula de Ciudadanía' },
    { label: 'Cédula de Extranjería', value: 'Cédula de Extranjería' },
    { label: 'Pasaporte', value: 'Pasaporte' },
    { label: 'Otro', value: 'Otro' },
]
const tipoContribuyenteOptions = [
    { label: 'Persona Natural', value: 'Persona Natural' },
    { label: 'Persona Jurídica', value: 'Persona Jurídica' }
];
const tipoProveedorOptions = [
    { label: 'Ferretería y Materiales de Construcción', value: 'Ferretería y materiales de construcción' },
    { label: 'Elementos de Protección Personal (EPP)', value: 'EPP' },
    { label: 'Aseo, cafetería y servicios generales', value: 'Aseo, cafetería y servicios generales' },
    { label: 'Consultoría Ambiental', value: 'Consultoría ambiental' },
    { label: 'Suministros Industriales', value: 'Suministros industriales' },
    { label: 'Tecnología', value: 'Tecnología' },
    { label: 'Diseño de obras civiles', value: 'Diseño de obras civiles' },
    { label: 'Transporte y logística', value: 'Transporte y logística' },
    { label: 'Mantenimiento y reparaciones', value: 'Mantenimiento y reparaciones' },
    { label: 'Seguridad y vigilancia', value: 'Seguridad y vigilancia' },
    { label: 'Combustibles y lubricantes', value: 'Combustibles y lubricantes' },
    { label: 'Equipos, maquinaria y alquiler', value: 'Equipos, maquinaria y alquiler' },
    { label: 'Servicios profesionales y consultoría', value: 'Servicios profesionales y consultoría' },
    { label: 'Suministros de oficina y papelería', value: 'Suministros de oficina y papelería' },
    { label: 'Salud ocupacional y SST', value: 'Salud ocupacional y SST' },
    { label: 'Comunicaciones e impresión', value: 'Comunicaciones e impresión' },
    { label: 'Gestión de residuos y servicios ambientales', value: 'Gestión de residuos y servicios ambientales' },
    { label: 'Otro', value: 'Otro' }
]

// 8. CONSTANTES
const MIN_FILE_SIZE_KB = 65; // mínimo configurable (rango 50-80 KB) para evitar archivos vacíos/corruptos
const MIN_FILE_SIZE_BYTES = MIN_FILE_SIZE_KB * 1024;
const MAX_FILE_SIZE = 10 * 1024 * 1024; //10MB
const fechaActual = new Date();
const dia = fechaActual.getDate();
const mes = fechaActual.toLocaleString('es-CO', { month: 'long' });
const año = fechaActual.getFullYear();

// 9. HELPERS DE VALIDACION DE CAMPOS
const requerido = (msg = 'Este campo es obligatorio') => [
    val => (val !== null && val !== undefined && String(val).trim() !== '') || msg
]

// Regla de correo obligatorio + formato
const emailRequerido = [
    val => !!String(val || '').trim() || 'El correo es obligatorio',
    val => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || '')) || 'Formato de correo inválido'
]

// 10. COMPUTED
const esColombia = computed(
    () => (pais.value || '').trim().toLowerCase() === 'colombia'
);
const esExterior = computed(
    () => !!pais.value.trim() && !esColombia.value
);

const opcionesDepartamentos = computed(() => 
    departamentos.map((d) => ({ label: d.nombreMostrar, value: d.codigo, raw: d }))
);

const opcionesMunicipios = computed(() => {
    const codigoDepto = departamentoSeleccionado.value?.raw?.codigo || departamentoSeleccionado.value?.value || '';
    if (!codigoDepto) return [];
    return municipiosPorDepartamento(codigoDepto)
        .map((m) => ({ label: m.nombreMostrar, value: m.codigoMunicipio, raw: m }));
});

const opcionesPaises = computed(() =>
    paises.map((p) => ({ label: p.nombreMostrar, value: p.codigo, raw: p }))
);

const opcionesPaisesFiltradas = ref([]);
const opcionesDepartamentosFiltradas = ref([]);
const opcionesMunicipiosFiltradas = ref([]);

function filtrarPaises(val, update) {
    update(() => {
        const needle = String(val || '').toLocaleLowerCase('es-CO').trim();
        opcionesPaisesFiltradas.value = !needle
            ? opcionesPaises.value
            : opcionesPaises.value.filter((o) => o.label.toLocaleLowerCase('es-CO').includes(needle));
    });
}

function filtrarDepartamentos(val, update) {
    update(() => {
        const needle = String(val || '').toLocaleLowerCase('es-CO').trim();
        opcionesDepartamentosFiltradas.value = !needle
        ? opcionesDepartamentos.value
        : opcionesDepartamentos.value.filter((o) => o.label.toLocaleLowerCase('es-CO').includes(needle));
    });
}

function filtrarMunicipios(val, update) {
    update(() => {
        const needle = String(val || '').toLocaleLowerCase('es-CO').trim();
        opcionesMunicipiosFiltradas.value = !needle
        ? opcionesMunicipios.value
        : opcionesMunicipios.value.filter((o) => o.label.toLocaleLowerCase('es-CO').includes(needle));
    });
}

function onPaisChange(op) {
    const seleccionado = op?.raw ? op.raw : (op ? (paises.find((p) => p.codigo === op?.value || p.codigo === op) || null) : null);
    paisSeleccionado.value = op || null;
    pais.value = seleccionado?.nombreGuardar || '';
    codigoPais.value = seleccionado?.codigo || '';

    const esCol = pais.value.trim().toLowerCase() === 'colombia';
    if (!esCol) {
        departamento.value = '';
        departamentoSeleccionado.value = null;
        codigoDepartamento.value = '';
        municipioSeleccionado.value = null;
        ciudad.value = '';
        codigoMunicipio.value = '';
    }
}

function onDepartamentoChange(op) {
    const seleccionado = op?.raw ? op.raw : (op ? (departamentos.find((d) => d.codigo === op?.value || d.codigo === op) || null) : null);
    departamentoSeleccionado.value = op || null;
    departamento.value = seleccionado?.nombreGuardar || '';
    codigoDepartamento.value = seleccionado?.codigo || '';
    municipioSeleccionado.value = null;
    ciudad.value = '';
    codigoMunicipio.value = '';
}

function onMunicipioChange(op) {
    const codigoDepto = departamentoSeleccionado.value?.codigo || departamentoSeleccionado.value?.raw?.codigo || '';
    const seleccionado = op?.raw ? op.raw : (op ? (municipiosPorDepartamento(codigoDepto).find((m) => m.codigoMunicipio === op?.value || m.codigoMunicipio === op) || null) : null);
    municipioSeleccionado.value = op || null;
    ciudad.value = seleccionado?.nombreGuardar || '';
    codigoMunicipio.value = seleccionado?.codigoMunicipio || '';
}

function filtrarResponsabilidadesRUT(val, update) {
    update(() => {
        const needle = (val || '').toLowerCase().trim();
        opcionesResponsabilidadesRUT.value = !needle
            ? RESPONSABILIDADES_TRIBUTARIAS_RUT
            : RESPONSABILIDADES_TRIBUTARIAS_RUT.filter(o => o.value.toLowerCase().includes(needle) || o.label.toLowerCase().includes(needle));
    });
}

const tipoDocumentoProveedorOptions = computed(() => esColombia.value ? tiposDocumentoColombia : tiposDocumentoExterior);
const requiereDV = computed(() => esColombia.value && tipoDocumentoProveedor.value === 'NIT');

const configIdentificacion = computed(() => {
    if (esColombia.value) {
        if (tipoDocumentoProveedor.value === 'NIT') {
            return {
                label: 'Número de Identificación Tributaria (NIT)',
                placeholder: 'Ej: 900123456',
                rules: [
                    val => !!String(val || '').trim() || 'Este campo es obligatorio',
                    val => /^\d{1,10}$/.test(String(val || '').trim()) || 'El NIT debe contener solo dígitos (máximo 10)'
                ]
            };
        }
        if (['Cédula de Ciudadanía', 'Cédula de Extranjería'].includes(tipoDocumentoProveedor.value)) {
            return {
                label: 'Número de identificación',
                placeholder: 'Solo dígitos',
                rules: [
                    val => !!String(val || '').trim() || 'Este campo es obligatorio',
                    val => /^\d{1,10}$/.test(String(val || '').trim()) || 'El número debe contener solo dígitos (máximo 10)'
                ]
            };
        }
        return {
            label: 'Número de identificación',
            placeholder: 'Alfanumérico',
            rules: [
                val => !!String(val || '').trim() || 'Este campo es obligatorio',
                val => /^[A-Za-z0-9]{1,40}$/.test(String(val || '').trim()) || 'El número debe ser alfanumérico (máximo 40 caracteres)'
            ]
        };
    }

    return {
        label: 'Número de Identificación Fiscal / Tax ID',
        placeholder: 'Ej: EIN, RFC, VAT ID',
        rules: [
            val => !!String(val || '').trim() || 'Este campo es obligatorio'
        ]
    };
});

const reglasCuentasBancaria = computed(() => [
    (val) => !!String(val || '').trim() || 'La cuenta bancaria es obligatoria',
    (val) => {
        const limpio = String(val || '').trim();
        return esColombia.value
            ? /^\d{6,24}$/.test(limpio) || 'Solo dígitos, entre 6 y 24'
            : /^[A-Za-z0-9]{6,34}$/.test(limpio) || 'Solo letras y números, entre 6 y 34';
    }
]);

const reglasSwift = [
    (val) => !!String(val || '').trim() || 'El SWIFT es obligatorio',
    (val) => /^[A-Za-z0-9]{8}([A-Za-z0-9]{3})?$/.test(String(val || '').trim()) ||
    'El SWIFT debe tener 8 u 11 caracteres'
];

const reglasABA = [
    (val) =>
    !String(val || '').trim() ||
    /^\d{9}$/.test(String(val || '').trim()) ||
    'El ABA debe tener 9 dígitos'
];

const reglasCIIU = [
    (val) => !!String(val || '').trim() || 'El código CIIU es obligatorio',
    (val) =>
    /^\d{4}$/.test(String(val || '').trim()) ||
    'El CIIU debe tener 4 dígitos'
];

const opcionesSiNoLocal = opcionesSiNo || [
    { label: 'Sí', value: 'Sí' },
    { label: 'No', value: 'No' }
];

const tiposEmpresaLocal = [
    'Pública', 'Privada', 'Mixta'
];

const tiposPersonaSocioLocal = tiposPersonaSocio || [
    { label: 'Persona Natural', value: 'Persona Natural' },
    { label: 'Persona Jurídica', value: 'Persona Jurídica' }
]

const requeridosSiPJ = (msg) => [
    (val) => !esPersonaJuridica.value || !!String(val || '').trim() || msg
];

const reglaTarifaCondicional = (retencionRef, etiqueta) => [
    (val) => {
        if (retencionRef.value !== 'Sí') return true;
        if (val === null || val === undefined || String(val).trim() === '') {
            return `La tarifa de ${etiqueta} es obligatoria`;
        }
        const n = Number(String(val).replace(',', '.'));
        if (!Number.isFinite(n)) return `La tarifa de ${etiqueta} debe ser numérica`;
        if (n < 0 || n > 100) return `La tarifa de ${etiqueta} debe estar entre 0 y 100`;
        return true;
    }
];

const aNumeroONull = (valor) => {
    if (valor === null || valor === undefined || String(valor).trim() === '') return null;
    const n = Number(String(valor).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
};

const crearBeneficiarioFinalVacio = () => ({
    NombrePersonaNatural: '',
    TipoNumeroIdentificacion: '',
    EstructuraTitularidadControl: '',
    Participacion: null,
    Direccion: '',
    CiudadPais: ''
});

const crearSocioVacio = () => ({
    RazonSocialNombre: '',
    TipoPersonaSocio: '',
    TipoNumeroIdentificacion: '',
    FechaExpedicion: '',
    Direccion: '',
    Ciudad: '',
    BeneficiariosFinales: []
});

function limpiarDatosTributarios() {
    retencionRenta.value = '';
    tarifaRenta.value = null;
    responsableIVA.value = '';
    retencionIVA.value = '';
    tarifaIVA.value = null;
    retencionICA.value = '';
    tarifaICA.value = null;
}

function limpiarAccionistasBeneficiarios() {
    tieneAccionistas5.value = '';
    accionistasSocios.value = [];
}

function limpiarDatosPorTipoContribuyente(nuevoTipo) {
    if (nuevoTipo === 'Persona Natural') {
        tipoEmpresa.value = '';
        limpiarAccionistasBeneficiarios();
    } else if (nuevoTipo === 'Persona Jurídica') {
        if (!tieneAccionistas5.value) tieneAccionistas5.value = '';
    } else {
        tipoEmpresa.value = '';
        beneficiarioFinal.value = '';
        limpiarAccionistasBeneficiarios();
    }
}

function normalizarBeneficiariosCargados(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.map((b) => ({
        NombrePersonaNatural: b?.NombrePersonaNatural || b?.nombrePersonaNatural || '',
        TipoNumeroIdentificacion: b?.TipoNumeroIdentificacion || b?.tipoNumeroIdentificacion || '',
        EstructuraTitularidadControl: b?.EstructuraTitularidadControl || b?. estructuraTitularidadControl || '',
        Participacion: b?.Participacion || b?.participacion || '',
        Direccion: b?.Direccion || b?.direccion || '',
        CiudadPais: b?.CiudadPais || b?. ciudadPais || ''
    }));
}

function normalizarAccionistasCargados(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.map((s) => {
        const socio = {
            RazonSocialNombre: s?.RazonSocialNombre || s?.razonSocialNombre || s?.Nombre || s?.nombre || '',
            TipoPersonaSocio: s?.TipoPersonaSocio || s?.tipoPersonaSocio || '',
            TipoNumeroIdentificacion: s?.TipoNumeroIdentificacion || s?. tipoNumeroIdentificacion || '',
            FechaExpedicion: s?.FechaExpedicion || s?.fechaExpedicion || '',
            Participacion: s?.Participacion || s?.participacion || '',
            Direccion: s?.Direccion || s?.direccion || '',
            Ciudad: s?.Ciudad || s?.ciudad || '',
            BeneficiariosFinales: normalizarBeneficiariosCargados(s?.BeneficiariosFinales || s?.beneficiariosFinales || [])
        };
        return socio;
    });
}

function esSocioPersonaJuridica(socio) {
    const tipo = String(socio?.TipoPersonaSocio || '').toLowerCase();
    return tipo.includes('jur');
}

function agregarSocio() {
    accionistasSocios.value.push(crearSocioVacio());
}

function eliminarSocio(index) {
    accionistasSocios.value.splice(index, 1);
}

function onCambioTipoPersonaSocio(socio) {
    if (!esSocioPersonaJuridica(socio)) {
        socio.BeneficiariosFinales = [];
    } else if (!Array.isArray(socio.BeneficiariosFinales)) {
        socio.BeneficiariosFinales = [];
    }
}

function agregarBeneficiarioFinal(socio) {
    if (!Array.isArray(socio.BeneficiariosFinales)) socio.BeneficiariosFinales = [];
    socio.BeneficiariosFinales.push(crearBeneficiarioFinalVacio());
}

function eliminarBeneficiarioFinal(socio, index) {
    if (!Array.isArray(socio.BeneficiariosFinales)) return;
    socio.BeneficiariosFinales.splice(index, 1);
}

const formatearValor = (valor) => {
    if (valor === null || valor === undefined) return 'Sin dato';
    const texto = String(valor).trim();
    return texto === '' ? 'Sin dato' : texto;
};

const documentosCargados = computed(() =>
    documentosRequeridos.value.reduce((total, doc) => {
        const nuevos = doc.archivo?.length || 0;
        const existente = nuevos === 0 && doc.nombreExistente ? 1 : 0;
        return total + nuevos + existente;
    }, 0)
);

const esPersonaJuridica = computed(() => tipoContribuyente.value === 'Persona Jurídica');
const esPersonaNatural = computed(() => tipoContribuyente.value === 'Persona Natural');

const pasoAccionistas = 6;
const pasoDocumentos = computed(() => (esPersonaJuridica.value ? 7 : 6));
const pasoResumen = computed(() => (esPersonaJuridica.value ? 8 : 7));
const totalPasos = computed(() => pasoResumen.value);

const resumen = computed(() => {
    const tieneValorResumen = (valor) => {
        if (valor === null || valor === undefined) return false;
        if (typeof valor === 'string') return valor.trim() !== '';
        if (Array.isArray(valor)) return valor.length > 0;
        return true;
    };

    const grupos = [
        {
            titulo: 'Empresa',
            paso: 1,
            items: [
                { label: 'País', valor: pais.value },
                { label: 'Tipo de contribuyente', valor: tipoContribuyente.value },
                { label: 'Tipo de identificación', valor: tipoDocumentoProveedor.value },
                {
                    label: 'Número de identificación',
                    valor: `${nit.value || ''}${dv.value ? `-${dv.value}` : ''}`.trim()
                },
                { label: 'Razón social', valor: razonSocial.value },
                { label: 'Nombre comercial', valor: nombreComercial.value },
                // Beneficiario final en PN se autoasigna con la razón social: no mostrarlo como campo diligenciado
                { label: 'Beneficiario final', valor: beneficiarioFinal.value, mostrar: esPersonaJuridica.value || (tieneValorResumen(beneficiarioFinal.value) && beneficiarioFinal.value !== razonSocial.value) },
                { label: 'Dirección', valor: direccionNotificacion.value },
                { label: 'Departamento', valor: departamento.value, mostrar: esColombia.value },
                { label: 'Ciudad', valor: ciudad.value },
                { label: 'Teléfono', valor: telefono.value }
            ]
        },
        {
            titulo: 'Contactos',
            paso: 2,
            items: [
                { label: 'Representante legal', valor: nombreRepresentante.value, mostrar: esPersonaJuridica.value },
                { label: 'Representante comercial', valor: nombreRepresentanteComercial.value },
                { label: 'Responsable de facturación', valor: nombresApellidosResponsable.value },
                { label: 'Persona contable - Nombre', valor: personaContactoContable.value },
                { label: 'Persona contable - Teléfono', valor: personaContactoContableTelefono.value },
                { label: 'Persona contable - Correo', valor: personaContactoContableCorreo.value }
            ]
        },
        {
            titulo: 'Comercial y contable',
            paso: 3,
            items: [
                {
                    label: 'Tipo de proveedor',
                    valor: tipoProveedor.value === 'Otro'
                        ? otroTipoProveedor.value
                        : tipoProveedor.value
                },
                { label: 'Actividad económica (CIIU)', valor: actividadEconomicaCIIU.value },
                // Cuentas contables: autoasignadas por el sistema, no las diligencia el proveedor
                { label: 'Cuenta contable por pagar', valor: cuentaContablePorPagar.value, mostrar: false },
                { label: 'Cuenta contable por cobrar', valor: cuentaContablePorCobrar.value, mostrar: false },
                { label: 'Cuenta contable por anticipos', valor: cuentaContablePorAnticipos.value, mostrar: false }
            ]
        },
        {
            titulo: 'Información tributaria',
            paso: 4,
            items: [
                { label: 'Tipo de empresa', valor: tipoEmpresa.value, mostrar: esPersonaJuridica.value },
                { label: 'Retención de renta', valor: retencionRenta.value },
                { label: 'Tarifa renta (%)', valor: tarifaRenta.value, mostrar: retencionRenta.value === 'Sí' },
                { label: 'Responsable de IVA', valor: responsableIVA.value, mostrar: tieneValorResumen(responsableIVA.value) },
                { label: 'Retención de IVA', valor: retencionIVA.value },
                { label: 'Tarifa IVA (%)', valor: tarifaIVA.value, mostrar: retencionIVA.value === 'Sí' },
                { label: 'Retención de ICA', valor: retencionICA.value },
                { label: 'Tarifa ICA (%)', valor: tarifaICA.value, mostrar: retencionICA.value === 'Sí' }
            ]
        },
        {
            titulo: 'Tesorería',
            paso: 5,
            items: [
                { label: 'Banco', valor: nombreBanco.value },
                { label: 'Tipo de cuenta', valor: tipoCuentaBancaria.value, mostrar: esColombia.value },
                { label: 'Número de cuenta', valor: numeroCuentaBancaria.value },
                { label: 'SWIFT', valor: codigoSwift.value, mostrar: esExterior.value && tieneValorResumen(codigoSwift.value) },
                { label: 'ABA', valor: codigoABA.value, mostrar: esExterior.value && tieneValorResumen(codigoABA.value) }
            ]
        }
    ];

    if (esPersonaJuridica.value) {
        grupos.push({
            titulo: 'Accionistas/Socios (>=5%)',
            paso: pasoAccionistas,
            items: [
                { label: 'Tiene accionistas/socios >= 5%', valor: tieneAccionistas5.value },
                { label: 'Cantidad de socios registrados', valor: String((accionistasSocios.value || []).length) }
            ]
        });
    }

    grupos.push({
        titulo: 'Documentos',
        paso: pasoDocumentos.value,
        items: [
            {
                label: 'Archivos nuevos/cargados en esta sesión',
                valor: String(documentosCargados.value)
            }
        ]
    });

    return grupos
        .map(grupo => ({
            ...grupo,
            items: grupo.items.filter(item => item.mostrar !== false && tieneValorResumen(item.valor))
        }))
        .filter(grupo => grupo.items.length > 0);
});

function obtenerRefFormularioPaso(n) {
    if (n === 1) return refFormEmpresa;
    if (n === 2) return refFormContactos;
    if (n === 3) return refFormComercial;
    if (n === 4) return refFormTributaria;
    if (n === 5) return refFormTesoreria;
    if (n === pasoAccionistas && esPersonaJuridica.value) return refFormAccionistas;
    if (n === pasoDocumentos.value) return refFormDocumentos;
    return null;
};

function validarAccionistasPaso() {
    if (!esPersonaJuridica.value) return true;

    if (tieneAccionistas5.value !== 'Sí' && tieneAccionistas5.value !== 'No') {
        errorNotify('Debe indicar si tiene accionistas o socios con participación >= 5%.');
        return false;
    }

    if (tieneAccionistas5.value === 'No') return true;

    const socios = Array.isArray(accionistasSocios.value) ? accionistasSocios.value : [];
    if (socios.length < 1) {
        errorNotify('Debe registrar al menos un accionista o socio.');
        return false;
    }

    let suma = 0;
    for (let i = 0; i < socios.length; i++) {
        const s = socios[i];
        const idx = i + 1;

        if (!String(s.RazonSocialNombre || '').trim()) { errorNotify(`El socio ${idx} debe tener razón social o nombre.`); return false; }
        if (!String(s.TipoPersonaSocio || '').trim()) { errorNotify(`El socio ${idx} debe tener tipo de persona.`); return false; }
        if (!String(s.TipoNumeroIdentificacion || '').trim()) { errorNotify(`El socio ${idx} debe tener tipo y número de identificación.`); return false; }
        if (!String(s.FechaExpedicion || '').trim()) { errorNotify(`El socio ${idx} debe tener fecha de expedición.`); return false; }
        if (!String(s.Direccion || '').trim()) { errorNotify(`El socio ${idx} debe tener dirección.`); return false; }
        if (!String(s.Ciudad || '').trim()) { errorNotify(`El socio ${idx} debe tener ciudad.`); return false; }

        const p = aNumeroONull(s.Participacion);
        if (p === null || p < 5) {
            errorNotify(`La participación del socio ${idx} debe ser mayor o igual a 5%.`);
            return false;
        }
        if (p > 100) {
            errorNotify(`La participación del socio ${idx} no puede ser mayor a 100%.`);
            return false;
        }
        suma += p;

        if (esSocioPersonaJuridica(s)) {
            const bfs = Array.isArray(s.BeneficiariosFinales) ? s.BeneficiariosFinales : [];

            if (bfs.length < 1) {
                errorNotify(`Debe registrar al menos un beneficiario final para el socio ${idx} (persona jurídica).`);
                return false;
            }
            for (let j = 0; j < bfs.length; j++) {
                const b = bfs[j];
                const jdx = j + 1;

                if (!String(b.NombrePersonaNatural || '').trim()) {
                    errorNotify(`El benefficiario final ${jdx} del socio ${idx} debe tener nombre.`);
                    return false;
                }
                if (!String(b.TipoNumeroIdentificacion || '').trim()) { 
                    errorNotify(`El beneficiario final ${jdx} del socio ${idx} debe tener tipo y número de identificación.`); 
                    return false; }
                if (!String(b.EstructuraTitularidadControl || '').trim()) { 
                    errorNotify(`El beneficiario final ${jdx} del socio ${idx} debe tener estructura de titularidad y control.`); 
                    return false; }
                if (!String(b.Direccion || '').trim()) { 
                    errorNotify(`El beneficiario final ${jdx} del socio ${idx} debe tener dirección.`); 
                    return false; }
                if (!String(b.CiudadPais || '').trim()) { 
                    errorNotify(`El beneficiario final ${jdx} del socio ${idx} debe tener ciudad/país.`); 
                    return false; }
                const bp = aNumeroONull(b.Participacion);
                if (bp === null || bp < 0 || bp > 100) {
                    errorNotify(`La participación del beneficiario final ${jdx} del socio ${idx} debe estar entre 0 y 100.`);
                    return false;
                }
            }
        }
    }

    if (suma > 100) {
        errorNotify('La suma de las participaciones de los socios no puede superar el 100%.');
        return false;
    }
    return true;
}

function irArriba() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function validarPaso(n) {
    const formularioRef = obtenerRefFormularioPaso(n)
    const formulario = formularioRef?.value;

    if (formulario) {
        const ok = await formulario.validate();
        if (!ok) {
            errorNotify('Revisa los campos marcados en este paso.');
            return false;
        }
    }

    if (esPersonaJuridica.value && n === pasoAccionistas && !validarAccionistasPaso()) {
        return false;
    }

    if (n === pasoDocumentos.value && !validarDocumentosAntesDeEnviar()) return false;

    return true;
}

async function siguiente() {
    if (!(await validarPaso(paso.value))) return;
    paso.value = Math.min(paso.value + 1, totalPasos.value);
    irArriba();
}

function anterior() {
    paso.value = Math.max(paso.value - 1, 1);
    irArriba();
}

function irAPaso(n) {
    if (n < paso.value) {
        paso.value = n;
        irArriba();
    }
}

// 11. HELPERS DE DOCUMENTOS
function obtenerTiposDocumentosRequeridos(tipoContribuyente, pais) {
    const paisNormalizado = pais?.trim().toLowerCase() || '';
    const esColombia = paisNormalizado === 'colombia';

    if (!esColombia) {
        const documentosBase = [
            'IDENTIFICACION TRIBUTARIA DEL PAIS ORIGEN (EIN, RFC, VAT ID)',
            'CERTIFICACION BANCARIA (Con SWIFT / BIC / IBAN)',
        ];

        if (tipoContribuyente === 'Persona Jurídica') {
            return [
                ...documentosBase,
                'CERTIFICADO DE EXISTENCIA Y REPRESENTACION LEGAL O EQUIVALENTE AL PAIS',
                'COPIA DEL PASAPORTE DEL REPRESENTANTE LEGAL',
                'ESTADOS FINANCIEROS'
            ];
        } else if (tipoContribuyente === 'Persona Natural') {
            return [
                ...documentosBase,
                'COPIA DEL PASAPORTE O DOCUMENTO DE IDENTIDAD',
                'DECLARACIÓN JURADA DE INGRESOS (si aplica)'
            ];
        }
    }

    if (esColombia){
        if (tipoContribuyente === 'Persona Jurídica') {
            return [
                'COPIA DE RUT COMPLETO',
                'COPIA DE CAMARA COMERCIO VIGENTE (Menor a 90 días)',
                'COPIA DE DOCUMENTO DE IDENTIFICACION DEL REPRESENTANTE LEGAL',
                'CERTIFICACION BANCARIA',
                '2 CERTIFICADOS COMERCIALES',
                'ESTADOS FINANCIEROS COMPARATIVOS DE LOS (2) ULTIMOS AÑOS'
            ];
        } else if (tipoContribuyente === 'Persona Natural') {
            return [
                'COPIA DE RUT COMPLETO',
                'COPIA DE DOCUMENTO DE IDENTIFICACION DEL REPRESENTANTE LEGAL',
                'CERTIFICACIÓN BANCARIA'
            ];
        }
    }
    return [];
}

const esCertificadosComerciales = (tipo) => {
    return (tipo || '').toUpperCase().includes('2 CERTIFICADOS COMERCIALES')
}

const obtenerMaxArchivos = (tipo) => {
    return esCertificadosComerciales(tipo) ? 2 : 1
}

const formatearTamanoArchivo = (archivos) => {
    if (!archivos || archivos.length === 0) return '';
    const totalBytes = archivos.reduce((acc, file) => acc + (file.size || 0), 0);
    const mb = (totalBytes / (1024 * 1024)).toFixed(2);

    return archivos.length === 1
        ? `${mb} MB`
        : `${archivos.length} archivos (${mb} MB)`;
}

const validarArchivos = (archivos, doc) => {
    if (!archivos) {
        doc.archivo = [];
        return;
    }

    let files = Array.isArray(archivos) ? [...archivos] : [archivos]

    if (files.length === 0) {
        doc.archivo = [];
        return;
    }

    const maxArchivos = obtenerMaxArchivos(doc.tipo)

    const soloPdf = files.filter(
        (file) => esNombrePdfUnico(file?.name)
    )

    if (soloPdf.length !== files.length) {
        errorNotify('Solo se permiten archivos PDF con una sola extensión .pdf.')
    }

    const porPesoMax = soloPdf.filter((file) => file.size <= MAX_FILE_SIZE)

    if (porPesoMax.length !== soloPdf.length) {
        errorNotify(`Uno o más archivos superan el tamaño máximo de 10 MB.`)
    }

    const porPeso = porPesoMax.filter((file) => file.size >= MIN_FILE_SIZE_BYTES)

    if (porPeso.length !== porPesoMax.length) {
        errorNotify(`Uno o más archivos son demasiado pequeños (mínimo ${MIN_FILE_SIZE_KB} KB). Verifica que no estén vacíos o dañados.`)
    }

    const seleccionFinal = porPeso.slice(0, maxArchivos)

    if (porPeso.length > maxArchivos) {
        errorNotify(
            maxArchivos === 1
                ? `El documento "${doc.tipo}" solo permite 1 archivo.`
                : `El documento "${doc.tipo}" permite máximo ${maxArchivos} archivos.`
        )
    }

    doc.archivo = seleccionFinal
}

const asignarCertificado = (archivo, doc, index) => {
    const arr = [
        doc.archivo?.[0] ?? null,
        doc.archivo?.[1] ?? null
    ];

    if (!archivo) {
        arr[index] = null;
    } else {
        const file = Array.isArray(archivo) ? archivo[0] : archivo;

        const esPdf = esNombrePdfUnico(file?.name);
        if (!esPdf) {
            errorNotify('Solo se permiten archivos PDF');
            arr[index] = null;
            doc.archivo = arr.filter(Boolean);
            return;
        }

        if (file?.size < MIN_FILE_SIZE_BYTES) {
            errorNotify(`El archivo es demasiado pequeño (mínimo ${MIN_FILE_SIZE_KB} KB). Verifica que no esté vacío o dañado.`);
            arr[index] = null;
            doc.archivo = arr.filter(Boolean);
            return;
        }

        if (file?.size > MAX_FILE_SIZE) {
            errorNotify('El archivo supera el tamaño máximo de 10 MB.');
            arr[index] = null;
            doc.archivo = arr.filter(Boolean);
            return;
        }

        arr[index] = file;
    }

    doc.archivo = arr.filter(Boolean);
}

const validarDocumentosAntesDeEnviar = () => {
    for (const doc of documentosRequeridos.value) {
        const cantidad = doc.archivo?.length || 0

        if (cantidad === 0 && modo.value === 'preregistro') {
            errorNotify(`Debe cargar el documento "${doc.tipo}".`);
            return false;
        }

        if (esCertificadosComerciales(doc.tipo) && cantidad > 0 && cantidad !== 2) {
            errorNotify(`El documento "${doc.tipo}" debe tener exactamente 2 archivos.`);
            return false;
        }
    }

    return true;
}

// 12. CARGA DIRECTA A SHAREPOINT (COMENTADO PARA MODO LOCAL)

async function solicitarUrlsCarga(token, archivosInfo, razonSocial) {
    const response = await apiClient.post(`api/proveedor/solicitar-urls-carga/${token}`, {
        archivos: archivosInfo,
        razonSocial: razonSocial
    });
    return response.data;
}

async function subirArchivoUrl(uploadUrl, file) {
    const fileSize = file.size;
    const range = `bytes 0-${fileSize-1}/${fileSize}`;
    const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 
            'Content-Type': 'application/octet-stream',
            'Content-Range': range
        },
        body: file
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Error al subir archivo: ${response.status} ${errorText}`);
    }
    return true;
}

async function subirArchivos(urls, archivosPorIndice) {
    const resultados = [];
    for (let i = 0; i < urls.length; i++) {
        const { uploadUrl, nombre, tipo, nombreOriginal } = urls[i];
        const file = archivosPorIndice[i];
        try {
            await subirArchivoUrl(uploadUrl, file);
            resultados.push({ nombre, tipo, nombreOriginal });
        } catch (err) {
            throw new Error(`Fallo al subir "${nombreOriginal}": ${err.message}`);
        }
    }
    return resultados;
}


// 13. PRECARGA Y DOCUMENTOS OBLIGATORIOS
function precargarDatos(data) {
    pais.value = data.Pais || '';
    codigoPais.value = data.CodigoPais || '';
    nit.value = data.NIT || '';
    razonSocial.value = data.RazonSocial || '';
    direccionNotificacion.value = data.DireccionNotificacion || '';
    telefono.value = data.Telefono || '';
    ciudad.value = data.Ciudad || '';
    codigoMunicipio.value = data.CodigoMunicipio || '';
    nombreRepresentante.value = data.NombreRepresentante || '';
    tipoDocumentoRepresentante.value = data.TipoDocumentoRepresentante || '';
    numeroIdentificacion.value = data.NumeroIdentificacion || '';
    telefonoRepresentante.value = data.TelefonoRepresentante || '';
    correoElectronicoRepresentante.value = data.CorreoElectronicoRepresentante || '';
    nombreRepresentanteComercial.value = data.NombreRepresentanteComercial || '';
    cargoRepresentanteComercial.value = data.CargoRepresentanteComercial || '';
    telefonoRepresentanteComercial.value = data.TelefonoRepresentanteComercial || '';
    correoElectronicoRepresentanteComercial.value = data.CorreoElectronicoRepresentanteComercial || '';
    nombresApellidosResponsable.value = data.NombresApellidosResponsable || '';
    cargoResponsableFacturacion.value = data.CargoResponsableFacturacion || '';
    correoElectronicoResponsable.value = data.CorreoElectronicoResponsable || '';
    tipoContribuyente.value = data.TipoContribuyente || '';
    tipoProveedor.value = data.TipoProveedor || '';
    otroTipoProveedor.value = data.OtroTipoProveedor || '';
    
    if (data.Documentos && Array.isArray(data.Documentos)) {
        documentosExistentes.value = data.Documentos;
    }

    const tiposRequeridos = obtenerTiposDocumentosRequeridos(data.TipoContribuyente, data.Pais);
    const docsExistentes = data.Documentos || [];

    documentosRequeridos.value = tiposRequeridos.map(tipo => {
        const existente = docsExistentes.find(doc => doc.tipo === tipo);
        return {
            tipo: tipo,
            archivo: [],
            nombreExistente: existente ? existente.nombreOriginal : null,
            urlExistente: existente ? existente.url : null,
            reemplazar: false,
        };
    });
    tipoDocumentoProveedor.value =
    data.TipoDocumentoProveedor || (esColombia.value ? 'NIT' : 'Tax ID');
    dv.value = (esColombia.value && tipoDocumentoProveedor.value === 'NIT') ? (data.DV || '') : '';
    nombreComercial.value = data.NombreComercial || '';
    departamento.value = normalizarDepartamento(data.Departamento);
    codigoDepartamento.value = data.CodigoDepartamento || '';
    personaContactoContable.value = data.PersonaContactoContable || '';
    personaContactoContableTelefono.value = data.PersonaContactoContableTelefono || '';
    personaContactoContableCorreo.value = data.PersonaContactoContableCorreo || '';
    cuentaContablePorPagar.value = data.CuentaContablePorPagar || '';
    cuentaContablePorCobrar.value = data.CuentaContablePorCobrar || '';
    cuentaContablePorAnticipos.value = data.CuentaContablePorAnticipos || '';
    actividadEconomicaCIIU.value = data.ActividadEconomicaCIIU || '';
    responsabilidadesTributariasRUT.value = parsearResponsabilidadesRUT(data.ResponsabilidadesTributariasRUT);
    numeroCuentaBancaria.value = data.Tesoreria_NumeroCuentaBancaria || '';
    tipoCuentaBancaria.value = data.Tesoreria_TipoCuentaBancaria || '';
    nombreBanco.value = data.Tesoreria_NombreBanco || '';
    codigoSwift.value = data.Tesoreria_CodigoSwift || '';
    codigoABA.value = data.Tesoreria_CodigoABA || '';
    correoElectronico.value = data.CorreoElectronico || '';
    tipoEmpresa.value = data.TipoEmpresa || '';
    beneficiarioFinal.value = data.BeneficiarioFinal ?? '';
    retencionRenta.value = data.RetencionRenta || '';
    tarifaRenta.value = (data.TarifaRenta ?? null);
    responsableIVA.value = data.ResponsableIVA || '';
    retencionIVA.value = data.RetencionIVA || '';
    tarifaIVA.value = (data.TarifaIVA ?? null);
    retencionICA.value = data.RetencionICA || '';
    tarifaICA.value = (data.TarifaICA ?? null);
    tieneAccionistas5.value = data.TieneAccionistas5 || (data.TipoContribuyente === 'Persona Jurídica' ? '' : '');
    accionistasSocios.value = normalizarAccionistasCargados(data.AccionistasSocios || []);

    // Asegurar limpieza según tipo cargado
    limpiarDatosPorTipoContribuyente(tipoContribuyente.value);
    beneficiarioFinal.value = data.BeneficiarioFinal ?? beneficiarioFinal.value ?? '';

    // Reconstruir selects DANE (modo actualización / registros con nombre guardado)
    const paisRaw = buscarPaisPorNombre(pais.value) || null;
    paisSeleccionado.value = paisRaw ? { label: paisRaw.nombreMostrar, value: paisRaw.codigo, raw: paisRaw } : null;

    const depRaw = buscarDepartamentosPorNombre(departamento.value) || null;
    departamentoSeleccionado.value = depRaw ? { label: depRaw.nombreMostrar, value: depRaw.codigo, raw: depRaw } : null;

    const codDepto = depRaw?.codigo || codigoDepartamento.value || '';
    const municipioRaw = buscarMunicipios(ciudad.value, codDepto) || null;
    municipioSeleccionado.value = municipioRaw ? { label: municipioRaw.nombreMostrar, value: municipioRaw.codigoMunicipio, raw: municipioRaw } : null;

    // Compatibilidad con registros viejos (sin códigos guardados)
    if (!codigoPais.value) codigoPais.value = paisRaw?.codigo || '';
    if (!codigoDepartamento.value) codigoDepartamento.value = depRaw?.codigo || '';
    if (!codigoMunicipio.value) codigoMunicipio.value = municipioRaw?.codigoMunicipio || '';
}

function obtenerDocumentosObligatorios() {
    const tiposRequeridos = obtenerTiposDocumentosRequeridos(tipoContribuyente.value, pais.value);

    documentosRequeridos.value = tiposRequeridos.map(tipo => ({
        tipo,
        archivo: [],
        url: null,
        subido: false
    }));
}

// 14. LIMPIEZA
const limpiarOtroSiCambia = (nuevoValor) => {
    if (nuevoValor !== 'Otro') {
        otroTipoProveedor.value = '';
    }
}

// 15. ACCION PRINCIPAL - Guardar registro
async function crearRegistro() {
    if (loading.value) return; 
    intentoEnviar.value = true;

    const pasosAValidar = [1, 2, 3, 4, 5];
    if (esPersonaJuridica.value) pasosAValidar.push(pasoAccionistas);
    pasosAValidar.push(pasoDocumentos.value);

    for (const n of pasosAValidar) {
        if (!(await validarPaso(n))) {
            paso.value = n;
            irArriba();
            return;
        }
    }

    if (modo.value === 'preregistro') {
        if (!autorizaDatosPersonales.value || !autorizaConflictos.value) {
            paso.value = pasoResumen.value;
            errorNotify('Debe leer y aceptar ambas autorizaciones para continuar.');
            if (!autorizaDatosPersonales.value) dialogDatos.value = true;
            else dialogConflictos.value = true;
            return;
        }
    }

    loading.value = true;

    const token = modo.value === 'preregistro' ? route.params.token : tokenActualizacion.value;
    if (!token) {
        errorNotify('Sesión expirada o enlace inválido. Por favor, solicite un nuevo enlace');
        loading.value = false;
        return;
    }

    if (!nit.value || !razonSocial.value || !direccionNotificacion.value) {
        errorNotify('Por favor complete todos los campos obligatorios');
        loading.value = false;
        return;
    }

    if (modo.value === 'preregistro') {
        if (!autorizaDatosPersonales.value || !autorizaConflictos.value) {
            errorNotify('Debe leer y aceptar ambas autorizaciones para continuar con el registro.');
            if (!autorizaDatosPersonales.value) dialogDatos.value = true;
            else if (!autorizaConflictos.value) dialogConflictos.value = true;
            loading.value = false;
            return;
        }
    }

    /*=====================================================================
       FLUIO SHAREPOINT ORIGINAL (COMENTADO PARA MODO LOCAL)
       ===================================================================== */
    const archivosParaSubir = [];  
    const archivosInfo = [];  

    for (const doc of documentosRequeridos.value) {
        if (doc.archivo && doc.archivo.length > 0) {
            for (const file of doc.archivo) {
                if (file.size < MIN_FILE_SIZE_BYTES) {
                    errorNotify(`El archivo "${file.name}" es demasiado pequeño (mínimo ${MIN_FILE_SIZE_KB} KB). Verifica que no esté vacío o dañado.`);
                    loading.value = false;
                    return;
                }
                if (file.size > MAX_FILE_SIZE) {
                    errorNotify(`El archivo "${file.name}" supera el tamaño máximo de 10 MB`);
                    loading.value = false;
                    return;
                }
                archivosParaSubir.push(file);
                archivosInfo.push({ nombreOriginal: file.name, tipo: doc.tipo, tamanio: file.size });
            }
        }
    }

    let urlsCarga = [];
    if (archivosInfo.length > 0) {
        try {
            const resp = await solicitarUrlsCarga(token, archivosInfo, razonSocial.value.trim());
            urlsCarga = resp.urls;  
        } catch (error) {
            errorNotify(error.response?.data?.msg || 'Error al preparar la carga de documentos');
            loading.value = false;
            return;
        }
    }

    let archivosSubidos = [];
    try {
        archivosSubidos = await subirArchivos(urlsCarga, archivosParaSubir);
    } catch (error) {
        errorNotify(error.message || 'Error al subir los documentos');
        loading.value = false;
        return;
    }

    const beneficiarioFinalNormalizado = String(beneficiarioFinal.value || '').trim();

    const accionistasPayload = (esPersonaJuridica.value && tieneAccionistas5.value === 'Sí')
    ? (accionistasSocios.value || []).map((s) => {
        const socioPJ = esSocioPersonaJuridica(s);
        return {
            RazonSocialNombre: String(s.RazonSocialNombre || '').trim(),
            TipoPersonaSocio: String(s.TipoPersonaSocio || '').trim(),
            TipoNumeroIdentificacion: String(s.TipoNumeroIdentificacion || '').trim(),
            FechaExpedicion: String(s.FechaExpedicion || '').trim(),
            Participacion: aNumeroONull(s.Participacion),
            Direccion: String(s.Direccion || '').trim(),
            Ciudad: String(s.Ciudad || '').trim(),
            BeneficiariosFinales: socioPJ
                ? (s.BeneficiariosFinales || []).map((b) => ({
                    NombrePersonaNatural: String(b.NombrePersonaNatural || '').trim(),
                    TipoNumeroIdentificacion: String(b.TipoNumeroIdentificacion || '').trim(),
                    EstructuraTitularidadControl: String(b.EstructuraTitularidadControl || '').trim(),
                    Participacion: aNumeroONull(b.Participacion),
                    Direccion: String(b.Direccion || '').trim(),
                    CiudadPais: String(b.CiudadPais || '').trim()
                }))
                : []
        };
    })
    : [];

    // Sanitizar antes de enviar (conserva ñ/Ñ; no toca archivos/tokens/URLs)
    razonSocial.value = sanitizarTextoGeneral(razonSocial.value);
    nombreComercial.value = sanitizarTextoGeneral(nombreComercial.value);
    direccionNotificacion.value = sanitizarDireccion(direccionNotificacion.value);
    ciudad.value = sanitizarTextoGeneral(ciudad.value);
    departamento.value = sanitizarTextoGeneral(departamento.value);
    pais.value = sanitizarTextoGeneral(pais.value);

    nit.value = sanitizarNumero(nit.value);
    dv.value = sanitizarNumero(dv.value);
    telefono.value = sanitizarNumero(telefono.value);
    numeroCuentaBancaria.value = sanitizarNumero(numeroCuentaBancaria.value);
    codigoPais.value = sanitizarNumero(codigoPais.value);
    codigoDepartamento.value = sanitizarNumero(codigoDepartamento.value);
    codigoMunicipio.value = sanitizarNumero(codigoMunicipio.value);

    nombreRepresentante.value = sanitizarTextoGeneral(nombreRepresentante.value);
    tipoDocumentoRepresentante.value = sanitizarTextoGeneral(tipoDocumentoRepresentante.value);
    numeroIdentificacion.value = sanitizarTextoGeneral(numeroIdentificacion.value);
    telefonoRepresentante.value = sanitizarNumero(telefonoRepresentante.value);
    correoElectronicoRepresentante.value = sanitizarCorreo(correoElectronicoRepresentante.value);

    nombreRepresentanteComercial.value = sanitizarTextoGeneral(nombreRepresentanteComercial.value);
    cargoRepresentanteComercial.value = sanitizarTextoGeneral(cargoRepresentanteComercial.value);
    telefonoRepresentanteComercial.value = sanitizarNumero(telefonoRepresentanteComercial.value);
    correoElectronicoRepresentanteComercial.value = sanitizarCorreo(correoElectronicoRepresentanteComercial.value);

    nombresApellidosResponsable.value = sanitizarTextoGeneral(nombresApellidosResponsable.value);
    cargoResponsableFacturacion.value = sanitizarTextoGeneral(cargoResponsableFacturacion.value);
    correoElectronicoResponsable.value = sanitizarCorreo(correoElectronicoResponsable.value);

    personaContactoContable.value = sanitizarTextoGeneral(personaContactoContable.value);
    personaContactoContableTelefono.value = sanitizarNumero(personaContactoContableTelefono.value);
    personaContactoContableCorreo.value = sanitizarCorreo(personaContactoContableCorreo.value);

    nombreBanco.value = sanitizarTextoGeneral(nombreBanco.value);
    actividadEconomicaCIIU.value = sanitizarTextoGeneral(actividadEconomicaCIIU.value);
    codigoSwift.value = sanitizarTextoGeneral(codigoSwift.value);
    codigoABA.value = sanitizarNumero(codigoABA.value);
    tipoProveedor.value = sanitizarTextoGeneral(tipoProveedor.value);
    otroTipoProveedor.value = sanitizarTextoGeneral(otroTipoProveedor.value);
    tipoEmpresa.value = sanitizarTextoGeneral(tipoEmpresa.value);
    beneficiarioFinal.value = sanitizarTextoGeneral(beneficiarioFinal.value);

    accionistasSocios.value = (accionistasSocios.value || []).map((s) => ({
        ...s,
        RazonSocialNombre: sanitizarTextoGeneral(s.RazonSocialNombre),
        TipoPersonaSocio: sanitizarTextoGeneral(s.TipoPersonaSocio),
        TipoNumeroIdentificacion: sanitizarTextoGeneral(s.TipoNumeroIdentificacion),
        Direccion: sanitizarDireccion(s.Direccion),
        Ciudad: sanitizarTextoGeneral(s.Ciudad),
        BeneficiariosFinales: (s.BeneficiariosFinales || []).map((b) => ({
            ...b,
            NombrePersonaNatural: sanitizarTextoGeneral(b.NombrePersonaNatural),
            TipoNumeroIdentificacion: sanitizarTextoGeneral(b.TipoNumeroIdentificacion),
            EstructuraTitularidadControl: sanitizarTextoGeneral(b.EstructuraTitularidadControl),
            Direccion: sanitizarDireccion(b.Direccion),
            CiudadPais: sanitizarTextoGeneral(b.CiudadPais),
        }))
    }));

    const bodyFinalSharePoint = {
        Pais: pais.value.trim(),
        CodigoPais: codigoPais.value.trim(),
        NIT: nit.value.trim(),
        DV: dv.value,
        RazonSocial: razonSocial.value.trim(),
        DireccionNotificacion: direccionNotificacion.value.trim(),
        Telefono: telefono.value.trim(),
        Ciudad: ciudad.value.trim(),
        CodigoMunicipio: (esColombia.value ? codigoMunicipio.value : '').trim(),
        NombreRepresentante: nombreRepresentante.value.trim(),
        TipoDocumentoRepresentante: tipoDocumentoRepresentante.value.trim(),
        NumeroIdentificacion: numeroIdentificacion.value.trim(),
        TelefonoRepresentante: telefonoRepresentante.value.trim(),
        CorreoElectronicoRepresentante: correoElectronicoRepresentante.value.trim(),
        NombreRepresentanteComercial: nombreRepresentanteComercial.value.trim(),
        CargoRepresentanteComercial: cargoRepresentanteComercial.value.trim(),
        TelefonoRepresentanteComercial: telefonoRepresentanteComercial.value.trim(),
        CorreoElectronicoRepresentanteComercial: correoElectronicoRepresentanteComercial.value.trim(),
        NombresApellidosResponsable: nombresApellidosResponsable.value.trim(),
        CargoResponsableFacturacion: cargoResponsableFacturacion.value.trim(),
        CorreoElectronicoResponsable: correoElectronicoResponsable.value.trim(),
        TipoContribuyente: tipoContribuyente.value,
        TipoProveedor: tipoProveedor.value,
        OtroTipoProveedor: otroTipoProveedor.value.trim(),
        AutorizaDatosPersonales: modo.value === 'preregistro' ? autorizaDatosPersonales.value : true,
        AutorizaConflictos: modo.value === 'preregistro' ? autorizaConflictos.value : true,
        archivosSubidos,
        TipoDocumentoProveedor: tipoDocumentoProveedor.value,
        NombreComercial: nombreComercial.value.trim(),
        Departamento: esColombia.value ? departamento.value : '',
        CodigoDepartamento: (esColombia.value ? codigoDepartamento.value : '').trim(),
        PersonaContactoContable: personaContactoContable.value.trim(),
        PersonaContactoContableTelefono: personaContactoContableTelefono.value.trim(),
        PersonaContactoContableCorreo: personaContactoContableCorreo.value.trim(),
        
        ActividadEconomicaCIIU: actividadEconomicaCIIU.value.trim(),
        ResponsabilidadesTributariasRUT: serializarResponsabilidadesRUT(responsabilidadesTributariasRUT.value),

        Tesoreria_NumeroCuentaBancaria: numeroCuentaBancaria.value.trim(),
        Tesoreria_TipoCuentaBancaria: esColombia.value ? tipoCuentaBancaria.value : null,
        Tesoreria_NombreBanco: nombreBanco.value.trim(),
        Tesoreria_CodigoSwift: esExterior.value
            ? codigoSwift.value.trim().toUpperCase()
            : null,
        Tesoreria_CodigoABA: esExterior.value && codigoABA.value.trim()
            ? codigoABA.value.trim()
            : null,
        
            TipoEmpresa: esPersonaJuridica.value ? tipoEmpresa.value : null,
            /* BeneficiarioFinal: beneficiarioFinalNormalizado,
            RetencionRenta: retencionRenta.value || null,
            TarifaRenta: retencionRenta.value === 'Sí' ? aNumeroONull(tarifaRenta.value) : null,
            ResponsableIVA: responsableIVA.value || null,
            RetencionIVA: retencionIVA.value || null,
            TarifaIVA: retencionIVA.value === 'Sí' ? aNumeroONull(tarifaIVA.value) : null,
            RetencionICA: retencionICA.value || null,
            TarifaICA: retencionICA.value === 'Sí' ? aNumeroONull(tarifaICA.value) : null, */
            TieneAccionistas5: esPersonaJuridica.value ? (tieneAccionistas5.value || null) : null,
            AccionistasSocios: esPersonaJuridica.value ? accionistasPayload : []
        };

    /* =====================================================================
       NUEVO FLUJO PARA MODO LOCAL (MONGODB + CLOUDINARY + FORMDATA)
       ===================================================================== */
    /* const formData = new FormData();

    const datosProveedor = {
        Pais: pais.value.trim(),
        NIT: nit.value.trim(),
        DV: dv.value,
        RazonSocial: razonSocial.value.trim(),
        DireccionNotificacion: direccionNotificacion.value.trim(),
        Telefono: telefono.value.trim(),
        Ciudad: ciudad.value.trim(),
        NombreRepresentante: nombreRepresentante.value.trim(),
        TipoDocumentoRepresentante: tipoDocumentoRepresentante.value.trim(),
        NumeroIdentificacion: numeroIdentificacion.value.trim(),
        TelefonoRepresentante: telefonoRepresentante.value.trim(),
        CorreoElectronicoRepresentante: correoElectronicoRepresentante.value.trim(),
        NombreRepresentanteComercial: nombreRepresentanteComercial.value.trim(),
        CargoRepresentanteComercial: cargoRepresentanteComercial.value.trim(),
        TelefonoRepresentanteComercial: telefonoRepresentanteComercial.value.trim(),
        CorreoElectronicoRepresentanteComercial: correoElectronicoRepresentanteComercial.value.trim(),
        NombresApellidosResponsable: nombresApellidosResponsable.value.trim(),
        CargoResponsableFacturacion: cargoResponsableFacturacion.value.trim(),
        CorreoElectronicoResponsable: correoElectronicoResponsable.value.trim(),
        TipoContribuyente: tipoContribuyente.value,
        TipoProveedor: tipoProveedor.value,
        OtroTipoProveedor: otroTipoProveedor.value?.trim(),
        AutorizaDatosPersonales: modo.value === 'preregistro' ? autorizaDatosPersonales.value : true,
        AutorizaConflictos: modo.value === 'preregistro' ? autorizaConflictos.value : true,
    }; 

    formData.append('datosProveedor', JSON.stringify(datosProveedor));

    const tiposDocumentosArray = [];
    for (const doc of documentosRequeridos.value) {
        if (doc.archivo && doc.archivo.length > 0) {
            for (const file of doc.archivo) {
                if (file.size > MAX_FILE_SIZE) {
                    errorNotify(`El archivo "${file.name}" supera el tamaño máximo de 10 MB`);
                    loading.value = false;
                    return;
                }
                formData.append('documentos', file);
                tiposDocumentosArray.push(doc.tipo);
            }
        }
    }
    formData.append('tiposDocumentos', JSON.stringify(tiposDocumentosArray));*/

    try {
        let response;
        if (modo.value === 'preregistro') {
            /* // LLAMADA ORIGINAL SHAREPOINT:*/
            response = await apiClient.post(`api/proveedor/registro/completar-registro-carga-directa/${token}`, bodyFinalSharePoint); 

            // LLAMADA LOCAL MONGODB + CLOUDINARY:
            /* response = await apiClient.put(
                `api/pruebas/proveedores/completar-registro/${token}`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            ); */

            // FE-012: si el backend responde sin éxito, avisar (no fallar en silencio).
            if (response.data?.success) {
                const resData = response.data.data || response.data;
                aprobacionPreRegistroStore.setRazonSocialProveedor(resData.RazonSocial);
                aprobacionPreRegistroStore.setPreRegistroAprobar(resData);
                exitoNotify('Registro creado exitosamente');
                router.push('/registro-exitoso');
            } else {
                errorNotify(response.data?.msg || 'No se pudo guardar el registro. Intenta de nuevo.');
            }
        } else {
            /* // LLAMADA ORIGINAL SHAREPOINT:*/
            response = await apiClient.put(`api/proveedor/${token}/actualizar-datos-carga-directa`, bodyFinalSharePoint); 

            // LLAMADA LOCAL MONGODB + CLOUDINARY:
            /* response = await apiClient.put(
                `api/pruebas/proveedores/actualizar-datos/${token}`,
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            ); */

            if (response.data?.success) {
                exitoNotify('Datos enviados. Quedan pendientes de revisión por el oficial de cumplimiento.');
                router.push('/registro-exitoso');
            } else {
                errorNotify(response.data?.msg || 'No se pudieron actualizar los datos. Intenta de nuevo.');
            }
        }
    } catch (error) {
        console.error('Error al guardar el registro:', error?.message || 'Error');
        if (error.response?.status === 401 || error.response?.status === 403) {
            errorNotify('El enlace de registro ha expirado o ya fue utilizado.');
        } else {
            errorNotify(error.response?.data?.msg || 'Error al guardar el registro. Intente nuevamente.');
        }
    } finally {
        loading.value = false;
    }
}

// 16. AUTORIZACIONES / DIALOGOS
const manejarClickCheckbox = (val, tipo) => {
    if (val === false) {
        if (tipo === 'datos') {
            autorizaDatosPersonales.value = false;
            firmaAceptadaDatosPersonales.value = false; 
        } else {
            autorizaConflictos.value = false;
            firmaAceptadaConflictos.value = false; 
        }
        return;
    }

    if (tipo === 'datos') {
        dialogDatos.value = true;
        errorNotify('Por favor lea y firme la autorización dentro del diálogo');
    } else {
        dialogConflictos.value = true;
        errorNotify('Por favor lea y firme la autorización dentro del diálogo');
    }
};

const onDialogDatosOpen = () => {
    fechaFirmaDatos.value = new Date().toLocaleString('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const onDialogConflictosOpen = () => {
    fechaFirmaConflictos.value = new Date().toLocaleString('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
}

const aceptarYCerrarDatos = () => {
    if (!firmaAceptadaDatosPersonales.value) {
        errorNotify('Debe marcar la casilla de firma para aceptar');
        return;
    }
    dialogDatosAbierto.value = true;
    autorizaDatosPersonales.value = true;
    dialogDatos.value = false;
}

const aceptarYCerrarConflictos = () => {
    if (!firmaAceptadaConflictos.value) {
        errorNotify('Debe marcar la casilla de firma para aceptar');
        return;
    }
    dialogConflictosAbierto.value = true;
    autorizaConflictos.value = true;
    dialogConflictos.value = false;
}

const onDialogDatosClose = () => {
    dialogDatosAbierto.value = true; 
};

const onDialogConflictosClose = () => {
    dialogConflictosAbierto.value = true; 
};

// 17. WATCHERS
watch(tipoContribuyente, (nuevoValor, anteriorValor) => {
    limpiarDatosPorTipoContribuyente(nuevoValor);

    // Si cambia PJ -> PN o se ajusta a PN, garantiza que no queden pasos inválidos
    if (nuevoValor !== 'Persona Natural' && paso.value === pasoAccionistas) {
        paso.value = pasoDocumentos.value;
    }

    if (modo.value === 'preregistro') {
        obtenerDocumentosObligatorios();
    } else if (modo.value === 'actualizacion' && nuevoValor) {
        const tiposRequeridos = obtenerTiposDocumentosRequeridos(nuevoValor, pais.value);
        const docsExistentes = documentosExistentes.value || [];

        documentosRequeridos.value = tiposRequeridos.map(tipo => {
            const existente = docsExistentes.find(doc => doc.tipo === tipo);
            const actual = documentosRequeridos.value.find(d => d.tipo === tipo);
            return {
                tipo: tipo,
                archivo: actual?.archivo || [],
                nombreExistente: existente ? existente.nombreOriginal : null,
                urlExistente: existente ? existente.url : null,
                reemplazar: actual?.reemplazar || false
            };
        });
    }

    if (anteriorValor && nuevoValor !== anteriorValor && paso.value > totalPasos.value) {
        paso.value = totalPasos.value;
    }
});

watch(pais, (nuevoPais) => {
    if (cargando.value) return; // evita limpiar datos mientras se precarga en modo actualización

    const colombia = (nuevoPais || '').trim().toLowerCase() === 'colombia';

    if (colombia) {
        tipoDocumentoProveedor.value = 'NIT';
        nit.value = '';
        dv.value = '';
        departamento.value = '';
        departamentoSeleccionado.value = null;
        codigoDepartamento.value = '';
        municipioSeleccionado.value = null;
        codigoMunicipio.value = ''
    } else {
        tipoDocumentoProveedor.value = '';
        departamento.value = '';
        departamentoSeleccionado.value = null;
        codigoDepartamento.value = '';
        municipioSeleccionado.value = null;
        codigoMunicipio.value = ''
        tipoCuentaBancaria.value = null;
    }

    if (nuevoPais && tipoContribuyente.value) {
        const tiposRequeridos = obtenerTiposDocumentosRequeridos(tipoContribuyente.value, nuevoPais);
        documentosAdjuntos.value = tiposRequeridos.map(tipo => ({
            tipo,
            nombreOriginal: '',
            archivo: null,
            url: null,
            nombreGuardado: null
        }));
    }

    const opciones = tipoDocumentoProveedorOptions.value;
    if (!opciones.some((opcion) => opcion.value === tipoDocumentoProveedor.value)) {
        tipoDocumentoProveedor.value = opciones[0]?.value || '';
    }

    if (!requiereDV.value) {
        dv.value = '';
    }

    if (tipoContribuyente.value && modo.value === 'preregistro') {
        obtenerDocumentosObligatorios();
    } else if (tipoContribuyente.value && modo.value === 'actualizacion') {
        const tiposRequeridos = obtenerTiposDocumentosRequeridos(tipoContribuyente.value, nuevoPais);
        const docsExistentes = documentosExistentes.value || [];
        documentosRequeridos.value = tiposRequeridos.map((tipo) => {
            const existente = docsExistentes.find((doc) => doc.tipo === tipo);
            const actual = documentosRequeridos.value.find((d) => d.tipo === tipo);
            return {
                tipo,
                archivo: actual?.archivo || [],
                nombreExistente: existente ? existente.nombreOriginal : null,
                urlExistente: existente ? existente.url : null,
                reemplazar: actual?.reemplazar || false
            };
        });
    }
});

// Cuando se cambie el departamento, limpiar municipio
watch(() => departamentoSeleccionado.value?.raw?.codigo || departamentoSeleccionado.value?.value || '', (nuevoCodigo, viejoCodigo) => {
    if (nuevoCodigo === viejoCodigo) return;
    municipioSeleccionado.value = null;
    ciudad.value = '';
    codigoMunicipio.value = '';
});

watch(tipoDocumentoProveedor, () => {
    if (!requiereDV.value) {
        dv.value = '';
    }
});

watch(retencionRenta, (v) => {if (v !== 'Sí') tarifaRenta.value = null; });
watch(retencionIVA, (v) => {if (v !== 'Sí') tarifaIVA.value = null; });
watch(retencionICA, (v) => {if (v !== 'Sí') tarifaICA.value = null; });

watch(tieneAccionistas5, (v) => {
    if (!esPersonaJuridica.value) {
        accionistasSocios.value = [];
        return;
    }
    if (v !== 'Sí') {
        accionistasSocios.value = [];
    } else if (!Array.isArray(accionistasSocios.value)) {
        accionistasSocios.value = [];
    }
});

watch(razonSocial, (v) => {
    if (esPersonaNatural.value) { 
        beneficiarioFinal.value = String(v || '').trim();
    }
});

// 18. CICLO DE VIDA
onMounted(async () => {
    const tokenFormUrl = route.params.token;
    if (!tokenFormUrl) {
        errorNotify('Enlace inválido');
        router.push('/token-invalido');
        return;
    }

    // 1. Intentar como token de pre-registro
    let esPreRegistro = false;
    try {
        /* // ORIGINAL SHAREPOINT:*/
        const response = await apiClient.get(`api/proveedor/verificar-token/${tokenFormUrl}`); 

        // MODO LOCAL MONGODB:
        /* const response = await apiClient.get(`api/pruebas/proveedores/verificar-token/${tokenFormUrl}`); */
        
        if (response.data.success) {
            modo.value = 'preregistro';
            tokenValido.value = true;
            proveedorStore.setTokenRegistro(tokenFormUrl);
            cargando.value = false;
            return;
        }
    } catch (error) {
        // No redirigir todavía: el token puede ser de actualización
        esPreRegistro = false;
    }

    // 2. Intentar como token de actualización
    try {
        /* // ORIGINAL SHAREPOINT:*/
        // FE-013: la ruta real del backend es /actualizacion/:token.
        const response = await apiClient.get(`api/proveedor/actualizacion/${tokenFormUrl}`); 

        // MODO LOCAL MONGODB:
        /* const response = await apiClient.get(`api/pruebas/proveedores/actualizacion-token/${tokenFormUrl}`); */
        
        if (response.data.success) {
            modo.value = 'actualizacion';
            tokenActualizacion.value = tokenFormUrl;
            precargarDatos(response.data.data);
            tokenValido.value = true;
            exitoNotify('Formulario precargado con tus datos. Modifica lo necesario.');
            cargando.value = false;
            return;
        }
    } catch (error) {
        const status = error.response?.status;
        const data = error.response?.data || {};
        const motivo = data.motivo;

        if (status === 404 && (motivo === 'expirado' || motivo === 'invalido_o_usado')) {
            errorNotify(data.msg || 'El enlace de actualización ha expirado o ya fue utilizado.');
            router.push({ path: '/token-invalido', query: { tipo: 'expirado' } });
            return;
        }

        if (status !== 404) {
            errorNotify(data.msg || 'Error al verificar el enlace');
            router.push('/token-invalido');
            return;
        }
    }

    // 3. Si no es pre-registro ni actualización válida
    errorNotify('El enlace ha expirado, ya fue utilizado o no es válido.');
    router.push('/token-invalido');
});
</script>

<template>

    <div v-if="cargando" class="flex flex-center" style="height: 100vh; background-color: #f5f5f5;">
        <div class="text-center">
            <q-spinner size="60px" color="primary"/>
            <p class="q-mt-md text-grey-7">Cargando formulario, espere un momento...</p>
        </div>
    </div>

    <div v-else class="pantallaProveedor bg-grey-2" :style="{ '--bg-logo' : `url(${logo})` }">
        <!-- <img :src="logo" alt="fondo formulario"> -->
        <div class="titulo ">
            <h1 class="text-h3 text-weight-bold text-center text-secondary q-mb-md q-pt-md">
                {{ modo === 'preregistro' ? 'Formulario de Proveedor' : 'Actualización de Datos' }}
            </h1>
            <div class="bg-grey-2" style="width: 300px; margin: 0 auto;">
                <p class="text-body1 text-center text-dark q-pb-md" style="width: 300px; margin: 0 auto;">
                    <span v-if="modo === 'preregistro'">
                        Complete Los Datos Generales y Cargue La Documentación Requerida.
                    </span>
                    <span v-else>
                        Modifique los campos que necesite actualizar. Puede agregar nuevos documentos
                    </span>
                </p>
            </div>
        </div>

        <section
            style="width: 90%; margin: 0 auto; background-color: white; border: 1px solid #ccc; padding: 20px; border-radius: 10px;">
            <q-stepper
                v-model="paso"
                :vertical="$q.screen.lt.md"
                animated
                keep-alive
                flat
                bordered
                :header-nav="false"
                color="primary"
                class="bg-white">
                <!-- PASO 1: EMPRESA-->
                <q-step :name="1" title="Empresa" icon="business" :done="paso > 1">
                    <q-form ref="refFormEmpresa" @submit.prevent="siguiente">
                        <div class="row q-col-gutter-md q-mb-md">
                            <div class="col-12 col-md-4">
                                <q-select
                                    filled
                                    v-model="paisSeleccionado"
                                    :options="opcionesPaisesFiltradas"
                                    @filter="filtrarPaises"
                                    option-label="label"
                                    label="País *"
                                    use-input
                                    fill-input
                                    hide-selected
                                    input-debounce="0"
                                    clearable
                                    @update:model-value="onPaisChange"
                                    :rules="requerido('el país es obligatorio')"
                                    lazy-rules
                                />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-select filled v-model="tipoContribuyente"
                                :options="tipoContribuyenteOptions" label="Tipo de contribuyente *"
                                emit-value
                                map-options
                                :rules="requerido('Seleccione el tipo de contribuyente')"
                                lazy-rules />
                            </div>

                            <div v-if="esPersonaJuridica" class="col-12 col-md-6">
                                <q-select
                                    filled
                                    v-model="tipoEmpresa"
                                    :options="tiposEmpresaLocal"
                                    label="Tipo de empresa *"
                                    emit-value
                                    map-options
                                    :rules="requeridosSiPJ('Seleccione el tipo de empresa')"
                                    lazy-rules
                                />
                            </div>

                            <!-- <div class="col-12 col-md-6">
                                <q-input
                                    filled
                                    v-model="beneficiarioFinal" @blur="beneficiarioFinal = sanitizarTextoGeneral(beneficiarioFinal)"
                                    label="Nombre del Beneficiario Final *"
                                    placeholder="Ingrese el nombre del beneficiario final o escriba N/A si no aplica"
                                    hint="Si no aplica, escriba N/A"
                                    :rules="requerido('El nombre del beneficiario final es obligatorio')"
                                    lazy-rules
                                />
                            </div> -->

                            <div class="col-12 col-md-6">
                                <q-select filled v-model="tipoDocumentoProveedor" :options="tipoDocumentoProveedorOptions" label="Tipo de identificación *"
                                emit-value map-options
                                :rules="requerido('Seleccione el tipo de identificación')"
                                lazy-rules />
                            </div>

                            <div class="col-12 col-md-4">
                                <q-input filled v-model="nit" @blur="nit = sanitizarNumero(nit)"
                                :label="configIdentificacion.label"
                                :placeholder="configIdentificacion.placeholder"
                                :rules="configIdentificacion.rules" lazy-rules />
                            </div>

                            <div v-if="requiereDV" class="col-12 col-md-2">
                                <q-select filled v-model="dv"
                                :options="dvOpciones" label="DV *"
                                emit-value map-options
                                :rules="requerido('Seleccione el DV')" />
                            </div>

                            <div class="col-12">
                                <q-input filled v-model="razonSocial" @blur="razonSocial = sanitizarTextoGeneral(razonSocial)" label="Razón social *"
                                :rules="requerido('La razón social es obligatoria')" lazy-rules />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-input filled v-model="nombreComercial" @blur="nombreComercial = sanitizarTextoGeneral(nombreComercial)" label="Nombre comercial (opcional)"/>
                            </div>

                            <div class="col-12 col-md-6">
                                <q-input filled v-model="direccionNotificacion" @blur="direccionNotificacion = sanitizarDireccion(direccionNotificacion)" label="Dirección de notificación *"
                                :rules="requerido('La dirección es obligatoria')" lazy-rules />
                            </div>

                            <template  v-if="esColombia">
                                <div class="col-12 col-md-4">
                                    <q-select 
                                        filled 
                                        v-model="departamentoSeleccionado"
                                        :options="opcionesDepartamentosFiltradas"
                                        @filter="filtrarDepartamentos"
                                        option-label="label"
                                        label="Departamento *" 
                                        use-input 
                                        fill-input 
                                        hide-selected 
                                        input-debounce="0"
                                        clearable
                                        @update:model-value="onDepartamentoChange"
                                        :rules="requerido('Seleccione el departamento')" 
                                        lazy-rules 
                                    />
                                </div>

                                <div class="col-12 col-md-4">
                                    <q-select
                                        filled
                                        v-model="municipioSeleccionado"
                                        :options="opcionesMunicipiosFiltradas"
                                        @filter="filtrarMunicipios"
                                        option-label="label"
                                        label="Ciudad / Municipio"
                                        use-input
                                        fill-input
                                        hide-selected
                                        input-debounce="0"
                                        clearable
                                        :disable="!departamentoSeleccionado"
                                        @update:model-value="onMunicipioChange"
                                        :rules="requerido('La ciudad es obligatoria')"
                                        lazy-rules
                                    />
                                </div>
                            </template>

                            <!-- Si es exterior, ciudad libre (sin código) -->
                            <div class="col-12 col-md-4" v-else>
                                <q-input
                                    filled
                                    v-model="ciudad"
                                    label="Ciudad *"
                                    :rules="requerido('La ciudad es obligatoria')"
                                    lazy-rules
                                    @update:model-value="codigoMunicipio = ''"
                                />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-input filled v-model="telefono" @blur="telefono = sanitizarNumero(telefono)" label="Teléfono *"
                                :rules="requerido('El teléfono es obligatorio')" lazy-rules />
                            </div>

                            <div v-if="modo === 'actualizacion'" class="col-12 col-md-6">
                                <q-input filled readonly v-model="correoElectronico" label="Correo electrónico" type="email" />
                            </div>
                        </div>
                    </q-form>
                </q-step>

                <!-- PASO 2: CONTACTOS -->
                <q-step :name="2" title="Contactos" icon="contacts" :done="paso > 2">
                    <q-form ref="refFormContactos" @submit.prevent="siguiente">
                        <!-- REPRESENTANTE LEGAL -->
                        <p class="text-h5 text-secondary q-pt-md q-pb-md">Representante Legal</p>
                        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
                            <q-input style="width: 48%;" filled v-model="nombreRepresentante" @blur="nombreRepresentante = sanitizarTextoGeneral(nombreRepresentante)"
                                label="Nombre del Representante Legal" :rules="requerido('El nombre del representante es obligatorio')" lazy-rules />
        
                            <q-select style="width: 48%;" filled v-model="tipoDocumentoRepresentante"
                                :options="tipoDocumentoOptions" label="Tipo de Documento del Representante Legal" emit-value
                                map-options :rules="requerido('Seleccione el tipo de documento')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="numeroIdentificacion" @blur="numeroIdentificacion = sanitizarTextoGeneral(numeroIdentificacion)"
                                label="Número de Identificación del Representante Legal" :rules="requerido('El número de identificación es obligatorio')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="telefonoRepresentante" @blur="telefonoRepresentante = sanitizarNumero(telefonoRepresentante)"
                                label="Teléfono del Representante Legal" :rules="requerido('El teléfono es obligatorio')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="correoElectronicoRepresentante" @blur="correoElectronicoRepresentante = sanitizarCorreo(correoElectronicoRepresentante)"
                                label="Correo Electrónico del Representante Legal" type="email" :rules="emailRequerido" lazy-rules />
                        </div>
        
                        <!-- REPRESENTANTE COMERCIAL -->
                        <p class="text-h5 text-secondary q-pt-md q-pb-md">Información del Representante Comercial</p>
                        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
                            <q-input style="width: 48%;" filled v-model="nombreRepresentanteComercial" @blur="nombreRepresentanteComercial = sanitizarTextoGeneral(nombreRepresentanteComercial)"
                                label="Nombre del Representante Comercial" :rules="requerido('El nombre del representante comercial es obligatorio')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="cargoRepresentanteComercial" @blur="cargoRepresentanteComercial = sanitizarTextoGeneral(cargoRepresentanteComercial)"
                                label="Cargo del Representante Comercial" :rules="requerido('El cargo es obligatorio')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="telefonoRepresentanteComercial" @blur="telefonoRepresentanteComercial = sanitizarNumero(telefonoRepresentanteComercial)"
                                label="Teléfono del Representante Comercial" :rules="requerido('El teléfono es obligatorio')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="correoElectronicoRepresentanteComercial" @blur="correoElectronicoRepresentanteComercial = sanitizarCorreo(correoElectronicoRepresentanteComercial)"
                                label="Correo Electrónico del Representante Comercial" type="email" :rules="emailRequerido" lazy-rules />
                        </div>
        
                        <!-- RESPONSABLE DE FACTURACION -->
                        <p class="text-h5 text-secondary q-pt-md q-pb-md">Responsable de Facturación</p>
                        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
                            <q-input style="width: 48%;" filled v-model="nombresApellidosResponsable" @blur="nombresApellidosResponsable = sanitizarTextoGeneral(nombresApellidosResponsable)"
                                label="Nombres y Apellidos del Responsable de Facturación" :rules="requerido('Los nombres y apellidos son obligatorios')" lazy-rules />
        
                            <q-input style="width: 48%;" filled v-model="cargoResponsableFacturacion" @blur="cargoResponsableFacturacion = sanitizarTextoGeneral(cargoResponsableFacturacion)"
                                label="Cargo del Responsable de Facturación" :rules="requerido('El cargo es obligatorio')" lazy-rules />
        
                            <q-input style="width: 100%;" filled v-model="correoElectronicoResponsable" @blur="correoElectronicoResponsable = sanitizarCorreo(correoElectronicoResponsable)"
                                label="Correo Electrónico del Responsable de Facturación" type="email" :rules="emailRequerido" lazy-rules />
                        </div>

                        <!-- INFORMACIÓN DE LA PERSONA CONTABLE -->
                        <p class="text-h5 text-secondary q-pt-md q-pb-md">Información de la persona contable</p>
                        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
                            <q-input style="width: 48%;" filled v-model="personaContactoContable" @blur="personaContactoContable = sanitizarTextoGeneral(personaContactoContable)"
                                label="Nombre completo *"
                                :rules="requerido('El nombre de la persona contable es obligatorio')" lazy-rules />

                            <q-input style="width: 48%;" filled v-model="personaContactoContableTelefono" @blur="personaContactoContableTelefono = sanitizarNumero(personaContactoContableTelefono)"
                                label="Número de teléfono *"
                                :rules="requerido('El teléfono de la persona contable es obligatorio')" lazy-rules />

                            <q-input style="width: 100%;" filled v-model="personaContactoContableCorreo" @blur="personaContactoContableCorreo = sanitizarCorreo(personaContactoContableCorreo)"
                                label="Correo electrónico *" type="email"
                                :rules="emailRequerido" lazy-rules />
                        </div>
                    </q-form>
                </q-step>

                <!-- PASO 3: COMERCIAL Y CONTABLE -->
                <q-step :name="3" title="Comercial" icon="store" :done="paso > 3">
                    <q-form ref="refFormComercial" @submit.prevent="siguiente">
                        <div class="row q-col-gutter-md">
                            <div class="col-12 col-md-6">
                                <q-select filled v-model="tipoProveedor"
                                :options="tipoProveedorOptions"
                                label="Actividad Económica *" emit-value map-options
                                :rules="requerido('Seleccione la actividad económica')"
                                lazy-rules @update:model-value="limpiarOtroSiCambia" />
                            </div>

                            <div v-if="tipoProveedor === 'Otro'" class="col-12">
                                <q-input filled v-model="otroTipoProveedor" @blur="otroTipoProveedor = sanitizarTextoGeneral(otroTipoProveedor)" 
                                label="Especifique el tipo de proveedor *"
                                :rules="requerido('Este campo es obligatorio')" lazy-rules />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-input filled v-model="actividadEconomicaCIIU" @blur="actividadEconomicaCIIU = sanitizarTextoGeneral(actividadEconomicaCIIU)"
                                label="Código (CIIU) *"
                                maxlength="4"
                                :rules="reglasCIIU" lazy-rules />
                            </div>

                        </div>
                    </q-form>
                </q-step>

                <!-- PASO 4: INFORMACION TRIBUTARIA -->
                <q-step :name="4" title="Información Tributaria" icon="receipt_long" :done="paso > 4">
                    <q-form ref="refFormTributaria" @submit.prevent="siguiente">
                        <div class="row q-col-gutter-md">
                            <div class="col-12">
                                <q-select
                                    filled
                                    v-model="responsabilidadesTributariasRUT"
                                    :options="opcionesResponsabilidadesRUT"
                                    label="Responsabilidades tributarias del RUT"
                                    multiple
                                    use-chips
                                    use-input
                                    input-debounce="0"
                                    emit-value
                                    map-options
                                    option-value="value"
                                    option-label="label"
                                    @filter="filtrarResponsabilidadesRUT"
                                    clearable
                                    hint="Seleccione una o varias responsabilidades (código o descripción)"
                                />
                            </div>
                            <!-- <div class="col-12 col-md-6">
                                <q-select
                                    filled
                                    v-model="retencionRenta"
                                    :options="opcionesSiNoLocal"
                                    label="¿Aplica retención de renta? *"
                                    emit-value
                                    map-options
                                    :rules="requerido('Seleccione una opción')"
                                    lazy-rules
                                />
                            </div>
                            <div v-if="retencionRenta === 'Sí'" class="col-12 col-md-6">
                                <q-input
                                    filled
                                    v-model="tarifaRenta"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    label="Tarifa retención de renta (%) *"
                                    :rules="reglaTarifaCondicional(retencionRenta, 'retención de renta')"
                                    lazy-rules
                                />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-select
                                    filled
                                    v-model="responsableIVA"
                                    :options="opcionesSiNoLocal"
                                    label="¿Responsable de IVA? *"
                                    emit-value
                                    map-options
                                    :rules="requerido('Seleccione una opción')"
                                    lazy-rules
                                />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-select
                                    filled
                                    v-model="retencionIVA"
                                    :options="opcionesSiNoLocal"
                                    label="¿Aplica retención de IVA? *"
                                    emit-value
                                    map-options
                                    :rules="requerido('Seleccione una opción')"
                                    lazy-rules
                                />
                            </div>
                            <div v-if="retencionIVA === 'Sí'" class="col-12 col-md-6">
                                <q-input
                                    filled
                                    v-model="tarifaIVA"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    label="Tarifa retención de IVA (%) *"
                                    :rules="reglaTarifaCondicional(retencionIVA, 'retención de IVA')"
                                    lazy-rules
                                />
                            </div>

                            <div class="col-12 col-md-6">
                                <q-select
                                    filled
                                    v-model="retencionICA"
                                    :options="opcionesSiNoLocal"
                                    label="¿Aplica retención de ICA? *"
                                    emit-value
                                    map-options
                                    :rules="requerido('Seleccione una opción')"
                                    lazy-rules
                                />
                            </div>
                            <div v-if="retencionICA === 'Sí'" class="col-12 col-md-6">
                                <q-input
                                    filled
                                    v-model="tarifaICA"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    label="Tarifa retención de ICA (%) *"
                                    :rules="reglaTarifaCondicional(retencionICA, 'retención de ICA')"
                                    lazy-rules
                                />
                            </div> -->
                        </div>
                    </q-form>
                </q-step>

                <!-- PASO 5: TESORERIA -->
                <q-step :name="5" title="Tesorería" icon="account_balance_wallet" :done="paso > 5">
                    <q-form ref="refFormTesoreria" @submit.prevent="siguiente">
                        <q-card flat bordered class="bg-grey-1 q-pa-md q-mb-md">
                            <p class="text-subtitle2 text-primary text-weight-bold q-mb-sm">Titular de la cuenta</p>
                            <div class="row q-col-gutter-md text-body2">
                                <div class="col-12 col-md-6">
                                    <strong>Tipo de identificación:</strong>
                                    {{ formatearValor(tipoDocumentoProveedor) }}
                                </div>
                                <div class="col-12 col-md-6">
                                    <strong>Número:</strong>
                                    {{ formatearValor(nit) }}{{ dv ? `-${dv}` : '' }}
                                </div>
                                <div class="col-12 col-md-6">
                                    <strong>Razón social:</strong>
                                    {{ formatearValor(razonSocial) }}
                                </div>
                                <div class="col-12 col-md-6">
                                    <strong>País:</strong>
                                    {{ formatearValor(pais) }}
                                </div>
                                <div class="col-12 col-md-6">
                                    <strong>Ciudad:</strong>
                                    {{ formatearValor(ciudad) }}
                                </div>
                                <div class="col-12">
                                    <strong>Dirección:</strong>
                                    {{ formatearValor(direccionNotificacion) }}
                                </div>
                            </div>
                        </q-card>

                        <div class="row q-col-gutter-md">
                            <div class="col-12 col-md-6">
                                <q-input filled v-model="numeroCuentaBancaria" @blur="numeroCuentaBancaria = sanitizarNumero(numeroCuentaBancaria)"
                                label="Número de cuenta bancaria *"
                                :rules="reglasCuentasBancaria" lazy-rules/>
                            </div>

                            <div v-if="esColombia" class="col-12 col-md-6">
                                <q-select filled v-model="tipoCuentaBancaria"
                                :options="tiposCuentaBancaria" label="Tipo de cuenta *"
                                emit-value map-options
                                :rules="requerido('Seleccione el tipo de cuenta')" lazy-rules/>
                            </div>

                            <div class="col-12 col-md-6">
                                <q-input filled v-model="nombreBanco" @blur="nombreBanco = sanitizarTextoGeneral(nombreBanco)"
                                label="Nombre del banco *"
                                :rules="requerido('El banco es obligatorio')" lazy-rules/>
                            </div>

                            <div v-if="esExterior" class="col-12 col-md-6">
                                <q-input filled v-model="codigoSwift" @blur="codigoSwift = sanitizarTextoGeneral(codigoSwift)" label="Código SWIFT / BIC *"
                                :rules="reglasSwift" lazy-rules/>
                            </div>

                            <div v-if="esExterior" class="col-12 col-md-6">
                                <q-input filled v-model="codigoABA" @blur="codigoABA = sanitizarNumero(codigoABA)" label="Código ABA (opcional)"
                                :rules="reglasABA" lazy-rules/>
                            </div>
                        </div>
                    </q-form>
                </q-step>

                <q-step v-if="esPersonaJuridica" :name="6" title="Accionistas/Socios" icon="groups" :done="paso > 6">
                    <q-form ref="refFormAccionistas" @submit.prevent="siguiente">
                        <div class="row q-col-gutter-md">
                            <div class="col-12 col-md-8">
                                <q-select
                                    filled
                                    v-model="tieneAccionistas5"
                                    :options="opcionesSiNoLocal"
                                    label=" INFORMACION ACCIONISTAS SOCIOS CON PARTICIPACIÓN SUPERIOR O IGUAL AL 5% *"
                                    emit-value
                                    map-options
                                    :rules="requerido('Seleccione una opción')"
                                    lazy-rules
                                />
                            </div>
                        </div>

                        <div v-if="tieneAccionistas5 === 'Sí'" class="q-mt-md">
                            <div class="row items-center justify-between q-mb-sm">
                                <q class="text-subtitle1 text-primary text-weight-bold">
                                    Accionistas / Socios
                                </q>
                                <q-btn
                                    color="primary"
                                    outline
                                    icon="add"
                                    label="Agregar socio"
                                    @click="agregarSocio"
                                />
                            </div>

                            <q-banner rounded dense class="bg-amber-1 text-dark q-mb-md">
                                Cada socio debe tener participación >= 5%. La suma total no puede superar 100%. Si el socio es persona jurídica, registre al menos un beneficiario final.
                            </q-banner>
                            
                            <q-card 
                            v-for="(socio, idx) in accionistasSocios"
                            :key="`socio-${idx}`"
                                flat
                                bordered
                                class="q-mb-md"
                                >
                                <q-card-section class="row items-center justify-between bg-grey-2">
                                    <div class="text-subtitle2 text-weight-bold">Socio {{ idx + 1 }}</div>
                                    <q-btn 
                                    flat
                                    dense
                                    color="negative"
                                    icon="delete"
                                    label="Eliminar"
                                    @click="eliminarSocio(idx)"
                                    />
                                </q-card-section>
                                <q-separator />
                                <q-card-section>
                                    <q-banner rounded dense class="bg-green-1 text-dark q-mb-md">
                                        Certifico que los asociados, accionistas o socios que tienen una participación directa o indirecta superior o igual al Cinco por Ciento (5%) de participación en el capital social de la entidad que represento, son las personas naturales o jurídicas que aparecen en la siguiente relación:
                                    </q-banner>

                                    <div class="row q-col-gutter-md">
                                        <div class="col-12 col-md-6">
                                            <q-input filled v-model="socio.RazonSocialNombre" label="Razón social o nombre *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                        <div class="col-12 col-md-6">
                                            <q-select
                                                filled
                                                v-model="socio.TipoPersonaSocio"
                                                :options="tiposPersonaSocioLocal"
                                                label="Tipo de persona del socio *"
                                                emit-value
                                                map-options
                                                :rules="requerido('Seleccione el tipo de persona')"
                                                lazy-rules
                                                @update:model-value="() => onCambioTipoPersonaSocio(socio)"
                                            />
                                        </div>
                                        <div class="col-12 col-md-6">
                                            <q-input filled v-model="socio.TipoNumeroIdentificacion" label="Tipo y número de identificación *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                        <div class="col-12 col-md-6">
                                            <q-input filled v-model="socio.FechaExpedicion" type="date" label="Fecha de expedición *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                        <div class="col-12 col-md-4">
                                            <q-input filled v-model="socio.Participacion" type="number" step="0.01" min="5" max="100" label="Participación (%) *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                        <div class="col-12 col-md-8">
                                            <q-input filled v-model="socio.Direccion" label="Dirección *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                        <div class="col-12 col-md-6">
                                            <q-input filled v-model="socio.Ciudad" label="Ciudad *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                        </div>
                                    </div>

                                    <div v-if="esSocioPersonaJuridica(socio)" class="q-mt-md">
                                        <div class="row items-center justify-between q-mb-sm">
                                            <p class="text-subtitle2 text-primary text-weight-bold">Beneficiarios finales del socio {{ idx + 1 }}</p>
                                            <q-btn color="secondary" outline dense icon="person_add" label="Agregar beneficiario final" @click="agregarBeneficiarioFinal(socio)" />
                                        </div>

                                        <q-card
                                            v-for="(bf, bIdx) in (socio.BeneficiariosFinales || [])"
                                            :key="`bf-${idx}-${bIdx}`"
                                            flat
                                            bordered
                                            class="q-mb-sm bg-grey-1"
                                        >
                                            <q-card-section class="row items-center justify-between">
                                                <div class="text-caption text-weight-bold">Información sobre Beneficiario(s) final(es)*: {{ bIdx + 1 }}</div>
                                                <q-btn flat dense color="negative" icon="delete" @click="eliminarBeneficiarioFinal(socio, bIdx)" />
                                            </q-card-section>
                                            <q-separator />
                                            <q-card-section>
                                                <div class="row q-col-gutter-md">
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.NombrePersonaNatural" label="Nombre persona natural *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.TipoNumeroIdentificacion" label="Tipo y número de identificación *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.EstructuraTitularidadControl" label="Estructura de titularidad y control *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.Participacion" type="number" step="0.01" min="0" max="100" label="Participación (%) *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.Direccion" label="Dirección *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                    <div class="col-12 col-md-6">
                                                        <q-input filled dense v-model="bf.CiudadPais" label="Ciudad/País *" :rules="requerido('Campo obligatorio')" lazy-rules />
                                                    </div>
                                                </div>

                                            </q-card-section>
                                        </q-card>
                                        <q-banner rounded dense class="bg-green-1 text-dark q-mb-md">
                                            *Se entiende como Beneficiario Final: (1) La persona natural titular, directa o indirectamente, del 5% o más del capital o de los derechos de voto, y/o se beneficie en 5% o más de los activos, rendimientos o utilidades; o (2) La persona natural que, actuando individual o conjuntamente, ejerce control directo y/o indirecto sobre la persona jurídica por cualquier otro medio diferente; 
                                            Cuando no se identifique ningún beneficiario final bajo estos criterios, indicar la persona natural que ostente el cargo de representante legal, salvo que exista una persona natural que ostente una mayor autoridad en relación con las funciones de gestión o dirección.
                                        </q-banner>
                                    </div>
                                </q-card-section>
                            </q-card>
                        </div>

                        <q-banner v-else-if="tieneAccionistas5 === 'No'" rounded class="bg-green-1 text-dark q-mt-md">
                            No es necesario registrar accionistas/socios para esta declaración
                        </q-banner>
                    </q-form>
                </q-step>

                <!-- PASO DOCUMENTOS -->
                <q-step :name="pasoDocumentos" title="Documentos" icon="attach_file" :done="paso > pasoDocumentos">
                    <q-form ref="refFormDocumentos" @submit.prevent="siguiente">
                        <!-- SECCION DE DOCUMENTOS PARA PRE-REGISTRO -->
                        <div v-if="modo === 'preregistro' && tipoContribuyente" class="q-mt-md">
                            <p class="text-h6 text-secondary">Carga de Documentos</p>
        
                            <!-- Lista de documentos obligatorios -->
                            <div class="q-pa-sm bg-blue-1 rounded-borders">
                                <p class="text-weight-bold text-primary q-mb-xs">Documentos requeridos</p>
        
                                <q-banner rounded dense class="bg-amber-1 text-dark q-mb-md" style="border: 1px solid #ffd54f;">
                                    <template v-slot:avatar>
                                        <q-icon name="warning" color="warning" size="md" />
                                    </template>
                                    <span class="text-weight-bold">Nota importante:</span>
                                    No anexe archivos con clave (como extractos bancarios o certificados cifrados). Si su archivo tiene contraseña, por favor descárguelo o imprímalo en un nuevo PDF sin protección antes de adjuntarlo.
                                </q-banner>
                                
                                <div v-for="doc in documentosRequeridos" :key="doc.tipo" class="q-ml-md">
                                    <p class="text-subtitle2 q-mb-xs">{{ doc.tipo }}</p>
        
                                    <!-- 2 CERTIFICADOS COMERCIALES: dos inputs separados -->
                                    <template v-if="esCertificadosComerciales(doc.tipo)">
                                        <!-- Certificado 1 -->
                                        <p class="text-caption text-grey-8 q-mb-xs">Certificado Comercial 1</p>
                                        <q-file
                                            :model-value="doc.archivo?.[0] ?? null"
                                            @update:model-value="(val) => asignarCertificado(val, doc, 0)"
                                            outlined
                                            dense
                                            hide-upload-btn
                                            accept=".pdf,application/pdf"
                                            :label="doc.archivo?.[0] ? doc.archivo[0].name : 'Seleccione el 1er archivo PDF'"
                                            :color="doc.archivo?.[0] ? 'primary' : 'grey-5'"
                                            class="q-mb-sm"
                                        >
                                            <template v-if="doc.archivo?.[0]" #append>
                                                <q-btn flat round dense icon="close" color="grey"
                                                    @click="asignarCertificado(null, doc, 0)" />
                                            </template>
                                        </q-file>
        
                                        <!-- Certificado 2 -->
                                        <p class="text-caption text-grey-8 q-mb-xs">Certificado Comercial 2</p>
                                        <q-file
                                            :model-value="doc.archivo?.[1] ?? null"
                                            @update:model-value="(val) => asignarCertificado(val, doc, 1)"
                                            outlined
                                            dense
                                            hide-upload-btn
                                            accept=".pdf,application/pdf"
                                            :label="doc.archivo?.[1] ? doc.archivo[1].name : 'Seleccione el 2do archivo PDF'"
                                            :color="doc.archivo?.[1] ? 'primary' : 'grey-5'"
                                            class="q-mb-xs"
                                        >
                                            <template v-if="doc.archivo?.[1]" #append>
                                                <q-btn flat round dense icon="close" color="grey"
                                                    @click="asignarCertificado(null, doc, 1)" />
                                            </template>
                                        </q-file>
        
                                        <div class="text-caption text-grey-7 q-mb-lg">
                                            Este documento requiere 2 archivos (uno por cada certificado).
                                        </div>
                                        <span v-if="intentoEnviar && doc.archivo.length < 2" style="color: red; font-size: 12px;">
                                            Debe cargar los 2 certificados comerciales.
                                        </span>
                                    </template>
        
                                    <!-- Resto de documentos: input normal -->
                                    <template v-else>
                                        <q-file
                                            v-model="doc.archivo"
                                            @update:model-value="(val) => validarArchivos(val, doc)"
                                            outlined
                                            dense
                                            hide-upload-btn
                                            accept=".pdf,application/pdf"
                                            :label="doc.archivo && doc.archivo.length > 0 ? formatearTamanoArchivo(doc.archivo) : 'Seleccione 1 archivo PDF'"
                                            :color="doc.archivo && doc.archivo.length > 0 ? 'primary' : 'grey-5'"
                                            >
                                            <template v-if="doc.archivo && doc.archivo.length > 0" #append>
                                                <q-btn flat round dense icon="close" color="grey"
                                                    @click="doc.archivo = []" />
                                            </template>
                                        </q-file>
        
                                        <div class="text-caption text-grey-7 q-mb-lg">
                                            Este documento requiere 1 archivo.
                                        </div>
                                        <span v-if="intentoEnviar && (!doc.archivo || doc.archivo.length === 0)" style="color: red; font-size: 12px;">
                                            Este documento es obligatorio.
                                        </span>
                                    </template>
                                </div>
                            </div>
                        </div>
                        <p v-else-if="modo === 'preregistro' && !tipoContribuyente" class="text-body2 text-grey-6 q-mt-md">
                            Seleccione el tipo de contribuyente para ver los documentos requeridos.
                        </p>
        
                        <!--  SECCION DE DOCUMENTOS PARA ACTUALIZACION -->
                        <div v-if="modo === 'actualizacion' && tipoContribuyente" class="q-mt-md">
                            <p class="text-h6 text-secondary">Actualización de Documentos Obligatorios</p>
        
                            <q-banner rounded dense class="bg-amber-1 text-dark q-mb-md" style="border: 1px solid #ffd54f;">
                                <template v-slot:avatar>
                                    <q-icon name="warning" color="warning" size="md" />
                                </template>
                                <span class="text-weight-bold">Nota importante:</span>
                                No anexe archivos con clave (como extractos bancarios o certificados cifrados). Si su archivo tiene contraseña, por favor descárguelo o imprímalo en un nuevo PDF sin protección antes de adjuntarlo.
                            </q-banner>
                            
                            <div class="q-pa-sm bg-blue-1 rounded-borders">
                                <p class="text-weight-bold text-primary q-mb-xs">Documentos requeridos</p>
                                <div v-for="doc in documentosRequeridos" :key="doc.tipo" class="q-ml-md">
                                    <p class="text-subtitle2 q-mb-xs">{{ doc.tipo }}</p>
                                    <!-- Si ya existe un documento, mostrar información -->
                                    <div v-if="doc.urlExistente && !doc.reemplazar" class="q-mb-sm">
                                        <a :href="doc.urlExistente" target="_blank" rel="noopener noreferrer">{{ doc.nombreExistente }}</a>
                                        <q-btn 
                                            flat 
                                            dense 
                                            icon="refresh"
                                            color="primary"
                                            label="Reemplazar"
                                            @click="doc.reemplazar = true"
                                            class="q-ml-sm"
                                        />
                                    </div>
                                    <!-- Input para subir nuevo archivo (cuando no existe o se quiera reemplazar) -->
                                    <div v-if="!doc.urlExistente || doc.reemplazar">
        
                                        <!-- 2 CERTIFICADOS COMERCIALES: dos inputs separados -->
                                        <template v-if="esCertificadosComerciales(doc.tipo)">
                                            <!-- Certificado 1 -->
                                            <p class="text-caption text-grey-8 q-mb-xs">Certificado Comercial 1</p>
                                            <q-file
                                                :model-value="doc.archivo?.[0] ?? null"
                                                @update:model-value="(val) => asignarCertificado(val, doc, 0)"
                                                outlined
                                                dense
                                                hide-upload-btn
                                                accept=".pdf,application/pdf"
                                                :label="doc.archivo?.[0] ? doc.archivo[0].name : 'Seleccione el 1er archivo PDF'"
                                                :color="doc.archivo?.[0] ? 'primary' : 'grey-5'"
                                                class="q-mb-sm"
                                            >
                                                <template v-if="doc.archivo?.[0]" #append>
                                                    <q-btn flat round dense icon="close" color="grey"
                                                        @click="asignarCertificado(null, doc, 0)" />
                                                </template>
                                            </q-file>
        
                                            <!-- Certificado 2 -->
                                            <p class="text-caption text-grey-8 q-mb-xs">Certificado Comercial 2</p>
                                            <q-file
                                                :model-value="doc.archivo?.[1] ?? null"
                                                @update:model-value="(val) => asignarCertificado(val, doc, 1)"
                                                outlined
                                                dense
                                                hide-upload-btn
                                                accept=".pdf,application/pdf"
                                                :label="doc.archivo?.[1] ? doc.archivo[1].name : 'Seleccione el 2do archivo PDF'"
                                                :color="doc.archivo?.[1] ? 'primary' : 'grey-5'"
                                                class="q-mb-xs"
                                            >
                                                <template v-if="doc.archivo?.[1]" #append>
                                                    <q-btn flat round dense icon="close" color="grey"
                                                        @click="asignarCertificado(null, doc, 1)" />
                                                </template>
                                            </q-file>
        
                                            <div class="text-caption text-grey-7 q-mb-sm">
                                                Este documento requiere 2 archivos (uno por cada certificado).
                                            </div>
                                        </template>
        
                                        <!-- Resto de documentos: input normal -->
                                        <template v-else>
                                            <q-file
                                                v-model="doc.archivo"
                                                @update:model-value="(val) => validarArchivos(val, doc)"
                                                outlined
                                                dense
                                                hide-upload-btn
                                                accept=".pdf,application/pdf"
                                                :label="
                                                    doc.archivo && doc.archivo.length > 0
                                                        ? formatearTamanoArchivo(doc.archivo)
                                                        : 'Seleccione 1 archivo PDF'
                                                "
                                                class="q-mb-xs"
                                            >
                                                <template v-if="doc.archivo && doc.archivo.length > 0" #append>
                                                    <q-btn
                                                        flat
                                                        round
                                                        dense
                                                        icon="close"
                                                        color="grey"
                                                        @click="doc.archivo = []"
                                                    />
                                                </template>
                                            </q-file>
        
                                            <div class="text-caption text-grey-7 q-mb-lg">
                                                Este documento requiere 1 archivo.
                                            </div>
                                        </template>
        
                                        <q-btn v-if="doc.reemplazar"
                                            flat
                                            dense
                                            icon="cancel"
                                            label="Cancelar"
                                            @click="doc.reemplazar = false; doc.archivo = []"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <p v-else-if="modo === 'actualizacion' && !tipoContribuyente" class="text-body2 text-grey-6 q-mt-md">
                            Seleccione el tipo de contribuyente para ver los documentos requeridos.
                        </p>
                    </q-form>
                </q-step>

                <!-- PASO RESUMEN -->
                <q-step :name="pasoResumen" title="Resumen" icon="fact_check">
                    <div v-for="grupo in resumen" :key="grupo.titulo" class="q-mb-lg">
                        <div class="row items-center justify-between">
                            <p class="text-subtitle1 text-primary text-weight-bold q-mb-sm">
                                {{ grupo.titulo }}
                            </p>
                            <q-btn flat dense icon="edit" label="Editar" color="primary"
                            @click="irAPaso(grupo.paso)"/>
                        </div>

                        <q-list bordered separator class="rounded-borders bg-white">
                            <q-item v-for="item in grupo.items" :key="item.label">
                                <q-item-section>
                                    <q-item-label caption>{{ item.label }}</q-item-label>
                                </q-item-section>
                                <q-item-section side class="text-right">
                                    <q-item-label>{{ formatearValor(item.valor) }}</q-item-label>
                                </q-item-section>
                            </q-item>
                        </q-list>
                    </div>

                    <div v-if="modo === 'preregistro'" class="q-mt-md">
                        <!-- AUTORIZACIONES (solo para pre-registro) -->
                        <div style="width: 48%; display: flex; flex-direction: column; gap: 8px;">
    
                            <!-- Autorización de datos personales -->
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <q-checkbox :model-value="autorizaDatosPersonales"
                                    @update:model-value="(val) => manejarClickCheckbox(val, 'datos')"
                                    label="Autorizo el tratamiento de datos personales"
                                    :color="!autorizaDatosPersonales ? 'negative' : 'primary'" />
    
                                <q-btn flat round dense icon="info" color="primary" size="sm" @click="dialogDatos = true" />
                            </div>
                            <span v-if="intentoEnviar && !autorizaDatosPersonales" style="color: red; font-size: 12px;">
                                Debe aceptar la autorización de tratamiento de datos personales.
                            </span>
    
                            <!-- Autorización de conflictos de intereses -->
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <q-checkbox :model-value="autorizaConflictos"
                                    @update:model-value="(val) => manejarClickCheckbox(val, 'conflictos')"
                                    label="Confirmo que he leído y acepto la declaración de conflictos de intereses"
                                    :color="!autorizaConflictos ? 'negative' : 'primary'" />
    
                                <q-btn flat round dense icon="info" color="primary" size="sm"
                                    @click="dialogConflictos = true" />
                            </div>
                            <span v-if="intentoEnviar && !autorizaConflictos" style="color: red; font-size: 12px;">
                                Debe aceptar la autorización de declaración de conflictos e intereses.
                            </span>
                        </div>
                    </div>

                    <q-banner v-else rounded dense class="bg-blue-1 text-dark q-mt-md">
                        Revisa la infromación antes de guardar. Los datos de tesorería se actualizarán en tu ficha.
                    </q-banner>
                </q-step>

                <!-- NAVEGACION -->
                <template v-slot:navigation>
                    <q-stepper-navigation class="flex justify-between">
                        <q-btn v-if="paso > 1" flat color="primary" label="Atrás" icon="arrow_back" @click="anterior" />

                        <q-btn v-if="paso < totalPasos" color="primary" label="Siguiente" icon="arrow_forward" @click="siguiente" />

                        <q-btn v-else color="primary" label="Guardar" :loading="loading" :disable="loading" @click="crearRegistro" />
                    </q-stepper-navigation>
                </template>
            </q-stepper>
        </section>
    </div>

    <!-- Diálogo de autorización de datos personales -->
    <q-dialog v-model="dialogDatos" maximized persistent @show="onDialogDatosOpen" @hide="onDialogDatosClose">
        <q-card style="max-width: 700px; width: 100%; margin: auto;">
            <q-card-section class="bg-primary text-white">
                <div class="text-h6">Autorización de Datos Personales</div>
                <div class="text-subtitle2">PCH SAN BARTOLOME SAS ESP</div>
            </q-card-section>
            <q-card-section class="text-justify" style="max-height: 70vh; overflow-y: auto;">
                <p>
                    Yo, <strong>{{ nombreRepresentante || '___________________' }}</strong>,
                    identificado como aparece al pie de mi firma, y actuando en representación legal de
                    <strong>{{ razonSocial || '___________________' }}</strong>
                    manifiesto expresamente mi consentimiento libre y expreso, para que
                    <strong>PCH SAN BARTOLOME SAS ESP</strong>, sociedad comercial con domicilio en
                    la Calle 70 # 7-30 Edificio Séptima Setenta en la ciudad de Bogotá D.C.,
                    como Responsable de la información, obtenga, use, almacene, y administre
                    la información personal que conozca, con ocasión a la relación comercial
                    vigente, para las siguientes finalidades:
                </p>
                <ol class="q-ml-md q-mt-sm">
                    <li>Creación y/o actualización de clientes y proveedores</li>
                    <li>Reporte de obligaciones tributarias y legales</li>
                    <li>Formalización de contratos</li>
                    <li>Gestión de pagos, cuentas por pagar, información exógena, reporte de impuestos</li>
                    <li>Suministro de servicios</li>
                    <li>Gestión Administrativa, manejo de información financiera, contable, fiscal y legal</li>
                    <li>Comunicaciones físicas y/o electrónicas con los empleados del cliente y del proveedor derivadas
                        de
                        la relación comercial</li>
                </ol>

                <p class="text-weight-bold q-mt-md q-mb-md">TRATAMIENTO DE LOS DATOS, DERECHOS DE TITULAR Y MEDIDAS DE
                    SEGURIDAD</p>
                <ul class="q-ml-md">
                    <li>Conozco que los datos que sobre mi se obtengan, serán administrados por <strong>PCH SAN
                            BARTOLOME
                            SAS ESP</strong>, con un nivel adecuado de protección,
                        asegurando la debida confidencialidad de dicha información y evitando la consulta por parte de
                        terceros no autorizados,
                        salvo que esta sea requerida por una entidad pública o administrativa en ejercicio de sus
                        funciones
                        legales o por orden judicial,
                        casos de urgencia médica o sanitaria o en aquellos casos regulados en el artículo 10 de la ley
                        1581
                        de 2012.</li>
                    <li>Conozco que la información personal que suministro, se encuentra almacenada en la oficina
                        principal
                        y/o sedes de <strong>PCH SAN BARTOLOME SAS ESP</strong>,
                        contando con todos las medidas de seguridad físicas, técnicas y administrativas para evitar su
                        perdida, adulteración, uso fraudulento o no adecuado.
                    </li>
                    <li>Declaro que <strong>PCH SAN BARTOLOME SAS ESP</strong>, ha puesto en mi conocimiento, el derecho
                        que
                        poseo como titular de la información entregada,
                        de recibir en cualquier momento información acerca del tratamiento dado a los datos entregados
                        y/o
                        de solicitar la actualización,
                        rectificación y/o supresión de los datos personales recolectados o la revocatoria de la
                        autorización
                        otorgada, lo cual podré solicitar
                        mediante un correo electrónico enviado a <strong>eticaycumplimiento@pch-sbo.com</strong> o una
                        comunicación dirigida a la dirección:
                        <strong>Calle 70 # 7-30</strong> Edificio Séptima Setenta de la ciudad de Bogotá.
                    </li>
                    <li>Conozco que <strong>PCH SAN BARTOLOME SAS ESP</strong>, cuenta con una politica de Protección de
                        Datos Personales la cual podré solicitar
                        a través del correo electrónico <strong>eticaycumplimiento@pch-sbo.com</strong>
                    </li>
                </ul>

                <p class="q-mt-md">
                    La presente autorización, se firma a los <strong>{{ dia }}</strong> días del mes de <strong>{{ mes
                        }}</strong> del año <strong>{{ año }}</strong>
                </p>
                <p>Nombre del Representante Legal: <strong>{{ nombreRepresentante || '___________________' }}</strong>
                </p>
                <p>Cédula de Ciudadanía: <strong>{{ numeroIdentificacion || '___________________' }}</strong></p>
            </q-card-section>

            <div class="q-mt-lg q-pa-md bg-grey-2 rounded-borders">
                <q-checkbox v-model="firmaAceptadaDatosPersonales"
                    label="Firmo digitalmente este documento al marcar esta casilla" color="primary" />
                <p>
                    Al aceptar, declaro que la información es verídica y doy mi consentimiento el {{ fechaFirmaDatos ||
                        '___________________' }}
                </p>

            </div>

            <q-card-actions align="right">
                <q-btn flat label="Cerrar sin aceptar" color="grey" v-close-popup />

                <q-btn flat label="He leído y acepto" color="primary" :disable="!firmaAceptadaDatosPersonales"
                    @click="aceptarYCerrarDatos" />
            </q-card-actions>

        </q-card>
    </q-dialog>

    <!-- Diálogo de autorización de conflictos de intereses -->
    <q-dialog v-model="dialogConflictos" maximized persistent @show="onDialogConflictosOpen"
        @hide="onDialogConflictosClose">
        <q-card style="max-width: 700px; width: 100%; margin: auto;">
            <q-card-section class="bg-primary text-white">
                <div class="text-h6">Declaración de Conflictos de Intereses</div>
                <div class="text-subtitle2">PCH SAN BARTOLOMÉ SAS ESP</div>
            </q-card-section>
            <q-card-section class="text-justify" style="max-height: 80vh; overflow-y: auto;">
                <p>
                    Yo, <strong>{{ nombreRepresentante || '___________________' }}</strong>,
                    en calidad de representante de <strong>{{ razonSocial || '___________________' }}</strong>,
                    identificado(a) con <strong>{{ tipoDocumentoRepresentante || '___________________' }}</strong> y
                    <strong>{{ numeroIdentificacion || '___________________' }}</strong>,
                    actuando en nombre propio y/o en representación de mi empresa, declaro bajo la gravedad de juramento
                    lo
                    siguiente:
                </p>
                <ol class="q-ml-md">
                    <li class="text-weight-bold q-mt-md">Ausencia de Conflicto de Interés:</li>
                    <p>
                        Confirmo que, hasta la fecha, no existe ningún tipo de relación personal, financiera, laboral o
                        de
                        cualquier otra índole con empleados, representantes o accionistas de <strong>PCH SAN BARTOLOME
                            SAS
                            ESP</strong>,
                        que pueda generar un conflicto de intéres directo o indirecto en la relación comercial que
                        mantenemos.
                    </p>
                    <li class="text-weight-bold q-mt-md">Declaración de Situaciones Potenciales:</li>
                    <p>
                        En caso de que en el futuro surja alguna situación que pueda ser considerada un conflicto de
                        interés,
                        me comprometo a notifcar de manera inmediata y por escrito a <strong>PCH SAN BARTOLOME SAS
                            ESP</strong> para proceder a gestionar la situación según las políticas de la compañía.
                    </p>
                    <li class="text-weight-bold q-mt-md">Compromiso Ético</li>
                    <p>
                        Aseguro que todas las interacciones y transacciones realizadas entre <strong>{{ razonSocial ||
                            '___________________' }}</strong> y <strong>PCH SAN BARTOLOME SAS ESP</strong>
                        estarán alineados con principios éticos, legales y transparentes, buscando en todo momento la
                        equidad y el beneficio mutuo.
                    </p>
                </ol>
                <p class="q-mt-md">
                    La presente autorización, se firma a los <strong>{{ dia }}</strong> días del mes de <strong>{{ mes
                        }}</strong> del año <strong>{{ año }}</strong>
                </p>
                <p>Nombre del Representante Legal: <strong>{{ nombreRepresentante || '___________________' }}</strong>
                </p>
                <p>Cédula de Ciudadanía: <strong>{{ numeroIdentificacion || '___________________' }}</strong></p>
            </q-card-section>

            <div class="q-mt-lg q-pa-md bg-grey-2 rounded-borders">
                <q-checkbox v-model="firmaAceptadaConflictos"
                    label="Firmo digitalmente este documento al marcar esta casilla" color="primary" />
                <p>
                    Al aceptar, declaro que la información es verídica y doy mi consentimiento el {{
                        fechaFirmaConflictos ||
                        '___________________' }}
                </p>

            </div>

            <q-card-actions align="right">
                <q-btn flat label="Cerrar sin aceptar" color="grey" v-close-popup />

                <q-btn flat label="He leído y acepto" color="primary" :disable="!firmaAceptadaConflictos"
                    @click="aceptarYCerrarConflictos" />
            </q-card-actions>

        </q-card>
    </q-dialog>
</template>

<style scoped lang="scss">
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

.pantallaProveedor {
    position: relative;
    min-height: 100vh;
    background-color: #f5f5f5;
}

.pantallaProveedor::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: var(--bg-logo);
    background-repeat: repeat;
    background-size: 155px 120px;
    opacity: 0.25;
    pointer-events: none;
    z-index: 0;
}

// Asegurar que el contenido esté por encima
.pantallaProveedor > * {
    position: relative;
    z-index: 1;
}

// Adaptación a móviles
@media (max-width: 768px) {
    .pantallaProveedor::before {
        background-size: 100px 100px;
    }
}
</style>