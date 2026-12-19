import { jsPDF } from 'jspdf';
import { registrarFuentesPdf, usarTexto, usarTitulo } from './pdfFonts.js';
import logoPch from '../assets/img/Logo_login.png';

const EMPRESA = {
    nombre: 'PCH SAN BARTOLOME SAS ESP',
    nit: 'NIT: 900.461.106-4'
};

function textoSeguro(valor, max = 3000) {
    return String(valor ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max);
}

function nombreAchivoSeguro(valor) {
    const limpo = textoSeguro(valor, 60)
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return limpo || 'documento';
}

function agregarParrafo(doc, texto, x, y, maxWidth, opts = {}) {
    const { tipo= 'texto', size = 10, gap = 1.5, lineHeight = 5.5 } = opts; // tipo: 'titulo' / 'texto'

    if (tipo === 'titulo') usarTitulo(doc, size);
    else usarTexto(doc, size);

    const lineas = doc.splitTextToSize(textoSeguro(texto ?? ''), maxWidth);

    for (const linea of lineas) {
        if (y > 275) {
            doc.addPage();
            // Reapiclar fuente al cambiar de página
            if (tipo === 'titulo') usarTitulo(doc, size);
            else usarTexto(doc, size);
            y = 20;
        }
        doc.text(linea, x, y);
        y += lineHeight;
    }
    return y + gap;
}

async function cargarLogo() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;
    return new Promise((resolve) => {
        try {
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || img.width;
                    canvas.height = img.naturalHeight || img.height;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return resolve(null);
                    ctx.drawImage(img, 0, 0);
                    resolve({
                        dataUrl: canvas.toDataURL('image/png'),
                        width: canvas.width,
                        height: canvas.height
                    });
                } catch {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = logoPch;
        } catch {
            resolve(null);
        }
    });
}

function dibujarEncabezado(doc, { titulo, logo }) {
    const marginX = 15;
    const topY = 10;
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - marginX * 2;
    const rightX = marginX + contentWidth;

    let logoBottom = topY;
    if (logo?.dataUrl && logo.width > 0 && logo.height > 0) {
        const maxH = 16;
        const ratio = logo.width / logo.height;
        const logoW = maxH * ratio;
        try {
            doc.addImage(logo.dataUrl, 'PNG', marginX, topY, logoW, maxH, undefined, 'FAST');
            logoBottom = topY + maxH;
        } catch {
            logoBottom = topY;
        }
    }

    // Datos empresa (derecha)
    usarTitulo(doc, 10);
    doc.text(EMPRESA.nombre, rightX, topY + 5, { align: 'right' });
    usarTexto(doc, 9);
    doc.text(EMPRESA.nit, rightX, topY + 10, { align: 'right' });

    const lineY = Math.max(logoBottom, topY + 14) + 4;

    // Línea divisoria
    doc.setDrawColor(180);
    doc.setLineWidth(0.3);
    doc.line(marginX, lineY, rightX, lineY);

    // Título del documento (centrado)
    usarTitulo(doc, 13);
    doc.text(String(titulo ?? ''), pageWidth / 2, lineY + 8, { align: 'center' });

    return { yInicio: lineY + 16, marginX, contentWidth };
}

function agregarPiePaginas(doc, nombreDocumento) {
    const total = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= total; i++) {
        doc.setPage(i);
        doc.setDrawColor(200);
        doc.setLineWidth(0.2);
        doc.line(15, pageHeight - 12, pageWidth - 15, pageHeight - 12);
        usarTexto(doc, 8);
        doc.setTextColor(120);
        doc.text(String(nombreDocumento ?? ''), 15, pageHeight - 8);
        doc.text(`Página ${i} de ${total}`, pageWidth - 15, pageHeight - 8, { align: 'right' });
        doc.setTextColor(0);
    }
}

async function crearDocBase(titulo) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    await registrarFuentesPdf(doc);
    const logo = await cargarLogo();
    const layout = dibujarEncabezado(doc, { titulo, logo });
    usarTexto(doc, 10);
    return { doc, ...layout };
}

function normalizarFechasPartes({ dia, mes, año, fechaTexto }) {
    return {
        dia: textoSeguro(dia, 10) || '___',
        mes: textoSeguro(mes, 20) || '_________________',
        año: textoSeguro(año, 10) || '______',
        fechaTexto: textoSeguro(fechaTexto, 60) || '________________'
    };
}

function agregarBloqueFirma(doc, { x, y, w, nombreRepresentante, numeroIdentificacion, fechaTexto }) {
    const boxH = 38;
    if (y + boxH > 275) {
        doc.addPage();
        usarTexto(doc, 10);
        y = 20;
    }

    doc.setDrawColor(170);
    doc.setLineWidth(0.3);
    doc.rect(x, y, w, boxH);

    usarTitulo(doc, 9);
    doc.text('FIRMA DEL REPRESENTANTE LEGAL', x + 3, y + 6);

    usarTexto(doc, 9);
    const lineY = y + 18;
    doc.line(x + 3, lineY, x + (w / 2) - 4, lineY);
    doc.line(x + (w / 2) + 2, lineY, x + w - 3, lineY);
    doc.text('Firma', x + 3, lineY + 4);
    doc.text('Nombre completo', x + (w / 2) + 2, lineY + 4);

    const lineY2 = y + 31;
    doc.line(x + 3, lineY2, x + (w / 2) - 4, lineY2);
    doc.line(x + (w / 2) + 2, lineY2, x + w - 3, lineY2);
    doc.text('Documento de identidad', x + 3, lineY2 + 4);
    doc.text('Fecha', x + (w / 2) + 2, lineY2 + 4);

    // Valores de apoyo (lectura) debajo de etiquetas
    usarTexto(doc, 8);
    doc.setTextColor(90);
    doc.text(textoSeguro(nombreRepresentante, 60) || '', x + (w / 2) + 2, lineY - 1);
    doc.text(textoSeguro(numeroIdentificacion, 40) || '', x + 3, lineY2 - 1);
    doc.text(textoSeguro(fechaTexto, 40) || '', x + (w / 2) + 2, lineY2 - 1);
    doc.setTextColor(0);

    return y + boxH + 4;
}

export async function generarPdfAutorizacionDatos({ 
        razonSocial, 
        nombreRepresentante, 
        numeroIdentificacion, 
        dia,
        mes,
        año,
        fechaTexto 
    }) {
    const rs = textoSeguro(razonSocial, 160) || '___________________';
    const rep = textoSeguro(nombreRepresentante, 160) || '___________________';
    const cc = textoSeguro(numeroIdentificacion, 80) || '___________________';
    const f = normalizarFechasPartes({ dia, mes, año, fechaTexto });

    const { doc, yInicio, marginX: x, contentWidth: w } = await crearDocBase('Autorización de Datos Personales');
    let y = yInicio;

    y = agregarParrafo(doc,
        `Yo, ${rep}, identificado como aparece al pie de mi firma, y actuando en representación legal de ${rs},  manifiesto expresamente mi consentimiento libre y expreso, para que PCH SAN BARTOLOMÉ SAS ESP, sociedad comercial con domicilio en la Calle 70 # 7-30 Edificio Séptima Setenta en la ciudad de Bogotá D.C., como Responsable de la información, obtenga, use, almacene y administre la información personal que conozca, con ocasión a la relación comercial vigente, para las siguientes finalidades:`,
        x, y, w,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    const finalidades = [
        'Creación y/o actualización de clientes y proveedores.',
        'Reporte de obligaciones tributarias y legales.',
        'Formalización de contratos.',
        'Gestión de pagos, cuentas por pagar, información exógena, reporte de impuestos.',
        'Suministro de servicios.',
        'Gestión administrativa, manejo de información financiera, contable, fiscal y legal.',
        'Comunicaciones físicas y/o electrónicas con los empleados del cliente y del proveedor derivadas de la relación comercial.'
    ];
    finalidades.forEach((item, i) => {
        y = agregarParrafo(doc, `${i + 1}. ${item}`, x + 2, y, w - 2, {
            tipo: 'texto',
            size: 10,
            gap: 1.2
        });
    });

    y += 1;
    // Titulo sección
    y = agregarParrafo(
        doc, 
        'TRATAMIENTO DE LOS DATOS, DERECHOS DE TITULAR Y MEDIDAS DE SEGURIDAD', 
        x, 
        y, 
        w,
        { tipo: 'titulo', size: 11, gap: 2 }
    );

    const bullets = [
        'Conozco que los datos que sobre mi se obtengan, serán administrados por PCH SAN BARTOLOME SAS ESP, con un nivel adecuado de protección, asegurando la debida confidencialidad de dicha información y evitando la consulta por parte de terceros no autorizados, salvo que esta sea requerida por una entidad pública o administrativa en ejercicio de sus funciones legales o por orden judicial, casos de urgencia médica o sanitaria o en aquellos casos regulados en el artículo 10 de la ley 1581 de 2012.',
        'Conozco que la información personal que suministro, se encuentra almacenada en la oficina principal y/o sedes de PCH SAN BARTOLOME SAS ESP, contando con todos las medidas de seguridad físicas, técnicas y administrativas para evitar su perdida, adulteración, uso fraudulento o no adecuado.',
        'Declaro que PCH SAN BARTOLOME SAS ESP, ha puesto en mi conocimiento, el derecho que poseo como titular de la información entregada, de recibir en cualquier momento información acerca del tratamiento dado a los datos entregados y/o de solicitar la actualización, rectificación y/o supresión de los datos personales recolectados o la revocatoria de la autorización otorgada, lo cual podré solicitar mediante un correo electrónico enviado a eticaycumplimiento@pch-sbo.com o una comunicación dirigida a la dirección: Calle 70 # 7-30 Edificio Séptima Setenta de la ciudad de Bogotá.',
        'Conozco que PCH SAN BARTOLOME SAS ESP, cuenta con una politica de Protección de Datos Personales la cual podré solicitar a través del correo electrónico eticaycumplimiento@pch-sbo.com'
    ];

    bullets.forEach((item) => {
        y = agregarParrafo(doc, `• ${item}`, x + 2, y, w - 2, {
            tipo: 'texto',
            size: 10,
            gap: 2
        });
    });

    y += 1;

    // Cierre
    y = agregarParrafo(
        doc,
        `La presente autorización, se firma a los ${f.dia} días del mes de ${f.mes} del año ${f.año}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 1.5 }
    );
    y = agregarParrafo(doc,
        `Nombre del Representante Legal: ${rep}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 1.5 }
    );
    y = agregarParrafo(doc,
        `Cédula de Ciudadanía: ${cc}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 1.5 }
    );
    y = agregarParrafo(doc,
        `Al aceptar, declaro que la información es verídica y doy mi consentimiento el ${f.fechaTexto}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 1.5 }
    );

    y += 4;
    agregarBloqueFirma(doc, { x, y, w, nombreRepresentante: rep, numeroIdentificacion: cc, fechaTexto: f.fechaTexto });

    agregarPiePaginas(doc, 'Autorización de Datos Personales');
    doc.save(`Autorizacion_Datos_Personales_${nombreAchivoSeguro(rs)}.pdf`);
}

export async function generarPdfConflictoIntereses({
    razonSocial,
    nombreRepresentante,
    tipoDocumentoRepresentante,
    numeroIdentificacion,
    dia,
    mes,
    año,
    fechaTexto
}) {
    const rs = textoSeguro(razonSocial, 160) || '___________________';
    const rep = textoSeguro(nombreRepresentante, 160) || '___________________';
    const tipoDoc = textoSeguro(tipoDocumentoRepresentante, 80) || '___________________';
    const numDoc = textoSeguro(numeroIdentificacion, 80) || '___________________';
    const f = normalizarFechasPartes({ dia, mes, año, fechaTexto });

    const { doc, yInicio, marginX: x, contentWidth: w } = await crearDocBase('Declaración de Conflictos de Intereses');
    let y = yInicio;

    // Introducción
    y = agregarParrafo(doc,
        `Yo, ${rep}, en calidad de representante de ${rs}, identificado(a) con ${tipoDoc} y ${numDoc}, actuando en nombre propio y/o en representación de mi empresa, declaro bajo la gravedad de juramento lo siguiente:`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    // 1
    y = agregarParrafo(doc, '1. Ausencia de Conflicto de Interés:', x, y, w, { 
        tipo: 'titulo',
        size: 10,
        gap: 1
    });
    y = agregarParrafo(doc,
        'Confirmo que, hasta la fecha, no existe ningún tipo de relación personal, financiera, laboral o de cualquier otra índole con empleados, representantes o accionistas de PCH SAN BARTOLOME SAS ESP, que pueda generar un conflicto de intéres directo o indirecto en la relación comercial que mantenemos.',
        x + 2,
        y,
        w - 2,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    // 2
    y = agregarParrafo(doc, '2. Declaración de Situaciones Pontenciales:', x, y, w, {
        tipo: 'titulo',
        size: 10,
        gap: 1
    });
    y = agregarParrafo(doc,
        'En caso de que en el futuro surja alguna situación que pueda ser considerada un conflicto de interés, me comprometo a notifcar de manera inmediata y por escrito a PCH SAN BARTOLOME SAS ESP para proceder a gestionar la situación según las políticas de la compañía.',
        x + 2,
        y,
        w - 2,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    // 3
    y = agregarParrafo(doc, '3. Compromiso Ético', x, y, w, {
        tipo: 'titulo',
        size: 10,
        gap: 1
    });
    y = agregarParrafo(doc,
        `Aseguro que todas las interacciones y transacciones realizadas entre ${rs} y PCH SAN BARTOLOME SAS ESP estarán alineados con principios éticos, legales y transparentes, buscando en todo momento la equidad y el beneficio mutuo.`,
        x + 2,
        y,
        w - 2,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    y += 1;

    // Cierre
    y = agregarParrafo(doc,
        `La presente autorización se firma a los ${f.dia} días del mes de ${f.mes} del año ${f.año}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 1.5 }
    );
    y = agregarParrafo(doc, `Nombre del Representante Legal: ${rep}`, x, y, w, {
        tipo: 'texto',
        size: 10,
        gap: 1.5
    });
    y = agregarParrafo(doc, `Cédula de Ciudadanía: ${numDoc}`, x, y, w, {
        tipo: 'texto',
        size: 10,
        gap: 1.5
    });
    
    y = agregarParrafo(doc,
        `Al aceptar, declaro que la información es verídica y doy mi consentimiento el ${f.fechaTexto}`,
        x,
        y,
        w,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    y += 4;
    agregarBloqueFirma(doc, { x, y, w, nombreRepresentante: rep, numeroIdentificacion: numDoc, fechaTexto: f.fechaTexto });

    agregarPiePaginas(doc, 'Declaración de Conflictos de Intereses');
    doc.save(`Declaración_Conflicto_Intereses_${nombreAchivoSeguro(rs)}.pdf`);
}