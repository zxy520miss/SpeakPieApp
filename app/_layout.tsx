import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

interface BoundaryProps {
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || '页面渲染异常',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SpeakPieApp render error:', error, info);
  }

  handleClearAndReload = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        window.localStorage.clear();
      } catch {}
      window.location.href = '/SpeakPieApp/';
    } else {
      this.setState({ hasError: false, errorMessage: '' });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>页面加载遇到异常</Text>
          <Text style={styles.errorMsg}>{this.state.errorMessage}</Text>
          <Pressable style={styles.recoverBtn} onPress={this.handleClearAndReload}>
            <Text style={styles.recoverBtnText}>清理缓存并重新加载</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <View style={styles.rootShell}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#FFFFFF' },
            headerTintColor: '#1A202C',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: {
              backgroundColor: '#F8FAFC',
              flex: 1,
              ...(Platform.OS === 'web'
                ? { maxWidth: 680, width: '100%', alignSelf: 'center', minHeight: '100%' }
                : {}),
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
      </View>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  rootShell: {
    flex: 1,
    minHeight: Platform.OS === 'web' ? ('100vh' as unknown as number) : undefined,
    backgroundColor: '#F8FAFC',
  },
  errorContainer: {
    flex: 1,
    minHeight: Platform.OS === 'web' ? ('100vh' as unknown as number) : undefined,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  errorMsg: {
    fontSize: 13,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 20,
  },
  recoverBtn: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  recoverBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
