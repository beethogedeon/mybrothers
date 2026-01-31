import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Surface, useTheme, IconButton, Button, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
} from '../../../src/hooks/useNotifications';
import { Notification } from '../../../src/types/database';

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'new_member':
      return 'account-plus';
    case 'member_validated':
      return 'account-check';
    case 'member_rejected':
      return 'account-cancel';
    default:
      return 'bell';
  }
};

const getNotificationColor = (type: string, theme: any) => {
  switch (type) {
    case 'new_member':
      return theme.colors.tertiary;
    case 'member_validated':
      return theme.colors.primary;
    case 'member_rejected':
      return theme.colors.error;
    default:
      return theme.colors.secondary;
  }
};

export default function NotificationsScreen() {
  const theme = useTheme();
  const { data: notifications, isLoading, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotification = useDeleteNotification();

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  const handleMarkRead = (notification: Notification) => {
    if (!notification.read) {
      markRead.mutate(notification.id);
    }
  };

  const handleDelete = (notificationId: string) => {
    deleteNotification.mutate(notificationId);
  };

  const renderNotification = ({ item }: { item: Notification }) => (
    <Surface
      style={[
        styles.notificationCard,
        !item.read && { backgroundColor: theme.colors.primaryContainer + '30' },
      ]}
      elevation={1}
    >
      <View style={styles.notificationContent}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: getNotificationColor(item.type, theme) + '20' },
          ]}
        >
          <MaterialCommunityIcons
            name={getNotificationIcon(item.type) as any}
            size={24}
            color={getNotificationColor(item.type, theme)}
          />
        </View>
        <View style={styles.textContainer}>
          <Text variant="titleSmall" style={!item.read && styles.unreadTitle}>
            {item.title}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {item.message}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 4 }}>
            {formatDistanceToNow(new Date(item.created_at), {
              addSuffix: true,
              locale: fr,
            })}
          </Text>
        </View>
        <View style={styles.actions}>
          {!item.read && (
            <IconButton
              icon="check"
              size={20}
              onPress={() => handleMarkRead(item)}
            />
          )}
          <IconButton
            icon="delete-outline"
            size={20}
            onPress={() => handleDelete(item.id)}
          />
        </View>
      </View>
    </Surface>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      {unreadCount > 0 && (
        <View style={styles.header}>
          <Text variant="bodyMedium">{unreadCount} non lue(s)</Text>
          <Button
            mode="text"
            compact
            onPress={() => markAllRead.mutate()}
            loading={markAllRead.isPending}
          >
            Tout marquer comme lu
          </Button>
        </View>
      )}

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons
              name="bell-off-outline"
              size={64}
              color={theme.colors.outline}
            />
            <Text variant="titleMedium" style={{ marginTop: 16 }}>
              Aucune notification
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.outline, marginTop: 8 }}
            >
              Vous n'avez pas de notifications pour le moment
            </Text>
          </View>
        }
        refreshing={isLoading}
        onRefresh={refetch}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  notificationCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  notificationContent: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  unreadTitle: {
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
});
