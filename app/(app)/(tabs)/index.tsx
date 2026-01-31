import { useState, useEffect, useRef, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Platform, ScrollView } from 'react-native';
import {
  Text,
  Button,
  Surface,
  ActivityIndicator,
  useTheme,
  FAB,
  Chip,
  IconButton,
  Divider,
} from 'react-native-paper';
import MapView, { Marker, PROVIDER_GOOGLE, Region, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {
  useGatheringPlaces,
  useNearbyPlaces,
  usePlaceSchedules,
  getActivityLabel,
  getDayLabel,
  formatTime,
} from '../../../src/hooks/useGatheringPlaces';
import { GatheringPlace, Schedule } from '../../../src/types/database';

const { width, height } = Dimensions.get('window');
const ASPECT_RATIO = width / height;
const LATITUDE_DELTA = 0.05;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

// Larger delta for initial view when no user location
const WIDE_LATITUDE_DELTA = 0.5;
const WIDE_LONGITUDE_DELTA = WIDE_LATITUDE_DELTA * ASPECT_RATIO;

export default function MapScreen() {
  const theme = useTheme();
  const mapRef = useRef<MapView>(null);

  // Location state
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);

  // UI state
  const [showNearbyOnly, setShowNearbyOnly] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<GatheringPlace | null>(null);
  const [nearbyRadius, setNearbyRadius] = useState(20000); // 20km default

  // Data queries
  const { data: allPlaces, isLoading: placesLoading, error: placesError, refetch } = useGatheringPlaces();
  const { data: nearbyPlaces, isLoading: nearbyLoading } = useNearbyPlaces(
    userLocation?.latitude ?? null,
    userLocation?.longitude ?? null,
    nearbyRadius
  );
  const { data: selectedPlaceSchedules } = usePlaceSchedules(selectedPlace?.id || '');

  const displayedPlaces = showNearbyOnly && nearbyPlaces ? nearbyPlaces : allPlaces;

  // Get user location on mount
  useEffect(() => {
    getUserLocation();
  }, []);

  const getUserLocation = async () => {
    setLocationLoading(true);
    setLocationError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Permission de localisation refusée');
        setLocationLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setUserLocation(coords);

      // Animate to user location
      mapRef.current?.animateToRegion({
        ...coords,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      }, 1000);
    } catch (error) {
      console.warn('Location error:', error);
      setLocationError('Impossible de récupérer la position');
    } finally {
      setLocationLoading(false);
    }
  };

  const centerOnUser = useCallback(() => {
    if (userLocation) {
      mapRef.current?.animateToRegion({
        ...userLocation,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      }, 500);
    } else {
      getUserLocation();
    }
  }, [userLocation]);

  const getMarkerCoordinates = (place: GatheringPlace) => {
    // First, try to use direct latitude/longitude fields (from RPC functions)
    if (place.latitude != null && place.longitude != null) {
      return {
        latitude: place.latitude,
        longitude: place.longitude,
      };
    }

    // Fallback: try to parse location object
    if (!place.location) return null;

    try {
      let coords: [number, number] | undefined;

      if (typeof place.location === 'string') {
        // Try to parse as GeoJSON
        try {
          const parsed = JSON.parse(place.location);
          coords = parsed.coordinates;
        } catch {
          // If it's a WKB hex string, we can't parse it client-side
          return null;
        }
      } else if (place.location.coordinates) {
        coords = place.location.coordinates;
      }

      if (!coords || coords.length < 2) return null;

      return {
        latitude: coords[1],
        longitude: coords[0],
      };
    } catch {
      return null;
    }
  };

  const handleMarkerPress = (place: GatheringPlace) => {
    setSelectedPlace(place);

    // Center on the selected place
    const coords = getMarkerCoordinates(place);
    if (coords) {
      mapRef.current?.animateToRegion({
        ...coords,
        latitudeDelta: LATITUDE_DELTA / 2,
        longitudeDelta: LONGITUDE_DELTA / 2,
      }, 300);
    }
  };

  const navigateToPlaceDetail = () => {
    if (selectedPlace) {
      router.push(`/place/${selectedPlace.id}`);
    }
  };

  const closeBottomSheet = () => {
    setSelectedPlace(null);
  };

  const toggleNearbyFilter = () => {
    if (!userLocation) {
      getUserLocation();
      return;
    }
    setShowNearbyOnly(!showNearbyOnly);
  };

  const getPlaceSubtitle = (place: GatheringPlace) => {
    const parts = [];
    if ((place as any).city) parts.push((place as any).city);
    if ((place as any).region) parts.push((place as any).region);
    if (place.country) parts.push(place.country);
    return parts.join(', ') || place.address || 'Aucune adresse';
  };

  const getNextSchedule = (schedules: Schedule[] | undefined) => {
    if (!schedules || schedules.length === 0) return null;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = now.toTimeString().substring(0, 5);

    // Find the next schedule
    const sortedSchedules = [...schedules].sort((a, b) => {
      if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week;
      return a.start_time.localeCompare(b.start_time);
    });

    // First, try to find a schedule later today
    const todaySchedule = sortedSchedules.find(
      s => s.day_of_week === currentDay && s.start_time > currentTime
    );
    if (todaySchedule) return todaySchedule;

    // Then, find the next schedule in coming days
    const futureSchedule = sortedSchedules.find(s => s.day_of_week > currentDay);
    if (futureSchedule) return futureSchedule;

    // Otherwise, return the first schedule of the week (next week)
    return sortedSchedules[0];
  };

  const getDistanceText = (place: GatheringPlace) => {
    if (!userLocation) return null;

    const coords = getMarkerCoordinates(place);
    if (!coords) return null;

    // Haversine formula for distance
    const R = 6371; // Earth's radius in km
    const dLat = (coords.latitude - userLocation.latitude) * Math.PI / 180;
    const dLon = (coords.longitude - userLocation.longitude) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(userLocation.latitude * Math.PI / 180) * Math.cos(coords.latitude * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;

    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }
    return `${distance.toFixed(1)} km`;
  };

  // Initial region - will be overwritten when user location is obtained
  const initialRegion: Region = userLocation ? {
    ...userLocation,
    latitudeDelta: LATITUDE_DELTA,
    longitudeDelta: LONGITUDE_DELTA,
  } : {
    latitude: 5.9631, // Default to Cameroon if no location
    longitude: 10.1591,
    latitudeDelta: WIDE_LATITUDE_DELTA,
    longitudeDelta: WIDE_LONGITUDE_DELTA,
  };

  // Show loading while getting initial location
  if (locationLoading && !userLocation) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.onBackground }]}>
          Recherche de votre position...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={initialRegion}
          showsUserLocation
          showsMyLocationButton={false}
          showsCompass={false}
          onPress={() => setSelectedPlace(null)}
        >
          {displayedPlaces?.map((place) => {
            const coords = getMarkerCoordinates(place);
            if (!coords) return null;

            const isSelected = selectedPlace?.id === place.id;

            return (
              <Marker
                key={place.id}
                coordinate={coords}
                onPress={() => handleMarkerPress(place)}
                pinColor={isSelected ? theme.colors.tertiary : theme.colors.primary}
              >
                <View style={[
                  styles.customMarker,
                  {
                    backgroundColor: isSelected ? theme.colors.tertiary : theme.colors.primary,
                    transform: [{ scale: isSelected ? 1.2 : 1 }],
                  }
                ]}>
                  <MaterialCommunityIcons
                    name="church"
                    size={20}
                    color="white"
                  />
                </View>
              </Marker>
            );
          })}
        </MapView>

        {/* Top controls */}
        <View style={styles.topControls}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipContainer}>
            <Chip
              mode={showNearbyOnly ? 'flat' : 'outlined'}
              selected={showNearbyOnly}
              onPress={toggleNearbyFilter}
              style={[
                styles.chip,
                { backgroundColor: showNearbyOnly ? theme.colors.primaryContainer : theme.colors.surface }
              ]}
              icon={showNearbyOnly ? 'map-marker-radius' : 'map-marker-radius-outline'}
            >
              {nearbyLoading ? 'Recherche...' : `À proximité${nearbyPlaces ? ` (${nearbyPlaces.length})` : ''}`}
            </Chip>

            <Chip
              mode="outlined"
              style={[styles.chip, { backgroundColor: theme.colors.surface }]}
              icon="map-marker-multiple"
            >
              {placesLoading ? '...' : `${displayedPlaces?.length || 0} lieux`}
            </Chip>

            {showNearbyOnly && (
              <Chip
                mode="outlined"
                style={[styles.chip, { backgroundColor: theme.colors.surface }]}
                icon="radius"
                onPress={() => {
                  // Cycle through radius options
                  const radiusOptions = [5000, 10000, 20000, 50000];
                  const currentIndex = radiusOptions.indexOf(nearbyRadius);
                  const nextIndex = (currentIndex + 1) % radiusOptions.length;
                  setNearbyRadius(radiusOptions[nextIndex]);
                }}
              >
                {nearbyRadius / 1000} km
              </Chip>
            )}
          </ScrollView>
        </View>

        {/* FAB for centering on user */}
        <FAB
          icon="crosshairs-gps"
          style={[styles.fab, { backgroundColor: theme.colors.primaryContainer }]}
          color={theme.colors.onPrimaryContainer}
          onPress={centerOnUser}
          size="medium"
        />

        {/* Location error banner */}
        {locationError && !userLocation && (
          <Surface style={[styles.errorBanner, { backgroundColor: theme.colors.errorContainer }]} elevation={2}>
            <View style={styles.errorContent}>
              <MaterialCommunityIcons name="map-marker-off" size={20} color={theme.colors.onErrorContainer} />
              <Text style={{ color: theme.colors.onErrorContainer, flex: 1, marginLeft: 8 }}>
                {locationError}
              </Text>
              <IconButton
                icon="refresh"
                size={20}
                iconColor={theme.colors.onErrorContainer}
                onPress={getUserLocation}
              />
            </View>
          </Surface>
        )}
      </View>

      {/* Bottom sheet for selected place */}
      {selectedPlace && (
        <Surface style={[styles.bottomSheet, { backgroundColor: theme.colors.surface }]} elevation={5}>
          <View style={styles.bottomSheetHandle}>
            <View style={[styles.handleBar, { backgroundColor: theme.colors.outlineVariant }]} />
          </View>

          <View style={styles.bottomSheetHeader}>
            <View style={styles.bottomSheetTitleContainer}>
              <Text variant="titleLarge" numberOfLines={1} style={styles.bottomSheetTitle}>
                {selectedPlace.name}
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.outline }} numberOfLines={1}>
                {getPlaceSubtitle(selectedPlace)}
              </Text>
            </View>
            <IconButton
              icon="close"
              size={24}
              onPress={closeBottomSheet}
              style={styles.closeButton}
            />
          </View>

          {/* Distance */}
          {userLocation && (
            <View style={styles.distanceRow}>
              <MaterialCommunityIcons name="map-marker-distance" size={18} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={{ marginLeft: 8, color: theme.colors.primary }}>
                {getDistanceText(selectedPlace)}
              </Text>
            </View>
          )}

          <Divider style={styles.divider} />

          {/* Next schedule */}
          {selectedPlaceSchedules && selectedPlaceSchedules.length > 0 && (
            <View style={styles.scheduleSection}>
              <Text variant="labelLarge" style={{ color: theme.colors.outline, marginBottom: 8 }}>
                Prochaine réunion
              </Text>
              {(() => {
                const nextSchedule = getNextSchedule(selectedPlaceSchedules);
                if (!nextSchedule) return null;
                return (
                  <View style={styles.scheduleRow}>
                    <Chip
                      mode="flat"
                      compact
                      style={{ backgroundColor: theme.colors.secondaryContainer }}
                      textStyle={{ color: theme.colors.onSecondaryContainer }}
                    >
                      {getActivityLabel(nextSchedule.activity_type)}
                    </Chip>
                    <Text variant="bodyMedium" style={{ marginLeft: 8 }}>
                      {getDayLabel(nextSchedule.day_of_week)} à {formatTime(nextSchedule.start_time)}
                    </Text>
                  </View>
                );
              })()}
            </View>
          )}

          {/* Contact numbers */}
          {selectedPlace.contact_numbers && selectedPlace.contact_numbers.length > 0 && (
            <View style={styles.contactSection}>
              <View style={styles.contactRow}>
                <MaterialCommunityIcons name="phone" size={18} color={theme.colors.outline} />
                <Text variant="bodyMedium" style={{ marginLeft: 8 }}>
                  {selectedPlace.contact_numbers[0]}
                </Text>
              </View>
            </View>
          )}

          <Button
            mode="contained"
            onPress={navigateToPlaceDetail}
            style={styles.detailButton}
            icon="arrow-right"
            contentStyle={{ flexDirection: 'row-reverse' }}
          >
            Voir tous les détails
          </Button>
        </Surface>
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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  topControls: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
  },
  chipContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    elevation: 3,
  },
  customMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  errorBanner: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingRight: 4,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingBottom: 32,
    maxHeight: height * 0.45,
  },
  bottomSheetHandle: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bottomSheetTitleContainer: {
    flex: 1,
    marginRight: 8,
  },
  bottomSheetTitle: {
    fontWeight: '600',
  },
  closeButton: {
    margin: -8,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  divider: {
    marginVertical: 12,
  },
  scheduleSection: {
    marginBottom: 12,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactSection: {
    marginBottom: 12,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailButton: {
    marginTop: 8,
  },
});
