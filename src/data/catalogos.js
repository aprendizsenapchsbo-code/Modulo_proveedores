export const departamentosColombia = [
    'Amazonas',
    'Antioquia',
    'Arauca',
    'Atlántico',
    'Bogotá D.C.',
    'Bolívar',
    'Boyacá',
    'Caldas',
    'Caquetá',
    'Casanare',
    'Cauca',
    'Cesar',
    'Chocó',
    'Córdoba',
    'Cundinamarca',
    'Guainía',
    'Guaviare',
    'Huila',
    'La Guajira',
    'Magdalena',
    'Meta',
    'Nariño',
    'Norte de Santander',
    'Putumayo',
    'Quindío',
    'Risaralda',
    'San Andrés y Providencia',
    'Santander',
    'Sucre',
    'Tolima',
    'Valle del Cauca',
    'Vaupés',
    'Vichada'
];

export const tiposDocumentoColombia = [
    { label: 'NIT', value: 'NIT'},
    { label: 'Cédula de Ciudadanía', value: 'Cédula de Ciudadanía'},
    { label: 'Cédula de Extranjería', value: 'Cédula de Extranjería'},
    { label: 'Pasaporte', value: 'Pasaporte'},
    { label: 'Otro', value: 'Otro'}
];

export const tiposDocumentoExterior = [
    { label: 'Tax ID / EIN', value: 'Tax ID' },
    { label: 'RFC', value: 'RFC' },
    { label: 'VAT ID', value: 'VAT ID' },
    { label: 'Pasaporte', value: 'Pasaporte' },
    { label: 'Otro', value: 'Otro' }
];

export const tiposCuentaBancaria = [
    { label: 'Ahorros', value: 'Ahorros' },
    { label: 'Corriente', value: 'Corriente' }
];

export const tiposEmpresa = [ 'Pública', 'Privada', 'Mixta' ];

export const opcionesSiNo = [
    { label: 'Sí', value: 'Sí' },
    { label: 'No', value: 'No' }
];

export const tiposPersonaSocio = [
    { label: 'Persona Natural', value: 'Persona Natural' },
    { label: 'Persona Jurídica', value: 'Persona Jurídica' }
];

const ALIAS_DEPARTAMENTOS = {
    'Bogota': 'Bogotá D.C.',
    'Bogotá': 'Bogotá D.C.',
    'Bogota D.C.': 'Bogotá D.C.',
    'Bogota D.C': 'Bogotá D.C.',
    'Bogotá D.C': 'Bogotá D.C.',
    'Bogotá DC': 'Bogotá D.C.',
    'Bogota DC': 'Bogotá D.C.',
    'San Andres y Providencia': 'San Andrés y Providencia',
    'Norte Santander': 'Norte de Santander',
    'Valle': 'Valle del Cauca'
};

export function normalizarDepartamento(valor) {
    const limpio = String(valor || '').trim().replace(/\s+/g, ' ');
    if (!limpio) return '';

    const exacto = departamentosColombia.find(
        (departamento) => departamento.toLowerCase() === limpio.toLowerCase()
    );
    if (exacto) return exacto;

    return ALIAS_DEPARTAMENTOS[limpio] || limpio;
}