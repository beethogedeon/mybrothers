import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useAuth } from '../../src/hooks/useAuth';

export default function AppLayout() {
  const { session, loading } = useAuth();
  const theme = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="place/[id]"
        options={{
          headerShown: true,
          title: 'Détails du lieu',
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="member/[id]"
        options={{
          headerShown: true,
          title: 'Profil membre',
          animation: 'slide_from_right',
        }}
      />
      <Stack.Screen
        name="admin"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      />
    </Stack>
  );
}
