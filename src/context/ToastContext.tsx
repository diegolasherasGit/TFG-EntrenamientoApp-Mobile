import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, TouchableOpacity, View, Alert } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastApi {
    /** Aviso verde para operaciones completadas ("¡Listo!", "Guardado"...). */
    success: (title: string, message?: string) => void;
    /** Aviso rojo para validaciones y fallos de red/API. */
    error: (title: string, message?: string) => void;
    /** Aviso neutro con el color primario del tema. */
    info: (title: string, message?: string) => void;
}

// Fallback usado cuando no hay ToastProvider montado (p. ej. en tests unitarios):
// reproduce el aviso con el Alert nativo, igual que hace ConfirmContext.
const alertFallback: ToastApi = {
    success: (title, message) => Alert.alert(title, message),
    error: (title, message) => Alert.alert(title, message),
    info: (title, message) => Alert.alert(title, message),
};

const ToastContext = createContext<ToastApi>(alertFallback);

interface ToastData {
    type: ToastType;
    title: string;
    message?: string;
}

interface ToastState {
    toast: ToastData | null;
    translateY: Animated.Value;
    hide: () => void;
}

const ToastStateContext = createContext<ToastState | null>(null);

const AUTO_HIDE_MS = 3500;

/**
 * Tarjeta visual del toast. El ToastProvider monta una en la raíz, pero los
 * <Modal> nativos se dibujan en una ventana superior que la taparía: cualquier
 * pantalla cuyo Modal dispare toasts debe incluir un <ToastHost /> como último
 * hijo del Modal para que el aviso se vea también con el modal abierto.
 */
export const ToastHost = () => {
    const state = useContext(ToastStateContext);
    const theme = Colors;
    // Lectura directa del contexto (sin useSafeAreaInsets) para no exigir
    // SafeAreaProvider en los tests, donde el host se renderiza sin providers
    const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, bottom: 0, left: 0, right: 0 };

    if (!state || !state.toast) return null;
    const { toast, translateY, hide } = state;

    const accent =
        toast.type === 'success' ? theme.success :
        toast.type === 'error' ? theme.error :
        theme.primary;

    const iconName: keyof typeof Ionicons.glyphMap =
        toast.type === 'success' ? 'checkmark-circle' :
        toast.type === 'error' ? 'alert-circle' :
        'information-circle';

    const styles = createStyles(theme);

    return (
        <Animated.View
            style={[styles.wrapper, { top: insets.top + 8, transform: [{ translateY }] }]}
            pointerEvents="box-none"
        >
            <TouchableOpacity
                testID="toast"
                accessibilityRole="alert"
                activeOpacity={0.9}
                onPress={hide}
                style={[styles.card, { borderLeftColor: accent }]}
            >
                <Ionicons name={iconName} size={26} color={accent} style={styles.icon} />
                <View style={styles.texts}>
                    <Text style={styles.title}>{toast.title}</Text>
                    {!!toast.message && <Text style={styles.message}>{toast.message}</Text>}
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
    const [toast, setToast] = useState<ToastData | null>(null);
    const translateY = useRef(new Animated.Value(-160)).current;
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const hide = useCallback(() => {
        if (hideTimer.current) {
            clearTimeout(hideTimer.current);
            hideTimer.current = null;
        }
        Animated.timing(translateY, {
            toValue: -160,
            duration: 200,
            useNativeDriver: true,
        }).start(() => setToast(null));
    }, [translateY]);

    const show = useCallback((type: ToastType, title: string, message?: string) => {
        if (hideTimer.current) clearTimeout(hideTimer.current);
        setToast({ type, title, message });
        Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
        }).start();
        hideTimer.current = setTimeout(hide, AUTO_HIDE_MS);
    }, [translateY, hide]);

    const toastApi = useMemo<ToastApi>(() => ({
        success: (title, message) => show('success', title, message),
        error: (title, message) => show('error', title, message),
        info: (title, message) => show('info', title, message),
    }), [show]);

    const toastState = useMemo<ToastState>(() => ({ toast, translateY, hide }), [toast, translateY, hide]);

    useEffect(() => () => {
        if (hideTimer.current) clearTimeout(hideTimer.current);
    }, []);

    return (
        <ToastContext.Provider value={toastApi}>
            <ToastStateContext.Provider value={toastState}>
                {children}
                <ToastHost />
            </ToastStateContext.Provider>
        </ToastContext.Provider>
    );
};

export const useToast = (): ToastApi => useContext(ToastContext);

const createStyles = (theme: typeof Colors) =>
    StyleSheet.create({
        wrapper: {
            position: 'absolute',
            left: 16,
            right: 16,
            alignItems: 'center',
            zIndex: 1000,
            elevation: 1000,
        },
        card: {
            flexDirection: 'row',
            alignItems: 'center',
            width: '100%',
            maxWidth: 420,
            backgroundColor: theme.background,
            borderRadius: 16,
            borderLeftWidth: 4,
            paddingVertical: 12,
            paddingHorizontal: 14,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.2,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.border,
        },
        icon: {
            marginRight: 10,
        },
        texts: {
            flex: 1,
        },
        title: {
            fontSize: 15,
            fontWeight: '700',
            color: theme.text,
        },
        message: {
            fontSize: 13,
            color: theme.icon,
            marginTop: 2,
            lineHeight: 18,
        },
    });
