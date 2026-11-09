/**
 * FE-007: construye la URL de un documento usando siempre el origen de la API.
 * Nunca se usa la URL que venga en los datos del proveedor, para no enviar el
 * JWT (x-token) a un host externo si ese dato fue manipulado.
 *
 * @param {string} baseURL base de la API (apiClient.defaults.baseURL)
 * @param {string} razonSocial razón social del proveedor
 * @param {string} nombre nombre del documento
 * @returns {string|null} URL absoluta de la API, o null si faltan datos
 */
export function construirUrlDocumento(baseURL, razonSocial, nombre) {
    if (!baseURL || !razonSocial || !nombre) return null

    try {
        const base = new URL(baseURL)
        const url = new URL(
            `api/proveedor/${encodeURIComponent(razonSocial)}/documentos/${encodeURIComponent(nombre)}`,
            base
        )
        return url.toString()
    } catch {
        return null
    }
}
