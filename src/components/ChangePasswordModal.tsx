import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import api from '../api/axiosConfig';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{7,}$/;

type Props = {
  visible: boolean;
  onClose: () => void;
  userId: string;
  theme: 'light' | 'dark';
};

export default function ChangePasswordModal({ visible, onClose, userId, theme }: Props) {
  const styles = getStyles(theme);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowOld(false);
    setShowNew(false);
    setShowConfirm(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!oldPassword.trim()) {
      Alert.alert('Contraseña actual', 'Introduce tu contraseña actual para confirmar el cambio.');
      return;
    }
    if (!PASSWORD_REGEX.test(newPassword)) {
      Alert.alert(
        'Contraseña poco segura',
        'La nueva contraseña debe tener:\n• Al menos 7 caracteres\n• Una letra mayúscula\n• Un número'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Confirmación', 'La nueva contraseña y la confirmación no coinciden.');
      return;
    }
    if (oldPassword === newPassword) {
      Alert.alert('Contraseña', 'La nueva contraseña debe ser distinta a la actual.');
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/users/profile/${userId}`, {
        password: newPassword,
        oldPassword,
      });
      Alert.alert('¡Listo!', 'Tu contraseña se ha actualizado correctamente.');
      handleClose();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        'No se pudo cambiar la contraseña. Comprueba la contraseña actual.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const renderPasswordRow = (
    value: string,
    onChange: (t: string) => void,
    placeholder: string,
    show: boolean,
    onToggle: () => void
  ) => (
    <View style={styles.passwordRow}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors[theme].icon}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        testID={`change-password-${placeholder}`}
      />
      <TouchableOpacity style={styles.eyeBtn} onPress={onToggle}>
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors[theme].icon} />
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Cambiar contraseña</Text>
            <TouchableOpacity onPress={handleClose} testID="close-change-password">
              <Ionicons name="close" size={24} color={Colors[theme].text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>
            Por seguridad, necesitamos tu contraseña actual antes de guardar una nueva.
          </Text>

          {renderPasswordRow(oldPassword, setOldPassword, 'Contraseña actual', showOld, () => setShowOld(!showOld))}
          {renderPasswordRow(newPassword, setNewPassword, 'Nueva contraseña', showNew, () => setShowNew(!showNew))}
          {renderPasswordRow(
            confirmPassword,
            setConfirmPassword,
            'Confirmar contraseña',
            showConfirm,
            () => setShowConfirm(!showConfirm)
          )}

          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSubmit}
            disabled={submitting}
            testID="save-change-password"
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>Guardar contraseña</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    content: {
      width: '100%',
      maxWidth: 400,
      backgroundColor: Colors[theme].background,
      borderRadius: 20,
      padding: 24,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    title: { fontSize: 18, fontWeight: '700', color: Colors[theme].text },
    hint: { fontSize: 13, color: Colors[theme].icon, marginBottom: 16, lineHeight: 18 },
    passwordRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    input: {
      flex: 1,
      backgroundColor: Colors[theme].surface,
      borderWidth: 1,
      borderColor: Colors[theme].border,
      borderRadius: 12,
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
      padding: 14,
      fontSize: 16,
      color: Colors[theme].text,
    },
    eyeBtn: {
      height: 50,
      paddingHorizontal: 12,
      backgroundColor: Colors[theme].surface,
      borderWidth: 1,
      borderLeftWidth: 0,
      borderColor: Colors[theme].border,
      borderTopRightRadius: 12,
      borderBottomRightRadius: 12,
      justifyContent: 'center',
    },
    saveBtn: {
      backgroundColor: Colors[theme].primary,
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
