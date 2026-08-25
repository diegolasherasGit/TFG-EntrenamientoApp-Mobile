/**
 * Extrae un mensaje de error útil de un fallo de Axios, distinguiendo:
 * - Error de la API (el backend respondió con un mensaje concreto): se usa tal cual.
 * - Sin conexión (la petición se hizo pero no llegó respuesta: sin red, servidor
 *   caído, timeout): mensaje específico, para no hacer pensar al usuario que se
 *   equivocó de datos cuando en realidad es un problema de conexión.
 * - Cualquier otro caso: el fallback que indique quien llama.
 */
export function getErrorMessage(error: any, fallback: string): string {
    if (error?.response?.data?.message) {
        return error.response.data.message;
    }
    if (error?.request) {
        return 'No hay conexión con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.';
    }
    return fallback;
}
