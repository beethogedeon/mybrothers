import { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import {
  Text,
  Surface,
  Button,
  Avatar,
  Divider,
  List,
  useTheme,
  Chip,
  ActivityIndicator,
  Portal,
  Dialog,
  TextInput,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../../src/hooks/useAuth';
import { useGatheringPlace } from '../../../src/hooks/useGatheringPlaces';
import { useAvatarUpload } from '../../../src/hooks/useAvatar';
import { supabase } from '../../../src/lib/supabase';

export default function ProfileScreen() {
  const theme = useTheme();
  const { profile, signOut, refreshProfile } = useAuth();
  const { data: gatheringPlace } = useGatheringPlace(profile?.gathering_place_id || '');
  const { pickImage, uploadAvatar, removeAvatar, uploading } = useAvatarUpload();

  const [editDialog, setEditDialog] = useState(false);
  const [editField, setEditField] = useState<'phone' | 'profession' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAvatarPress = async () => {
    try {
      const image = await pickImage();
      if (image) {
        await uploadAvatar(image.uri);
        Alert.alert('Succès', 'Photo de profil mise à jour');
      }
    } catch (error: any) {
      Alert.alert('Erreur', error.message || 'Impossible de mettre à jour la photo');
    }
  };

  const handleRemoveAvatar = async () => {
    Alert.alert(
      'Supprimer la photo',
      'Voulez-vous vraiment supprimer votre photo de profil ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeAvatar();
              Alert.alert('Succès', 'Photo de profil supprimée');
            } catch (error: any) {
              Alert.alert('Erreur', error.message);
            }
          },
        },
      ]
    );
  };

  const openEditDialog = (field: 'phone' | 'profession') => {
    setEditField(field);
    setEditValue(profile?.[field] || '');
    setEditDialog(true);
  };

  const handleSaveField = async () => {
    if (!profile || !editField) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [editField]: editValue || null })
        .eq('id', profile.id);

      if (error) throw error;

      await refreshProfile();
      setEditDialog(false);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setSaving(false);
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

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Administrateur',
      referent: 'Référent',
      user: 'Membre',
    };
    return labels[role] || role;
  };

  const getInitials = () => {
    if (!profile) return '?';
    const first = profile.first_name?.charAt(0) || '';
    const last = profile.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || '?';
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: signOut,
        },
      ]
    );
  };

  if (!profile) {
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
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.profileCard} elevation={2}>
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={handleAvatarPress} disabled={uploading}>
              <View style={styles.avatarContainer}>
                {uploading ? (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: theme.colors.primaryContainer }]}>
                    <ActivityIndicator />
                  </View>
                ) : profile.avatar_url ? (
                  <Avatar.Image size={100} source={{ uri: profile.avatar_url }} />
                ) : (
                  <Avatar.Text
                    size={100}
                    label={getInitials()}
                    style={{ backgroundColor: theme.colors.primaryContainer }}
                  />
                )}
                <View style={[styles.editBadge, { backgroundColor: theme.colors.primary }]}>
                  <MaterialCommunityIcons name="camera" size={16} color="white" />
                </View>
              </View>
            </TouchableOpacity>

            {profile.avatar_url && (
              <Button
                mode="text"
                compact
                onPress={handleRemoveAvatar}
                textColor={theme.colors.error}
                style={styles.removeButton}
              >
                Supprimer la photo
              </Button>
            )}
          </View>

          <View style={styles.nameSection}>
            <Text variant="headlineSmall" style={styles.name}>
              {profile.first_name} {profile.last_name}
            </Text>
            <Chip
              mode="outlined"
              compact
              style={[styles.statusChip, { borderColor: getStatusColor(profile.status) }]}
              textStyle={{ color: getStatusColor(profile.status) }}
            >
              {getStatusLabel(profile.status)}
            </Chip>
          </View>

          {profile.status === 'pending' && (
            <Surface style={[styles.pendingBanner, { backgroundColor: theme.colors.tertiaryContainer }]} elevation={0}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={20}
                color={theme.colors.onTertiaryContainer}
              />
              <Text style={{ color: theme.colors.onTertiaryContainer, flex: 1, marginLeft: 8 }}>
                Votre compte est en attente de validation par un référent.
              </Text>
            </Surface>
          )}
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <List.Section>
            <List.Subheader>Informations personnelles</List.Subheader>

            <List.Item
              title="Email"
              description={profile.email}
              left={(props) => <List.Icon {...props} icon="email-outline" />}
            />
            <Divider />

            <List.Item
              title="Téléphone"
              description={profile.phone || 'Non renseigné'}
              left={(props) => <List.Icon {...props} icon="phone-outline" />}
              right={() => (
                <Button mode="text" compact onPress={() => openEditDialog('phone')}>
                  Modifier
                </Button>
              )}
            />
            <Divider />

            <List.Item
              title="Profession"
              description={profile.profession || 'Non renseignée'}
              left={(props) => <List.Icon {...props} icon="briefcase-outline" />}
              right={() => (
                <Button mode="text" compact onPress={() => openEditDialog('profession')}>
                  Modifier
                </Button>
              )}
            />
            <Divider />

            <List.Item
              title="Rôle"
              description={getRoleLabel(profile.role)}
              left={(props) => <List.Icon {...props} icon="shield-account-outline" />}
            />
          </List.Section>
        </Surface>

        {gatheringPlace && (
          <Surface style={styles.infoCard} elevation={1}>
            <List.Section>
              <List.Subheader>Lieu de rassemblement</List.Subheader>

              <List.Item
                title={gatheringPlace.name}
                description={gatheringPlace.address || gatheringPlace.country}
                left={(props) => <List.Icon {...props} icon="map-marker" />}
              />

              {gatheringPlace.contact_numbers && gatheringPlace.contact_numbers.length > 0 && (
                <>
                  <Divider />
                  <List.Item
                    title="Contact"
                    description={gatheringPlace.contact_numbers.join(', ')}
                    left={(props) => <List.Icon {...props} icon="phone" />}
                  />
                </>
              )}
            </List.Section>
          </Surface>
        )}

        <Button
          mode="outlined"
          onPress={handleSignOut}
          style={styles.signOutButton}
          textColor={theme.colors.error}
          icon="logout"
        >
          Se déconnecter
        </Button>
      </ScrollView>

      <Portal>
        <Dialog visible={editDialog} onDismiss={() => setEditDialog(false)}>
          <Dialog.Title>
            {editField === 'phone' ? 'Modifier le téléphone' : 'Modifier la profession'}
          </Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label={editField === 'phone' ? 'Téléphone' : 'Profession'}
              value={editValue}
              onChangeText={setEditValue}
              keyboardType={editField === 'phone' ? 'phone-pad' : 'default'}
              autoFocus
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditDialog(false)}>Annuler</Button>
            <Button onPress={handleSaveField} loading={saving}>
              Enregistrer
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
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  profileCard: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    marginTop: 8,
  },
  nameSection: {
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  name: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statusChip: {
    alignSelf: 'center',
  },
  pendingBanner: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  signOutButton: {
    marginTop: 8,
    borderColor: 'transparent',
  },
});
