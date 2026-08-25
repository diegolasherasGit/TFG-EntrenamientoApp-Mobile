import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ExercisePhotosList from '../app/(admin)/photos/index';
import CreateExercisePhoto from '../app/(admin)/photos/create';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// Mocks
jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
}));

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush, back: mockBack }),
    useLocalSearchParams: () => ({}),
    useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
    // Stack.Screen se usa para fijar el título de la cabecera; en tests no renderiza nada
    Stack: { Screen: () => null },
}));

jest.mock('expo-image-picker', () => ({
    requestMediaLibraryPermissionsAsync: jest.fn(),
    launchImageLibraryAsync: jest.fn(),
}));

// El confirm() de eliminar usa el fallback de Alert nativo en tests:
// el mock pulsa automáticamente "Eliminar"
jest.spyOn(Alert, 'alert').mockImplementation((title, msg, buttons) => {
    if (buttons && buttons.length > 1) {
        const deleteBtn = buttons.find(b => b.text === 'Eliminar');
        if (deleteBtn && deleteBtn.onPress) {
            deleteBtn.onPress();
        }
    }
});

const mockPhotos = [
    { _id: 'ph1', title: 'Postura de sentadilla', imageUrl: 'http://test.com/1.png', description: 'Espalda neutra' },
    { _id: 'ph2', title: 'Agarre en press banca', imageUrl: 'http://test.com/2.png', description: '' }
];

describe('Admin ExercisePhotosList Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Carga y muestra la lista de fotos', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { photos: mockPhotos } } });

        const { getByText } = render(
                <ExercisePhotosList />
        );

        await waitFor(() => {
            expect(getByText('Postura de sentadilla')).toBeTruthy();
            expect(getByText('Agarre en press banca')).toBeTruthy();
            expect(getByText('Espalda neutra')).toBeTruthy();
        });
    });

    it('Muestra mensaje cuando no hay fotos', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { photos: [] } } });

        const { getByText } = render(
                <ExercisePhotosList />
        );

        await waitFor(() => {
            expect(getByText('No hay fotos que coincidan.')).toBeTruthy();
        });
    });

    it('Llama al API de borrado al confirmar eliminar', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { photos: mockPhotos } } });
        (api.delete as jest.Mock).mockResolvedValue({ status: 204 });

        const { getByText, getByTestId, queryByText } = render(
                <ExercisePhotosList />
        );

        await waitFor(() => expect(getByText('Postura de sentadilla')).toBeTruthy());

        fireEvent.press(getByTestId('delete-photo-ph1'));

        await waitFor(() => {
            expect(api.delete).toHaveBeenCalledWith('/exercise-photos/ph1');
            expect(queryByText('Postura de sentadilla')).toBeNull();
        });
    });
});

describe('Admin CreateExercisePhoto Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('No envía sin título o sin imagen', async () => {
        const { getByTestId } = render(
                <CreateExercisePhoto />
        );

        fireEvent.press(getByTestId('photo-save-btn'));
        expect(api.post).not.toHaveBeenCalled();
        expect(Alert.alert).toHaveBeenCalledWith('Faltan algunos datos', expect.any(String));
    });

    it('Elige imagen de la galería y crea la foto', async () => {
        (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
        (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
            canceled: false,
            assets: [{ base64: 'Zm90bw==', mimeType: 'image/png', uri: 'file://photo.png' }],
        });
        (api.post as jest.Mock).mockResolvedValue({ status: 201, data: { data: { photo: {} } } });

        const { getByTestId } = render(
                <CreateExercisePhoto />
        );

        fireEvent.changeText(getByTestId('photo-title-input'), 'Postura de sentadilla');
        fireEvent.press(getByTestId('photo-pick-btn'));

        await waitFor(() => {
            expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled();
        });

        fireEvent.press(getByTestId('photo-save-btn'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledWith('/exercise-photos', expect.objectContaining({
                title: 'Postura de sentadilla',
                photoBase64: 'Zm90bw==',
                mimeType: 'image/png',
            }));
            expect(mockBack).toHaveBeenCalled();
        });
    });
});
