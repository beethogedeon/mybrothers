import { Stack } from 'expo-router';
import { useTheme } from 'react-native-paper';

export default function AdminLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerBackTitle: 'Retour',
      }}
    >
      <Stack.Screen
        name="places"
        options={{
          title: 'Lieux de rassemblement',
        }}
      />
      <Stack.Screen
        name="place/[id]"
        options={{
          title: 'Lieu',
        }}
      />
      <Stack.Screen
        name="users"
        options={{
          title: 'Gestion des utilisateurs',
        }}
      />
      <Stack.Screen
        name="referents"
        options={{
          title: 'Gestion des référents',
        }}
      />
      <Stack.Screen
        name="referents/[placeId]"
        options={{
          title: 'Référents du lieu',
        }}
      />
      <Stack.Screen
        name="schedules/[placeId]"
        options={{
          title: 'Horaires du lieu',
        }}
      />
    </Stack>
  );
}
