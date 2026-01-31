import { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Searchbar,
  ActivityIndicator,
  Avatar,
  Chip,
  Menu,
  IconButton,
  SegmentedButtons,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  useAllUsers,
  useUpdateUserRole,
  useUpdateUserStatus,
} from '../../../src/hooks/useAdmin';
import { Profile, UserRole, UserStatus } from '../../../src/types/database';

type FilterType = 'all' | 'pending' | 'active' | 'suspended';

export default function AdminUsersScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ filter?: string }>();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterType>(
    (params.filter as FilterType) || 'all'
  );
  const [menuVisible, setMenuVisible] = useState<string | null>(null);

  const { data: users, isLoading, refetch } = useAllUsers(searchQuery);
  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();

  const filteredUsers = users?.filter((user) => {
    if (filterStatus === 'all') return true;
    return user.status === filterStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return theme.colors.primary;
      case 'pending':
        return theme.colors.tertiary;
      case 'suspended':
        return theme.colors.error;
      default:
        return theme.colors.outline;
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: 'En attente',
      active: 'Actif',
      suspended: 'Suspendu',
    };
    return labels[status] || status;
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Admin',
      referent: 'Référent',
      user: 'Membre',
    };
    return labels[role] || role;
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return theme.colors.error;
      case 'referent':
        return theme.colors.tertiary;
      default:
        return theme.colors.outline;
    }
  };

  const getInitials = (user: Profile) => {
    const first = user.first_name?.charAt(0) || '';
    const last = user.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const handleChangeStatus = (user: Profile, newStatus: UserStatus) => {
    Alert.alert(
      'Changer le statut',
      `Voulez-vous passer ${user.first_name} ${user.last_name} en "${getStatusLabel(newStatus)}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => {
            updateStatus.mutate(
              { userId: user.id, status: newStatus },
              {
                onSuccess: () => Alert.alert('Succès', 'Statut mis à jour'),
                onError: (error: any) => Alert.alert('Erreur', error.message),
              }
            );
          },
        },
      ]
    );
  };

  const handleChangeRole = (user: Profile, newRole: UserRole) => {
    Alert.alert(
      'Changer le rôle',
      `Voulez-vous passer ${user.first_name} ${user.last_name} en "${getRoleLabel(newRole)}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => {
            updateRole.mutate(
              { userId: user.id, role: newRole },
              {
                onSuccess: () => Alert.alert('Succès', 'Rôle mis à jour'),
                onError: (error: any) => Alert.alert('Erreur', error.message),
              }
            );
          },
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: Profile & { gathering_places: any } }) => (
    <Surface style={styles.userCard} elevation={1}>
      <View style={styles.userContent}>
        {item.avatar_url ? (
          <Avatar.Image size={56} source={{ uri: item.avatar_url }} />
        ) : (
          <Avatar.Text
            size={56}
            label={getInitials(item)}
            style={{ backgroundColor: theme.colors.primaryContainer }}
          />
        )}
        <View style={styles.userInfo}>
          <Text variant="titleMedium">
            {item.first_name} {item.last_name}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
            {item.email}
          </Text>
          {item.gathering_places && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {item.gathering_places.name}
            </Text>
          )}
          <View style={styles.chipRow}>
            <Chip
              mode="outlined"
              compact
              style={{ borderColor: getStatusColor(item.status) }}
              textStyle={{ color: getStatusColor(item.status), fontSize: 10 }}
            >
              {getStatusLabel(item.status)}
            </Chip>
            <Chip
              mode="outlined"
              compact
              style={{ borderColor: getRoleColor(item.role) }}
              textStyle={{ color: getRoleColor(item.role), fontSize: 10 }}
            >
              {getRoleLabel(item.role)}
            </Chip>
          </View>
        </View>
        <Menu
          visible={menuVisible === item.id}
          onDismiss={() => setMenuVisible(null)}
          anchor={
            <IconButton
              icon="dots-vertical"
              onPress={() => setMenuVisible(item.id)}
            />
          }
        >
          <Menu.Item
            title="Statut"
            disabled
            titleStyle={{ fontWeight: 'bold', color: theme.colors.onSurface }}
          />
          {item.status !== 'active' && (
            <Menu.Item
              leadingIcon="check-circle"
              onPress={() => {
                setMenuVisible(null);
                handleChangeStatus(item, 'active');
              }}
              title="Activer"
            />
          )}
          {item.status !== 'pending' && (
            <Menu.Item
              leadingIcon="clock-outline"
              onPress={() => {
                setMenuVisible(null);
                handleChangeStatus(item, 'pending');
              }}
              title="En attente"
            />
          )}
          {item.status !== 'suspended' && (
            <Menu.Item
              leadingIcon="cancel"
              onPress={() => {
                setMenuVisible(null);
                handleChangeStatus(item, 'suspended');
              }}
              title="Suspendre"
              titleStyle={{ color: theme.colors.error }}
            />
          )}
          <Divider />
          <Menu.Item
            title="Rôle"
            disabled
            titleStyle={{ fontWeight: 'bold', color: theme.colors.onSurface }}
          />
          {item.role !== 'user' && (
            <Menu.Item
              leadingIcon="account"
              onPress={() => {
                setMenuVisible(null);
                handleChangeRole(item, 'user');
              }}
              title="Membre"
            />
          )}
          {item.role !== 'referent' && (
            <Menu.Item
              leadingIcon="account-star"
              onPress={() => {
                setMenuVisible(null);
                handleChangeRole(item, 'referent');
              }}
              title="Référent"
            />
          )}
          {item.role !== 'admin' && (
            <Menu.Item
              leadingIcon="shield-crown"
              onPress={() => {
                setMenuVisible(null);
                handleChangeRole(item, 'admin');
              }}
              title="Admin"
              titleStyle={{ color: theme.colors.error }}
            />
          )}
        </Menu>
      </View>
    </Surface>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Gestion des utilisateurs',
        }}
      />

      <View style={styles.header}>
        <Searchbar
          placeholder="Rechercher un utilisateur..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />

        <SegmentedButtons
          value={filterStatus}
          onValueChange={(v) => setFilterStatus(v as FilterType)}
          buttons={[
            { value: 'all', label: 'Tous' },
            { value: 'pending', label: 'Attente' },
            { value: 'active', label: 'Actifs' },
            { value: 'suspended', label: 'Suspendus' },
          ]}
          style={styles.segmentedButtons}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={renderUser}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <Text variant="bodySmall" style={styles.resultCount}>
              {filteredUsers?.length || 0} utilisateur{(filteredUsers?.length || 0) > 1 ? 's' : ''}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="account-search-outline"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                Aucun utilisateur
              </Text>
            </View>
          }
          refreshing={isLoading}
          onRefresh={refetch}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    gap: 12,
  },
  searchbar: {
    elevation: 0,
  },
  segmentedButtons: {},
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
    gap: 12,
  },
  resultCount: {
    marginBottom: 8,
    opacity: 0.7,
  },
  userCard: {
    borderRadius: 12,
  },
  userContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
});
