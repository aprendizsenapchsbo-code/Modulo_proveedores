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

function dibujarEncabezado(doc, { titulo, logo, codigo = '', version = '', fechaFormato = '' }) {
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

    // Datos empresa / metadatos del formato (derecha)
    usarTitulo(doc, 10);
    doc.text(EMPRESA.nombre, rightX, topY + 4, { align: 'right' });
    usarTexto(doc, 8.5);
    doc.text(EMPRESA.nit, rightX, topY + 8, { align: 'right' });
    if (codigo) doc.text(`Código: ${codigo}`, rightX, topY + 12, { align: 'right' });
    if (version) doc.text(`Versión: ${version}`, rightX, topY + 16, { align: 'right' });
    if (fechaFormato) doc.text(`Fecha: ${fechaFormato}`, rightX, topY + 20, { align: 'right' });

    const lineY = Math.max(logoBottom, topY + (fechaFormato ? 22 : 14)) + 4;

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

async function crearDocBase({ titulo, codigo = '', version = '', fechaFormato = '' }) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    await registrarFuentesPdf(doc);
    const logo = await cargarLogo();
    const layout = dibujarEncabezado(doc, { titulo, logo, codigo, version, fechaFormato });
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

    const { doc, yInicio, marginX: x, contentWidth: w } = await crearDocBase({
        titulo: 'Autorización de Tratamiento de Datos Personales',
        codigo: 'DES-FO-05',
        version: '1',
        fechaFormato: '28-07-2025'
    });
    let y = yInicio;

    y = agregarParrafo(doc,
        `Yo, ${rep}, identificado como aparece al pie de mi firma, y actuando en representación legal de ${rs} manifiesto expresamente mi consentimiento libre y expreso, para que San Bartolomé, sociedad comercial con domicilio en la Calle 70 # 7-30 Edificio Séptima Setenta en la ciudad de Bogotá D.C., como Responsable de la información, obtenga, use, almacene, y administre la información personal que conozca, con ocasión a la relación comercial vigente, para las siguientes finalidades:`,
        x, y, w,
        { tipo: 'texto', size: 10, gap: 2 }
    );

    const finalidades = [
        'Creación y/o actualización de clientes y proveedores.',
        'Reporte de obligaciones tributarias y legales.',
        'Formalización de contratos.',
        'Gestión de pagos, cuentas por pagar, información exógena, reporte de impuestos.',
        'Suministro de servicios.',
        'Gestión Administrativa, manejo de información financiera, contable, fiscal y legal.',
        'Comunicaciones físicas y/o electrónicas con los empleados del cliente y del proveedor derivadas de la relación comercial.'
    ];
    finalidades.forEach((item) => {
        y = agregarParrafo(doc, item, x + 2, y, w - 2, {
            tipo: 'texto',
            size: 10,
            gap: 1.2
        });
    });

    y += 1;
    // Titulo sección
    y = agregarParrafo(
        doc, 
        'TRATAMIENTO DE LOS DATOS, DERECHOS DEL TITULAR Y MEDIDAS DE SEGURIDAD', 
        x, 
        y, 
        w,
        { tipo: 'titulo', size: 11, gap: 2 }
    );

    const clausulas = [
        'Conozco que los datos que sobre mí se obtengan, serán administrados por San Bartolomé, con un nivel adecuado de protección, asegurando la debida confidencialidad de dicha información y evitando la consulta por parte de terceros no autorizados, salvo que esta sea requerida por una entidad pública o administrativa en ejercicio de sus funciones legales o por orden judicial, casos de urgencia médica o sanitaria o en aquellos casos regulados en el artículo 10 de la Ley 1581 de 2012, según sea modificada de tiempo en tiempo.',
        'Conozco que la información personal que suministro, se encuentra almacenada en la oficina principal y/o sedes de San Bartolomé, contando con todas las medidas de seguridad físicas, técnicas y administrativas para evitar su pérdida, adulteración, uso fraudulento o no adecuado.',
        'Declaro que San Bartolomé, ha puesto en mi conocimiento, el derecho que poseo como titular de la información entregada, de recibir en cualquier momento información acerca del tratamiento dado a los datos entregados y/o de solicitar la actualización, rectificación y/o supresión de los datos personales recolectados o la revocatoria de la autorización otorgada, lo cual podré solicitar mediante un correo electrónico enviado a eticaycumplimiento@pch-sbo.com o una comunicación dirigida a la dirección: Calle 70 # 7 - 30 Edificio Séptima Setenta de la ciudad de Bogotá.',
        'Conozco que San Bartolomé, cuenta con una DES-PL-04 Política de Protección de Datos Personales la cual podré solicitar a través del correo electrónico eticaycumplimiento@pch-sbo.com'
    ];

    clausulas.forEach((item) => {
        y = agregarParrafo(doc, item, x, y, w, {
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
        { tipo: 'texto', size: 10, gap: 2 }
    );

    y += 2;
    agregarBloqueFirma(doc, { x, y, w, nombreRepresentante: rep, numeroIdentificacion: cc, fechaTexto: f.fechaTexto });

    agregarPiePaginas(doc, 'DES-FO-05 Autorización de Tratamiento de Datos Personales');
    doc.save(`Autorizacion_Datos_Personales_${nombreAchivoSeguro(rs)}.pdf`);
}

function asegurarEspacio(doc, y, altoNecesario = 12) {
    if (y + altoNecesario > 272) {
        doc.addPage();
        usarTexto(doc, 10);
        return 20;
    }
    return y;
}

function agregarLineaCampo(doc, etiqueta, valor, x, y, w, opts = {}) {
    const { size = 10, gap = 1.5 } = opts;
    y = asegurarEspacio(doc, y, 10);
    usarTexto(doc, size);
    const texto = `${etiqueta} ${textoSeguro(valor, 220) || ''}`.trimEnd();
    return agregarParrafo(doc, texto, x, y, w, { tipo: 'texto', size, gap });
}

function agregarCheckbox(doc, etiqueta, x, y) {
    y = asegurarEspacio(doc, y, 8);
    usarTexto(doc, 10);
    doc.rect(x, y - 3.2, 3.2, 3.2);
    doc.text(String(etiqueta || ''), x + 5, y);
    return y + 5.5;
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
    const tipoDoc = textoSeguro(tipoDocumentoRepresentante, 80) || '';
    const numDoc = textoSeguro(numeroIdentificacion, 80) || '';
    const docId = textoSeguro(`${tipoDoc} ${numDoc}`.trim(), 120) || '___________________';
    const f = normalizarFechasPartes({ dia, mes, año, fechaTexto });
    const fechaFirma = f.fechaTexto && f.fechaTexto !== '________________'
        ? f.fechaTexto
        : `${f.dia} / ${f.mes} / ${f.año}`;

    const { doc, yInicio, marginX: x, contentWidth: w } = await crearDocBase({
        titulo: 'Declaración Conflicto de Interés',
        codigo: 'TAH-FO-19',
        version: '1',
        fechaFormato: '1/10/2026'
    });
    let y = yInicio;

    // DATOS DEL DECLARANTE
    y = agregarParrafo(doc, 'DATOS DEL DECLARANTE', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    y = agregarLineaCampo(doc, 'Nombre completo:', rep, x, y, w);
    y = agregarLineaCampo(doc, 'Tipo y número de identificación:', docId, x, y, w);
    y = agregarLineaCampo(doc, 'Cargo*', '______________________________________________', x, y, w);
    y = agregarLineaCampo(doc, 'Área / Proceso:', '___________________________________________________', x, y, w);
    y = agregarLineaCampo(doc, 'Jefe inmediato:', '___________________________________________________', x, y, w);
    y = agregarLineaCampo(doc, 'Fecha de vinculación:', '____ / ____ / ______', x, y, w);
    y = agregarParrafo(doc, '* en el caso de empleados nuevos poner el cargo al que ingresa y continuar al numeral 3', x, y, w, { tipo: 'texto', size: 9, gap: 3 });

    // OBJETO DE LA DECLARACIÓN
    y = agregarParrafo(doc, 'OBJETO DE LA DECLARACIÓN', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    y = agregarParrafo(doc,
        'El presente formato tiene como finalidad identificar, al momento de la vinculación a PCH SAN BARTOLOMÉ S.A.S. E.S.P., aquellas situaciones personales, familiares, económicas, laborales, comerciales o de cualquier otra naturaleza que puedan generar un conflicto de interés real, potencial o aparente en el desarrollo de las funciones asignadas.',
        x, y, w, { tipo: 'texto', size: 10, gap: 2 }
    );
    y = agregarParrafo(doc,
        'La información suministrada será utilizada por PCH SAN BARTOLOMÉ S.A.S. E.S.P. para identificar y gestionar oportunamente las situaciones que puedan afectar la imparcialidad, objetividad, independencia o transparencia en el desarrollo de las actividades y en la toma de decisiones',
        x, y, w, { tipo: 'texto', size: 10, gap: 3 }
    );

    // DECLARACIÓN DE CONFLICTO DE INTERÉS
    y = agregarParrafo(doc, 'DECLARACIÓN DE CONFLICTO DE INTERÉS', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    y = agregarParrafo(doc, 'Marque con una X la opción que corresponda:', x, y, w, { tipo: 'texto', size: 10, gap: 2 });

    const seccionesConflicto = [
        {
            titulo: 'Relaciones familiares o personales',
            pregunta: '¿Tiene familiares, pareja, amigos cercanos u otras personas con las que mantenga una relación personal significativa que trabajen en PCH SAN BARTOLOMÉ S.A.S. E.S.P.?',
            campos: [
                'Nombre: ___________________________________________________________',
                'Empresa / relación: ________________________________________________',
                'Tipo de relación: __________________________________________________',
                'Descripción:'
            ]
        },
        {
            titulo: 'Actividades económicas o comerciales',
            pregunta: '¿Tiene participación, intereses económicos, negocios o actividades comerciales que puedan estar relacionadas con las funciones que desempeñará en PCH SAN BARTOLOMÉ S.A.S. E.S.P.?',
            campos: [
                'Empresa / actividad: _______________________________________________',
                'Tipo de participación o relación: ___________________________________',
                'Descripción:'
            ]
        },
        {
            titulo: 'Actividades laborales externas',
            pregunta: '¿Desarrolla actualmente otro trabajo, actividad profesional, comercial o empresarial que pueda interferir con las funciones que desempeñará en PCH SAN BARTOLOMÉ S.A.S. E.S.P.?',
            campos: []
        },
        {
            titulo: 'Relaciones con proveedores, clientes o contratistas',
            pregunta: '¿Tiene algún vínculo familiar, personal, comercial, económico o laboral con proveedores, clientes, contratistas o terceros con los que PCH SAN BARTOLOMÉ S.A.S. E.S.P. tenga o pueda tener relaciones comerciales?',
            campos: []
        },
        {
            titulo: 'Regalos, beneficios o invitaciones',
            pregunta: '¿Existe alguna situación actual que pueda implicar la recepción de regalos, beneficios, invitaciones, favores u otros incentivos relacionados con las funciones que desempeñará en PCH SAN BARTOLOMÉ S.A.S. E.S.P.?',
            campos: []
        },
        {
            titulo: 'Otras situaciones',
            pregunta: '¿Existe alguna otra situación personal, familiar, económica, laboral, comercial o de cualquier otra naturaleza que pueda generar un conflicto de interés con las funciones que desempeñará en PCH SAN BARTOLOMÉ S.A.S. E.S.P.?',
            campos: [],
            cierre: 'En caso afirmativo, describa:'
        }
    ];

    for (const sec of seccionesConflicto) {
        y = asegurarEspacio(doc, y, 18);
        y = agregarParrafo(doc, sec.titulo, x, y, w, { tipo: 'titulo', size: 10, gap: 1.5 });
        y = agregarParrafo(doc, sec.pregunta, x, y, w, { tipo: 'texto', size: 10, gap: 1.5 });
        y = agregarCheckbox(doc, 'Sí', x + 2, y);
        y = agregarCheckbox(doc, 'No', x + 2, y);
        y = agregarParrafo(doc, sec.cierre || 'En caso afirmativo, indique:', x, y, w, { tipo: 'texto', size: 10, gap: 1.5 });
        for (const campo of sec.campos) {
            y = agregarParrafo(doc, campo, x, y, w, { tipo: 'texto', size: 10, gap: 1.2 });
        }
        y += 1.5;
    }

    // DECLARACIÓN SOBRE POSIBLES SITUACIONES FUTURAS
    y = agregarParrafo(doc, 'DECLARACIÓN SOBRE POSIBLES SITUACIONES FUTURAS', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    y = agregarParrafo(doc,
        'Entiendo que al momento de realizar esta declaración puede no existir un conflicto de interés. Sin embargo, me comprometo a informar oportunamente a PCH SAN BARTOLOMÉ S.A.S. E.S.P. cualquier situación que se presente posteriormente y que pueda generar un conflicto de interés real, potencial o aparente.',
        x, y, w, { tipo: 'texto', size: 10, gap: 2 }
    );
    y = agregarParrafo(doc, 'Esto incluye, entre otras, situaciones relacionadas con:', x, y, w, { tipo: 'texto', size: 10, gap: 1.5 });

    const situacionesFuturas = [
        'Nuevas relaciones familiares o personales con proveedores, clientes o contratistas.',
        'Nuevas actividades comerciales o económicas.',
        'Nuevos empleos, negocios o actividades profesionales externas.',
        'Participación en empresas relacionadas con la organización.',
        'Relaciones con terceros sobre los cuales pueda tener capacidad de decisión.',
        'Recepción de regalos, beneficios o invitaciones que puedan afectar mi imparcialidad.',
        'Cualquier otra circunstancia que pueda generar un conflicto de interés.'
    ];
    situacionesFuturas.forEach((item) => {
        y = agregarParrafo(doc, `• ${item}`, x + 2, y, w - 2, { tipo: 'texto', size: 10, gap: 1.2 });
    });
    y += 1.5;

    // DECLARACIÓN DEL COLABORADOR
    y = agregarParrafo(doc, 'DECLARACIÓN DEL COLABORADOR', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    const declaracionColaborador = [
        'Declaro que la información suministrada en este documento es veraz, completa y corresponde a las situaciones que conozco al momento de mi vinculación a PCH SAN BARTOLOMÉ S.A.S. E.S.P.',
        'Así mismo, manifiesto que informaré oportunamente cualquier situación nueva que pueda generar un conflicto de interés durante mi permanencia en la organización.',
        'Me comprometo a actuar con transparencia, objetividad, imparcialidad e independencia en el desarrollo de mis funciones y a informar cualquier circunstancia que pueda afectar o aparentar afectar mi independencia en la toma de decisiones.',
        'Entiendo que la existencia de una situación declarada no implica por sí misma la existencia de una conducta indebida, y que corresponde a PCH SAN BARTOLOMÉ S.A.S. E.S.P. analizar la situación y determinar, cuando sea necesario, las medidas de manejo correspondientes.'
    ];
    declaracionColaborador.forEach((p) => {
        y = agregarParrafo(doc, p, x, y, w, { tipo: 'texto', size: 10, gap: 2 });
    });

    // FIRMA DEL DECLARANTE
    y = agregarParrafo(doc, 'FIRMA DEL DECLARANTE', x, y, w, { tipo: 'titulo', size: 11, gap: 2 });
    y = agregarLineaCampo(doc, 'Nombre completo:', rep, x, y, w);
    y = agregarLineaCampo(doc, 'Documento de identidad:', docId, x, y, w);
    y = agregarLineaCampo(doc, 'Firma:', '____________________________________________________________', x, y, w, { gap: 2 });
    y = agregarLineaCampo(doc, 'Fecha:', fechaFirma, x, y, w, { gap: 2 });

    agregarPiePaginas(doc, 'TAH-FO-19 Declaración Conflicto de Interés');
    doc.save(`Declaracion_Conflicto_Interes_${nombreAchivoSeguro(rs || rep)}.pdf`);
}