import { View, StyleSheet, FlatList } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  ActivityIndicator,
  Avatar,
  List,
  Divider,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAdminPlaces } from '../../../src/hooks/useAdmin';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../../src/lib/supabase';

export default function AdminReferentsScreen() {
  const theme = useTheme();

  const { data: places, isLoading: placesLoading } = useAdminPlaces();

  // Get all referents grouped by place
  const { data: referentsByPlace, isLoading: referentsLoading } = useQuery({
    queryKey: ['all-referents-by-place'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('place_referents')
        .select(`
          *,
          profiles (
            id,
            first_name,
            last_name,
            email,
            avatar_url
          ),
          gathering_places (
            id,
            name,
            country
          )
        `);

      if (error) throw error;

      // Group by place
      const grouped: Record<string, any[]> = {};
      data?.forEach((item: any) => {
        const placeId = item.gathering_place_id;
        if (!grouped[placeId]) {
          grouped[placeId] = [];
        }
        grouped[placeId].push(item);
      });

      return grouped;
    },
  });

  const isLoading = placesLoading || referentsLoading;

  const getInitials = (firstName: string, lastName: string) => {
    return ((firstName?.charAt(0) || '') + (lastName?.charAt(0) || '')).toUpperCase() || '?';
  };

  const renderPlace = ({ item: place }: { item: any }) => {
    const placeReferents = referentsByPlace?.[place.id] || [];

    return (
      <Surface style={styles.placeCard} elevation={1}>
        <List.Item
          title={place.name}
          description={`${place.country} • ${placeReferents.length} référent${placeReferents.length > 1 ? 's' : ''}`}
          left={(props) => (
            <View style={[styles.placeIcon, { backgroundColor: theme.colors.primaryContainer }]}>
              <MaterialCommunityIcons
                name="map-marker"
                size={24}
                color={theme.colors.primary}
              />
            </View>
          )}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.push(`/admin/referents/${place.id}`)}
          style={styles.placeHeader}
        />

        {placeReferents.length > 0 && (
          <View style={styles.referentsList}>
            <Divider />
            {placeReferents.map((ref: any, index: number) => (
              <View key={ref.id}>
                <View style={styles.referentRow}>
                  {ref.profiles.avatar_url ? (
                    <Avatar.Image size={32} source={{ uri: ref.profiles.avatar_url }} />
                  ) : (
                    <Avatar.Text
                      size={32}
                      label={getInitials(ref.profiles.first_name, ref.profiles.last_name)}
                      style={{ backgroundColor: theme.colors.secondaryContainer }}
                      labelStyle={{ fontSize: 12 }}
                    />
                  )}
                  <Text variant="bodyMedium" style={{ marginLeft: 12 }}>
                    {ref.profiles.first_name} {ref.profiles.last_name}
                  </Text>
                </View>
                {index < placeReferents.length - 1 && <Divider style={{ marginLeft: 56 }} />}
              </View>
            ))}
          </View>
        )}

        {placeReferents.length === 0 && (
          <View style={styles.noReferents}>
            <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
              Aucun référent assigné
            </Text>
          </View>
        )}
      </Surface>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Gestion des référents',
        }}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={places}
          keyExtractor={(item) => item.id}
          renderItem={renderPlace}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="account-star-outline"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                Aucun lieu
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.outline, marginTop: 8 }}
              >
                Créez d'abord des lieux de rassemblement
              </Text>
            </View>
          }
        />
      )}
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
  placeCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  placeHeader: {
    paddingVertical: 8,
  },
  placeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  referentsList: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  referentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 8,
  },
  noReferents: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
});
