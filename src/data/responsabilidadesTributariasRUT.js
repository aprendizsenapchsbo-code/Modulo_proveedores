export const RESPONSABILIDADES_TRIBUTARIAS_RUT = [
    { value: '01', label: '01 - Aporte especial para la administración de justicia' },
    { value: '02', label: '02 - Gravamen a los movimientos financieros' },
    { value: '03', label: '03 - Impuesto al patrimonio' },
    { value: '04', label: '04 - Impuesto sobre la renta y complementario, régimen tributario especial' },
    { value: '05', label: '05 - Impuesto sobre la renta y complementario, régimen ordinario' },
    { value: '06', label: '06 - Ingresos y patrimonio' },
    { value: '07', label: '07 - Retención en la fuente a título de renta' },
    { value: '08', label: '08 - Retención timbre nacional' },
    { value: '09', label: '09 - Retención en la fuente en el impuesto sobre las ventas' },
    { value: '10', label: '10 - Obligado aduanero' },
    { value: '13', label: '13 - Gran contribuyente (O-13)' },
    { value: '14', label: '14 - Informante de exógena' },
    { value: '15', label: '15 - Autorretenedor (O-15)' },
    { value: '16', label: '16 - Obligación de facturar por ingresos de bienes y/o servicios excluidos' },
    { value: '17', label: '17 - Profesionales de compra y venta de divisas' },
    { value: '18', label: '18 - Precios de transferencia' },
    { value: '19', label: '19 - Productor y/o exportador de bienes exentos' },
    { value: '20', label: '20 - Obtención NIT' },
    { value: '21', label: '21 - Declarar el ingreso o salida del país de divisas o moneda legal colombiana' },
    { value: '22', label: '22 - Obligado a cumplir deberes formales a nombre de terceros' },
    { value: '23', label: '23 - Agente de retención en el impuesto sobre las ventas (O-23)' },
    { value: '26', label: '26 - Declaración informativa individual de precios de transferencia' },
    { value: '32', label: '32 - Impuesto nacional a la gasolina y al ACPM' },
    { value: '33', label: '33 - Impuesto nacional al consumo' },
    { value: '36', label: '36 - Establecimiento permanente' },
    { value: '39', label: '39 - Proveedor de servicios tecnológicos PST' },
    { value: '41', label: '41 - Declaración anual de activos en el exterior' },
    { value: '42', label: '42 - Obligado a llevar contabilidad' },
    { value: '45', label: '45 - Autorretenedor de rendimientos financieros' },
    { value: '46', label: '46 - IVA prestadores de servicios desde el exterior' },
    { value: '47', label: '47 - Régimen simple de tributación - SIMPLE (O-47)' },
    { value: '48', label: '48 - Impuesto sobre las ventas - IVA' },
    { value: '49', label: '49 - No responsable de IVA' },
    { value: '50', label: '50 - No responsable de consumo restaurantes y bares' },
    { value: '51', label: '51 - Agente de retención impoconsumo de bienes inmuebles' },
    { value: '52', label: '52 - Facturador electrónico' },
    { value: '53', label: '53 - Persona jurídica no responsable de IVA' },
    { value: '54', label: '54 - Intercambio automático de información CRS' },
    { value: '55', label: '55 - Informante de beneficiarios finales' },
    { value: '56', label: '56 - Impuesto al carbono' },
    { value: '58', label: '58 - Intercambio automático de información FATCA' },
    { value: '59', label: '59 - Autorretención especial renta' },
    { value: '60', label: '60 - Autorretención por intereses y rendimientos financieros (Superfinanciera)' },
    { value: '61', label: '61 - Autorretención por comisiones (Superfinanciera)' },
    { value: '62', label: '62 - Impuesto nacional sobre productos plásticos' },
    { value: '63', label: '63 - Impuesto a las bebidas ultraprocesadas' },
    { value: '64', label: '64 - Impuesto a los productos comestibles ultraprocesados' },
    { value: '65', label: '65 - Renta presencia económica significativa en Colombia - PES' },
    { value: '66', label: '66 - Intercambio automático de información DPI' },
];

export const CODIGOS_RESPONSABILIDADES_RUT = new Set(RESPONSABILIDADES_TRIBUTARIAS_RUT.map(o => o.value));

export function parsearResponsabilidadesRUT(valor) {
    if (Array.isArray(valor)) return valor.map(v => String(v).trim()).filter(Boolean);
    if (typeof valor !== 'string') return [];
    return valor.split(',').map(v => v.trim()).filter(Boolean);
}

export function serializarResponsabilidadesRUT(valor) {
    const arr = parsearResponsabilidadesRUT(valor);

    // quitar duplicados y mantener solo válidos
    const unicos = [...new Set(arr)].filter(c => CODIGOS_RESPONSABILIDADES_RUT.has(c));
    return unicos.join(', ');
}

export function descripcionResponsabilidadesRUT(codigo) {
    return RESPONSABILIDADES_TRIBUTARIAS_RUT.find(o => o.value === codigo)?.label || codigo;
}
