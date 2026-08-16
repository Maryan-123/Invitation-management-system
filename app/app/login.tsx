import { saveAuthSession } from '@/services/auth-session';
import { getApiUrl } from '@/services/admin-api';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const JUST = {
  blue: '#1B3A8C',
  blueDark: '#0F2559',
  green: '#00A651',
  greenLight: '#E8F8EF',
  gold: '#F5C518',
  ink: '#0F172A',
  muted: '#64748B',
  white: '#FFFFFF',
  surface: '#F8FAFC',
  border: '#E2E8F0',
  error: '#BE123C',
  errorBg: '#FFF1F2',
  errorBorder: '#FECDD3',
};

type LoginResponse = {
  message?: string;
  error?: string;
  token?: string;
  role?: string;
  redirect_path?: string;
  user?: {
    role?: string;
    username?: string;
  };
};

type RoleRoute =
  | '/graduate-portal'
  | '/guest-portal'
  | '/vip-portal'
  | '/admin-dashboard'
  | '/qr-scanner';

const REQUEST_TIMEOUT_MS = 120000;

const roleRoutes: Record<string, RoleRoute> = {
  graduate: '/graduate-portal',
  guest: '/guest-portal',
  vip: '/vip-portal',
  'vip guest': '/vip-portal',
  'special guest': '/vip-portal',
  admin: '/admin-dashboard',
  'attendance staff': '/qr-scanner',
  'event staff': '/qr-scanner',
};

function normalizeRole(role?: string) {
  return role?.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getRoleRoute(role?: string) {
  const normalized = normalizeRole(role);
  return normalized ? roleRoutes[normalized] : undefined;
}

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [focusedField, setFocusedField] = useState<'username' | 'password' | null>(null);

  const handleLogin = async () => {
    const cleanUsername = username.trim();

    if (!cleanUsername || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    const requestUrl = getApiUrl('/api/v1/auth/login');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const requestPayload = {
      username: cleanUsername,
      password,
    };

    console.log('[Login] Request URL:', requestUrl);
    console.log('[Login] Request payload:', {
      username: requestPayload.username,
      passwordProvided: Boolean(requestPayload.password),
    });

    try {
      const response = await fetch(requestUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload),
      });

      const data = (await response.json().catch(() => ({}))) as LoginResponse;

      if (!response.ok) {
        const message = data.error || data.message || 'Invalid credentials.';
        console.log('[Login] Response error:', {
          status: response.status,
          message,
        });
        setErrorMessage(message);
        return;
      }

      await saveAuthSession(data.token, data.user);

      const role = data.role || data.user?.role;
      const destination = getRoleRoute(role);

      if (!destination) {
        setErrorMessage('Login succeeded, but this account role is not supported yet.');
        return;
      }

      router.replace(destination);
    } catch (error) {
      const isTimeout = error instanceof Error && error.name === 'AbortError';
      console.log('[Login] Network error:', error);
      setErrorMessage(
        isTimeout
          ? 'Server request timed out. Check your internet connection or API URL.'
          : 'Unable to connect to the server. Check your internet connection and try again.',
      );
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={[JUST.blueDark, JUST.blue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.backButton}>
              <MaterialCommunityIcons name="arrow-left" size={20} color={JUST.white} />
              <Text style={styles.backButtonText}>Back</Text>
            </Pressable>

            <View style={styles.header}>
              <View style={styles.logoFrame}>
                <Image
                  source={require('@/assets/logo.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.headerTitle}>Sign In</Text>
              <Text style={styles.headerSubtitle}>
                Access your graduation portal with your assigned credentials.
              </Text>
            </View>

            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Username</Text>
                <View
                  style={[
                    styles.inputWrap,
                    focusedField === 'username' && styles.inputWrapFocused,
                  ]}>
                  <MaterialCommunityIcons
                    name="account-outline"
                    size={20}
                    color={focusedField === 'username' ? JUST.green : JUST.muted}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isLoading}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setUsername}
                    onFocus={() => setFocusedField('username')}
                    placeholder="Username or email"
                    placeholderTextColor="#94A3B8"
                    returnKeyType="next"
                    style={styles.input}
                    textContentType="username"
                    value={username}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View
                  style={[
                    styles.inputWrap,
                    focusedField === 'password' && styles.inputWrapFocused,
                  ]}>
                  <MaterialCommunityIcons
                    name="lock-outline"
                    size={20}
                    color={focusedField === 'password' ? JUST.green : JUST.muted}
                  />
                  <TextInput
                    editable={!isLoading}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('password')}
                    placeholder="Enter password"
                    placeholderTextColor="#94A3B8"
                    returnKeyType="done"
                    secureTextEntry
                    style={styles.input}
                    textContentType="password"
                    value={password}
                    onSubmitEditing={handleLogin}
                  />
                </View>
              </View>

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={18} color={JUST.error} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={isLoading}
                onPress={handleLogin}
                style={({ pressed }) => [
                  styles.loginButton,
                  (pressed || isLoading) && styles.loginButtonPressed,
                ]}>
                {isLoading ? (
                  <ActivityIndicator color={JUST.white} />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Sign In</Text>
                    <MaterialCommunityIcons name="login" size={20} color={JUST.white} />
                  </>
                )}
              </Pressable>
            </View>

            <View style={styles.roleHint}>
              <MaterialCommunityIcons name="information-outline" size={16} color={JUST.muted} />
              <Text style={styles.roleHintText}>
                Supports graduate, guest, VIP, admin, and attendance staff accounts.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: JUST.surface,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 8,
    marginBottom: 20,
    paddingVertical: 8,
    paddingRight: 8,
  },
  backButtonText: {
    color: JUST.white,
    fontSize: 16,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoFrame: {
    width: '100%',
    maxWidth: 280,
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: JUST.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
  logoImage: {
    width: '100%',
    height: 60,
  },
  headerTitle: {
    color: JUST.white,
    fontSize: 30,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    maxWidth: 300,
    textAlign: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: 24,
    backgroundColor: JUST.white,
    gap: 18,
    padding: 24,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 28,
    elevation: 6,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    color: JUST.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: JUST.border,
    borderRadius: 14,
    backgroundColor: JUST.surface,
    paddingHorizontal: 14,
  },
  inputWrapFocused: {
    borderColor: JUST.green,
    backgroundColor: JUST.white,
  },
  input: {
    flex: 1,
    color: JUST.ink,
    fontSize: 16,
    paddingVertical: 12,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: JUST.errorBorder,
    borderRadius: 12,
    backgroundColor: JUST.errorBg,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  errorText: {
    flex: 1,
    color: JUST.error,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: JUST.green,
    marginTop: 4,
    shadowColor: JUST.green,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 6,
  },
  loginButtonPressed: {
    opacity: 0.88,
  },
  loginButtonText: {
    color: JUST.white,
    fontSize: 17,
    fontWeight: '800',
  },
  roleHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 8,
  },
  roleHintText: {
    flex: 1,
    color: JUST.muted,
    fontSize: 13,
    lineHeight: 18,
  },
});
