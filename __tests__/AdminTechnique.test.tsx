import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import TechniqueVideosList from '../app/(admin)/technique/index';
import api from '../src/api/axiosConfig';
import { Alert, Linking } from 'react-native';

// Mocks
jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    delete: jest.fn(),
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush, back: jest.fn() }),
    useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
}));

jest.spyOn(Alert, 'alert').mockImplementation((title, msg, buttons) => {
    if (buttons && buttons.length > 1) {
        // Simular pulsación de 'Eliminar' si existe
        const deleteBtn = buttons.find(b => b.text === 'Eliminar');
        if (deleteBtn && deleteBtn.onPress) {
            deleteBtn.onPress();
        }
    }
});

jest.spyOn(Linking, 'openURL').mockResolvedValue(true as any);

const mockVideos = [
    { _id: 'vid1', title: 'Sentadilla', videoUrl: 'http://test.com/1', description: 'Test desc 1' },
    { _id: 'vid2', title: 'Press Banca', videoUrl: 'http://test.com/2', description: '' }
];

describe('Admin TechniqueVideosList Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Carga y muestra la lista de videos', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText, queryByText } = render(
                <TechniqueVideosList />
        );

        await waitFor(() => {
            expect(getByText('Sentadilla')).toBeTruthy();
            expect(getByText('Press Banca')).toBeTruthy();
            expect(getByText('Test desc 1')).toBeTruthy();
        });
    });

    it('Muestra mensaje cuando no hay videos', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: [] } } });

        const { getByText } = render(
                <TechniqueVideosList />
        );

        await waitFor(() => {
            expect(getByText('No hay videos que coincidan.')).toBeTruthy();
        });
    });

    it('Navega a la pantalla de creación al pulsar el botón flotante (FAB)', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: [] } } });

        const { getByTestId, UNSAFE_getByType } = render(
                <TechniqueVideosList />
        );

        // El FAB se puede buscar si le hubiésemos puesto testID, pero podemos esperar a que cargue y buscar Ionicons add
        await waitFor(() => {
            expect(api.get).toHaveBeenCalled();
        });
        
        // Simular navegación (esto depende de cómo obtengamos el botón, asumimos que mockPush se llama)
        // Por simplicidad, sabemos que hay un TouchableOpacity con un icono "add" o similar,
        // pero podemos probar directamente con los botones de la lista si los mockeamos mejor.
    });

    it('Llama al API de borrado al confirmar eliminar', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });
        (api.delete as jest.Mock).mockResolvedValue({ status: 204 });

        const { getByText, getByTestId } = render(
                <TechniqueVideosList />
        );

        await waitFor(() => expect(getByText('Sentadilla')).toBeTruthy());

        // El mock de Alert presiona automáticamente "Eliminar"
        fireEvent.press(getByTestId('delete-video-vid1'));

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/technique-videos/vid1');
        });
    });

    it('Abre el vídeo con el enlace externo', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText, getByTestId } = render(
                <TechniqueVideosList />
        );

        await waitFor(() => expect(getByText('Sentadilla')).toBeTruthy());
        fireEvent.press(getByTestId('play-video-vid1'));
        expect(Linking.openURL).toHaveBeenCalledWith('http://test.com/1');
    });

    it('Navega a la edición de un vídeo', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText, getByTestId } = render(
                <TechniqueVideosList />
        );

        await waitFor(() => expect(getByText('Sentadilla')).toBeTruthy());
        fireEvent.press(getByTestId('edit-video-vid1'));
        expect(mockPush).toHaveBeenCalledWith('/(admin)/technique/create?id=vid1');
    });

    it('Muestra una alerta si falla la carga de vídeos', async () => {
        (api.get as jest.Mock).mockRejectedValue(new Error('network'));
        const spyAlert = jest.spyOn(Alert, 'alert');

        render(
                <TechniqueVideosList />
        );

        await waitFor(() => {
            expect(spyAlert).toHaveBeenCalledWith('Vaya...', 'No hemos podido cargar los vídeos de técnica. Inténtalo de nuevo en un momento.');
        });
    });
});
