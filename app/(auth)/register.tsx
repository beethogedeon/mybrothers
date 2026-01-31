import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button, Surface, useTheme, Menu } from 'react-native-paper';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/hooks/useAuth';
import { useGatheringPlaces } from '../../src/hooks/useGatheringPlaces';

const registerSchema = z.object({
  firstName: z.string().min(2, 'Le prénom doit contenir au moins 2 caractères'),
  lastName: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
  confirmPassword: z.string(),
  profession: z.string().optional(),
  gatheringPlaceId: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmPassword'],
});

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const theme = useTheme();
  const { signUp } = useAuth();
  const { data: places, isLoading: placesLoading } = useGatheringPlaces();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      profession: '',
      gatheringPlaceId: '',
    },
  });

  const selectedPlaceId = watch('gatheringPlaceId');
  const selectedPlace = places?.find((p) => p.id === selectedPlaceId);

  const onSubmit = async (data: RegisterFormData) => {
    setLoading(true);
    setError(null);

    const { error: signUpError } = await signUp(data.email, data.password, {
      first_name: data.firstName,
      last_name: data.lastName,
      gathering_place_id: data.gatheringPlaceId || undefined,
      profession: data.profession || undefined,
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
    } else {
      router.replace('/(app)/(tabs)');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Surface style={styles.surface} elevation={2}>
            <Text variant="headlineMedium" style={styles.title}>
              Inscription
            </Text>
            <Text variant="bodyMedium" style={styles.subtitle}>
              Rejoignez l'Annuaire & Rassemblement Chrétien
            </Text>

            {error && (
              <Text style={[styles.errorText, { color: theme.colors.error }]}>
                {error}
              </Text>
            )}

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Controller
                  control={control}
                  name="firstName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Prénom"
                      mode="outlined"
                      autoCapitalize="words"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={!!errors.firstName}
                    />
                  )}
                />
                {errors.firstName && (
                  <Text style={[styles.fieldError, { color: theme.colors.error }]}>
                    {errors.firstName.message}
                  </Text>
                )}
              </View>

              <View style={styles.halfInput}>
                <Controller
                  control={control}
                  name="lastName"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      label="Nom"
                      mode="outlined"
                      autoCapitalize="words"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={!!errors.lastName}
                    />
                  )}
                />
                {errors.lastName && (
                  <Text style={[styles.fieldError, { color: theme.colors.error }]}>
                    {errors.lastName.message}
                  </Text>
                )}
              </View>
            </View>

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Email"
                  mode="outlined"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={!!errors.email}
                  style={styles.input}
                />
              )}
            />
            {errors.email && (
              <Text style={[styles.fieldError, { color: theme.colors.error }]}>
                {errors.email.message}
              </Text>
            )}

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Mot de passe"
                  mode="outlined"
                  secureTextEntry
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={!!errors.password}
                  style={styles.input}
                />
              )}
            />
            {errors.password && (
              <Text style={[styles.fieldError, { color: theme.colors.error }]}>
                {errors.password.message}
              </Text>
            )}

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Confirmer le mot de passe"
                  mode="outlined"
                  secureTextEntry
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={!!errors.confirmPassword}
                  style={styles.input}
                />
              )}
            />
            {errors.confirmPassword && (
              <Text style={[styles.fieldError, { color: theme.colors.error }]}>
                {errors.confirmPassword.message}
              </Text>
            )}

            <Controller
              control={control}
              name="profession"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Profession (optionnel)"
                  mode="outlined"
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  style={styles.input}
                />
              )}
            />

            <View style={styles.input}>
              <Menu
                visible={menuVisible}
                onDismiss={() => setMenuVisible(false)}
                anchor={
                  <TextInput
                    label="Lieu de rassemblement"
                    mode="outlined"
                    value={selectedPlace?.name || ''}
                    onFocus={() => setMenuVisible(true)}
                    showSoftInputOnFocus={false}
                    right={
                      <TextInput.Icon
                        icon={menuVisible ? 'chevron-up' : 'chevron-down'}
                        onPress={() => setMenuVisible(!menuVisible)}
                      />
                    }
                  />
                }
                style={styles.menu}
              >
                <Menu.Item
                  onPress={() => {
                    setValue('gatheringPlaceId', '');
                    setMenuVisible(false);
                  }}
                  title="Aucun lieu sélectionné"
                />
                {places?.map((place) => (
                  <Menu.Item
                    key={place.id}
                    onPress={() => {
                      setValue('gatheringPlaceId', place.id);
                      setMenuVisible(false);
                    }}
                    title={`${place.name} - ${place.country}`}
                  />
                ))}
              </Menu>
            </View>

            <Button
              mode="contained"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              disabled={loading || placesLoading}
              style={styles.button}
            >
              S'inscrire
            </Button>

            <View style={styles.linkContainer}>
              <Text variant="bodyMedium">Déjà inscrit ? </Text>
              <Link href="/(auth)/login" asChild>
                <Button mode="text" compact>
                  Se connecter
                </Button>
              </Link>
            </View>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  surface: {
    padding: 24,
    borderRadius: 12,
  },
  title: {
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 24,
    opacity: 0.7,
  },
  errorText: {
    textAlign: 'center',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  halfInput: {
    flex: 1,
  },
  input: {
    marginBottom: 8,
  },
  fieldError: {
    fontSize: 12,
    marginBottom: 8,
    marginLeft: 4,
  },
  menu: {
    width: '100%',
  },
  button: {
    marginTop: 16,
    paddingVertical: 4,
  },
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
});
