import { getErrorMessage } from '../src/utils/apiError';

describe('getErrorMessage', () => {
    it('usa el mensaje del backend cuando la API respondió', () => {
        const error = { response: { data: { message: 'Credenciales inválidas' } } };
        expect(getErrorMessage(error, 'fallback')).toBe('Credenciales inválidas');
    });

    it('avisa de falta de conexión cuando la petición se hizo pero no hubo respuesta', () => {
        const error = { request: {} };
        expect(getErrorMessage(error, 'fallback')).toBe(
            'No hay conexión con el servidor. Comprueba tu conexión a internet e inténtalo de nuevo.'
        );
    });

    it('usa el fallback si no hay ni respuesta ni request (error inesperado)', () => {
        const error = { message: 'algo raro' };
        expect(getErrorMessage(error, 'fallback')).toBe('fallback');
    });

    it('prioriza el mensaje del backend sobre el de "sin conexión" si ambos están presentes', () => {
        const error = { request: {}, response: { data: { message: 'Ese correo ya existe' } } };
        expect(getErrorMessage(error, 'fallback')).toBe('Ese correo ya existe');
    });
});
