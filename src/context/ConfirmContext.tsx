import React, { createContext, useContext, useCallback, useRef, useState } from 'react';
import { Modal, View, TouchableOpacity, StyleSheet, Pressable, Alert } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';

export interface ConfirmOptions {
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    /** Tiñe el icono y el botón principal de rojo y muestra un icono de aviso por defecto. */
    destructive?: boolean;
    /** Icono de Ionicons. Si no se indica, se elige uno según el tipo de acción. */
    icon?: keyof typeof Ionicons.glyphMap;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

// Fallback usado cuando no hay ConfirmProvider montado (p. ej. en tests unitarios):
// reproduce el comportamiento con el Alert nativo devolviendo una promesa.
const alertFallback: ConfirmFn = (options) =>
    new Promise<boolean>((resolve) => {
        Alert.alert(options.title, options.message, [
            { text: options.cancelText || 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
            {
                text: options.confirmText || 'Confirmar',
                style: options.destructive ? 'destructive' : 'default',
                onPress: () => resolve(true),
            },
        ]);
    });

const ConfirmContext = createContext<ConfirmFn>(alertFallback);

export const ConfirmProvider = ({ children }: { children: React.ReactNode }) => {
    const theme = Colors;

    const [visible, setVisible] = useState(false);
    const [options, setOptions] = useState<ConfirmOptions>({ title: '' });
    const resolver = useRef<((value: boolean) => void) | null>(null);

    const confirm = useCallback<ConfirmFn>((opts) => {
        setOptions(opts);
        setVisible(true);
        return new Promise<boolean>((resolve) => {
            resolver.current = resolve;
        });
    }, []);

    const close = useCallback((result: boolean) => {
        setVisible(false);
        resolver.current?.(result);
        resolver.current = null;
    }, []);

    const accent = options.destructive ? theme.error : theme.primary;
    const iconName = options.icon || (options.destructive ? 'alert-circle' : 'help-circle');

    const styles = createStyles(theme);

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => close(false)}
            >
                <Pressable style={styles.overlay} onPress={() => close(false)}>
                    {/* Evita que un toque en la tarjeta cierre el diálogo */}
                    <Pressable style={styles.card} onPress={() => {}}>
                        <View style={[styles.iconCircle, { backgroundColor: accent + '1A' }]}>
                            <Ionicons name={iconName} size={32} color={accent} />
                        </View>

                        <Text style={styles.title}>{options.title}</Text>
                        {!!options.message && <Text style={styles.message}>{options.message}</Text>}

                        <View style={styles.actions}>
                            <TouchableOpacity
                                testID="confirm-dialog-cancel"
                                style={[styles.button, styles.cancelButton]}
                                onPress={() => close(false)}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.cancelText}>{options.cancelText || 'Cancelar'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                testID="confirm-dialog-confirm"
                                style={[styles.button, { backgroundColor: accent }]}
                                onPress={() => close(true)}
                                activeOpacity={0.85}
                            >
                                <Text style={styles.confirmText}>{options.confirmText || 'Confirmar'}</Text>
                            </TouchableOpacity>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </ConfirmContext.Provider>
    );
};

export const useConfirm = (): ConfirmFn => useContext(ConfirmContext);

const createStyles = (theme: typeof Colors) =>
    StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
        },
        card: {
            width: '100%',
            maxWidth: 380,
            backgroundColor: theme.background,
            borderRadius: 24,
            padding: 24,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.25,
            shadowRadius: 16,
            elevation: 10,
        },
        iconCircle: {
            width: 64,
            height: 64,
            borderRadius: 32,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 16,
        },
        title: {
            fontSize: 20,
            fontWeight: '800',
            color: theme.text,
            textAlign: 'center',
            letterSpacing: -0.3,
        },
        message: {
            fontSize: 15,
            color: theme.icon,
            textAlign: 'center',
            marginTop: 8,
            lineHeight: 22,
        },
        actions: {
            flexDirection: 'row',
            gap: 12,
            marginTop: 24,
            width: '100%',
        },
        button: {
            flex: 1,
            paddingVertical: 14,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
        },
        cancelButton: {
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
        },
        cancelText: {
            fontSize: 16,
            fontWeight: '600',
            color: theme.text,
        },
        confirmText: {
            fontSize: 16,
            fontWeight: '700',
            color: '#ffffff',
        },
    });
