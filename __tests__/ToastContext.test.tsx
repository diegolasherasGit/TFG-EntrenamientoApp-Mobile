import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert, Button } from 'react-native';
import { ToastProvider, ToastHost, useToast } from '../src/context/ToastContext';

const Disparador = () => {
    const toast = useToast();
    return (
        <>
            <Button testID="exito" title="exito" onPress={() => toast.success('Guardado', 'Todo correcto')} />
            <Button testID="error" title="error" onPress={() => toast.error('No se pudo guardar')} />
            <Button testID="info" title="info" onPress={() => toast.info('Aviso', 'Detalle')} />
        </>
    );
};

const conProveedor = () => render(<ToastProvider><Disparador /></ToastProvider>);

describe('ToastContext sin proveedor', () => {
    it('recurre al Alert nativo en los tres tipos de aviso', () => {
        const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => { });
        const { getByTestId } = render(<Disparador />);

        fireEvent.press(getByTestId('exito'));
        expect(alerta).toHaveBeenCalledWith('Guardado', 'Todo correcto');

        fireEvent.press(getByTestId('error'));
        expect(alerta).toHaveBeenCalledWith('No se pudo guardar', undefined);

        fireEvent.press(getByTestId('info'));
        expect(alerta).toHaveBeenCalledWith('Aviso', 'Detalle');

        alerta.mockRestore();
    });
});

describe('ToastContext con proveedor', () => {
    it('no muestra nada hasta que se dispara un aviso', () => {
        const { queryByTestId } = conProveedor();
        expect(queryByTestId('toast')).toBeNull();
    });

    it('muestra título y mensaje en un aviso de éxito', () => {
        const { getByTestId, getByText } = conProveedor();
        fireEvent.press(getByTestId('exito'));

        expect(getByTestId('toast')).toBeTruthy();
        expect(getByText('Guardado')).toBeTruthy();
        expect(getByText('Todo correcto')).toBeTruthy();
    });

    it('muestra solo el título si el aviso no lleva mensaje', () => {
        const { getByTestId, getByText, queryByText } = conProveedor();
        fireEvent.press(getByTestId('error'));

        expect(getByText('No se pudo guardar')).toBeTruthy();
        expect(queryByText('Todo correcto')).toBeNull();
        expect(getByTestId('toast')).toBeTruthy();
    });

    it('muestra el aviso informativo', () => {
        const { getByTestId, getByText } = conProveedor();
        fireEvent.press(getByTestId('info'));

        expect(getByText('Aviso')).toBeTruthy();
        expect(getByText('Detalle')).toBeTruthy();
    });

    it('sustituye un aviso por el siguiente sin apilarlos', () => {
        const { getByTestId, getByText, queryByText } = conProveedor();
        fireEvent.press(getByTestId('exito'));
        fireEvent.press(getByTestId('info'));

        expect(getByText('Aviso')).toBeTruthy();
        expect(queryByText('Guardado')).toBeNull();
    });

    it('se oculta al tocarlo', async () => {
        const { getByTestId, queryByTestId } = conProveedor();
        fireEvent.press(getByTestId('exito'));

        fireEvent.press(getByTestId('toast'));
        await waitFor(() => expect(queryByTestId('toast')).toBeNull());
    });

    it('se oculta solo pasado el tiempo de espera', async () => {
        jest.useFakeTimers();
        const { getByTestId, queryByTestId } = conProveedor();
        fireEvent.press(getByTestId('exito'));
        expect(getByTestId('toast')).toBeTruthy();

        act(() => { jest.advanceTimersByTime(4000); });
        await waitFor(() => expect(queryByTestId('toast')).toBeNull());
        jest.useRealTimers();
    });
});

describe('ToastHost fuera del proveedor', () => {
    it('no pinta nada si no hay estado de aviso', () => {
        const { toJSON } = render(<ToastHost />);
        expect(toJSON()).toBeNull();
    });
});
