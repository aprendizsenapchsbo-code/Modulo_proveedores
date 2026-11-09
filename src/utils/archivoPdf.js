/**
 * FE-009: misma regla de nombre que aplica el backend en VULN-014.
 * Acepta solo nombres con exactamente una extensión .pdf, sin rutas,
 * caracteres de control ni espacios en los extremos de la base.
 *
 * @param {string} nombre nombre original del archivo
 * @returns {boolean}
 */
export function esNombrePdfUnico(nombre) {
    if (typeof nombre !== 'string' || nombre.length === 0 || nombre.length > 255) {
        return false
    }
    if (/[\x00-\x1F\x7F]/.test(nombre)) return false
    if (nombre.includes('/') || nombre.includes('\\') || nombre.includes('..')) return false

    const partes = nombre.split('.')
    if (partes.length !== 2) return false

    const [base, ext] = partes
    if (!base || !ext) return false
    if (ext.toLowerCase() !== 'pdf') return false
    if (base.trim() !== base) return false

    return true
}
