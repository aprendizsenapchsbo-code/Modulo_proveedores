import departamentosDane from './departamentos_dane.json';
import municipiosDane from './municipios_dane.json';
import paisesDian from './paises_dian.json';

const normalizarTexto = (valor) => String(valor ?? '').trim();
const clave = (valor) => normalizarTexto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

// Para guardar en SharePoint: solo primera letra mayúscula, resto minúscula.
export function formatearNombreGuardar(valor) {
    const texto = normalizarTexto(valor).toLocaleLowerCase('es-CO');
    if (!texto) return '';
    return texto.charAt(0).toLocaleUpperCase('es-CO') + texto.slice(1);
}

export const paises = [...paisesDian]
    .map((p) => {
        const nombreDane = normalizarTexto(p.nombre_pais);
        return {
            codigo: normalizarTexto(p.codigo_pais),
            nombre: nombreDane,
            nombreMostrar: nombreDane.toLocaleUpperCase('es-CO'),
            nombreGuardar: formatearNombreGuardar(nombreDane),
        };
    })
    .filter((p) => p.codigo && p.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

export const departamentos = [...departamentosDane]
    .map((d) => {
        const nombreDane = normalizarTexto(d.nombre_departamento);
        return {
            codigo: normalizarTexto(d.codigo_departamento),
            nombre: nombreDane,
            nombreMostrar: nombreDane.toLocaleUpperCase('es-CO'),
            nombreGuardar: formatearNombreGuardar(nombreDane),
        };
    })
    .filter((d) => d.codigo && d.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

export const municipios = [...municipiosDane]
    .map((m) => {
        const nombreDane = normalizarTexto(m.nombre_municipio);
        return {
            codigoDepartamento: normalizarTexto(m.codigo_departamento),
            nombreDepartamento: normalizarTexto(m.nombre_departamento),
            codigoMunicipio: normalizarTexto(m.codigo_municipio),
            nombreMunicipio: nombreDane,
            nombreMostrar: nombreDane.toLocaleUpperCase('es-CO'),
            nombreGuardar: formatearNombreGuardar(nombreDane),
        };
    })
    .filter((m) => m.codigoDepartamento && m.codigoMunicipio && m.nombreMunicipio);

export function municipiosPorDepartamento(codigoDepartamento) {
    const codigo = normalizarTexto(codigoDepartamento);
    return municipios
        .filter((m) => m.codigoDepartamento === codigo)
        .sort((a, b) => a.nombreMunicipio.localeCompare(b.nombreMunicipio, 'es'));
}

const ALIAS_DEPTO = {
    'BOGOTA DC': 'BOGOTA',
    'BOGOTA D C': 'BOGOTA',
    'BOGOTA': 'BOGOTA',
    'DISTRITO CAPITAL': 'BOGOTA',
    'SAN ANDRES Y PROVIDENCIA': 'SAN ANDRES',
    'ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA': 'SAN ANDRES',
    'NORTE DE SANTANDER': 'N DE SANTANDER',
    'NORTE SANTANDER': 'N DE SANTANDER',
};

function claveDepto(valor) {
    const k = clave(valor);
    return ALIAS_DEPTO[k] || k;
}

export function buscarDepartamentosPorNombre(nombre) {
    const n = claveDepto(nombre);
    return departamentos.find((d) => claveDepto(d.nombre) === n) || null;
}

export function buscarMunicipios(nombre_municipio, codigoDepartamento) {
    const n = clave(nombre_municipio);
    const codigo = normalizarTexto(codigoDepartamento);
    return municipios.find((m) =>
        clave(m.nombreMunicipio) === n && (!codigo || m.codigoDepartamento === codigo)
    ) || null;
}

export function buscarPaisPorNombre(nombre) {
    const n = clave(nombre);
    return paises.find((p) => clave(p.nombre) === n) || null;
}

// Para usuarios del sistema mostramos el código. El proveedor no lo verá
export function etiquetaConCodigo(nombre, codigo) {
    const n = normalizarTexto(nombre);
    const c = normalizarTexto(codigo);

    if (!n) return '';
    return c ? `${n} (${c})` : n;
}