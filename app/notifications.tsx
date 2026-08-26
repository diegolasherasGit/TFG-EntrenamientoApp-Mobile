import React, { useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text } from '@/src/components/ScaledText';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../constants/theme';
import { useConfirm } from '../src/context/ConfirmContext';
import { useNotifications } from '../src/hooks/useNotifications';

export default function NotificationsScreen() {
  const themeColors = Colors;
  const confirm = useConfirm();
  const { notifications, loading, error, refresh, markAsRead, markAllAsRead, deleteNotification } = useNotifications();

  // Marcar automáticamente todas como leídas al abrir la pantalla
  useFocusEffect(
    useCallback(() => {
      const hasUnread = notifications.some(n => !n.read);
      if (hasUnread) {
        markAllAsRead();
      }
    }, [notifications, markAllAsRead])
  );

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      testID={`notification-item-${item._id}`}
      style={[
        styles.notificationItem,
        { borderBottomColor: themeColors.border },
        { backgroundColor: item.read ? themeColors.background : themeColors.surface },
        !item.read && { borderLeftWidth: 4, borderLeftColor: themeColors.primary }
      ]}
      onPress={() => {
        if (!item.read) markAsRead(item._id);
      }}
    >
      <View style={[styles.iconContainer, { backgroundColor: themeColors.border }]}>
        <Ionicons
          name={item.type === 'plan_assigned' ? 'clipboard' : item.type === 'new_message' ? 'chatbubble-ellipses' : 'notifications'}
          size={24} 
          color={themeColors.primary} 
        />
      </View>
      <View style={styles.contentContainer}>
        <Text style={[styles.title, { color: themeColors.text }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.message, { color: themeColors.text + '99' }]} numberOfLines={4}>{item.message}</Text>
        <Text style={[styles.time, { color: themeColors.text + '66' }]}>
          {new Date(item.createdAt).toLocaleDateString()} {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <TouchableOpacity
        testID={`notification-delete-${item._id}`}
        style={styles.deleteButton}
        onPress={async () => {
          const ok = await confirm({
            title: 'Eliminar notificación',
            message: '¿Seguro que quieres eliminar esta notificación?',
            confirmText: 'Eliminar',
            destructive: true,
            icon: 'trash-outline',
          });
          if (ok) deleteNotification(item._id);
        }}
      >
        <Ionicons name="trash-outline" size={20} color={themeColors.error || '#FF3B30'} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
        <Text style={[styles.headerTitle, { color: themeColors.text }]}>Tus Notificaciones</Text>
      </View>

      {loading && notifications.length === 0 ? (
        <ActivityIndicator size="large" color={themeColors.primary} style={{ marginTop: 50 }} />
      ) : error ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: themeColors.text }]}>{error}</Text>
          <TouchableOpacity onPress={refresh} style={styles.refreshButton}>
            <Text style={{ color: '#fff' }}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="notifications-off-outline" size={64} color={themeColors.icon} />
          <Text style={[styles.emptyText, { color: themeColors.text }]}>No tienes notificaciones</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          refreshing={loading}
          onRefresh={refresh}
          contentContainerStyle={{ paddingBottom: 20 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  notificationItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 15,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  time: {
    fontSize: 12,
    marginTop: 6,
  },
  deleteButton: {
    padding: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 20,
    textAlign: 'center',
  },
  refreshButton: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  }
});
