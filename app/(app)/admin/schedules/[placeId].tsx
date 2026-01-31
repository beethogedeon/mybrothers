import { useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Surface,
  useTheme,
  FAB,
  ActivityIndicator,
  IconButton,
  Portal,
  Dialog,
  Button,
  SegmentedButtons,
  Chip,
  TextInput,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams } from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useGatheringPlace } from '../../../../src/hooks/useGatheringPlaces';
import {
  useAdminSchedules,
  useCreateSchedule,
  useDeleteSchedule,
} from '../../../../src/hooks/useAdmin';
import { Schedule, ActivityType } from '../../../../src/types/database';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const ACTIVITIES: { value: ActivityType; label: string }[] = [
  { value: 'culte', label: 'Culte' },
  { value: 'etude_biblique', label: 'Étude biblique' },
  { value: 'priere', label: 'Prière' },
];

export default function SchedulesScreen() {
  const theme = useTheme();
  const { placeId } = useLocalSearchParams<{ placeId: string }>();

  const { data: place } = useGatheringPlace(placeId);
  const { data: schedules, isLoading, refetch } = useAdminSchedules(placeId);
  const createSchedule = useCreateSchedule();
  const deleteSchedule = useDeleteSchedule();

  const [dialogVisible, setDialogVisible] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedActivity, setSelectedActivity] = useState<ActivityType>('culte');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');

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

  const handleCreateSchedule = async () => {
    try {
      await createSchedule.mutateAsync({
        gathering_place_id: placeId,
        day_of_week: selectedDay,
        activity_type: selectedActivity,
        start_time: startTime,
        end_time: endTime || undefined,
      });
      setDialogVisible(false);
      Alert.alert('Succès', 'Horaire ajouté avec succès');
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  const handleDelete = (schedule: Schedule) => {
    Alert.alert(
      'Supprimer l\'horaire',
      'Voulez-vous vraiment supprimer cet horaire ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deleteSchedule.mutate(
              { id: schedule.id, gathering_place_id: placeId },
              {
                onError: (error: any) => Alert.alert('Erreur', error.message),
              }
            );
          },
        },
      ]
    );
  };

  const groupByDay = (schedules: Schedule[]) => {
    const grouped: Record<number, Schedule[]> = {};
    schedules.forEach((s) => {
      if (!grouped[s.day_of_week]) grouped[s.day_of_week] = [];
      grouped[s.day_of_week].push(s);
    });
    return grouped;
  };

  const renderSchedule = ({ item }: { item: Schedule }) => (
    <Surface style={styles.scheduleCard} elevation={1}>
      <View style={styles.scheduleContent}>
        <Chip
          mode="flat"
          compact
          style={{ backgroundColor: getActivityColor(item.activity_type) + '20' }}
          textStyle={{ color: getActivityColor(item.activity_type) }}
        >
          {ACTIVITIES.find((a) => a.value === item.activity_type)?.label}
        </Chip>
        <Text variant="bodyLarge" style={{ flex: 1, marginLeft: 12 }}>
          {item.start_time.substring(0, 5)}
          {item.end_time && ` - ${item.end_time.substring(0, 5)}`}
        </Text>
        <IconButton
          icon="delete-outline"
          size={20}
          onPress={() => handleDelete(item)}
        />
      </View>
    </Surface>
  );

  const groupedSchedules = schedules ? groupByDay(schedules) : {};

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]} edges={[]}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: `Horaires - ${place?.name || ''}`,
        }}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={Object.entries(groupedSchedules).sort(([a], [b]) => Number(a) - Number(b))}
          keyExtractor={([day]) => day}
          renderItem={({ item: [day, daySchedules] }) => (
            <View style={styles.daySection}>
              <Text variant="titleMedium" style={styles.dayTitle}>
                {DAYS[Number(day)]}
              </Text>
              {daySchedules.map((schedule) => (
                <View key={schedule.id}>
                  {renderSchedule({ item: schedule })}
                </View>
              ))}
            </View>
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="calendar-blank"
                size={64}
                color={theme.colors.outline}
              />
              <Text variant="titleMedium" style={{ marginTop: 16 }}>
                Aucun horaire
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.outline, marginTop: 8 }}
              >
                Ajoutez des horaires de réunion
              </Text>
            </View>
          }
          refreshing={isLoading}
          onRefresh={refetch}
        />
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => setDialogVisible(true)}
        color={theme.colors.onPrimary}
      />

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Ajouter un horaire</Dialog.Title>
          <Dialog.ScrollArea style={{ maxHeight: 400, paddingHorizontal: 0 }}>
            <View style={styles.dialogContent}>
              <Text variant="labelLarge">Jour</Text>
              <SegmentedButtons
                value={String(selectedDay)}
                onValueChange={(v) => setSelectedDay(Number(v))}
                buttons={DAYS.slice(0, 4).map((d, i) => ({ value: String(i), label: d.substring(0, 3) }))}
                style={styles.segmentedButtons}
              />
              <SegmentedButtons
                value={String(selectedDay)}
                onValueChange={(v) => setSelectedDay(Number(v))}
                buttons={DAYS.slice(4).map((d, i) => ({ value: String(i + 4), label: d.substring(0, 3) }))}
                style={styles.segmentedButtons}
              />

              <Text variant="labelLarge" style={{ marginTop: 16 }}>
                Type d'activité
              </Text>
              <SegmentedButtons
                value={selectedActivity}
                onValueChange={(v) => setSelectedActivity(v as ActivityType)}
                buttons={ACTIVITIES.map((a) => ({ value: a.value, label: a.label }))}
                style={styles.segmentedButtons}
              />

              <View style={[styles.row, { marginTop: 16 }]}>
                <View style={styles.halfInput}>
                  <Text variant="labelLarge">Début *</Text>
                  <TextInput
                    mode="outlined"
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="10:00"
                    style={{ marginTop: 8 }}
                  />
                </View>
                <View style={styles.halfInput}>
                  <Text variant="labelLarge">Fin</Text>
                  <TextInput
                    mode="outlined"
                    value={endTime}
                    onChangeText={setEndTime}
                    placeholder="12:00"
                    style={{ marginTop: 8 }}
                  />
                </View>
              </View>

              <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 8 }}>
                Format: HH:MM (ex: 10:00, 19:30)
              </Text>
            </View>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button
              onPress={handleCreateSchedule}
              loading={createSchedule.isPending}
            >
              Ajouter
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
  listContent: {
    padding: 16,
    gap: 16,
  },
  daySection: {
    gap: 8,
  },
  dayTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  scheduleCard: {
    borderRadius: 8,
    marginBottom: 8,
  },
  scheduleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
  dialogContent: {
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  segmentedButtons: {
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
});
