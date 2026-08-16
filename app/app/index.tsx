import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
};

const features = [
  {
    icon: 'email-fast-outline' as const,
    title: 'Invitations',
    description: 'Send and track graduation invites',
    color: JUST.blue,
    bg: '#EEF2FF',
  },
  {
    icon: 'seat-outline' as const,
    title: 'Seating',
    description: 'Manage hall assignments',
    color: JUST.green,
    bg: JUST.greenLight,
  },
  {
    icon: 'qrcode-scan' as const,
    title: 'Attendance',
    description: 'Scan QR codes at the gate',
    color: JUST.gold,
    bg: '#FFFBEB',
  },
];

export default function WelcomeScreen() {
  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={[JUST.blueDark, JUST.blue, '#1E4A9E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroGradient}
      />

      <View style={styles.decorCircleLarge} />
      <View style={styles.decorCircleSmall} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.heroSection}>
            <View style={styles.logoFrame}>
              <Image
                source={require('@/assets/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.badge}>
              <MaterialCommunityIcons name="school-outline" size={14} color={JUST.green} />
              <Text style={styles.badgeText}>JUST Graduation Portal</Text>
            </View>

            <Text style={styles.heroTitle}>Invitation Management System</Text>
            <Text style={styles.heroSubtitle}>
              Streamline clearance, seating, invitations, and attendance for graduation ceremonies.
            </Text>
          </View>

          <View style={styles.featuresSection}>
            {features.map((feature) => (
              <View key={feature.title} style={styles.featureRow}>
                <View style={[styles.featureIcon, { backgroundColor: feature.bg }]}>
                  <MaterialCommunityIcons name={feature.icon} size={22} color={feature.color} />
                </View>
                <View style={styles.featureCopy}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/login')}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <Text style={styles.primaryButtonText}>Sign In to Continue</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color={JUST.white} />
            </Pressable>

            <Text style={styles.footerNote}>
              For graduates, guests, VIP guests, staff, and administrators
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: JUST.surface,
  },
  heroGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  decorCircleLarge: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  decorCircleSmall: {
    position: 'absolute',
    top: 120,
    left: -20,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(0,166,81,0.15)',
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 28,
  },
  logoFrame: {
    width: '100%',
    maxWidth: 320,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: JUST.white,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  logoImage: {
    width: '100%',
    height: 72,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 16,
  },
  badgeText: {
    color: JUST.white,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  heroTitle: {
    color: JUST.white,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
    maxWidth: 320,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 340,
  },
  featuresSection: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 16,
    backgroundColor: JUST.white,
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  featureIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  featureCopy: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    color: JUST.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  featureDescription: {
    color: JUST.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    gap: 14,
    paddingTop: 8,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: JUST.green,
    paddingHorizontal: 24,
    shadowColor: JUST.green,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryButtonText: {
    color: JUST.white,
    fontSize: 17,
    fontWeight: '800',
  },
  footerNote: {
    color: JUST.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
});
