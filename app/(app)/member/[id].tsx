import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import {
  Text,
  Surface,
  Avatar,
  Divider,
  List,
  useTheme,
  Button,
  ActivityIndicator,
} from 'react-native-paper';
import { useLocalSearchParams, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { supabase } from '../../../src/lib/supabase';
import { Profile } from '../../../src/types/database';

export default function MemberDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: member, isLoading, error } = useQuery({
    queryKey: ['member', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          gathering_places (
            id,
            name,
            country,
            address
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return data as Profile & { gathering_places: any };
    },
    enabled: !!id,
  });

  const getInitials = () => {
    if (!member) return '?';
    const first = member.first_name?.charAt(0) || '';
    const last = member.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const callPhone = () => {
    if (member?.phone) {
      Linking.openURL(`tel:${member.phone}`);
    }
  };

  const sendEmail = () => {
    if (member?.email) {
      Linking.openURL(`mailto:${member.email}`);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Stack.Screen options={{ title: 'Chargement...' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !member) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Stack.Screen options={{ title: 'Erreur' }} />
        <View style={styles.loadingContainer}>
          <MaterialCommunityIcons
            name="account-alert-outline"
            size={64}
            color={theme.colors.error}
          />
          <Text style={{ color: theme.colors.error, marginTop: 16 }}>
            Membre introuvable
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen options={{ title: `${member.first_name} ${member.last_name}` }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.profileCard} elevation={2}>
          {member.avatar_url ? (
            <Avatar.Image size={120} source={{ uri: member.avatar_url }} />
          ) : (
            <Avatar.Text
              size={120}
              label={getInitials()}
              style={{ backgroundColor: theme.colors.primaryContainer }}
            />
          )}

          <Text variant="headlineMedium" style={styles.name}>
            {member.first_name} {member.last_name}
          </Text>

          {member.profession && (
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
              {member.profession}
            </Text>
          )}

          <View style={styles.actionButtons}>
            {member.phone && (
              <Button
                mode="contained"
                icon="phone"
                onPress={callPhone}
                style={styles.actionButton}
              >
                Appeler
              </Button>
            )}
            <Button
              mode="outlined"
              icon="email"
              onPress={sendEmail}
              style={styles.actionButton}
            >
              Email
            </Button>
          </View>
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <List.Section>
            <List.Subheader>Coordonnées</List.Subheader>

            <List.Item
              title="Email"
              description={member.email}
              left={(props) => <List.Icon {...props} icon="email-outline" />}
            />

            {member.phone && (
              <>
                <Divider />
                <List.Item
                  title="Téléphone"
                  description={member.phone}
                  left={(props) => <List.Icon {...props} icon="phone-outline" />}
                />
              </>
            )}
          </List.Section>
        </Surface>

        {member.gathering_places && (
          <Surface style={styles.infoCard} elevation={1}>
            <List.Section>
              <List.Subheader>Lieu de rassemblement</List.Subheader>

              <List.Item
                title={member.gathering_places.name}
                description={member.gathering_places.address || member.gathering_places.country}
                left={(props) => <List.Icon {...props} icon="map-marker" />}
              />
            </List.Section>
          </Surface>
        )}
      </ScrollView>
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
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  profileCard: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  name: {
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    minWidth: 120,
  },
  infoCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
});
