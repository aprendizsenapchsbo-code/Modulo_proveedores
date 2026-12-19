// =====================================================
// FUENTES PDF (IDENTIDAD SAN BARTOLOMÉ)
// -----------------------------------------------------
// TEMPORAL: se usan fuentes estándar de jsPDF.
// PARA ACTIVAR BREE:
// 1) Agrega los archivos:
//    - src/assets/fonts/Bree-Bold.ttf
//    - src/assets/fonts/Bree-Light.ttf
// 2) Descomenta los 2 imports de abajo.
// 3) Cambia USE_BREE_FONTS a true.
// 4) Descomenta las propiedades url en PDF_FONTS.
// =====================================================

// import breeBoldUrl from '../assets/fonts/Bree-Bold.ttf?url';
// import breeLightUrl from '../assets/fonts/Bree-Light.ttf?url';

const USE_BREE_FONTS = false;

export const PDF_FONTS = {
    bold: {
        name: USE_BREE_FONTS ? 'Bree' : 'helvetica',
        style: 'bold',
        vfsName: 'Bree-Bold.ttf',
        // url: breeBoldUrl
        url: null
    },
    light: {
        name: USE_BREE_FONTS ? 'Bree' : 'helvetica',
        style: 'normal', // Bree Light se registra como estilo normal
        vfsName: 'Bree-Light.ttf',
        // url: breeLightUrl
        url: null
    }
};

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

async function cargarFuente(doc, fuente) {
    if (!fuente.url) {
        throw new Error(`Falta la URL de la fuente ${fuente.vfsName}. Verifica assets/fonts/.`);
    }

    const response = await fetch(fuente.url);
    if (!response.ok) {
        throw new Error(`No se pudo cargar la fuente ${fuente.vfsName}`);
    }

    const buffer = await response.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);

    doc.addFileToVFS(fuente.vfsName, base64);
    doc.addFont(fuente.vfsName, fuente.name, fuente.style);
}

export async function registrarFuentesPdf(doc) {
    // Fallback temporal: Helvetica / Helvetica-Bold (estándar jsPDF)
    if (!USE_BREE_FONTS) return;

    // Bree embebida (UTF-8: tildes, ñ/Ñ, ¿¡, símbolos) cuando se active
    await cargarFuente(doc, PDF_FONTS.light);
    await cargarFuente(doc, PDF_FONTS.bold);
}

export function usarTitulo(doc, size = 14) {
    doc.setFont(PDF_FONTS.bold.name, PDF_FONTS.bold.style);
    doc.setFontSize(size);
}

export function usarTexto(doc, size = 10) {
    doc.setFont(PDF_FONTS.light.name, PDF_FONTS.light.style);
    doc.setFontSize(size);
}