import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import api from '../api/axiosConfig';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function parseFilename(contentDisposition: unknown, fallback: string): string {
    const header = typeof contentDisposition === 'string' ? contentDisposition : '';
    const match = header.match(/filename="([^"]+)"/);
    return match?.[1] || fallback;
}

/**
 * Descarga un .xlsx generado por el backend y abre el diálogo nativo para
 * compartirlo/guardarlo (Drive, Archivos, email...). El fichero se escribe
 * primero en el directorio de caché de la app, que es el único sitio al que
 * expo-sharing puede acceder para compartir.
 */
export async function downloadAndShareExcel(endpoint: string, fallbackFilename: string): Promise<void> {
    const response = await api.get(endpoint, { responseType: 'arraybuffer' });
    const filename = parseFilename(response.headers?.['content-disposition'], fallbackFilename);

    const file = new File(Paths.cache, filename);
    if (file.exists) {
        file.delete();
    }
    file.write(new Uint8Array(response.data as ArrayBuffer));

    if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
            mimeType: XLSX_MIME,
            dialogTitle: 'Exportar entrenamientos',
            UTI: 'org.openxmlformats.spreadsheetml.sheet',
        });
    }
}
