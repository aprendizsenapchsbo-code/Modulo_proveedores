export const nivelesCalificacion = [
    {
        clave: 'Excelente',
        puntosBase: 100,
        descripcionCorta: '100 pts'
    },
    {
        clave: 'Bueno',
        puntosBase: 85,
        descripcionCorta: '85 pts'
    },
    {
        clave: 'Regular',
        puntosBase: 65,
        descripcionCorta: '65 pts'
    },
    {
        clave: 'Deficiente',
        puntosBase: 40,
        descripcionCorta: '40 pts'
    },
];

export const criteriosBienes = [
    {
        id: 'B1',
        numero: 1,
        nombre: 'Cumplimiento de especificaciones',
        peso: 0.15,
        pesoTexto: '15%',
        definicion: 'Grado de cumplimiento de las especificaciones requeridas del bien.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Cumple siempre los requisitos acordados y no presentó fallas ni rechazos.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Algunas veces los productos/servicios entregados presentan fallas menores pero son de poco impacto para el S.G.C.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Con frecuencia los productos entregados presentan fallas y esto genera fallas en el servicio ofrecido en el Departamento'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Son muy frecuentes los incuplimientos de los requisitos acordados.'
            }
        ]
    },

    {
        id: 'B2',
        numero: 2,
        nombre: 'Cumplimiento en cantidad',
        peso: 0.15,
        pesoTexto: '15%',
        definicion: 'Grado de cumplimiento de la cantidad solicitada.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Siempre entrega cantidad solicitada.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Algunas veces entrega menos de lo solicitado con justificación válida.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Con frecuencia entrega menos de lo solicitado sin justificación.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Muy a menudo no entrega lo solicitado.'
            }
        ]
    },

    {
        id: 'B3',
        numero: 3,
        nombre: 'Cumplimiento en el tiempo de entrega',
        peso: 0.15,
        pesoTexto: '15%',
        definicion: 'Grado de cumplimiento de los plazos acordados.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'En muchas ocasiones entrega antes del tiempo pactado y nunca presenta retrasos.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Siempre entrega en el tiempo pactado.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'En ocasiones presenta retrasos de pocos días en la entrega de lo solicitado.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Son frecuentes los retrasos y en algunas ocasiones estos son de muchos días.'
            }
        ]
    },

    {
        id: 'B4',
        numero: 4,
        nombre: 'Atención de Quejas y Reclamos',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia a la manera como el proveedor atiende y soluciona las quejas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'No se presentan reclamos'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Antendió los reclamos inmediatamente y respondió la garantía ofrecida.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Se requirió reiterar los reclamos y cumplió parcialmente con las garantías.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Es frecuente que no cumpla los reclamos e incumpla las garantías.'
            }
        ]
    },

    {
        id: 'B5',
        numero: 5,
        nombre: 'Servicio Posventa',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia a la manera como el proveedor atiende requerimientos complementarios del servicio, tales como asesoría técnica, información y actualización entre otros.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Su actitud frente a la información y asesoría es proactiva (Se adelanta a las necesidades).'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Suministra información y asesoría en forma oportuna y atiende las solicitudes de manera inmediata.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Es necesario insistir para que suministre información y asesoría y algunas veces no atiende las solicitudes.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Con frecuencia no suministra información y no atiende solicitudes.'
            }
        ]
    },

    {
        id: 'B6',
        numero: 6,
        nombre: 'Precio',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al nivel de precios comerciales, descuentos y forma de pago con respecto al medio para este tipo de servicio.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Ofrece los precios más bajos del mercado, descuentos superiores al 15% y amplios plazos de pago.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Ofrece precios competitivos para el mercado, descuentos entre el 10% y el 15% y plazos razonables de pago.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Ofrece precios elevados para el mercado, descuentos inferiores al 10% y cortos plazos de pago.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Ofrece precios elevados para el mercado, descuentos inferiores al 5% y pagos contra entrega.'
            }
        ]
    },

    {
        id: 'B7',
        numero: 7,
        nombre: 'Documentos comerciales (Cotizaciones, Facturas)',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al manejo de documentos comerciales, tales como cotizaciones y facturas entre otros.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Los documentos cumplen siempre los requisitos establecidos y no presentan errores.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Ocasionalmente los documentos incumplen los requisitos y presentan algunos errores.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Con frecuencia los documentos incumplen los requisitos y presentan errores.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Casi siempre los documentos presentan la información incompleta, poco legible o con muchos errores.'
            }
        ]
    },

    {
        id: 'B8',
        numero: 8,
        nombre: 'Sistema de Gestión Ambiental',
        peso: 0.05,
        pesoTexto: '5%',
        definicion: 'Gestión ambiental de las empresas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Está certificado con ISO 14001 u otras certificaciones reconocidas.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Tiene un sistema de gestión ambiental implementado pero no está certificado.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion: 
                    'Cumple solamente con los Requisitos Legales.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'Presenta incumplimiento Legal.'
            }
        ]
    },

    {
        id: 'B9',
        numero: 9,
        nombre: 'Seguridad Industrial y Salud Ocupacional',
        peso: 0.05,
        pesoTexto: '5%',
        definicion: 'Gestión de SISO de las empresas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Está certificado con OSHAS 18001 / ISO 45001 u otras certificaciones reconocidas.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Tiene un sistema de gestión de seguridad y salud ocupacional implementado pero no está certificado.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion: 
                    'Cumple solamente con los Requisitos Legales.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'Presenta incumplimiento Legal.'
            }
        ]
    },

    {
        id: 'B10',
        numero: 10,
        nombre: 'Gestión de la calidad',
        peso: 0.05,
        pesoTexto: '5%',
        definicion: 'Gestión de la calidad de las empresas',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Está certificado con ISO 9001 u otras certificaciones reconocidas.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Tiene un sistema de gestión de la calidad implementado pero no está certificado.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Cumple solamente con los Requisitos Legales.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Presenta incumplimiento Legal.'
            }
        ]
    }
];

export const criteriosServicios = [
    {
        id: 'S1',
        numero: 1,
        nombre: 'Cumplimiento de Requisitos',
        peso: 0.15,
        pesoTexto: '15%',
        definicion: 'Grado de cumplimiento de requisitos acordados, contractuales o acordes con las necesidades de los usuarios.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Cumple siempre los requisitos acordados, contractuales o acordes a las necesidades de los usuarios.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'En ocasiones se presentan incumplimientos a los requisitos, pero son de poco impacto en la labor del Departamento.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Son frecuentes los incumplimientos de los requisitos, y además son de mediano impacto en la labor del Departamento.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Se incumplen siempre los requisitos del servicio y se afecta el desarrollo de las actividades propias del Departamento.'
            }
        ]
    },

    {
        id: 'S2',
        numero: 2,
        nombre: 'Oportunidad',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Grado de cumplimiento de los plazos acordados.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Las entregas de los servicios se realizan sin retrasos.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Entregas con muy pocos o esporádicos retrasos.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion: 
                    'Entregas con frecuentes retrasos.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'Entregas con excesivos retrasos.'
            }
        ]
    },

    {
        id: 'S3',
        numero: 3,
        nombre: 'Informes',
        peso: 0.10,
        pesoTexto: '10%',
        definicion:'Hace referencia a la información que Usted como cliente espera recibir acerca del servicio.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Se recibe información clara y oportuna acerca de los servicios y sus trámites o cualquier cambio de los mismos.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'La información que se recibe acerca de los servicios, sus trámites o modificaciones, no es tan clara y oportuna.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Se recibe poca información de los servicios. Los cambios en los trámites se notifican pocas veces.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'Nunca se recibe información sobre los servicios y los cambios en los trámites.'
            }
        ]
    },

    {
        id: 'S4',
        numero: 4,
        nombre: 'Atención de Quejas y Reclamos',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia a la manera como el proveedor atiende y soluciona las quejas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'No se presentan reclamos.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion: 
                    'Atendió los reclamos inmediatamente y respondió la garantía ofrecida.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Se requirió reiterar los reclamos y cumplió parcialmente con las garantías.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'Es frecuente que no cumpla los reclamos e incumpla las garantías.'
            }
        ]
    },

    {
        id: 'S5',
        numero: 5,
        nombre: 'Servicio Posventa',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia a la manera como el proveedor atiende requerimientos complementarios del servicio, tales como asesoría técnica, información y actualización entre otros.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Su actitud frente a la información y asesoría es proactiva (Se adelanta a las necesidades).'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Suministra información y asesoría en forma oportuna y atiende las solicitudes de manera inmediata.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Es necesario insistir para que suministre información y asesoría y algunas veces no atiende las solicitudes.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Con frecuencia no suministra información y no atiende solicitudes.'
            }
        ]
    },

    {
        id: 'S6',
        numero: 6,
        nombre: 'Precio',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al nivel de precios comerciales, descuentos y forma de pago con respecto al medio para este tipo de servicio.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Ofrece los precios más bajos del mercado, descuentos superiores al 15% y amplios plazos de pago.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Ofrece precios competitivos para el mercado, descuentos entre el 10% y el 15% y plazos razonables de pago.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Ofrece precios elevados para el mercado, descuentos inferiores al 10% y cortos plazos de pago.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Ofrece precios elevados para el mercado, descuentos inferiores al 5% y pagos contra entrega.'
            }
        ]
    },

    {
        id: 'S7',
        numero: 7,
        nombre: 'Documentos comerciales (Cotizaciones, Facturas)',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al manejo de documentos comerciales, tales como cotizaciones y facturas entre otros.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion:
                    'Los documentos cumplen siempre los requisitos establecidos y no presentan errores.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Ocasionalmente los documentos incumplen los requisitos y presentan algunos errores.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Con frecuencia los documentos incumplen los requisitos y presentan errores.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Casi siempre los documentos presentan la información incompleta, poco legible o con muchos errores.'
            }
        ]
    },

    {
        id: 'S8',
        numero: 8,
        nombre: 'Cumplimiento requisitos SST solicitados por PCH-SBO',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al cumplimiento de requisitos de SST expuestos en el manual de Contratistas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Cumplió de forma proactiva con todos los requisitos del SST.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion: 
                    'Cumplimiento de los requisitos SST con muy pocos o esporádicos retrasos.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion: 
                    'Cumplimiento de los requisitos SST con frecuentes retrasos.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion: 
                    'No cumplimiento de los requisitos SST solicitados por la empresa.'
            }
        ]
    },

    {
        id: 'S9',
        numero: 9,
        nombre: 'Desviaciones SST identificadas en la ejecución',
        peso: 0.10,
        pesoTexto: '10%',
        definicion: 'Hace referencia al hallazgo de desviaciones de seguridad en campo.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Prestó los servicios cumpliendo todos los requisitos de SST vigentes.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Ocasionalmente presentó incumplimiento en algún requisito del SST durante la prestación del servicio.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Con frecuencia presentó desviaciones en la ejecución pero no se detuvo el desarrollo del servicio.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Con frecuencia no prestó el servicio cumpliendo los requisitos SST lo que obligó a detener el desarrollo del mismo.'
            }
        ]
    },

    {
        id: 'S10',
        numero: 10,
        nombre: 'Sistemas de Gestión',
        peso: 0.05,
        pesoTexto: '5%',
        definicion: 'Gestión de la calidad, SST o Ambiental de las empresas.',
        niveles: [
            {
                clave: 'Excelente',
                puntosBase: 100,
                descripcion: 
                    'Está certificado con ISO 9001, OSHAS 18001 / ISO 45001 o ISO 14001 u otras certificaciones reconocidas.'
            },
            {
                clave: 'Bueno',
                puntosBase: 85,
                descripcion:
                    'Tiene un sistema de gestión de la calidad, SST o Ambiental implementado pero no está certificado.'
            },
            {
                clave: 'Regular',
                puntosBase: 65,
                descripcion:
                    'Cumple solamente con los Requisitos Legales.'
            },
            {
                clave: 'Deficiente',
                puntosBase: 40,
                descripcion:
                    'Presenta incumplimiento Legal.'
            }
        ]
    }
];

export const criteriosPorTipo = {
    BIENES: criteriosBienes,
    SERVICIOS: criteriosServicios
};

export const escalaCalificacionTotal = [
    {
        min: 95,
        max: 100,
        etiqueta: 'EXCELENTE',
        color: 'positive',
        descripcion: '95 a 100%'
    },
    {
        min: 85,
        max: 94.9,
        etiqueta: 'BUENO',
        color: 'info',
        descripcion: '85 a 94.9%'
    },
    {
        min: 56,
        max: 84.9,
        etiqueta: 'REGULAR',
        color: 'warning',
        descripcion: '56 a 84.9%'
    },
    {
        min: 0,
        max: 55.9,
        etiqueta: 'DEFICIENTE',
        color: 'negative',
        descripcion: '<= 55.9%'
    }
];

export const historialEvaluacionesMock = [
    {
        id: 'prov-001',
        razonSocial: 'Proveedor Ejemplo S.A.S.',
        nit: '900123456-7',
        tipoProveedorSugerido: 'SERVICIOS',
        evaluacionesPorAnio: {
            '2024': {
                anio: '2024',
                puntajeTotal: 88,
                etiqueta: 'BUENO',
                variacionVsAnterior: null,
                estado: 'cerrada'
            },
            '2025': {
                anio: '2025',
                puntajeTotal: 91.5,
                etiqueta: 'BUENO',
                variacionVsAnterior: '+3.5%',
                estado: 'cerrada'
            },
            '2026': {
                anio: '2026',
                puntajeTotal: 0,
                etiqueta: 'SIN EVALUAR',
                variacionVsAnterior: null,
                estado: 'en_curso'
            }
        }
    },

    {
        id: 'prov-002',
        razonSocial: 'Suministros del Norte Ltda.',
        nit: '800987654-3',
        tipoProveedorSugerido: 'BIENES',
        evaluacionesPorAnio: {
            '2024': {
                anio: '2024',
                puntajeTotal: 76.2,
                etiqueta: 'REGULAR',
                variacionVsAnterior: null,
                estado: 'cerrada'
            },
            '2025': {
                anio: '2025',
                puntajeTotal: 82.0,
                etiqueta: 'REGULAR',
                variacionVsAnterior: '+5.8%',
                estado: 'cerrada'
            },
            '2026': {
                anio: '2026',
                puntajeTotal: 0,
                etiqueta: 'SIN EVALUAR',
                variacionVsAnterior: null,
                estado: 'en_curso'
            }
        }
    }
];

export function obtenerEtiquetaPorPuntaje(puntaje) {
    const valor = Number(puntaje) || 0;
    const encontrado = escalaCalificacionTotal.find(
        (rango) => valor >= rango.min && valor <= rango.max
    );
    return encontrado || escalaCalificacionTotal[escalaCalificacionTotal.length - 1];
}

export function calcularAporteCriterio(puntosBase, peso) {
    const base = Number(puntosBase) || 0;
    const p = Number(peso) || 0;
    return base * p; // ejemplo: 85 * 0.15 = 12.75
}

export function calcularPuntajeTotal(respuestasPorCriterioId, tipo) {
    const lista = criteriosPorTipo[tipo] || [];
    let suma = 0;
    let calificados = 0;

    lista.forEach((criterio) => {
        const puntosBase = respuestasPorCriterioId?.[criterio.id];
        if (puntosBase === null || puntosBase === undefined || puntosBase === '') return;
        suma += calcularAporteCriterio(Number(puntosBase), criterio.peso);
        calificados += 1;
    });

    // Redondeo suave a 2 decimales para visualización estable
    const puntaje = Math.round(suma * 100) / 100;

    return {
        puntaje,
        calificados,
        totalCriterios: lista.length
    };
}