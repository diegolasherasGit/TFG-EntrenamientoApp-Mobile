import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Platform } from 'react-native';
import { KeyboardAvoidingView, useKeyboardState } from 'react-native-keyboard-controller';
import { Text, TextInput } from '@/src/components/ScaledText';
import { useToast } from '../../../src/context/ToastContext';
import { Colors } from '../../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../src/api/axiosConfig';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../src/context/AuthContext';
import { useConfirm } from '../../../src/context/ConfirmContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { io, Socket } from 'socket.io-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/api';
// Socket URL es la raíz del servidor (sin /api)
const SOCKET_URL = API_URL.replace(/\/api\/?$/, '');

export default function PlanChatScreen() {
    const { planId, planName } = useLocalSearchParams<{ planId: string; planName: string }>();
    const { token, user } = useAuth();
    const toast = useToast();
    const confirm = useConfirm();
    const insets = useSafeAreaInsets();
    // Hasta Android 15 el sistema encogia la ventana al abrirse el teclado y la barra
    // subia sola. Android 16 (API 36) ya no lo hace: el hueco lo abre el
    // KeyboardAvoidingView, y lo abre descontando el inset inferior (con el teclado
    // delante, la barra de navegacion queda detras de el). Ese inset hay que
    // devolverlo o la barra se queda cortada justo esos pixeles.
    // Va como margen y no como padding del contenedor: el estilo animado del
    // KeyboardAvoidingView pisa cualquier paddingBottom que le pongamos.
    const keyboardVisible = useKeyboardState((state) => state.isVisible);
    const necesitaInset = Platform.OS === 'android' && Number(Platform.Version) >= 36;

    const [messages, setMessages] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const socketRef = useRef<Socket | null>(null);
    const flatListRef = useRef<FlatList>(null);

    // Cargar historial y conectar socket
    useEffect(() => {
        fetchMessages();
        connectSocket();

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    const fetchMessages = async () => {
        try {
            const res = await api.get(`/training/plans/${planId}/chat`);
            // API devuelve newest first, invertimos para FlatList inverted
            setMessages(res.data.messages || []);
        } catch (error) {
            console.error('Error fetching messages:', error);
        } finally {
            setLoading(false);
        }
    };

    const connectSocket = () => {
        const socket = io(SOCKET_URL, {
            auth: { token },
            transports: ['websocket'],
        });

        socket.on('connect', () => {
            socket.emit('join_plan_room', planId, (response: any) => {
                if (response?.error) {
                    console.error('Error joining room:', response.error);
                }
            });
        });

        socket.on('new_message', (msg: any) => {
            setMessages((prev) => [msg, ...prev]);
        });

        socket.on('message_deleted', ({ messageId }: { messageId: string }) => {
            setMessages((prev) => prev.filter((m) => (m._id || m.id) !== messageId));
        });

        socket.on('connect_error', (err) => {
            console.error('Socket connection error:', err.message);
        });

        socketRef.current = socket;
    };

    const handleDeleteMessage = async (messageId: string) => {
        const ok = await confirm({
            title: 'Borrar mensaje',
            message: '¿Seguro que quieres borrar este mensaje?',
            confirmText: 'Borrar',
            destructive: true,
            icon: 'trash-outline',
        });
        if (!ok) return;

        try {
            await api.delete(`/training/plans/${planId}/chat/${messageId}`);
            setMessages((prev) => prev.filter((m) => (m._id || m.id) !== messageId));
        } catch (error: any) {
            toast.error('No se pudo borrar', error.response?.data?.message || 'No hemos podido borrar el mensaje. Inténtalo de nuevo.');
        }
    };

    const handleSend = useCallback(() => {
        if (!text.trim() || !socketRef.current) return;

        setSending(true);
        socketRef.current.emit('send_message', { planId, text: text.trim() }, (response: any) => {
            if (response?.error) {
                toast.error('No se pudo enviar', response.error);
            }
            setSending(false);
        });
        setText('');
    }, [text, planId]);

    const isOwnMessage = (msg: any) => {
        const senderId = msg.sender?._id || msg.sender?.id || msg.sender;
        const userId = user?.id || user?._id;
        return senderId?.toString() === userId?.toString();
    };

    const formatTime = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const renderMessage = ({ item }: { item: any }) => {
        const own = isOwnMessage(item);
        const senderName = item.sender?.name || 'Usuario';
        const senderPhoto = item.sender?.photo;

        return (
            <View style={[styles.messageBubbleWrapper, own ? styles.ownWrapper : styles.otherWrapper]}>
                {!own && (
                    <View style={styles.senderInfo}>
                        {senderPhoto ? (
                            <Image source={{ uri: senderPhoto }} style={styles.senderAvatar} />
                        ) : (
                            <View style={[styles.senderAvatar, styles.senderAvatarDefault]}>
                                <Text style={styles.senderAvatarText}>{senderName.charAt(0).toUpperCase()}</Text>
                            </View>
                        )}
                        <Text style={styles.senderName}>{senderName}</Text>
                    </View>
                )}
                <TouchableOpacity
                    testID={`chat-message-${item._id || item.id}`}
                    activeOpacity={own ? 0.7 : 1}
                    onLongPress={own ? () => handleDeleteMessage(item._id || item.id) : undefined}
                    style={[styles.messageBubble, own ? styles.ownBubble : styles.otherBubble]}
                >
                    <Text style={[styles.messageText, own ? styles.ownText : styles.otherText]}>
                        {item.text}
                    </Text>
                    <Text style={[styles.timeText, own ? styles.ownTime : styles.otherTime]}>
                        {formatTime(item.createdAt)}
                    </Text>
                </TouchableOpacity>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior="padding"
        >
            <View style={styles.chatHeader}>
                <Ionicons name="chatbubbles" size={22} color={Colors.primary} />
                <Text style={styles.chatHeaderText}>{planName || 'Chat del Plan'}</Text>
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item, index) => item._id || item.id || `msg-${index}`}
                renderItem={renderMessage}
                inverted
                contentContainerStyle={styles.messagesList}
                ListEmptyComponent={
                    // OJO: no poner aquí ningún `transform` propio. RN ya contra-voltea
                    // el ListEmptyComponent de un FlatList "inverted" automáticamente
                    // (VirtualizedList._renderEmptyComponent le inyecta su propio
                    // inversionStyle) y usa `scale: -1` en Android / `scaleY: -1` en iOS;
                    // si le ponemos un transform propio, lo pisa (StyleSheet.compose hace
                    // que el style2 gane) y se queda solo con el nuestro, mal en Android.
                    <View style={styles.emptyContainer}>
                        <Ionicons name="chatbubble-ellipses-outline" size={60} color={Colors.border} />
                        <Text style={styles.emptyText}>No hay mensajes aún.{'\n'}¡Sé el primero en escribir!</Text>
                    </View>
                }
            />

            <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8, marginBottom: keyboardVisible && necesitaInset ? insets.bottom : 0 }]}>
                <TextInput
                    testID="chat-input"
                    style={styles.textInput}
                    value={text}
                    onChangeText={setText}
                    placeholder="Escribe un mensaje..."
                    placeholderTextColor={Colors.icon}
                    multiline
                    maxLength={1000}
                />
                <TouchableOpacity
                    testID="chat-send-btn"
                    style={[styles.sendButton, (!text.trim() || sending) && styles.sendButtonDisabled]}
                    onPress={handleSend}
                >
                    {sending ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Ionicons name="send" size={20} color="#fff" />
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.surface },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surface },

    chatHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.background,
        borderBottomWidth: 1,
        borderColor: Colors.border,
    },
    chatHeaderText: {
        fontSize: 17,
        fontWeight: '700',
        color: Colors.text,
        marginLeft: 12,
    },

    messagesList: { paddingHorizontal: 14, paddingVertical: 10 },
    messageBubbleWrapper: { marginBottom: 8, maxWidth: '80%' },
    ownWrapper: { alignSelf: 'flex-end' },
    otherWrapper: { alignSelf: 'flex-start' },

    senderName: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.link,
        marginBottom: 3,
        marginLeft: 6,
    },
    senderInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    senderAvatar: { width: 24, height: 24, borderRadius: 12, marginRight: 8 },
    senderAvatarDefault: { backgroundColor: Colors.secondary, justifyContent: 'center', alignItems: 'center' },
    senderAvatarText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    messageBubble: {
        padding: 10,
        paddingHorizontal: 14,
        borderRadius: 18,
    },
    ownBubble: {
        backgroundColor: Colors.primary,
        borderBottomRightRadius: 4,
    },
    otherBubble: {
        backgroundColor: Colors.background,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: Colors.border,
    },

    messageText: { fontSize: 15, lineHeight: 20 },
    ownText: { color: '#fff' },
    otherText: { color: Colors.text },

    timeText: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
    ownTime: { color: 'rgba(255,255,255,0.7)' },
    otherTime: { color: Colors.icon },

    emptyContainer: { alignItems: 'center', paddingTop: 60 },
    emptyText: { textAlign: 'center', color: Colors.icon, fontSize: 15, marginTop: 16 },

    inputBar: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: 10,
        backgroundColor: Colors.background,
        borderTopWidth: 1,
        borderColor: Colors.border,
    },
    textInput: {
        flex: 1,
        minHeight: 42,
        maxHeight: 120,
        backgroundColor: Colors.surface,
        borderRadius: 21,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 15,
        color: Colors.text,
        borderWidth: 1,
        borderColor: Colors.border,
        marginRight: 10,
    },
    sendButton: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: { opacity: 0.5 },
});
