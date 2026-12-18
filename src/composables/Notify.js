import { Notify } from "quasar";

const exitoNotify = function(message) {
    return Notify.create({
        type: 'positive',
        message: message,
        position: 'top-right'
    });
}

const errorNotify = function(error) {
    return Notify.create({
        type: 'negative',
        message: error,
        position: 'top'
    });
}

// FE-004: aviso neutro (por ejemplo, resultados truncados a 200).
const avisoNotify = function(message) {
    return Notify.create({
        type: 'warning',
        message: message,
        position: 'top-right'
    });
}

export { exitoNotify, errorNotify, avisoNotify };