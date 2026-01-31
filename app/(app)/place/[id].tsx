import { View, StyleSheet, ScrollView, Linking } from 'react-native';
import { Text, Surface, Button, Divider, List, useTheme, Chip, ActivityIndicator } from 'react-native-paper';
import { useLocalSearchParams, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useGatheringPlace,
  usePlaceSchedules,
  getActivityLabel,
  getDayLabel,
  formatTime,
} from '../../../src/hooks/useGatheringPlaces';
import { Schedule } from '../../../src/types/database';

export default function PlaceDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: place, isLoading: placeLoading, error: placeError } = useGatheringPlace(id);
  const { data: schedules, isLoading: schedulesLoading } = usePlaceSchedules(id);

  const openMaps = () => {
    // First try direct latitude/longitude fields
    if (place?.latitude != null && place?.longitude != null) {
      const url = `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
      Linking.openURL(url);
      return;
    }

    // Fallback to parsing location object
    if (!place?.location) return;
    try {
      let coords: [number, number] | undefined;
      if (typeof place.location === 'string') {
        const parsed = JSON.parse(place.location);
        coords = parsed.coordinates;
      } else if (place.location.coordinates) {
        coords = place.location.coordinates;
      }
      if (!coords || coords.length < 2) return;
      const [lng, lat] = coords;
      const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
      Linking.openURL(url);
    } catch {
      // Ignore parsing errors
    }
  };

  const hasLocation = place?.latitude != null && place?.longitude != null;

  const callNumber = (number: string) => {
    Linking.openURL(`tel:${number}`);
  };

  const groupSchedulesByDay = (schedules: Schedule[]) => {
    const grouped: Record<number, Schedule[]> = {};
    schedules.forEach((schedule) => {
      if (!grouped[schedule.day_of_week]) {
        grouped[schedule.day_of_week] = [];
      }
      grouped[schedule.day_of_week].push(schedule);
    });
    return grouped;
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'culte':
        return theme.colors.primary;
      case 'etude_biblique':
        return theme.colors.secondary;
      case 'priere':
        return theme.colors.tertiary;
      default:
        return theme.colors.outline;
    }
  };

  if (placeLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Stack.Screen options={{ title: 'Chargement...' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      </SafeAreaView>
    );
  }

  if (placeError || !place) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Stack.Screen options={{ title: 'Erreur' }} />
        <View style={styles.loadingContainer}>
          <Text style={{ color: theme.colors.error }}>Lieu introuvable</Text>
        </View>
      </SafeAreaView>
    );
  }

  const groupedSchedules = schedules ? groupSchedulesByDay(schedules) : {};

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen options={{ title: place.name }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Surface style={styles.headerCard} elevation={2}>
          <Text variant="headlineMedium" style={styles.title}>
            {place.name}
          </Text>
          <Chip mode="outlined" style={styles.countryChip}>
            {place.country}
          </Chip>
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <List.Section>
            <List.Subheader>Informations</List.Subheader>

            {place.address && (
              <>
                <List.Item
                  title="Adresse"
                  description={place.address}
                  left={(props) => <List.Icon {...props} icon="map-marker" />}
                  right={() =>
                    hasLocation ? (
                      <Button mode="text" onPress={openMaps}>
                        Itinéraire
                      </Button>
                    ) : null
                  }
                />
                <Divider />
              </>
            )}

            {place.contact_numbers && place.contact_numbers.length > 0 && (
              <List.Item
                title="Contacts"
                description={place.contact_numbers.join('\n')}
                descriptionNumberOfLines={5}
                left={(props) => <List.Icon {...props} icon="phone" />}
                right={() => (
                  <View style={styles.contactButtons}>
                    {place.contact_numbers.map((num, i) => (
                      <Button
                        key={i}
                        mode="text"
                        compact
                        onPress={() => callNumber(num)}
                      >
                        Appeler
                      </Button>
                    ))}
                  </View>
                )}
              />
            )}
          </List.Section>
        </Surface>

        <Surface style={styles.infoCard} elevation={1}>
          <List.Section>
            <List.Subheader>Horaires des réunions</List.Subheader>

            {schedulesLoading ? (
              <View style={styles.schedulesLoading}>
                <ActivityIndicator size="small" />
              </View>
            ) : Object.keys(groupedSchedules).length === 0 ? (
              <View style={styles.noSchedules}>
                <Text style={{ color: theme.colors.outline }}>
                  Aucun horaire défini
                </Text>
              </View>
            ) : (
              Object.entries(groupedSchedules)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([day, daySchedules], index) => (
                  <View key={day}>
                    {index > 0 && <Divider />}
                    <View style={styles.daySection}>
                      <Text variant="titleSmall" style={styles.dayTitle}>
                        {getDayLabel(Number(day))}
                      </Text>
                      <View style={styles.activitiesContainer}>
                        {daySchedules.map((schedule) => (
                          <View key={schedule.id} style={styles.scheduleItem}>
                            <Chip
                              mode="flat"
                              compact
                              style={[
                                styles.activityChip,
                                { backgroundColor: getActivityColor(schedule.activity_type) + '20' },
                              ]}
                              textStyle={{ color: getActivityColor(schedule.activity_type) }}
                            >
                              {getActivityLabel(schedule.activity_type)}
                            </Chip>
                            <Text variant="bodyMedium">
                              {formatTime(schedule.start_time)}
                              {schedule.end_time && ` - ${formatTime(schedule.end_time)}`}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                ))
            )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  headerCard: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  title: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  countryChip: {
    marginTop: 12,
  },
  infoCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  contactButtons: {
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  schedulesLoading: {
    padding: 24,
    alignItems: 'center',
  },
  noSchedules: {
    padding: 24,
    alignItems: 'center',
  },
  daySection: {
    padding: 16,
  },
  dayTitle: {
    fontWeight: '600',
    marginBottom: 8,
  },
  activitiesContainer: {
    gap: 8,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activityChip: {
    minWidth: 100,
  },
});
