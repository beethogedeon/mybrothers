import { useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Button,
  Avatar,
  Chip,
  SegmentedButtons,
  ActivityIndicator,
  Dialog,
  Portal,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useIsReferent, usePlaceMembers, useUpdateMemberStatus } from '../../../src/hooks/useMembers';
import { Profile, UserStatus } from '../../../src/types/database';

type FilterStatus = 'pending' | 'active' | 'suspended' | 'all';

export default function ManageScreen() {
  const theme = useTheme();
  const { data: referentData, isLoading: referentLoading } = useIsReferent();
  const [selectedPlace, setSelectedPlace] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('pending');
  const [confirmDialog, setConfirmDialog] = useState<{
    visible: boolean;
    member: Profile | null;
    action: 'validate' | 'suspend' | 'activate';
  }>({ visible: false, member: null, action: 'validate' });

  const placeId = selectedPlace || referentData?.places?.[0]?.id || null;

  const { data: members, isLoading: membersLoading, refetch } = usePlaceMembers(
    placeId,
    filterStatus === 'all' ? undefined : filterStatus
  );
  const updateStatus = useUpdateMemberStatus();

  const handleStatusChange = (memberId: string, status: UserStatus) => {
    updateStatus.mutate(
      { memberId, status },
      {
        onSuccess: () => {
          setConfirmDialog({ visible: false, member: null, action: 'validate' });
          refetch();
        },
      }
    );
  };

  const openConfirmDialog = (member: Profile, action: 'validate' | 'suspend' | 'activate') => {
    setConfirmDialog({ visible: true, member, action });
  };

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

  const getInitials = (profile: Profile) => {
    const first = profile.first_name?.charAt(0) || '';
    const last = profile.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const renderMember = ({ item }: { item: Profile }) => (
    <Surface style={styles.memberCard} elevation={1}>
      <View style={styles.memberContent}>
        {item.avatar_url ? (
          <Avatar.Image size={56} source={{ uri: item.avatar_url }} />
        ) : (
          <Avatar.Text
            size={56}
            label={getInitials(item)}
            style={{ backgroundColor: theme.colors.primaryContainer }}
          />
        )}
        <View style={styles.memberInfo}>
          <Text variant="titleMedium">
            {item.first_name} {item.last_name}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
            {item.email}
          </Text>
          {item.profession && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {item.profession}
            </Text>
          )}
          <Chip
            mode="outlined"
            compact
            style={[styles.statusChip, { borderColor: getStatusColor(item.status) }]}
            textStyle={{ color: getStatusColor(item.status), fontSize: 11 }}
          >
            {getStatusLabel(item.status)}
          </Chip>
        </View>
      </View>
      <View style={styles.memberActions}>
        {item.status === 'pending' && (
          <>
            <Button
              mode="contained"
              compact
              onPress={() => openConfirmDialog(item, 'validate')}
              style={{ backgroundColor: theme.colors.primary }}
            >
              Valider
            </Button>
            <Button
              mode="outlined"
              compact
              onPress={() => openConfirmDialog(item, 'suspend')}
              textColor={theme.colors.error}
            >
              Refuser
            </Button>
          </>
        )}
        {item.status === 'active' && (
          <Button
            mode="outlined"
            compact
            onPress={() => openConfirmDialog(item, 'suspend')}
            textColor={theme.colors.error}
          >
            Suspendre
          </Button>
        )}
        {item.status === 'suspended' && (
          <Button
            mode="contained"
            compact
            onPress={() => openConfirmDialog(item, 'activate')}
          >
            Réactiver
          </Button>
        )}
      </View>
    </Surface>
  );

  if (referentLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (!referentData?.isReferent) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="shield-account-outline"
            size={64}
            color={theme.colors.outline}
          />
          <Text variant="titleMedium" style={{ marginTop: 16 }}>
            Accès réservé aux référents
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text variant="titleLarge">Gestion des membres</Text>
        {referentData.places.length > 1 && (
          <View style={styles.placeSelector}>
            {referentData.places.map((place: any) => (
              <Chip
                key={place.id}
                mode={placeId === place.id ? 'flat' : 'outlined'}
                selected={placeId === place.id}
                onPress={() => setSelectedPlace(place.id)}
                style={{ marginRight: 8 }}
              >
                {place.name}
              </Chip>
            ))}
          </View>
        )}
      </View>

      <SegmentedButtons
        value={filterStatus}
        onValueChange={(value) => setFilterStatus(value as FilterStatus)}
        buttons={[
          { value: 'pending', label: 'En attente' },
          { value: 'active', label: 'Actifs' },
          { value: 'suspended', label: 'Suspendus' },
          { value: 'all', label: 'Tous' },
        ]}
        style={styles.segmentedButtons}
      />

      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={renderMember}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons
              name="account-group-outline"
              size={64}
              color={theme.colors.outline}
            />
            <Text variant="titleMedium" style={{ marginTop: 16 }}>
              Aucun membre
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.outline, marginTop: 8 }}
            >
              {filterStatus === 'pending'
                ? 'Pas de membres en attente de validation'
                : 'Aucun membre dans cette catégorie'}
            </Text>
          </View>
        }
        refreshing={membersLoading}
        onRefresh={refetch}
      />

      <Portal>
        <Dialog
          visible={confirmDialog.visible}
          onDismiss={() => setConfirmDialog({ visible: false, member: null, action: 'validate' })}
        >
          <Dialog.Title>
            {confirmDialog.action === 'validate' && 'Valider le membre'}
            {confirmDialog.action === 'suspend' && 'Suspendre le membre'}
            {confirmDialog.action === 'activate' && 'Réactiver le membre'}
          </Dialog.Title>
          <Dialog.Content>
            <Text>
              {confirmDialog.action === 'validate' &&
                `Voulez-vous valider le compte de ${confirmDialog.member?.first_name} ${confirmDialog.member?.last_name} ?`}
              {confirmDialog.action === 'suspend' &&
                `Voulez-vous suspendre le compte de ${confirmDialog.member?.first_name} ${confirmDialog.member?.last_name} ?`}
              {confirmDialog.action === 'activate' &&
                `Voulez-vous réactiver le compte de ${confirmDialog.member?.first_name} ${confirmDialog.member?.last_name} ?`}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmDialog({ visible: false, member: null, action: 'validate' })}>
              Annuler
            </Button>
            <Button
              onPress={() => {
                if (confirmDialog.member) {
                  const newStatus: UserStatus =
                    confirmDialog.action === 'validate' || confirmDialog.action === 'activate'
                      ? 'active'
                      : 'suspended';
                  handleStatusChange(confirmDialog.member.id, newStatus);
                }
              }}
              loading={updateStatus.isPending}
            >
              Confirmer
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    padding: 16,
    gap: 12,
  },
  placeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  segmentedButtons: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  memberCard: {
    borderRadius: 12,
    padding: 16,
  },
  memberContent: {
    flexDirection: 'row',
    gap: 12,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  statusChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  memberActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
});
