import { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Searchbar,
  FAB,
  ActivityIndicator,
  IconButton,
  Menu,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAdminPlaces, useDeletePlace } from '../../../src/hooks/useAdmin';
import { GatheringPlace } from '../../../src/types/database';

export default function AdminPlacesScreen() {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [menuVisible, setMenuVisible] = useState<string | null>(null);

  const { data: places, isLoading, refetch } = useAdminPlaces();
  const deletePlace = useDeletePlace();

  const filteredPlaces = places?.filter(
    (place) =>
      place.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      place.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (place as any).region?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (place as any).city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      place.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (place: GatheringPlace) => {
    Alert.alert(
      'Supprimer le lieu',
      `Voulez-vous vraiment supprimer "${place.name}" ?\n\nCette action supprimera également tous les horaires et référents associés.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deletePlace.mutate(place.id, {
              onSuccess: () => {
                Alert.alert('Succès', 'Lieu supprimé avec succès');
              },
              onError: (error: any) => {
                Alert.alert('Erreur', error.message);
              },
            });
          },
        },
      ]
    );
  };

  const renderPlace = ({ item }: { item: GatheringPlace }) => (
    <Surface style={styles.placeCard} elevation={1}>
      <View style={styles.placeContent}>
        <View style={styles.placeIcon}>
          <MaterialCommunityIcons
            name="map-marker"
            size={24}
            color={theme.colors.primary}
          />
        </View>
        <View style={styles.placeInfo}>
          <Text variant="titleMedium">{item.name}</Text>
          <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
            {[item.city, (item as any).region, item.country].filter(Boolean).join(', ')}
          </Text>
          {item.address && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
              {item.address}
            </Text>
          )}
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
            leadingIcon="pencil"
            onPress={() => {
              setMenuVisible(null);
              router.push(`/admin/place/${item.id}`);
            }}
            title="Modifier"
          />
          <Menu.Item
            leadingIcon="calendar-clock"
            onPress={() => {
              setMenuVisible(null);
              router.push(`/admin/schedules/${item.id}`);
            }}
            title="Horaires"
          />
          <Menu.Item
            leadingIcon="account-star"
            onPress={() => {
              setMenuVisible(null);
              router.push(`/admin/referents/${item.id}`);
            }}
            title="Référents"
          />
          <Divider />
          <Menu.Item
            leadingIcon="delete"
            onPress={() => {
              setMenuVisible(null);
              handleDelete(item);
            }}
            title="Supprimer"
            titleStyle={{ color: theme.colors.error }}
          />
        </Menu>
      </View>
    </Surface>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Lieux de rassemblement',
        }}
      />

      <View style={styles.header}>
        <Searchbar
          placeholder="Rechercher un lieu..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredPlaces}
          keyExtractor={(item) => item.id}
          renderItem={renderPlace}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="map-marker-off"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                {searchQuery ? 'Aucun résultat' : 'Aucun lieu'}
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.outline, marginTop: 8 }}
              >
                {searchQuery
                  ? 'Essayez avec d\'autres termes'
                  : 'Ajoutez votre premier lieu de rassemblement'}
              </Text>
            </View>
          }
          refreshing={isLoading}
          onRefresh={refetch}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => router.push('/admin/place/new')}
        color={theme.colors.onPrimary}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  searchbar: {
    elevation: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    gap: 12,
  },
  placeCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  placeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  placeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(21, 101, 192, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeInfo: {
    flex: 1,
    gap: 2,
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
});
