import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  TextInput,
  Button,
  ActivityIndicator,
  Chip,
  IconButton,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Country, State, ICountry, IState } from 'country-state-city';
import { useGatheringPlace } from '../../../../src/hooks/useGatheringPlaces';
import { useCreatePlace, useUpdatePlace } from '../../../../src/hooks/useAdmin';
import CountryStatePicker from '../../../../src/components/CountryStatePicker';
import MapLocationPicker from '../../../../src/components/MapLocationPicker';

const placeSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  country: z.string().min(2, 'Le pays est requis'),
  countryCode: z.string().optional(),
  region: z.string().optional(),
  regionCode: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
});

type PlaceFormData = z.infer<typeof placeSchema>;

export default function PlaceFormScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  const { data: place, isLoading: placeLoading } = useGatheringPlace(isNew ? '' : id);
  const createPlace = useCreatePlace();
  const updatePlace = useUpdatePlace();

  const [contactNumbers, setContactNumbers] = useState<string[]>([]);
  const [newContact, setNewContact] = useState('');

  // Country and State selection
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStateCode, setSelectedStateCode] = useState('');

  // Map picker
  const [mapPickerVisible, setMapPickerVisible] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PlaceFormData>({
    resolver: zodResolver(placeSchema),
    defaultValues: {
      name: '',
      country: '',
      countryCode: '',
      region: '',
      regionCode: '',
      city: '',
      address: '',
      latitude: '',
      longitude: '',
    },
  });

  useEffect(() => {
    if (place && !isNew) {
      setValue('name', place.name);
      setValue('country', place.country);
      setValue('address', place.address || '');
      setContactNumbers(place.contact_numbers || []);

      // Set country from existing data
      setSelectedCountry(place.country);
      if ((place as any).country_code) {
        setSelectedCountryCode((place as any).country_code);
        setValue('countryCode', (place as any).country_code);
      }

      // Set region from existing data
      if ((place as any).region) {
        setSelectedState((place as any).region);
        setValue('region', (place as any).region);
      }
      if ((place as any).region_code) {
        setSelectedStateCode((place as any).region_code);
        setValue('regionCode', (place as any).region_code);
      }

      // Set city
      if ((place as any).city) {
        setValue('city', (place as any).city);
      }

      // Parse location if exists
      if (place.location) {
        try {
          let coords: [number, number] | undefined;
          if (typeof place.location === 'string') {
            const parsed = JSON.parse(place.location);
            coords = parsed.coordinates;
          } else if (place.location.coordinates) {
            coords = place.location.coordinates;
          }
          if (coords) {
            setValue('longitude', coords[0].toString());
            setValue('latitude', coords[1].toString());
          }
        } catch (e) {
          // Ignore parsing errors
        }
      }
    }
  }, [place, isNew]);

  const handleCountryChange = (country: ICountry) => {
    setSelectedCountry(country.name);
    setSelectedCountryCode(country.isoCode);
    setValue('country', country.name);
    setValue('countryCode', country.isoCode);
  };

  const handleStateChange = (state: IState | null) => {
    if (state) {
      setSelectedState(state.name);
      setSelectedStateCode(state.isoCode);
      setValue('region', state.name);
      setValue('regionCode', state.isoCode);
    } else {
      setSelectedState('');
      setSelectedStateCode('');
      setValue('region', '');
      setValue('regionCode', '');
    }
  };

  const handleMapLocationSelect = (latitude: number, longitude: number) => {
    setValue('latitude', latitude.toFixed(6));
    setValue('longitude', longitude.toFixed(6));
  };

  const addContact = () => {
    if (newContact.trim()) {
      setContactNumbers([...contactNumbers, newContact.trim()]);
      setNewContact('');
    }
  };

  const removeContact = (index: number) => {
    setContactNumbers(contactNumbers.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: PlaceFormData) => {
    const placeData = {
      name: data.name,
      country: data.country,
      country_code: data.countryCode || undefined,
      region: data.region || undefined,
      region_code: data.regionCode || undefined,
      city: data.city || undefined,
      address: data.address || undefined,
      latitude: data.latitude ? parseFloat(data.latitude) : undefined,
      longitude: data.longitude ? parseFloat(data.longitude) : undefined,
      contact_numbers: contactNumbers,
    };

    try {
      if (isNew) {
        await createPlace.mutateAsync(placeData);
        Alert.alert('Succès', 'Lieu créé avec succès', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        await updatePlace.mutateAsync({ id, ...placeData });
        Alert.alert('Succès', 'Lieu modifié avec succès', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  if (!isNew && placeLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Stack.Screen options={{ title: 'Chargement...' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: isNew ? 'Nouveau lieu' : 'Modifier le lieu',
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.formCard} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Informations générales
          </Text>

          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Nom du lieu *"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.name}
                style={styles.input}
              />
            )}
          />
          {errors.name && (
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {errors.name.message}
            </Text>
          )}

          <CountryStatePicker
            selectedCountry={selectedCountry}
            selectedCountryCode={selectedCountryCode}
            selectedState={selectedState}
            selectedStateCode={selectedStateCode}
            onCountryChange={handleCountryChange}
            onStateChange={handleStateChange}
            error={!!errors.country}
          />
          {errors.country && (
            <Text style={[styles.errorText, { color: theme.colors.error }]}>
              {errors.country.message}
            </Text>
          )}

          <Controller
            control={control}
            name="city"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Ville"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                style={[styles.input, { marginTop: 8 }]}
              />
            )}
          />

          <Controller
            control={control}
            name="address"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Adresse complète"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={2}
                style={styles.input}
              />
            )}
          />
        </Surface>

        <Surface style={styles.formCard} elevation={1}>
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitleNoMargin}>
              Coordonnées GPS (optionnel)
            </Text>
            <Button
              mode="contained-tonal"
              icon="map-marker-plus"
              onPress={() => setMapPickerVisible(true)}
              compact
            >
              Carte
            </Button>
          </View>

          <Controller
            control={control}
            name="latitude"
            render={({ field: { value } }) => (
              <Controller
                control={control}
                name="longitude"
                render={({ field: { value: lngValue } }) => (
                  <TouchableOpacity
                    onPress={() => setMapPickerVisible(true)}
                    style={styles.coordinatesDisplay}
                  >
                    <Surface style={[styles.coordinateBox, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
                      {value && lngValue ? (
                        <View style={styles.coordinateContent}>
                          <Text variant="labelSmall" style={{ color: theme.colors.outline }}>
                            Position sélectionnée
                          </Text>
                          <Text variant="bodyMedium">
                            {parseFloat(value).toFixed(6)}° {parseFloat(value) >= 0 ? 'N' : 'S'}, {parseFloat(lngValue).toFixed(6)}° {parseFloat(lngValue) >= 0 ? 'E' : 'O'}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.coordinateContent}>
                          <Text variant="bodyMedium" style={{ color: theme.colors.outline }}>
                            Appuyez pour sélectionner sur la carte
                          </Text>
                        </View>
                      )}
                      <IconButton icon="map-marker" size={24} iconColor={theme.colors.primary} />
                    </Surface>
                  </TouchableOpacity>
                )}
              />
            )}
          />

          <View style={[styles.row, { marginTop: 12 }]}>
            <View style={styles.halfInput}>
              <Controller
                control={control}
                name="latitude"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Latitude"
                    mode="outlined"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="decimal-pad"
                    placeholder="48.8566"
                    dense
                  />
                )}
              />
            </View>
            <View style={styles.halfInput}>
              <Controller
                control={control}
                name="longitude"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label="Longitude"
                    mode="outlined"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="decimal-pad"
                    placeholder="2.3522"
                    dense
                  />
                )}
              />
            </View>
          </View>
          <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 4 }}>
            Ou saisissez manuellement les coordonnées
          </Text>
        </Surface>

        <Surface style={styles.formCard} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Numéros de contact
          </Text>

          <View style={styles.contactInputRow}>
            <TextInput
              label="Ajouter un numéro"
              mode="outlined"
              value={newContact}
              onChangeText={setNewContact}
              keyboardType="phone-pad"
              style={styles.contactInput}
              right={
                <TextInput.Icon
                  icon="plus"
                  onPress={addContact}
                  disabled={!newContact.trim()}
                />
              }
              onSubmitEditing={addContact}
            />
          </View>

          <View style={styles.contactChips}>
            {contactNumbers.map((contact, index) => (
              <Chip
                key={index}
                onClose={() => removeContact(index)}
                style={styles.contactChip}
              >
                {contact}
              </Chip>
            ))}
          </View>

          {contactNumbers.length === 0 && (
            <Text variant="bodySmall" style={{ color: theme.colors.outline }}>
              Aucun numéro de contact ajouté
            </Text>
          )}
        </Surface>

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={createPlace.isPending || updatePlace.isPending}
          disabled={createPlace.isPending || updatePlace.isPending}
          style={styles.submitButton}
        >
          {isNew ? 'Créer le lieu' : 'Enregistrer les modifications'}
        </Button>
      </ScrollView>

      <MapLocationPicker
        visible={mapPickerVisible}
        onDismiss={() => setMapPickerVisible(false)}
        onConfirm={handleMapLocationSelect}
        initialLatitude={watch('latitude') ? parseFloat(watch('latitude') as string) : undefined}
        initialLongitude={watch('longitude') ? parseFloat(watch('longitude') as string) : undefined}
        countryCode={selectedCountryCode}
      />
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
  formCard: {
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: '600',
  },
  sectionTitleNoMargin: {
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  coordinatesDisplay: {
    marginBottom: 0,
  },
  coordinateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingLeft: 12,
    paddingVertical: 4,
  },
  coordinateContent: {
    flex: 1,
    paddingVertical: 8,
  },
  input: {
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    marginBottom: 8,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  contactInputRow: {
    marginBottom: 12,
  },
  contactInput: {
    flex: 1,
  },
  contactChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  contactChip: {
    marginBottom: 4,
  },
  submitButton: {
    marginTop: 8,
    paddingVertical: 4,
  },
});
