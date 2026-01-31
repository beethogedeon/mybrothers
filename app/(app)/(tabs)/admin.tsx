import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Surface, useTheme, List, Badge, ActivityIndicator, Divider } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../src/hooks/useAuth';
import { useAdminStats } from '../../../src/hooks/useAdmin';

export default function AdminScreen() {
  const theme = useTheme();
  const { profile } = useAuth();
  const { data: stats, isLoading } = useAdminStats();

  // Check if user is admin
  if (profile?.role !== 'admin') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
        <View style={styles.accessDenied}>
          <MaterialCommunityIcons
            name="shield-lock-outline"
            size={64}
            color={theme.colors.error}
          />
          <Text variant="titleMedium" style={{ marginTop: 16, textAlign: 'center' }}>
            Accès réservé aux administrateurs
          </Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.outline, marginTop: 8, textAlign: 'center' }}
          >
            Vous n'avez pas les permissions nécessaires pour accéder à cette section.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text variant="headlineMedium" style={styles.title}>
          Administration
        </Text>

        {/* Stats Cards */}
        {isLoading ? (
          <ActivityIndicator style={{ marginVertical: 20 }} />
        ) : (
          <View style={styles.statsContainer}>
            <Surface style={[styles.statCard, { backgroundColor: theme.colors.primaryContainer }]} elevation={1}>
              <Text variant="headlineLarge" style={{ color: theme.colors.onPrimaryContainer }}>
                {stats?.totalUsers || 0}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onPrimaryContainer }}>
                Utilisateurs
              </Text>
            </Surface>

            <Surface style={[styles.statCard, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={1}>
              <Text variant="headlineLarge" style={{ color: theme.colors.onTertiaryContainer }}>
                {stats?.pendingUsers || 0}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onTertiaryContainer }}>
                En attente
              </Text>
            </Surface>

            <Surface style={[styles.statCard, { backgroundColor: theme.colors.secondaryContainer }]} elevation={1}>
              <Text variant="headlineLarge" style={{ color: theme.colors.onSecondaryContainer }}>
                {stats?.totalPlaces || 0}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSecondaryContainer }}>
                Lieux
              </Text>
            </Surface>
          </View>
        )}

        {/* Menu Items */}
        <Surface style={styles.menuCard} elevation={1}>
          <List.Section>
            <List.Subheader>Gestion</List.Subheader>

            <List.Item
              title="Lieux de rassemblement"
              description="Ajouter, modifier ou supprimer des lieux"
              left={(props) => <List.Icon {...props} icon="map-marker-multiple" />}
              right={(props) => (
                <View style={styles.badgeContainer}>
                  <Badge style={{ backgroundColor: theme.colors.primary }}>
                    {stats?.totalPlaces || 0}
                  </Badge>
                  <List.Icon {...props} icon="chevron-right" />
                </View>
              )}
              onPress={() => router.push('/admin/places')}
            />
            <Divider />

            <List.Item
              title="Utilisateurs"
              description="Gérer les comptes et les rôles"
              left={(props) => <List.Icon {...props} icon="account-group" />}
              right={(props) => (
                <View style={styles.badgeContainer}>
                  {(stats?.pendingUsers || 0) > 0 && (
                    <Badge style={{ backgroundColor: theme.colors.tertiary }}>
                      {stats?.pendingUsers}
                    </Badge>
                  )}
                  <List.Icon {...props} icon="chevron-right" />
                </View>
              )}
              onPress={() => router.push('/admin/users')}
            />
            <Divider />

            <List.Item
              title="Référents"
              description="Assigner des référents aux lieux"
              left={(props) => <List.Icon {...props} icon="account-star" />}
              right={(props) => (
                <View style={styles.badgeContainer}>
                  <Badge style={{ backgroundColor: theme.colors.secondary }}>
                    {stats?.totalReferents || 0}
                  </Badge>
                  <List.Icon {...props} icon="chevron-right" />
                </View>
              )}
              onPress={() => router.push('/admin/referents')}
            />
          </List.Section>
        </Surface>

        {/* Quick Actions */}
        <Surface style={styles.menuCard} elevation={1}>
          <List.Section>
            <List.Subheader>Actions rapides</List.Subheader>

            <List.Item
              title="Ajouter un lieu"
              left={(props) => (
                <List.Icon {...props} icon="plus-circle" color={theme.colors.primary} />
              )}
              onPress={() => router.push('/admin/place/new')}
            />
            <Divider />

            <List.Item
              title="Valider les membres en attente"
              description={`${stats?.pendingUsers || 0} en attente`}
              left={(props) => (
                <List.Icon {...props} icon="account-check" color={theme.colors.tertiary} />
              )}
              onPress={() => router.push('/admin/users?filter=pending')}
            />
          </List.Section>
        </Surface>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  menuCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});
