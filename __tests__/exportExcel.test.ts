import { downloadAndShareExcel } from '../src/utils/exportExcel';
import api from '../src/api/axiosConfig';
import * as Sharing from 'expo-sharing';

jest.mock('../src/api/axiosConfig', () => ({
    __esModule: true,
    default: { get: jest.fn() },
}));

const mockWrite = jest.fn();
const mockDelete = jest.fn();
let mockLastFileUri = '';

jest.mock('expo-file-system', () => ({
    File: jest.fn().mockImplementation((_dir: any, filename: string) => {
        mockLastFileUri = `file:///cache/${filename}`;
        return {
            uri: mockLastFileUri,
            exists: false,
            write: mockWrite,
            delete: mockDelete,
        };
    }),
    Paths: { cache: 'cache-dir' },
}));

jest.mock('expo-sharing', () => ({
    isAvailableAsync: jest.fn(),
    shareAsync: jest.fn(),
}));

describe('downloadAndShareExcel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('escribe el .xlsx recibido y lo comparte con el diálogo nativo', async () => {
        const buffer = new Uint8Array([1, 2, 3]).buffer;
        (api.get as jest.Mock).mockResolvedValue({
            data: buffer,
            headers: { 'content-disposition': 'attachment; filename="entrenamientos_atletas_20260825.xlsx"' },
        });
        (Sharing.isAvailableAsync as jest.Mock).mockResolvedValue(true);

        await downloadAndShareExcel('/training/logs/export/coach', 'fallback.xlsx');

        expect(api.get).toHaveBeenCalledWith('/training/logs/export/coach', { responseType: 'arraybuffer' });
        expect(mockWrite).toHaveBeenCalledWith(expect.any(Uint8Array));
        expect(Sharing.shareAsync).toHaveBeenCalledWith(
            'file:///cache/entrenamientos_atletas_20260825.xlsx',
            expect.objectContaining({ mimeType: expect.stringContaining('spreadsheetml') })
        );
    });

    it('usa el nombre por defecto si el backend no manda Content-Disposition', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: new ArrayBuffer(0), headers: {} });
        (Sharing.isAvailableAsync as jest.Mock).mockResolvedValue(false);

        await downloadAndShareExcel('/training/logs/export/coach', 'fallback.xlsx');

        expect(mockLastFileUri).toBe('file:///cache/fallback.xlsx');
        expect(Sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('propaga el error si la descarga falla (p.ej. 404 sin atletas)', async () => {
        (api.get as jest.Mock).mockRejectedValue({ response: { status: 404 } });

        await expect(downloadAndShareExcel('/training/logs/export/coach', 'fallback.xlsx'))
            .rejects.toEqual({ response: { status: 404 } });
        expect(mockWrite).not.toHaveBeenCalled();
    });
});
