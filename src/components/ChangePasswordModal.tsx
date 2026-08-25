import React, { useState } from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast, ToastHost } from '../context/ToastContext';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import api from '../api/axiosConfig';

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{7,}$/;

type Props = {
  visible: boolean;
  onClose: () => void;
  userId: string;
};

export default function ChangePasswordModal({ visible, onClose, userId }: Props) {
  const toast = useToast();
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
      toast.error('Contraseña actual', 'Introduce tu contraseña actual para confirmar el cambio.');
      return;
    }
    if (!PASSWORD_REGEX.test(newPassword)) {
      toast.error(
        'Contraseña poco segura',
        'La nueva contraseña debe tener:\n• Al menos 7 caracteres\n• Una letra mayúscula\n• Un número'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Las contraseñas no coinciden', 'La nueva contraseña y su confirmación deben ser iguales.');
      return;
    }
    if (oldPassword === newPassword) {
      toast.error('Elige una nueva', 'La nueva contraseña debe ser distinta a la actual.');
      return;
    }

    setSubmitting(true);
    try {
      await api.put(`/users/profile/${userId}`, {
        password: newPassword,
        oldPassword,
      });
      toast.success('¡Listo!', 'Tu contraseña se ha actualizado correctamente.');
      handleClose();
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        'No hemos podido cambiar tu contraseña. Comprueba que la contraseña actual es correcta.';
      toast.error('No se pudo cambiar', msg);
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
        placeholderTextColor={Colors.icon}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        testID={`change-password-${placeholder}`}
      />
      <TouchableOpacity style={styles.eyeBtn} onPress={onToggle}>
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors.icon} />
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
              <Ionicons name="close" size={24} color={Colors.text} />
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
      <ToastHost />
    </Modal>
  );
}

const styles = StyleSheet.create({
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
      backgroundColor: Colors.background,
      borderRadius: 20,
      padding: 24,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    title: { fontSize: 18, fontWeight: '700', color: Colors.text },
    hint: { fontSize: 13, color: Colors.icon, marginBottom: 16, lineHeight: 18 },
    passwordRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    input: {
      flex: 1,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.border,
      borderRadius: 12,
      borderTopRightRadius: 0,
      borderBottomRightRadius: 0,
      padding: 14,
      fontSize: 16,
      color: Colors.text,
    },
    eyeBtn: {
      height: 50,
      paddingHorizontal: 12,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderLeftWidth: 0,
      borderColor: Colors.border,
      borderTopRightRadius: 12,
      borderBottomRightRadius: 12,
      justifyContent: 'center',
    },
    saveBtn: {
      backgroundColor: Colors.primary,
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
