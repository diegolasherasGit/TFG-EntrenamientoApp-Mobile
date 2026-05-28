import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ChangePasswordModal from '../src/components/ChangePasswordModal';
import api from '../src/api/axiosConfig';
import { Alert } from 'react-native';

jest.mock('../src/api/axiosConfig', () => ({
  __esModule: true,
  default: { put: jest.fn() },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => 'Icon',
}));

describe('ChangePasswordModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    (Alert.alert as jest.Mock).mockRestore();
  });

  it('envía contraseña actual y nueva al guardar', async () => {
    (api.put as jest.Mock).mockResolvedValue({ status: 200, data: {} });

    const onClose = jest.fn();
    const { getByTestId, getByPlaceholderText } = render(
      <ChangePasswordModal visible userId="user1" onClose={onClose} theme="light" />
    );

    fireEvent.changeText(getByPlaceholderText('Contraseña actual'), 'OldPass1');
    fireEvent.changeText(getByPlaceholderText('Nueva contraseña'), 'NewPass1');
    fireEvent.changeText(getByPlaceholderText('Confirmar contraseña'), 'NewPass1');
    fireEvent.press(getByTestId('save-change-password'));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/users/profile/user1', {
        password: 'NewPass1',
        oldPassword: 'OldPass1',
      });
    });
  });
});
