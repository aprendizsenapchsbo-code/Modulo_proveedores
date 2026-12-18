<script setup>
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import logo from '../assets/img/Logo_login.png';
import {
    historialEvaluacionesMock,
    obtenerEtiquetaPorPuntaje,
    criteriosPorTipo,
    calcularAporteCriterio,
    calcularPuntajeTotal,
    escalaCalificacionTotal,
    nivelesCalificacion
} from '../data/criteriosEvaluacion.js';

const $q = useQuasar();
const router = useRouter();

// Estado Base (se usa en el paso 3 y 4)
const anioEvaluar = ref('2026');
const fechaEvaluacion = ref(new Date().toISOString().slice(0, 10)); // YYYY-MM-DD
const cargoEvaluador = ref('');
const nombreEvaluador = ref('');
const tipoEvaluacion = ref('BIENES'); //'BIENES' | 'SERVICIOS'

// Respuestas por tipo: { [criterioId]: puntosBase } ej: { B1: 85, B2: 100 }
const respuestasBienes = ref({});
const respuestasServicios = ref({});

const respuestas = computed(() => 
    tipoEvaluacion.value === 'BIENES' ? respuestasBienes.value : respuestasServicios.value
);

const observaciones = ref('');
const compromisos = ref({
    actividad: '',
    responsable: '',
    fechaCompromiso: ''
});

// copia reactiva del mock: al guardar, la tarjeta del año se actualiza en pantalla
const historialProveedor = ref(
    JSON.parse(JSON.stringify(historialEvaluacionesMock))
);

// Paso 2: Selector de proveedor
const proveedorSeleccionadoId = ref(historialEvaluacionesMock[0]?.id || null);

const proveedorOpciones = computed(() => 
    historialProveedor.value.map((p) => ({
        label: `${p.razonSocial} - NIT ${p.nit} (${p.tipoProveedorSugerido || 'N/D'})`,
        value: p.id,
        raw: p
    }))
);

const proveedorActual = computed(() =>
    historialProveedor.value.find((p) => p.id === proveedorSeleccionadoId.value) || null
);

watch(proveedorActual, (nuevo) => {
    if (!nuevo) return;
    tipoEvaluacion.value = nuevo.tipoProveedorSugerido || 'BIENES';
    respuestasBienes.value = {};
    respuestasServicios.value = {};
    observaciones.value = '';
    compromisos.value = { actividad: '', responsable: '', fechaCompromiso: '' };
}, { immediate: true });

// Paso 2: Métricas históricas por años
const aniosHistorico = ['2024', '2025', '2026'];

function datosAnio(anio) {
    const data = proveedorActual.value?.evaluacionesPorAnio?.[anio];
    if (!data) {
        return {
            anio,
            puntajeTotal: 0,
            etiqueta: 'SIN DATO',
            variacionVsAnterior: null,
            estado: anio === '2026' ? 'en_curso' : 'cerrada'
        };
    }
    return data;
}

const tarjetasHistoricas = computed(() =>
    aniosHistorico.map((anio) => {
        const info = datosAnio(anio);
        const etiquetaCalc = info.puntajeTotal > 0
            ? obtenerEtiquetaPorPuntaje(info.puntajeTotal).etiqueta
            : info.etiqueta;
        
        return {
            ...info,
            etiquetaMostrar: etiquetaCalc,
            esEnCurso: info.estado === 'en_curso'
        };
    })
);

function colorEtiqueta(etiqueta) {
    if (etiqueta === 'EXCELENTE') return 'positive';
    if (etiqueta === 'BUENO') return 'info';
    if (etiqueta === 'REGULAR') return 'warning';
    if (etiqueta === 'DEFICIENTE') return 'negative';
    return 'grey';
}

function verDetalleAnio(tarjeta) {
    $q.notify({
        type: 'info',
        message: `Detalle ${tarjeta.anio} - ${proveedorActual.value?.razonSocial || ''} (mock: se implementará en pasos siguientes).`,
        position: 'top'
    });
}

function compararAnio(tarjeta) {
    $q.notify({
        type: 'info',
        message: `Comparar ${tarjeta.anio} (mock: se implementará en pasos siguientes).`,
        position: 'top'
    });
}

// Matriz de criterios
const criteriosActuales = computed(() => criteriosPorTipo[tipoEvaluacion.value] || []);

function seleccionarNivel(criterio, nivel) {
    respuestas.value[criterio.id] = nivel.puntosBase;
}

function nivelSeleccionado(criterio) {
    return respuestas.value[criterio.id] ?? null;
}

function aporteTexto(criterio) {
    const puntos = respuestas.value[criterio.id];
    if (puntos === undefined || puntos === null) return '-';
    const aporte = calcularAporteCriterio(puntos, criterio.peso);

    // Redondeamos a dos decimales y quitamos ceros sobrantes
    return `${Number(aporte.toFixed(2))}%`;
}

function colorNivel(clave) {
    if (clave === 'Excelente') return 'positive';
    if (clave === 'Bueno') return 'info';
    if (clave === 'Regular') return 'warning';
    return 'negative'
}

function claseNivel(nivel) {
    return `nivel-${nivel.clave.toLowerCase()}`
}

// Resumen , compromisos, guardar y exportar
const resumenEvaluacion = computed(() => 
    calcularPuntajeTotal(respuestas.value, tipoEvaluacion.value)
);

const puntajeTotal = computed(() => resumenEvaluacion.value.puntaje);

const puntajeMostrar = computed(() => Number(puntajeTotal.value.toFixed(2)));

const etiquetaActual = computed(() => {
    if (resumenEvaluacion.value.calificados === 0) {
        return { etiqueta: 'SIN CALIFICAR', color: 'grey', descripcion: '-' };
    }
    return obtenerEtiquetaPorPuntaje(puntajeTotal.value);
});

const progresoCriterios = computed(() => {
    const { calificados, totalCriterios } = resumenEvaluacion.value;
    if (!totalCriterios) return 0;
    return Math.round((calificados / totalCriterios) * 100);
});

const hayDeficiente = computed(() => 
    criteriosActuales.value.some(
        (criterio) => respuestas.value[criterio.id] === 40
    )
);

const mostrarCompromisos = computed(() => {
    if (resumenEvaluacion.value.calificados === 0) return false;
    return puntajeTotal.value < 85 || hayDeficiente.value;
});

function esRangoActivo(rango) {
    if (resumenEvaluacion.value.calificados === 0) return false;
    const valor = puntajeTotal.value;
    return valor >= rango.min && valor <= rango.max;
}

function nivelDeCriterio(criterio) {
    const puntos = respuestas.value[criterio.id];
    return criterio.niveles.find((n) => n.puntosBase === puntos) || null;
}

function formatearVariacion(actual, anterior) {
    const diferencia = Number(actual) - Number(anterior);
    const signo = diferencia > 0 ? '+' : '';
    return `${signo}${Number(diferencia.toFixed(1))}%`;
}

function formatearFechaVisible(valor) {
    if (!valor) return '-';
    const [anio, mes, dia] = String(valor).split('-');
    if (!anio || !mes || !dia) return String(valor);
    return `${dia}/${mes}/${anio}`;
}

function guardarEvaluacion() {
    if (!proveedorActual.value) return;

    const resumen = resumenEvaluacion.value;

    if (resumen.calificados === 0) {
        $q.notify({
            type: 'warning',
            message: 'Califica al menos un criterio antes de guardar la evaluación.',
            position: 'top'
        });
        return;
    }

    const anio = String(anioEvaluar.value);
    const anioAnterior = String(Number(anio) - 1);
    const evaluaciones = proveedorActual.value.evaluacionesPorAnio;
    const anterior = evaluaciones[anioAnterior];

    const nueva = {
        anio,
        puntajeTotal: Number(resumen.puntaje.toFixed(2)),
        etiqueta: obtenerEtiquetaPorPuntaje(resumen.puntaje).etiqueta,
        variacionVsAnterior:
            anterior && anterior.puntajeTotal > 0
                ? formatearVariacion(resumen.puntaje, anterior.puntajeTotal)
                : null,
        estado: resumen.calificados === resumen.totalCriterios ? 'cerrada' : 'en_curso',
        guardada: true,
        observaciones: observaciones.value,
        compromisos: mostrarCompromisos.value ? { ...compromisos.value } : null
    };

    evaluaciones[anio] = nueva;

    $q.notify({
        type: 'positive',
        message: `Evaluación ${anio} guardada para ${proveedorActual.value.razonSocial}.`,
        position: 'top'
    });
}

function escaparHtml(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function vistaPreviaFormato() {
    if (!proveedorActual.value) return;

    const ventana = window.open('', '_blank');
    if (!ventana) {
        $q.notify({
            type: 'warning',
            message: 'El navegador bloqueó la ventana emergente. Permite las ventanas emergentes para exportar.',
            position: 'top'
        });
        return;
    }

    const resumen = resumenEvaluacion.value;
    const etiqueta = etiquetaActual.value;

    const filas = criteriosActuales.value.map((criterio) => {
        const nivel = nivelDeCriterio(criterio);
        const base = nivel ? nivel.puntosBase : null;
        const aporte = nivel
            ? Number(calcularAporteCriterio(base, criterio.peso).toFixed(2))
            : null;
        return `
            <tr>
                <td class="center">${criterio.numero}</td>
                <td>
                    <strong>${escaparHtml(criterio.nombre)}</strong><br />
                    <span class="muted">${escaparHtml(criterio.definicion)}</span>
                </td>
                <td class="center">${escaparHtml(criterio.pesoTexto)}</td>
                <td class="center">${nivel ? escaparHtml(nivel.clave) : 'Sin calificar'}</td>
                <td class="center">${nivel ? base : '-'}</td>
                <td class="center">${nivel ? `${aporte}%` : '-'}</td>
            </tr>`;
    }).join('');

    const rangos = escalaCalificacionTotal.map((rango) => `
    <tr>
        <td>${escaparHtml(rango.descripcion)}</td>
        <td><strong>${escaparHtml(rango.etiqueta)}</strong></td>
    </tr>`).join('');

    const compromisosHtml = mostrarCompromisos.value
        ? `
            <h2>Plan de acción / Compromisos</h2>
            <table class="datos">
                <tr><th>Actividad de mejora</th><td>${escaparHtml(compromisos.value.actividad || '-')}</td></tr>
                <tr><th>Responsable</th><td>${escaparHtml(compromisos.value.responsable || '-')}</td></tr>
                <tr><th>Fecha compromiso</th><td>${escaparHtml(formatearFechaVisible(compromisos.value.fechaCompromiso))}</td></tr>
            </table>`
        : '';

    const html = `<!DOCTYPE html>
        <html lang="es">
        <head>
        <meta charset="UTF-8" />
        <title>ADM-FO-06 - Evaluación ${escaparHtml(proveedorActual.value.razonSocial)}</title>
        <style>
            * { box-sizing: border-box; }
            body { font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; margin: 24px; font-size: 12px; }
            .cabecera { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #3454d1; padding-bottom: 12px; margin-bottom: 16px; }
            .empresa { font-size: 16px; font-weight: bold; color: #3454d1; }
            .formato { text-align: right; font-size: 11px; }
            .formato strong { font-size: 14px; }
            h1 { font-size: 15px; text-align: center; margin: 12px 0 16px; text-transform: uppercase; letter-spacing: .5px; }
            h2 { font-size: 13px; margin: 18px 0 8px; color: #3454d1; border-bottom: 1px solid #ccc; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #999; padding: 6px 8px; vertical-align: top; }
            thead th { background: #eef2ff; font-size: 11px; text-align: center; }
            .datos th { width: 28%; background: #f6f7fb; text-align: left; }
            .muted { color: #666; font-size: 10px; }
            .center { text-align: center; }
            .total { background: #f6f7fb; font-size: 13px; }
            .firmas { display: flex; gap: 40px; margin-top: 48px; }
            .firmas div { flex: 1; border-top: 1px solid #333; padding-top: 6px; text-align: center; font-size: 11px; }
            .pie { margin-top: 24px; font-size: 10px; color: #666; text-align: center; }
            @media print { body { margin: 12mm; } }
        </style>
        </head>
        <body>
            <div class="cabecera">
                <div>
                    <div class="empresa">PCH SAN BARTOLOMÉ SAS ESP</div>
                    <div class="muted">Sistema de Gestión de Proveedores</div>
                </div>
                <div class="formato">
                    <strong>FORMATO ADM-FO-06</strong><br />
                    Formato Anual de Evaluación de Proveedores
                </div>
            </div>

            <h1>Evaluación Anual de Proveedores</h1>

            <h2>Datos generales</h2>
            <table class="datos">
                <tr><th>Proveedor</th><td>${escaparHtml(proveedorActual.value.razonSocial)}</td></tr>
                <tr><th>NIT</th><td>${escaparHtml(proveedorActual.value.nit)}</td></tr>
                <tr><th>Tipo de evaluación</th><td>${escaparHtml(tipoEvaluacion.value)}</td></tr>
                <tr><th>Año evaluado</th><td>${escaparHtml(anioEvaluar.value)}</td></tr>
                <tr><th>Fecha de evaluación</th><td>${escaparHtml(formatearFechaVisible(fechaEvaluacion.value))}</td></tr>
                <tr><th>Evaluador</th><td>${escaparHtml(nombreEvaluador.value || '-')}</td></tr>
                <tr><th>Cargo del evaluador</th><td>${escaparHtml(cargoEvaluador.value || '-')}</td></tr>
            </table>

            <h2>Matriz de calificación</h2>
            <table>
                <thead>
                    <tr>
                        <th style="width: 4%;">#</th>
                        <th>Criterio</th>
                        <th style="width: 8%;">Peso</th>
                        <th style="width: 14%;">Calificación</th>
                        <th style="width: 8%;">Puntos</th>
                        <th style="width: 10%;">Aporte</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
                <tfoot>
                    <tr class="total">
                        <td colspan="5" class="center"><strong>CALIFICACIÓN TOTAL</strong></td>
                        <td class="center"><strong>${puntajeMostrar.value}% - ${escaparHtml(etiqueta.etiqueta)}</strong></td>
                    </tr>
                </tfoot>
            </table>

            <h2>Observaciones</h2>
            <table>
                <tr><td>${escaparHtml(observaciones.value || 'Sin observaciones.')}</td></tr>
            </table>

            ${compromisosHtml}

            <h2>Escala de calificación</h2>
            <table>
                <thead>
                    <tr><th>Rango</th><th>Calificación</th></tr>
                </thead>
                <tbody>${rangos}</tbody>
            </table>

            <div class="firmas">
                <div>Firma del evaluador</div>
                <div>Firma del proveedor</div>
            </div>

            <div class="pie">
                Documento generado el ${escaparHtml(new Date().toLocaleString('es-CO'))} · ADM-FO-06
            </div>
        </body>
        </html>`;
    
    ventana.document.open();
    ventana.document.write(html);
    ventana.document.close();
    ventana.focus();
    setTimeout(() => ventana.print(), 400);
}

function volver() {
    router.push('/dashboard');
}
</script>

<template>
    <div class="evaluacion-page q-pa-md bg-grey-2">
        <!-- CABECERA DE PÁGINA -->
        <div class="row items-center justify-between q-mb-md">
            <div class="row items-center q-gutter-sm">
                <img :src="logo" alt="logo" style="height: 42px; width: auto;"/>
                <div>
                    <div class="text-h5 text-primary text-weight-bold">Evaluación de Proveedores</div>
                    <div class="text-caption text-grey-7">
                        Formato ADM-FO-06 - Evaluación anual de proveedores
                    </div>
                </div>
            </div>
            
            <q-btn
            color="primary"
            icon="arrow_back"
            label="Volver al dashboard"
            @click="volver"
            />
        </div>
    

        <!-- Paso 2: Selector de proveedor -->
        <q-card flat bordered class="q-mb-md">
            <q-card-section>
                <div class="row q-col-gutter-md items-end">
                    <div class="col-12 col-md">
                        <q-select
                            v-model="proveedorSeleccionadoId"
                            :options="proveedorOpciones"
                            emit-value
                            map-options
                            outlined
                            dense
                            label="Seleccionar proveedor"
                            option-label="label"
                            option-value="value"
                            use-input
                            fill-input
                            input-debounce="200"
                            clearable
                        >
                            <template #prepend>
                                <q-icon name="business"/>
                            </template>
                        </q-select>
                    </div>

                    <div class="col-12 col-md-5" v-if="proveedorActual">
                        <q-banner dense rounded class="bg-blue-1 text-blue-10">
                            <template #avatar>
                                <q-icon name="badge" color="primary" />
                            </template>
                            <div class="text-weight-medium">{{ proveedorActual.razonSocial }}</div>
                            <div class="text-caption">
                                NIT: {{ proveedorActual.nit }} · Tipo sugerido: {{ proveedorActual.tipoProveedorSugerido || 'N/D' }}
                            </div>
                        </q-banner>
                    </div>
                </div>
            </q-card-section>
        </q-card>

        <!-- Paso 2: Métricas históricas por años -->
        <div class="row q-col-gutter-md q-mb-md">
            <div
                v-for="tarjeta in tarjetasHistoricas"
                :key="tarjeta.anio"
                class="col-12 col-md-4"
            >
                <q-card flat bordered class="kpi-card" :class="{ 'kpi-card--actual': tarjeta.esEnCurso }">
                    <q-card-section>
                        <div class="row items-center justify-between q-mb-sm">
                            <div class="text-subtitle1 text-weight-bold">
                                {{ tarjeta.anio }}
                                <q-badge
                                    v-if="tarjeta.esEnCurso"
                                    color="primary"
                                    class="q-ml-sm"
                                    label="En curso"
                                />
                                <q-badge
                                    v-if="tarjeta.guardada"
                                    color="positive"
                                    class="q-ml-sm"
                                    label="Guardada"
                                />
                            </div>
                            <q-icon
                                :name="tarjeta.esEnCurso ? 'edit_note' : (tarjeta.guardada ? 'task_alt' : 'history')"
                                :color="tarjeta.esEnCurso ? 'primary' : 'grey-6'"
                            />
                        </div>

                        <div class="row items-baseline q-gutter-sm q-mb-xs">
                            <div class="text-h4 text-weight-bold" :class="`text-${colorEtiqueta(tarjeta.etiquetaMostrar)}`">
                                {{ tarjeta.puntajeTotal > 0 ? `${tarjeta.puntajeTotal}%` : '-' }}
                            </div>
                            <q-chip
                                dense
                                square
                                :color="colorEtiqueta(tarjeta.etiquetaMostrar)"
                                text-color="white"
                                :label="tarjeta.etiquetaMostrar"
                            />
                        </div>

                        <div class="text-caption text-grey-7 q-mb-md">
                            Variación vs año anterior:
                            <span class="text-weight-medium">
                                {{ tarjeta.variacionVsAnterior || 'Sin dato' }}
                            </span>
                        </div>

                        <div class="row q-gutter-sm">
                            <q-btn
                                outline
                                dense
                                color="primary"
                                icon="visibility"
                                label="Ver detalle"
                                @click="verDetalleAnio(tarjeta)"
                            />
                            <q-btn
                                flat
                                dense
                                color="secondary"
                                icon="compare_arrows"
                                label="Comparar"
                                @click="compararAnio(tarjeta)"
                            />
                        </div>
                    </q-card-section>
                </q-card>
            </div>
        </div>

        <template v-if="proveedorActual">
            <!-- ENCABEZADO ADM-FO-06 -->
            <q-card flat bordered class="q-mb-md adm-header">
                <q-card-section>
                    <div class="row items-center justify-between q-mb-md">
                        <div>
                            <div class="text-subtitle1 text-weight-bold text-secondary">
                                FORMATO ADM-FO-06
                            </div>
                            <div class="text-caption text-grey-7">
                                Formato Anual de Evaluación de Proveedores - PCH San Bartolomé SAS ESP
                            </div>
                        </div>
                        <q-chip dense square color="secondary" text-color="white" icon="business">
                            {{ proveedorActual.razonSocial }} - NIT {{ proveedorActual.nit }}
                        </q-chip>
                    </div>

                    <div class="row q-col-gutter-md items-start">
                        <div class="col-12 col-md-3">
                            <div class="text-caption text-grey-7 q-mb-xs">
                                Clasificación / Tipo de evaluación
                            </div>
                            <q-btn-toggle
                                v-model="tipoEvaluacion"
                                spread
                                no-caps
                                toggle-color="primary"
                                :options="[
                                    { label: 'BIENES', value: 'BIENES', icon: 'inventory_2' },
                                    { label: 'SERVICIOS', value: 'SERVICIOS', icon: 'engineering' }
                                ]"
                            />
                        </div>

                        <div class="col-6 col-md-2">
                            <q-input
                                v-model="anioEvaluar"
                                outlined
                                dense
                                type="number"
                                label="Año a evaluar"
                            />
                        </div>

                        <div class="col-6 col-md-2">
                            <q-input
                                v-model="fechaEvaluacion"
                                outlined
                                dense
                                type="date"
                                label="Fecha de evaluación"
                            />
                        </div>

                        <div class="col-12 col-md-2">
                            <q-input
                                v-model="cargoEvaluador"
                                outlined
                                dense
                                label="Cargo del evaluador"
                            />
                        </div>

                        <div class="col-12 col-md-3">
                            <q-input
                                v-model="nombreEvaluador"
                                outlined
                                dense
                                label="Nombre del evaluador"
                            />
                        </div>
                    </div>
                </q-card-section>
            </q-card>

            <!-- DISEÑO PRINCIPAL: 70% IZQUIERDA / 30% DERECHA -->
            <div class="eval-layout">
                <!-- COLUMNA IZQUIERDA 70%: MATRIZ DE 10 CRITERIOS -->
                <div class="eval-main">
                    <div class="row items-center justify-between q-mb-sm">
                        <div class="text-subtitle1 text-weight-bold">
                            Matriz de evaluación
                            <q-badge color="primary" class="q-ml-sm">
                                {{ tipoEvaluacion }}
                            </q-badge>
                        </div>
                        <div class="text-caption text-grey-7">
                            10 criterios - suma de pesos 100%
                        </div>
                    </div>

                    <q-card
                        v-for="criterio in criteriosActuales"
                        :key="criterio.id"
                        flat
                        bordered
                        class="criterio-card q-mb-md"
                    >
                        <q-card-section>
                            <div class="row items-start justify-between q-col-gutter-sm">
                                <div class="col">
                                    <div class="text-subtitle1 text-weight-bold text-grey-10">
                                        <q-badge color="secondary" class="q-mr-sm">
                                            {{ criterio.numero }}
                                        </q-badge>
                                        {{ criterio.nombre }}
                                    </div>
                                    <div class="text-caption text-grey-8 q-mt-xs">
                                        {{ criterio.definicion }}
                                    </div>
                                </div>

                                <div class="text-right">
                                    <div class="text-caption text-grey-7">Peso</div>
                                    <q-badge color="primary" class="text-subtitle2">
                                        {{ criterio.pesoTexto }}
                                    </q-badge>
                                </div>
                            </div>

                            <!-- 4 NIVELES DE CALIFICACION -->
                            <div class="row q-col-gutter-sm q-mt-sm">
                                <div
                                    v-for="nivel in criterio.niveles"
                                    :key="nivel.clave"
                                    class="col-12 col-md-6 col-lg-3"
                                >
                                    <div
                                        class="nivel-card"
                                        role="button"
                                        tabindex="0"
                                        :class="[
                                            claseNivel(nivel),
                                            { 'nivel-card--sel': nivelSeleccionado(criterio) === nivel.puntosBase }
                                        ]"
                                        @click="seleccionarNivel(criterio, nivel)"
                                        @keydown.enter.prevent="seleccionarNivel(criterio, nivel)"
                                        @keydown.space.prevent="seleccionarNivel(criterio, nivel)"
                                    >
                                        <div class="row items-center justify-between no-wrap">
                                            <span class="text-weight-bold">{{ nivel.clave }}</span>
                                            <q-badge
                                                :color="colorNivel(nivel.clave)"
                                                text-color="white"
                                            >
                                                {{ nivel.puntosBase }} pts
                                            </q-badge>
                                        </div>
                                        <div class="text-caption text-grey-8 q-mt-xs nivel-descripcion">
                                            {{ nivel.descripcion }}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- APORTE PONDERADO EN VIVO -->
                            <div class="row justify-end q-mt-sm">
                                <q-chip
                                    dense
                                    square
                                    color="secondary"
                                    text-color="white"
                                    icon="functions"
                                >
                                    Aporte ponderado: {{ aporteTexto(criterio) }}
                                </q-chip>
                            </div>
                        </q-card-section>
                    </q-card>

                    <!-- OBSERVACIONES -->
                    <q-card flat bordered class="q-mb-md">
                        <q-card-section>
                            <div class="text-subtitle1 text-weight-bold q-mb-sm">
                                <q-icon name="rate_review" color="secondary" class="q-mr-xs" />
                                Observaciones
                            </div>
                            <q-input
                                v-model="observaciones"
                                type="textarea"
                                outlined
                                autogrow
                                label="Observaciones generales de la evaluación"
                            />
                        </q-card-section>
                    </q-card>

                    <!-- PLAN DE ACCIÓN / COMPROMISOS (CONDICIONAL) -->
                    <q-card v-if="mostrarCompromisos" flat bordered class="compromisos-card q-mb-md">
                        <q-card-section>
                            <div class="row items-center q-mb-sm">
                                <q-icon name="assignment_late" color="warning" size="22px" class="q-mr-sm" />
                                <div class="text-subtitle1 text-weight-bold">
                                    Plan de acción / Compromisos
                                </div>
                                <q-space />
                                <q-badge color="warning" text-color="white">
                                    Requerido por puntaje {{ puntajeMostrar }}%
                                </q-badge>
                            </div>

                            <div class="text-caption text-grey-8 q-mb-md">
                                Se activa automáticamente cuando la calificación total es menor a 85% o algún criterio quedó en Deficiente
                            </div>

                            <div class="row q-col-gutter-md">
                                <div class="col-12">
                                    <q-input
                                        v-model="compromisos.actividad"
                                        outlined
                                        dense
                                        type="textarea"
                                        autogrow
                                        label="Actividad de mejora"
                                    />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input
                                        v-model="compromisos.responsable"
                                        outlined
                                        dense
                                        label="Responsable"
                                    />
                                </div>
                                <div class="col-12 col-md-6">
                                    <q-input
                                        v-model="compromisos.fechaCompromiso"
                                        outlined
                                        dense
                                        type="date"
                                        label="Fecha compromiso"
                                    />
                                </div>
                            </div>
                        </q-card-section>
                    </q-card>
                </div>

                <!-- COLUMNA DERECHA 30%: PLACEHOLDER DEL PASO 4 -->
                <div class="eval-side">
                    <q-card flat bordered class="sticky-card resumen-card">
                        <q-card-section>
                            <div class="row items-center justify-between q-mb-sm">
                                <div class="text-subtitle1 text-weight-bold">
                                    Resumen de evaluación
                                </div>
                                <q-badge :color="etiquetaActual.color" text-color="white">
                                    {{ etiquetaActual.etiqueta }}
                                </q-badge>
                            </div>

                            <div class="text-center q-mt-md">
                                <div class="text-h2 text-weight-bold" :class="`text-${etiquetaActual.color}`">
                                    {{ puntajeMostrar }}%
                                </div>
                                <div class="text-caption text-grey-7">Puntaje total en vivo</div>
                            </div>

                            <q-linear-progress
                                :value="puntajeTotal / 100"
                                size="12px"
                                rounded
                                :color="etiquetaActual.color"
                                track-color="grey-3"
                                class="q-mt-md"
                            />
                            <div class="row justify-between text-caption text-grey-7 q-mt-xs">
                                <span>0%</span>
                                <span>100%</span>
                            </div>

                            <q-separator />

                            <div class="row items-center justify-between q-mb-xs">
                                <div class="text-caption text-grey-7">Diligenciamiento</div>
                                <div class="text-caption text-weight-medium">
                                    {{ resumenEvaluacion.calificados }} de {{ resumenEvaluacion.totalCriterios }} criterios calificados
                                </div>
                            </div>
                            <q-linear-progress
                                :value="progresoCriterios / 100"
                                size="8px"
                                rounded
                                color="secondary"
                                track-color="grey-3"
                            />

                            <q-separator />

                            <div class="text-subtitle2 text-weight-bold q-mb-xs q-mt-md">
                                Escala oficial ADM-FO-06
                            </div>
                            <q-markup-table dense flat class="tabla-rangos">
                                <thead>
                                    <tr>
                                        <th class="text-left">Rango</th>
                                        <th class="text-center">Calificación</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="rango in escalaCalificacionTotal"
                                        :key="rango.etiqueta"
                                        :class="{ 'rango-activo': esRangoActivo(rango) }"
                                    >
                                        <td>{{ rango.descripcion }}</td>
                                        <td class="text-center">
                                            <q-badge :color="rango.color" text-color="white">
                                                {{ rango.etiqueta }}
                                            </q-badge>
                                        </td>
                                    </tr>
                                </tbody>
                            </q-markup-table>
                        </q-card-section>

                        <q-separator />

                        <q-card-actions vertical class="q-pa-md q-gutter-y-sm">
                            <q-btn
                                unelevated
                                color="primary"
                                icon="save"
                                label="Guardad Evaluación"
                                class="full-width"
                                @click="guardarEvaluacion"
                            />
                            <q-btn
                                outline
                                color="secondary"
                                icon="picture_as_pdf"
                                label="Vista Previa / Exportar ADM-FO-06"
                                class="full-width"
                                @click="vistaPreviaFormato"
                            />
                            <div class="text-caption text-grey-7 text-center">
                                La exportación abre una vista limpia; desde el diálogo de impresión puedes guardar como PDF.
                            </div>
                        </q-card-actions>
                    </q-card>
                </div>
            </div>
        </template>

        <q-banner v-else rounded class="bg-orange-1 text-orange-9">
            <template #avatar>
                <q-icon name="info"/>
            </template>
            Selecciona un proveedor para diligenciar el formato ADM-FO-06.
        </q-banner>
    </div>
</template>

<style scoped>
.evaluacion-page {
    min-height: 100vh;
}

.kpi-card {
    height: 100%;
    transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.kpi-card:hover {
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
    transform: translateY(-1px);
}

.kpi-card--actual {
    border: 1px solid rgba(52, 84, 209, 0.35);
    background: linear-gradient(180deg, #ffffff 0%, #f7f9ff 100%);
}

/* Paso 3: layout 70/30 */
.eval-layout {
    display: flex;
    align-items: flex-start;
    gap: 16px;
}

.eval-main {
    flex: 0 0 70%;
    max-width: 70%;
    min-width: 0;
}

.eval-side {
    flex: 0 0 calc(30% - 16px);
    max-width: calc(30% - 16px);
    position: sticky;
    top: 16px;
}

/* En pantallas medianas/pequeñas se apila */
@media (max-width: 1023px) {
    .eval-layout {
        flex-direction: column;
    }

    .eval-main,
    .eval-side {
        flex: 1 1 100%;
        max-width: 100%;
        width: 100%;
    }

    .eval-side {
        position: static;
    }
}

.adm-header {
    border-left: 4px solid #3454d1;
}

.criterio-card {
    transition: box-shadow 0.15s ease;
}

.criterio-card:hover {
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
}

/* Tarjetas de nivel */
.nivel-card {
    height: 100%;
    padding: 10px 12px;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    background: #ffffff;
    cursor: pointer;
    transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.nivel-card:hover {
    border-color: #3454d1;
    box-shadow: 0 3px 10px rgba(52, 84, 209, 0.12);
    transform: translateY(-1px);
}

.nivel-card--sel {
    border-width: 2px;
    box-shadow: 0 0 0 2px rgba(111, 195, 61, 0.22);
}

.nivel-card--sel.nivel-excelente {
    border-color: #21ba45;
    background: #f1fbf3;
}

.nivel-card--sel.nivel-bueno {
    border-color: #31ccec;
    background: #effbff;
}

.nivel-card--sel.nivel-regular {
    border-color: #f2c037;
    background: #fff9e8;
}

.nivel-card--sel.nivel-deficiente {
    border-color: #c10015;
    background: #fff0f1;
}

.nivel-descripcion {
    line-height: 1.3;
}

/* Paso 4: tarjeta resumen */
.resumen-card {
    max-height: calc(100vh - 32px);
    overflow-y: auto;
}

.tabla-rangos thead th {
    font-size: 11px;
    color: #555;
}

.tabla-rangos tbody td {
    font-size: 12px;
}

.rango-activo {
    background: #eef4ff;
}

.rango-activo td {
    font-weight: 600;
}

/* Paso 4: plan de acción */
.compromisos-card {
    border-left: 4px solid #f2c037;
    background: #fffdf5;
}
</style>