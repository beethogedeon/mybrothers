import { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  Searchbar,
  Avatar,
  Chip,
  ActivityIndicator,
  SegmentedButtons,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAllMembers } from '../../../src/hooks/useMembers';
import { useAuth } from '../../../src/hooks/useAuth';
import { Profile } from '../../../src/types/database';

type SortOption = 'name' | 'place' | 'profession';

export default function DirectoryScreen() {
  const theme = useTheme();
  const { profile } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('name');

  const { data: members, isLoading, refetch } = useAllMembers(searchQuery);

  const sortedMembers = useMemo(() => {
    if (!members) return [];

    return [...members].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return `${a.last_name} ${a.first_name}`.localeCompare(
            `${b.last_name} ${b.first_name}`
          );
        case 'place':
          const placeA = a.gathering_places?.name || '';
          const placeB = b.gathering_places?.name || '';
          return placeA.localeCompare(placeB);
        case 'profession':
          return (a.profession || '').localeCompare(b.profession || '');
        default:
          return 0;
      }
    });
  }, [members, sortBy]);

  const getInitials = (member: Profile) => {
    const first = member.first_name?.charAt(0) || '';
    const last = member.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const handleMemberPress = (member: Profile & { gathering_places: any }) => {
    router.push({
      pathname: '/(app)/member/[id]',
      params: { id: member.id },
    });
  };

  const renderMember = ({ item }: { item: Profile & { gathering_places: any } }) => (
    <Surface
      style={styles.memberCard}
      elevation={1}
    >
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
          {item.profession && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {item.profession}
            </Text>
          )}
          {item.gathering_places && (
            <View style={styles.placeRow}>
              <MaterialCommunityIcons
                name="map-marker"
                size={14}
                color={theme.colors.outline}
              />
              <Text variant="bodySmall" style={{ color: theme.colors.outline, marginLeft: 4 }}>
                {item.gathering_places.name}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Surface>
  );

  // Check if user is active
  if (profile?.status !== 'active') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="account-lock-outline"
            size={64}
            color={theme.colors.outline}
          />
          <Text variant="titleMedium" style={{ marginTop: 16, textAlign: 'center' }}>
            Accès réservé aux membres actifs
          </Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.outline, marginTop: 8, textAlign: 'center' }}
          >
            Votre compte doit être validé pour accéder à l'annuaire.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Searchbar
          placeholder="Rechercher un membre..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />

        <SegmentedButtons
          value={sortBy}
          onValueChange={(value) => setSortBy(value as SortOption)}
          buttons={[
            { value: 'name', label: 'Nom' },
            { value: 'place', label: 'Lieu' },
            { value: 'profession', label: 'Profession' },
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
          data={sortedMembers}
          keyExtractor={(item) => item.id}
          renderItem={renderMember}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="account-search-outline"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                {searchQuery ? 'Aucun résultat' : 'Aucun membre'}
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.outline, marginTop: 8 }}
              >
                {searchQuery
                  ? 'Essayez avec d\'autres termes de recherche'
                  : 'L\'annuaire est vide pour le moment'}
              </Text>
            </View>
          }
          ListHeaderComponent={
            <Text variant="bodySmall" style={styles.resultCount}>
              {sortedMembers.length} membre{sortedMembers.length > 1 ? 's' : ''} trouvé
              {sortedMembers.length > 1 ? 's' : ''}
            </Text>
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
  segmentedButtons: {
    marginTop: 4,
  },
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
  memberCard: {
    borderRadius: 12,
    padding: 16,
  },
  memberContent: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
    paddingHorizontal: 24,
  },
});
