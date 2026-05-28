import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import AthleteTechniqueVideos from '../app/athlete/technique';
import { AppThemeProvider } from '../src/context/ThemeContext';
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
            <AppThemeProvider>
                <AthleteTechniqueVideos />
            </AppThemeProvider>
        );

        await waitFor(() => {
            expect(getByText('Sentadilla Búlgara')).toBeTruthy();
            expect(getByText('Baja controlado')).toBeTruthy();
        });
    });

    it('Abre el enlace del video al pulsar Ver Video', async () => {
        (api.get as jest.Mock).mockResolvedValue({ data: { data: { videos: mockVideos } } });

        const { getByText } = render(
            <AppThemeProvider>
                <AthleteTechniqueVideos />
            </AppThemeProvider>
        );

        await waitFor(() => {
            expect(getByText('Ver Video')).toBeTruthy();
        });

        fireEvent.press(getByText('Ver Video'));

        expect(Linking.openURL).toHaveBeenCalledWith('http://youtube.com/test');
    });
});
