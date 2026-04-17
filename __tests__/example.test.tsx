import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

describe('Prueba inicial de entorno React Native', () => {
    it('Debería renderizar texto correctamente', () => {
        const { getByText } = render(<Text>¡Hola, Test!</Text>);

        const textElement = getByText('¡Hola, Test!');
        expect(textElement).toBeTruthy();
    });
});
