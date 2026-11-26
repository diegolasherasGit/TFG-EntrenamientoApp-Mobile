import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert, Button, Text } from 'react-native';
import { ConfirmProvider, useConfirm, ConfirmOptions } from '../src/context/ConfirmContext';

// Registra la respuesta del diálogo para poder comprobar qué resolvió la promesa.
const Disparador = ({ opciones }: { opciones: ConfirmOptions }) => {
    const confirm = useConfirm();
    const [resultado, setResultado] = React.useState<string>('sin respuesta');
    return (
        <>
            <Button testID="abrir" title="abrir" onPress={async () => {
                setResultado(String(await confirm(opciones)));
            }} />
            <Text testID="resultado">{resultado}</Text>
        </>
    );
};

const abrir = (opciones: ConfirmOptions) => {
    const utils = render(<ConfirmProvider><Disparador opciones={opciones} /></ConfirmProvider>);
    fireEvent.press(utils.getByTestId('abrir'));
    return utils;
};

describe('ConfirmContext sin proveedor', () => {
    it('recurre al Alert nativo y resuelve según el botón pulsado', async () => {
        let botones: any[] = [];
        const alerta = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, b) => { botones = b as any[]; });

        const { getByTestId } = render(<Disparador opciones={{ title: 'Borrar', message: '¿Seguro?' }} />);
        fireEvent.press(getByTestId('abrir'));

        expect(alerta).toHaveBeenCalled();
        expect(botones[0].text).toBe('Cancelar');
        expect(botones[1].text).toBe('Confirmar');

        botones[1].onPress();
        await waitFor(() => expect(getByTestId('resultado').props.children).toBe('true'));
        alerta.mockRestore();
    });

    it('respeta los textos y el estilo destructivo al construir el Alert', () => {
        let botones: any[] = [];
        const alerta = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, b) => { botones = b as any[]; });

        const { getByTestId } = render(
            <Disparador opciones={{ title: 'Eliminar', confirmText: 'Eliminar', cancelText: 'Atrás', destructive: true }} />
        );
        fireEvent.press(getByTestId('abrir'));

        expect(botones[0].text).toBe('Atrás');
        expect(botones[1].text).toBe('Eliminar');
        expect(botones[1].style).toBe('destructive');
        alerta.mockRestore();
    });
});

describe('ConfirmContext con proveedor', () => {
    it('no muestra el diálogo hasta que se solicita', () => {
        const { queryByTestId } = render(
            <ConfirmProvider><Disparador opciones={{ title: 'Borrar' }} /></ConfirmProvider>
        );
        expect(queryByTestId('confirm-dialog-confirm')).toBeNull();
    });

    it('resuelve true al confirmar', async () => {
        const { getByTestId } = abrir({ title: 'Borrar mensaje', message: 'No se puede deshacer' });

        expect(getByTestId('confirm-dialog-confirm')).toBeTruthy();
        fireEvent.press(getByTestId('confirm-dialog-confirm'));

        await waitFor(() => expect(getByTestId('resultado').props.children).toBe('true'));
    });

    it('resuelve false al cancelar', async () => {
        const { getByTestId } = abrir({ title: 'Borrar mensaje' });

        fireEvent.press(getByTestId('confirm-dialog-cancel'));
        await waitFor(() => expect(getByTestId('resultado').props.children).toBe('false'));
    });

    it('usa los textos por defecto si no se indican', () => {
        const { getByText } = abrir({ title: 'Salir' });

        expect(getByText('Cancelar')).toBeTruthy();
        expect(getByText('Confirmar')).toBeTruthy();
    });

    it('usa los textos personalizados cuando se indican', () => {
        const { getByText } = abrir({ title: 'Salir', confirmText: 'Salir igualmente', cancelText: 'Quedarme' });

        expect(getByText('Salir igualmente')).toBeTruthy();
        expect(getByText('Quedarme')).toBeTruthy();
    });

    it('muestra el mensaje solo si se proporciona', () => {
        const conMensaje = abrir({ title: 'Con mensaje', message: 'Detalle' });
        expect(conMensaje.getByText('Detalle')).toBeTruthy();

        const sinMensaje = abrir({ title: 'Sin mensaje' });
        expect(sinMensaje.queryByText('Detalle')).toBeNull();
    });

    it('acepta una acción destructiva y un icono explícito', () => {
        const destructivo = abrir({ title: 'Eliminar cuenta', destructive: true });
        expect(destructivo.getByTestId('confirm-dialog-confirm')).toBeTruthy();

        const conIcono = abrir({ title: 'Cerrar sesión', icon: 'log-out-outline' });
        expect(conIcono.getByTestId('confirm-dialog-confirm')).toBeTruthy();
    });
});
