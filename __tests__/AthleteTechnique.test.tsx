import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import AthleteTechniqueVideos from '../app/athlete/technique';
import api from '../src/api/axiosConfig';
import { Linking, Alert } from 'react-native';

jest.mock('../src/api/axiosConfig', () => ({
    get: jest.fn(),
}));

jest.spyOn(Linking, 'openURL').mockResolvedValue(true as any);
jest.spyOn(Alert, 'alert').mockImplementation(() => {});

const mockVideos = [
    { _id: 'vid1', title: 'Sentadilla Búlgara', videoUrl: 'http://youtube.com/test', description: 'Baja controlado' }
];

describe('Athlete TechniqueVideos Screen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('Muestra los videos cargados desde el API', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText } = render(
                <AthleteTechniqueVideos />
        );

        await waitFor(() => {
            expect(getByText('Sentadilla Búlgara')).toBeTruthy();
            expect(getByText('Baja controlado')).toBeTruthy();
        });
    });

    it('Abre el enlace del video al pulsar Ver Video', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText } = render(
                <AthleteTechniqueVideos />
        );

        await waitFor(() => {
            expect(getByText('Ver Video')).toBeTruthy();
        });

        fireEvent.press(getByText('Ver Video'));

        expect(Linking.openURL).toHaveBeenCalledWith('http://youtube.com/test');
    });

    describe('filtro por categoría', () => {
        const catalogo = [
            { _id: 'v1', title: 'Movilidad de hombro', videoUrl: 'http://x/1', description: '', exerciseType: 'mobility' },
            { _id: 'v2', title: 'Bloqueo a una mano', videoUrl: 'http://x/2', description: '', exerciseType: 'technique' },
            { _id: 'v3', title: 'Vídeo sin clasificar', videoUrl: 'http://x/3', description: '' },
        ];

        it('muestra la categoría de cada vídeo que la tiene', async () => {
            (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: catalogo } } });
            const { getByText, getAllByText, queryByText } = render(<AthleteTechniqueVideos />);

            await waitFor(() => expect(getByText('Movilidad de hombro')).toBeTruthy());

            // Cada etiqueta sale dos veces cuando hay un vídeo de esa categoría:
            // una en el chip del filtro y otra en la insignia de la tarjeta.
            expect(getAllByText('Movilidad')).toHaveLength(2);
            expect(getAllByText('Técnica')).toHaveLength(2);
            // Una categoría sin vídeos solo aparece como chip.
            expect(getAllByText('Calentamiento')).toHaveLength(1);
            // El vídeo sin clasificar se muestra igual, pero sin insignia.
            expect(getByText('Vídeo sin clasificar')).toBeTruthy();
            expect(queryByText('Sin categoría')).toBeNull();
        });

        it('deja solo los vídeos de la categoría elegida', async () => {
            (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: catalogo } } });
            const { getByText, queryByText, getByTestId } = render(<AthleteTechniqueVideos />);

            await waitFor(() => expect(getByText('Bloqueo a una mano')).toBeTruthy());

            fireEvent.press(getByTestId('technique-filter-mobility'));
            await waitFor(() => expect(queryByText('Bloqueo a una mano')).toBeNull());
            expect(getByText('Movilidad de hombro')).toBeTruthy();
            expect(queryByText('Vídeo sin clasificar')).toBeNull();
        });

        it('vuelve a mostrarlos todos al elegir Todos', async () => {
            (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: catalogo } } });
            const { getByText, getByTestId } = render(<AthleteTechniqueVideos />);

            await waitFor(() => expect(getByText('Bloqueo a una mano')).toBeTruthy());
            fireEvent.press(getByTestId('technique-filter-mobility'));
            fireEvent.press(getByTestId('technique-filter-all'));

            await waitFor(() => expect(getByText('Bloqueo a una mano')).toBeTruthy());
            expect(getByText('Vídeo sin clasificar')).toBeTruthy();
        });

        it('avisa si la categoría elegida no tiene vídeos', async () => {
            (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: catalogo } } });
            const { getByText, getByTestId } = render(<AthleteTechniqueVideos />);

            await waitFor(() => expect(getByText('Bloqueo a una mano')).toBeTruthy());
            fireEvent.press(getByTestId('technique-filter-warmup'));

            await waitFor(() => expect(getByText('No hay vídeos en esta categoría.')).toBeTruthy());
        });
    });
});
