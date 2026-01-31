import { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, Dimensions, FlatList, TouchableOpacity, Keyboard } from 'react-native';
import {
  Text,
  Portal,
  Modal,
  Button,
  useTheme,
  IconButton,
  Surface,
  Searchbar,
  ActivityIndicator,
  Divider,
} from 'react-native-paper';
import MapView, { Marker, MapPressEvent, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

interface MapLocationPickerProps {
  visible: boolean;
  onDismiss: () => void;
  onConfirm: (latitude: number, longitude: number) => void;
  initialLatitude?: number;
  initialLongitude?: number;
  countryCode?: string;
}

interface SearchResult {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    country?: string;
  };
}

// Default regions for common countries
const COUNTRY_REGIONS: Record<string, Region> = {
  FR: { latitude: 46.603354, longitude: 1.888334, latitudeDelta: 10, longitudeDelta: 10 },
  US: { latitude: 39.8283, longitude: -98.5795, latitudeDelta: 30, longitudeDelta: 30 },
  CM: { latitude: 5.9631, longitude: 10.1591, latitudeDelta: 8, longitudeDelta: 8 },
  CA: { latitude: 56.1304, longitude: -106.3468, latitudeDelta: 30, longitudeDelta: 30 },
  GB: { latitude: 55.3781, longitude: -3.4360, latitudeDelta: 10, longitudeDelta: 10 },
  DE: { latitude: 51.1657, longitude: 10.4515, latitudeDelta: 8, longitudeDelta: 8 },
  BE: { latitude: 50.5039, longitude: 4.4699, latitudeDelta: 3, longitudeDelta: 3 },
  CH: { latitude: 46.8182, longitude: 8.2275, latitudeDelta: 3, longitudeDelta: 3 },
  IT: { latitude: 41.8719, longitude: 12.5674, latitudeDelta: 8, longitudeDelta: 8 },
  ES: { latitude: 40.4637, longitude: -3.7492, latitudeDelta: 8, longitudeDelta: 8 },
  CI: { latitude: 7.5400, longitude: -5.5471, latitudeDelta: 6, longitudeDelta: 6 },
  SN: { latitude: 14.4974, longitude: -14.4524, latitudeDelta: 6, longitudeDelta: 6 },
  CD: { latitude: -4.0383, longitude: 21.7587, latitudeDelta: 15, longitudeDelta: 15 },
  CG: { latitude: -0.2280, longitude: 15.8277, latitudeDelta: 8, longitudeDelta: 8 },
  GA: { latitude: -0.8037, longitude: 11.6094, latitudeDelta: 6, longitudeDelta: 6 },
  BJ: { latitude: 9.3077, longitude: 2.3158, latitudeDelta: 5, longitudeDelta: 5 },
  TG: { latitude: 8.6195, longitude: 0.8248, latitudeDelta: 4, longitudeDelta: 4 },
  ML: { latitude: 17.5707, longitude: -3.9962, latitudeDelta: 10, longitudeDelta: 10 },
  BF: { latitude: 12.2383, longitude: -1.5616, latitudeDelta: 6, longitudeDelta: 6 },
  NE: { latitude: 17.6078, longitude: 8.0817, latitudeDelta: 10, longitudeDelta: 10 },
  HT: { latitude: 18.9712, longitude: -72.2852, latitudeDelta: 3, longitudeDelta: 3 },
  MG: { latitude: -18.7669, longitude: 46.8691, latitudeDelta: 10, longitudeDelta: 10 },
  MU: { latitude: -20.3484, longitude: 57.5522, latitudeDelta: 1, longitudeDelta: 1 },
  RE: { latitude: -21.1151, longitude: 55.5364, latitudeDelta: 1, longitudeDelta: 1 },
  GP: { latitude: 16.2650, longitude: -61.5510, latitudeDelta: 1, longitudeDelta: 1 },
  MQ: { latitude: 14.6415, longitude: -61.0242, latitudeDelta: 1, longitudeDelta: 1 },
  GF: { latitude: 3.9339, longitude: -53.1258, latitudeDelta: 4, longitudeDelta: 4 },
};

const DEFAULT_REGION: Region = {
  latitude: 10,
  longitude: 0,
  latitudeDelta: 100,
  longitudeDelta: 100,
};

export default function MapLocationPicker({
  visible,
  onDismiss,
  onConfirm,
  initialLatitude,
  initialLongitude,
  countryCode,
}: MapLocationPickerProps) {
  const theme = useTheme();
  const mapRef = useRef<MapView>(null);
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const [selectedLocation, setSelectedLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [isLocating, setIsLocating] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (visible) {
      // Reset search when opening
      setSearchQuery('');
      setSearchResults([]);
      setShowResults(false);

      // Set initial location if provided
      if (initialLatitude && initialLongitude) {
        setSelectedLocation({ latitude: initialLatitude, longitude: initialLongitude });
        setRegion({
          latitude: initialLatitude,
          longitude: initialLongitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      } else if (countryCode && COUNTRY_REGIONS[countryCode]) {
        // Center on country if no initial location
        setRegion(COUNTRY_REGIONS[countryCode]);
        setSelectedLocation(null);
      } else {
        setRegion(DEFAULT_REGION);
        setSelectedLocation(null);
      }
    }
  }, [visible, initialLatitude, initialLongitude, countryCode]);

  // Debounced search function
  const searchPlaces = useCallback(async (query: string) => {
    if (query.length < 3) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setIsSearching(true);
    setShowResults(true);

    try {
      // Use OpenStreetMap Nominatim API (free, no API key required)
      const countryFilter = countryCode ? `&countrycodes=${countryCode.toLowerCase()}` : '';
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}${countryFilter}&limit=5&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'fr',
            'User-Agent': 'ARC-App/1.0',
          },
        }
      );

      if (response.ok) {
        const data: SearchResult[] = await response.json();
        setSearchResults(data);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.warn('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [countryCode]);

  // Handle search query change with debounce
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);

    // Clear previous timeout
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    // Debounce search
    searchTimeout.current = setTimeout(() => {
      searchPlaces(query);
    }, 500);
  };

  const handleSelectSearchResult = (result: SearchResult) => {
    const latitude = parseFloat(result.lat);
    const longitude = parseFloat(result.lon);

    setSelectedLocation({ latitude, longitude });
    setShowResults(false);
    setSearchQuery(result.display_name.split(',')[0]); // Keep first part of name
    Keyboard.dismiss();

    // Animate to selected location
    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 500);
  };

  const handleMapPress = (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });
    setShowResults(false);
  };

  const handleConfirm = () => {
    if (selectedLocation) {
      onConfirm(selectedLocation.latitude, selectedLocation.longitude);
      onDismiss();
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Location permission denied');
        setIsLocating(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;
      setSelectedLocation({ latitude, longitude });
      setShowResults(false);

      mapRef.current?.animateToRegion({
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
    } catch (error) {
      console.warn('Error getting location:', error);
    } finally {
      setIsLocating(false);
    }
  };

  const formatCoordinate = (value: number, isLatitude: boolean) => {
    const direction = isLatitude
      ? value >= 0 ? 'N' : 'S'
      : value >= 0 ? 'E' : 'O';
    return `${Math.abs(value).toFixed(6)}° ${direction}`;
  };

  const getResultIcon = (type: string) => {
    switch (type) {
      case 'place_of_worship':
      case 'church':
        return 'church';
      case 'city':
      case 'town':
      case 'village':
        return 'city';
      case 'road':
      case 'street':
        return 'road';
      case 'building':
      case 'house':
        return 'home';
      default:
        return 'map-marker';
    }
  };

  const formatResultSubtitle = (result: SearchResult) => {
    const parts = result.display_name.split(',').slice(1, 4);
    return parts.join(',').trim();
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={[
          styles.modalContent,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        <View style={styles.header}>
          <Text variant="titleLarge">Sélectionner la position</Text>
          <IconButton icon="close" onPress={onDismiss} />
        </View>

        {/* Search bar */}
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Rechercher une adresse, une ville..."
            onChangeText={handleSearchChange}
            value={searchQuery}
            style={styles.searchbar}
            loading={isSearching}
            icon="magnify"
            clearIcon="close"
            onClearIconPress={() => {
              setSearchQuery('');
              setSearchResults([]);
              setShowResults(false);
            }}
          />
        </View>

        {/* Search results dropdown */}
        {showResults && (searchResults.length > 0 || isSearching) && (
          <Surface style={styles.resultsContainer} elevation={3}>
            {isSearching ? (
              <View style={styles.searchingContainer}>
                <ActivityIndicator size="small" />
                <Text style={{ marginLeft: 12, color: theme.colors.outline }}>
                  Recherche en cours...
                </Text>
              </View>
            ) : (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.place_id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item, index }) => (
                  <>
                    {index > 0 && <Divider />}
                    <TouchableOpacity
                      style={styles.resultItem}
                      onPress={() => handleSelectSearchResult(item)}
                    >
                      <MaterialCommunityIcons
                        name={getResultIcon(item.type) as any}
                        size={24}
                        color={theme.colors.primary}
                        style={styles.resultIcon}
                      />
                      <View style={styles.resultText}>
                        <Text variant="bodyLarge" numberOfLines={1}>
                          {item.display_name.split(',')[0]}
                        </Text>
                        <Text
                          variant="bodySmall"
                          style={{ color: theme.colors.outline }}
                          numberOfLines={1}
                        >
                          {formatResultSubtitle(item)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </>
                )}
                ListEmptyComponent={
                  <View style={styles.noResults}>
                    <Text style={{ color: theme.colors.outline }}>
                      Aucun résultat trouvé
                    </Text>
                  </View>
                }
              />
            )}
          </Surface>
        )}

        <Text variant="bodySmall" style={[styles.instruction, { color: theme.colors.outline }]}>
          Recherchez un lieu ou appuyez sur la carte pour placer le marqueur
        </Text>

        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={region}
            onPress={handleMapPress}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {selectedLocation && (
              <Marker
                coordinate={selectedLocation}
                draggable
                onDragEnd={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
              />
            )}
          </MapView>

          <View style={styles.mapOverlay}>
            <IconButton
              icon="crosshairs-gps"
              mode="contained"
              containerColor={theme.colors.surface}
              iconColor={theme.colors.primary}
              size={24}
              onPress={handleUseCurrentLocation}
              loading={isLocating}
              style={styles.locationButton}
            />
          </View>
        </View>

        {selectedLocation && (
          <Surface style={styles.coordinatesCard} elevation={1}>
            <Text variant="labelMedium" style={{ color: theme.colors.outline }}>
              Coordonnées sélectionnées
            </Text>
            <Text variant="bodyLarge">
              {formatCoordinate(selectedLocation.latitude, true)}, {formatCoordinate(selectedLocation.longitude, false)}
            </Text>
          </Surface>
        )}

        <View style={styles.actions}>
          <Button mode="outlined" onPress={onDismiss} style={styles.button}>
            Annuler
          </Button>
          <Button
            mode="contained"
            onPress={handleConfirm}
            disabled={!selectedLocation}
            style={styles.button}
          >
            Confirmer
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  modalContent: {
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: height * 0.9,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 8,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  searchbar: {
    elevation: 0,
    backgroundColor: 'transparent',
  },
  resultsContainer: {
    marginHorizontal: 16,
    borderRadius: 8,
    maxHeight: 200,
    overflow: 'hidden',
  },
  searchingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  resultIcon: {
    marginRight: 12,
  },
  resultText: {
    flex: 1,
  },
  noResults: {
    padding: 16,
    alignItems: 'center',
  },
  instruction: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  mapContainer: {
    height: height * 0.35,
    position: 'relative',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    position: 'absolute',
    right: 12,
    bottom: 12,
  },
  locationButton: {
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  coordinatesCard: {
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
    gap: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    paddingTop: 8,
    gap: 12,
  },
  button: {
    minWidth: 100,
  },
});
