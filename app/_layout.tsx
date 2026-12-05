import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#FFFFFF' },
          headerTintColor: '#1A202C',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: {
            backgroundColor: '#F8FAFC',
            ...(Platform.OS === 'web' ? { maxWidth: 680, width: '100%', alignSelf: 'center' } : {}),
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="lesson/[id]"
          options={{
            title: '口语情景精练',
            headerBackTitle: '返回',
          }}
        />
      </Stack>
    </>
  );
}
