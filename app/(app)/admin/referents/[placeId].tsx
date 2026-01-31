import { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  FAB,
  ActivityIndicator,
  Avatar,
  IconButton,
  Portal,
  Dialog,
  Button,
  Searchbar,
  List,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useGatheringPlace } from '../../../../src/hooks/useGatheringPlaces';
import {
  usePlaceReferents,
  useAllUsers,
  useAddReferent,
  useRemoveReferent,
} from '../../../../src/hooks/useAdmin';
import { Profile, PlaceReferent } from '../../../../src/types/database';

export default function PlaceReferentsScreen() {
  const theme = useTheme();
  const { placeId } = useLocalSearchParams<{ placeId: string }>();

  const { data: place } = useGatheringPlace(placeId);
  const { data: referents, isLoading, refetch } = usePlaceReferents(placeId);
  const { data: allUsers } = useAllUsers();
  const addReferent = useAddReferent();
  const removeReferent = useRemoveReferent();

  const [dialogVisible, setDialogVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter users who are not already referents
  const availableUsers = allUsers?.filter(
    (user) =>
      user.status === 'active' &&
      !referents?.some((r) => r.profile_id === user.id) &&
      (user.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getInitials = (profile: Profile) => {
    const first = profile.first_name?.charAt(0) || '';
    const last = profile.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const handleAddReferent = async (user: Profile) => {
    try {
      await addReferent.mutateAsync({
        profile_id: user.id,
        gathering_place_id: placeId,
      });
      setDialogVisible(false);
      Alert.alert('Succès', `${user.first_name} ${user.last_name} est maintenant référent`);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  const handleRemoveReferent = (referent: PlaceReferent & { profiles: Profile }) => {
    Alert.alert(
      'Retirer le référent',
      `Voulez-vous retirer ${referent.profiles.first_name} ${referent.profiles.last_name} de la liste des référents ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer',
          style: 'destructive',
          onPress: () => {
            removeReferent.mutate(
              {
                referent_id: referent.id,
                profile_id: referent.profile_id,
                gathering_place_id: placeId,
              },
              {
                onError: (error: any) => Alert.alert('Erreur', error.message),
              }
            );
          },
        },
      ]
    );
  };

  const renderReferent = ({ item }: { item: PlaceReferent & { profiles: Profile } }) => (
    <Surface style={styles.referentCard} elevation={1}>
      <View style={styles.referentContent}>
        {item.profiles.avatar_url ? (
          <Avatar.Image size={48} source={{ uri: item.profiles.avatar_url }} />
        ) : (
          <Avatar.Text
            size={48}
            label={getInitials(item.profiles)}
            style={{ backgroundColor: theme.colors.primaryContainer }}
          />
        )}
        <View style={styles.referentInfo}>
          <Text variant="titleMedium">
            {item.profiles.first_name} {item.profiles.last_name}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
            {item.profiles.email}
          </Text>
        </View>
        <IconButton
          icon="account-minus"
          iconColor={theme.colors.error}
          onPress={() => handleRemoveReferent(item)}
        />
      </View>
    </Surface>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: `Référents - ${place?.name || ''}`,
        }}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={referents}
          keyExtractor={(item) => item.id}
          renderItem={renderReferent}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="account-star-outline"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                Aucun référent
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.outline, marginTop: 8 }}
              >
                Ajoutez des référents pour ce lieu
              </Text>
            </View>
          }
          refreshing={isLoading}
          onRefresh={refetch}
        />
      )}

      <FAB
        icon="account-plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => setDialogVisible(true)}
        color={theme.colors.onPrimary}
      />

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
          style={{ maxHeight: '80%' }}
        >
          <Dialog.Title>Ajouter un référent</Dialog.Title>
          <Dialog.Content>
            <Searchbar
              placeholder="Rechercher un membre..."
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.dialogSearchbar}
            />
          </Dialog.Content>
          <Dialog.ScrollArea style={{ maxHeight: 300 }}>
            {availableUsers && availableUsers.length > 0 ? (
              availableUsers.slice(0, 10).map((user) => (
                <View key={user.id}>
                  <List.Item
                    title={`${user.first_name} ${user.last_name}`}
                    description={user.email}
                    left={() =>
                      user.avatar_url ? (
                        <Avatar.Image size={40} source={{ uri: user.avatar_url }} />
                      ) : (
                        <Avatar.Text
                          size={40}
                          label={getInitials(user)}
                          style={{ backgroundColor: theme.colors.secondaryContainer }}
                        />
                      )
                    }
                    onPress={() => handleAddReferent(user)}
                  />
                  <Divider />
                </View>
              ))
            ) : (
              <View style={styles.noResults}>
                <Text style={{ color: theme.colors.outline }}>
                  {searchQuery ? 'Aucun membre trouvé' : 'Aucun membre disponible'}
                </Text>
              </View>
            )}
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Fermer</Button>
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
  listContent: {
    padding: 16,
    gap: 12,
  },
  referentCard: {
    borderRadius: 12,
  },
  referentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  referentInfo: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  dialogSearchbar: {
    marginBottom: 8,
  },
  noResults: {
    padding: 24,
    alignItems: 'center',
  },
});
