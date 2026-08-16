import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PortalEvent, PortalInvitation } from '@/services/portal-api';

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
  danger: '#BE123C',
  dangerBg: '#FFF1F2',
  dangerBorder: '#FECDD3',
};

export type GraduatePortalLayoutProps = {
  title: string;
  fullName: string;
  profileEmail: string;
  invitationStatus: string;
  attendanceLabel: string;
  error: string;
  requestMessage: string;
  isLoading: boolean;
  isRefreshing: boolean;
  hasEvents: boolean;
  events: PortalEvent[];
  selectedEventId: string;
  selectedEvent: PortalEvent | undefined;
  selectedInvitation: PortalInvitation | null;
  relatedInvitations: PortalInvitation[];
  isEligible: boolean;
  statusReason: string;
  canRequestMore: boolean;
  requestOpen: boolean;
  receiverType: string;
  receiverName: string;
  relationship: string;
  payerAccountNo: string;
  acceptedPayment: boolean;
  invitationPaymentAmount: string;
  invitationPaymentCurrency: string;
  evcPlusCountryCode: string;
  formatDate: (value: unknown) => string;
  titleOf: (record: Record<string, unknown>) => string;
  valueText: (value: unknown, fallback?: string) => string;
  eventIdOf: (event: PortalEvent) => string;
  getQrImage: (invitation: PortalInvitation | null) => string;
  onRefresh: () => void;
  onLogout: () => void;
  onSelectEvent: (event: PortalEvent) => void;
  onOpenRequest: () => void;
  onCloseRequest: () => void;
  onSubmitRequest: () => void;
  onReceiverTypeChange: (value: string) => void;
  onReceiverNameChange: (value: string) => void;
  onRelationshipChange: (value: string) => void;
  onPayerAccountNoChange: (value: string) => void;
  onAcceptedPaymentChange: (value: boolean) => void;
  participantStatusOf: (record: PortalInvitation | PortalEvent | null | undefined) => string;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function StatusChip({
  label,
  tone,
}: {
  label: string;
  tone: 'blue' | 'green' | 'red' | 'neutral';
}) {
  const toneStyle =
    tone === 'green'
      ? styles.chipGreen
      : tone === 'red'
        ? styles.chipRed
        : tone === 'blue'
          ? styles.chipBlue
          : styles.chipNeutral;

  return (
    <View style={[styles.chip, toneStyle]}>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
  iconColor,
  iconBg,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  iconColor: string;
  iconBg: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={[styles.detailIcon, { backgroundColor: iconBg }]}>
        <MaterialCommunityIcons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.detailCopy}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

function QrPassCard({
  invitation,
  index,
  fullName,
  formatDate,
  valueText,
  getQrImage,
}: {
  invitation: PortalInvitation;
  index: number;
  fullName: string;
  formatDate: (value: unknown) => string;
  valueText: (value: unknown, fallback?: string) => string;
  getQrImage: (invitation: PortalInvitation | null) => string;
}) {
  const itemQr = getQrImage(invitation);
  const rawRole = invitation.invitation_type || invitation.attendee_type || invitation.role || 'Participant';
  const isGuest = String(rawRole).toLowerCase() === 'guest';
  const itemRole = isGuest ? 'Guest' : valueText(rawRole, 'Participant');
  const baseName = valueText(invitation.full_name, fullName || 'Participant');
  const itemName = isGuest ? 'Guest' : baseName;
  const seat = valueText(invitation.seat_number || invitation.seat_group, '');
  const attended = valueText(invitation.attendance_status, 'NOT_ATTENDED') === 'ATTENDED';

  return (
    <View style={styles.passCard}>
      <LinearGradient
        colors={[JUST.blueDark, JUST.blue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.passHeader}>
        <View style={styles.passHeaderTop}>
          <View style={styles.passIndex}>
            <Text style={styles.passIndexText}>#{index + 1}</Text>
          </View>
          <StatusChip label={itemRole} tone={isGuest ? 'green' : 'blue'} />
        </View>
        <Text style={styles.passName}>{itemName}</Text>
        {seat ? <Text style={styles.passSeat}>Seat {seat}</Text> : null}
      </LinearGradient>

      <View style={styles.passBody}>
        <View style={styles.passMetaRow}>
          <MaterialCommunityIcons name="calendar-clock" size={16} color={JUST.muted} />
          <Text style={styles.passMetaText}>
            {formatDate(invitation.event_date)}
          </Text>
        </View>

        <View style={styles.passDivider}>
          <View style={styles.passNotchLeft} />
          <View style={styles.passDashedLine} />
          <View style={styles.passNotchRight} />
        </View>

        <View style={styles.qrSection}>
          <Text style={styles.qrTitle}>Entry QR Code</Text>
          <Text style={styles.qrHint}>Present this code at the graduation gate</Text>

          {itemQr ? (
            <View style={styles.qrFrame}>
              <View style={styles.qrCornerTL} />
              <View style={styles.qrCornerTR} />
              <View style={styles.qrCornerBL} />
              <View style={styles.qrCornerBR} />
              <Image source={{ uri: itemQr }} style={styles.qrImage} resizeMode="contain" />
            </View>
          ) : (
            <View style={styles.qrEmpty}>
              <MaterialCommunityIcons name="qrcode-remove" size={42} color={JUST.muted} />
              <Text style={styles.qrEmptyText}>QR code not available yet</Text>
            </View>
          )}

          <View style={styles.scanBadge}>
            <MaterialCommunityIcons
              name={attended ? 'check-decagram' : 'qrcode-scan'}
              size={16}
              color={attended ? JUST.green : JUST.blue}
            />
            <Text style={styles.scanBadgeText}>
              {attended ? 'Already scanned at gate' : 'Ready for gate scan'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export function GraduatePortalLayout(props: GraduatePortalLayoutProps) {
  const {
    title,
    fullName,
    profileEmail,
    invitationStatus,
    attendanceLabel,
    error,
    requestMessage,
    isLoading,
    isRefreshing,
    hasEvents,
    events,
    selectedEventId,
    selectedEvent,
    selectedInvitation,
    relatedInvitations,
    isEligible,
    statusReason,
    canRequestMore,
    requestOpen,
    receiverType,
    receiverName,
    relationship,
    payerAccountNo,
    acceptedPayment,
    invitationPaymentAmount,
    invitationPaymentCurrency,
    evcPlusCountryCode,
    formatDate,
    titleOf,
    valueText,
    eventIdOf,
    getQrImage,
    onRefresh,
    onLogout,
    onSelectEvent,
    onOpenRequest,
    onCloseRequest,
    onSubmitRequest,
    onReceiverTypeChange,
    onReceiverNameChange,
    onRelationshipChange,
    onPayerAccountNoChange,
    onAcceptedPaymentChange,
    participantStatusOf,
  } = props;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={JUST.blue} size="large" />
          <Text style={styles.loadingText}>Loading your graduation portal...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const eventTitle = titleOf((selectedEvent || selectedInvitation || {}) as Record<string, unknown>);
  const venue = valueText(selectedInvitation?.location || selectedEvent?.location, 'Location not set');
  const eventDate = formatDate(selectedInvitation?.event_date || selectedEvent?.event_date);
  const seatValue = valueText(selectedInvitation?.seat_number || selectedInvitation?.seat_group, '');

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={[JUST.blueDark, JUST.blue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={JUST.white} />
          }>
          <View style={styles.topBar}>
            <View style={styles.logoFrame}>
              <Image source={require('@/assets/logo.png')} style={styles.logo} resizeMode="contain" />
            </View>
            <View style={styles.topBarCopy}>
              <Text style={styles.topEyebrow}>Graduate</Text>
              <Text style={styles.topTitle}>{title}</Text>
            </View>
            <Pressable style={styles.logoutButton} onPress={onLogout}>
              <Ionicons name="log-out-outline" size={20} color={JUST.white} />
            </Pressable>
          </View>

          {error ? (
            <View style={styles.alertBanner}>
              <MaterialCommunityIcons name="alert-circle-outline" size={18} color={JUST.danger} />
              <Text style={styles.alertText}>{error}</Text>
            </View>
          ) : null}

          {requestMessage ? (
            <View style={styles.noticeBanner}>
              <MaterialCommunityIcons name="information-outline" size={18} color={JUST.blue} />
              <Text style={styles.noticeText}>{requestMessage}</Text>
            </View>
          ) : null}

          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(fullName || 'Graduate')}</Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.profileName}>{fullName || 'Signed in graduate'}</Text>
              <Text style={styles.profileEmail}>{profileEmail}</Text>
              <View style={styles.profileChips}>
                <StatusChip label={`Invitation: ${invitationStatus}`} tone="blue" />
                <StatusChip label={attendanceLabel} tone={attendanceLabel === 'Attended' ? 'green' : 'neutral'} />
              </View>
            </View>
          </View>

          {hasEvents ? (
            <>
              <Text style={styles.sectionTitle}>Your Events</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.eventScroller}>
                {events.map((event) => {
                  const id = eventIdOf(event);
                  const active = id === selectedEventId;
                  const eventStatus = participantStatusOf(event);
                  const eligible = eventStatus === 'eligible';

                  return (
                    <Pressable
                      key={id}
                      style={[styles.eventCard, active && styles.eventCardActive]}
                      onPress={() => onSelectEvent(event)}>
                      {active ? <View style={styles.eventActiveDot} /> : null}
                      <Text style={[styles.eventTitle, active && styles.eventTitleActive]} numberOfLines={2}>
                        {titleOf(event as Record<string, unknown>)}
                      </Text>
                      <View style={styles.eventMeta}>
                        <MaterialCommunityIcons name="calendar-outline" size={14} color={active ? JUST.blue : JUST.muted} />
                        <Text style={styles.eventMetaText}>{formatDate(event.event_date)}</Text>
                      </View>
                      <View style={styles.eventMeta}>
                        <MaterialCommunityIcons name="map-marker-outline" size={14} color={active ? JUST.blue : JUST.muted} />
                        <Text style={styles.eventMetaText} numberOfLines={1}>
                          {valueText(event.location, 'Location not set')}
                        </Text>
                      </View>
                      {eventStatus ? (
                        <StatusChip
                          label={eligible ? 'Eligible' : 'Non-eligible'}
                          tone={eligible ? 'green' : 'red'}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.detailsCard}>
                <View style={styles.detailsHeader}>
                  <View>
                    <Text style={styles.detailsEyebrow}>Event Details</Text>
                    <Text style={styles.detailsTitle}>{eventTitle}</Text>
                  </View>
                  <View style={styles.detailsIcon}>
                    <MaterialCommunityIcons name="school-outline" size={22} color={JUST.blue} />
                  </View>
                </View>

                <View style={styles.detailsList}>
                  <DetailRow
                    icon="calendar-clock"
                    label="Date & Time"
                    value={eventDate}
                    iconColor={JUST.blue}
                    iconBg="#EEF2FF"
                  />
                  <DetailRow
                    icon="map-marker-radius"
                    label="Venue"
                    value={venue}
                    iconColor={JUST.green}
                    iconBg={JUST.greenLight}
                  />
                  <DetailRow
                    icon="shield-check-outline"
                    label="Eligibility"
                    value={isEligible ? 'Eligible to attend' : 'Not eligible'}
                    iconColor={isEligible ? JUST.green : JUST.danger}
                    iconBg={isEligible ? JUST.greenLight : JUST.dangerBg}
                  />
                  {!isEligible ? (
                    <DetailRow
                      icon="alert-circle-outline"
                      label="Reason"
                      value={statusReason || 'Not specified'}
                      iconColor={JUST.danger}
                      iconBg={JUST.dangerBg}
                    />
                  ) : null}
                  {seatValue ? (
                    <DetailRow
                      icon="seat-outline"
                      label="Assigned Seat"
                      value={seatValue}
                      iconColor={JUST.gold}
                      iconBg="#FFFBEB"
                    />
                  ) : null}
                </View>

                {!isEligible ? (
                  <View style={styles.warningBox}>
                    <MaterialCommunityIcons name="alert-outline" size={20} color={JUST.danger} />
                    <View style={styles.warningCopy}>
                      <Text style={styles.warningTitle}>Not eligible for this event</Text>
                      <Text style={styles.warningText}>
                        {statusReason ||
                          'No reason has been recorded yet. Please contact the administration office for clarification.'}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>

              {isEligible ? (
                <View style={styles.passesSection}>
                  <View style={styles.passesHeader}>
                    <Text style={styles.sectionTitle}>Your QR Passes</Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{relatedInvitations.length}</Text>
                    </View>
                  </View>
                  <Text style={styles.sectionSubtitle}>
                    Each pass below is scanned separately at the graduation gate.
                  </Text>

                  {relatedInvitations.map((inv, idx) => (
                    <QrPassCard
                      key={valueText(inv.id, String(idx))}
                      invitation={inv}
                      index={idx}
                      fullName={fullName}
                      formatDate={formatDate}
                      valueText={valueText}
                      getQrImage={getQrImage}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.blockedPass}>
                  <MaterialCommunityIcons name="ticket-outline" size={40} color={JUST.danger} />
                  <Text style={styles.blockedTitle}>No invitation issued</Text>
                  <Text style={styles.blockedText}>
                    {statusReason || 'This event is currently marked as non-eligible for you.'}
                  </Text>
                </View>
              )}

              {canRequestMore && isEligible ? (
                <Pressable style={styles.requestButton} onPress={onOpenRequest}>
                  <MaterialCommunityIcons name="account-plus-outline" size={20} color={JUST.white} />
                  <Text style={styles.requestButtonText}>Request More Invitation</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <MaterialCommunityIcons name="ticket-confirmation-outline" size={34} color={JUST.blue} />
              </View>
              <Text style={styles.emptyTitle}>No invitations assigned yet</Text>
              <Text style={styles.emptyText}>
                Your graduate account is ready. When an administrator assigns an active event invitation,
                your event details and QR passes will appear here.
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={requestOpen} transparent animationType="fade" onRequestClose={onCloseRequest}>
        <View style={styles.modalShade}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request More Invitation</Text>
              <Text style={styles.modalSubtitle}>
                Additional fee: {invitationPaymentAmount} {invitationPaymentCurrency} via EVC Plus
              </Text>
            </View>

            <View style={styles.modalNotice}>
              <MaterialCommunityIcons name="cellphone-check" size={20} color={JUST.blue} />
              <Text style={styles.modalNoticeText}>
                Enter your 9 digit local number. Payment request goes to {evcPlusCountryCode} + your number,
                then admin approval is required.
              </Text>
            </View>

            <TextInput
              placeholder="Receiver type (Family, Friend, Other)"
              placeholderTextColor={JUST.muted}
              style={styles.input}
              value={receiverType}
              onChangeText={onReceiverTypeChange}
            />
            <TextInput
              placeholder="Guest full name"
              placeholderTextColor={JUST.muted}
              style={styles.input}
              value={receiverName}
              onChangeText={onReceiverNameChange}
            />
            <TextInput
              placeholder="Relationship (e.g. Brother, Parent)"
              placeholderTextColor={JUST.muted}
              style={styles.input}
              value={relationship}
              onChangeText={onRelationshipChange}
            />
            <TextInput
              placeholder="EVC Plus Phone Number (e.g. 618827482)"
              placeholderTextColor={JUST.muted}
              keyboardType="phone-pad"
              maxLength={12}
              style={styles.input}
              value={payerAccountNo}
              onChangeText={onPayerAccountNoChange}
            />
            <Text style={styles.evcHint}>
              EVC Plus account:{' '}
              {payerAccountNo.length >= 9
                ? `${evcPlusCountryCode}${payerAccountNo.slice(-9)}`
                : 'Enter 9 digits'}
            </Text>

            <Pressable style={styles.acceptRow} onPress={() => onAcceptedPaymentChange(!acceptedPayment)}>
              <View style={[styles.checkbox, acceptedPayment && styles.checkboxChecked]}>
                {acceptedPayment ? <Ionicons name="checkmark" size={15} color={JUST.white} /> : null}
              </View>
              <Text style={styles.acceptText}>
                I accept the payment and want to generate this additional invitation after successful payment.
              </Text>
            </Pressable>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelButton} onPress={onCloseRequest}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.payButton, !acceptedPayment && styles.payButtonDisabled]}
                onPress={onSubmitRequest}>
                <Text style={styles.payButtonText}>Pay and Generate</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    height: 220,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 16,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  loadingText: {
    color: JUST.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
  },
  logoFrame: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: JUST.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  topBarCopy: {
    flex: 1,
  },
  topEyebrow: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  topTitle: {
    color: JUST.white,
    fontSize: 22,
    fontWeight: '800',
  },
  logoutButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderColor: JUST.dangerBorder,
    borderRadius: 14,
    backgroundColor: JUST.dangerBg,
    padding: 12,
  },
  alertText: {
    flex: 1,
    color: JUST.danger,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    padding: 12,
  },
  noticeText: {
    flex: 1,
    color: JUST.ink,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  profileCard: {
    flexDirection: 'row',
    gap: 14,
    borderRadius: 20,
    backgroundColor: JUST.white,
    padding: 16,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: JUST.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: JUST.green,
    fontSize: 20,
    fontWeight: '800',
  },
  profileCopy: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    color: JUST.ink,
    fontSize: 20,
    fontWeight: '800',
  },
  profileEmail: {
    color: JUST.muted,
    fontSize: 14,
  },
  profileChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipBlue: {
    backgroundColor: '#EEF2FF',
  },
  chipGreen: {
    backgroundColor: JUST.greenLight,
  },
  chipRed: {
    backgroundColor: JUST.dangerBg,
  },
  chipNeutral: {
    backgroundColor: '#F1F5F9',
  },
  chipText: {
    color: JUST.ink,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionTitle: {
    color: JUST.ink,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: JUST.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: -8,
  },
  eventScroller: {
    gap: 12,
    paddingRight: 8,
  },
  eventCard: {
    width: 240,
    gap: 8,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: JUST.border,
    backgroundColor: JUST.white,
    padding: 14,
  },
  eventCardActive: {
    borderColor: JUST.blue,
    backgroundColor: '#F8FAFF',
  },
  eventActiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: JUST.green,
    alignSelf: 'flex-start',
  },
  eventTitle: {
    color: JUST.ink,
    fontSize: 16,
    fontWeight: '800',
    minHeight: 40,
  },
  eventTitleActive: {
    color: JUST.blue,
  },
  eventMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eventMetaText: {
    flex: 1,
    color: JUST.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  detailsCard: {
    borderRadius: 22,
    backgroundColor: JUST.white,
    padding: 18,
    gap: 14,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  detailsEyebrow: {
    color: JUST.muted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailsTitle: {
    color: JUST.ink,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  detailsIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsList: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    backgroundColor: JUST.surface,
    padding: 12,
  },
  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCopy: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    color: JUST.muted,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    color: JUST.ink,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  warningBox: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: JUST.dangerBorder,
    backgroundColor: JUST.dangerBg,
    padding: 12,
  },
  warningCopy: {
    flex: 1,
    gap: 4,
  },
  warningTitle: {
    color: JUST.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  warningText: {
    color: JUST.danger,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  passesSection: {
    gap: 14,
  },
  passesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: JUST.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countBadgeText: {
    color: JUST.white,
    fontSize: 12,
    fontWeight: '800',
  },
  passCard: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: JUST.white,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  passHeader: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 8,
  },
  passHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  passIndex: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  passIndexText: {
    color: JUST.white,
    fontSize: 12,
    fontWeight: '800',
  },
  passName: {
    color: JUST.white,
    fontSize: 22,
    fontWeight: '800',
  },
  passSeat: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    fontWeight: '700',
  },
  passBody: {
    padding: 18,
    gap: 14,
  },
  passMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  passMetaText: {
    color: JUST.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  passDivider: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passNotchLeft: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: JUST.surface,
    marginLeft: -27,
  },
  passDashedLine: {
    flex: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: JUST.border,
    marginHorizontal: 8,
  },
  passNotchRight: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: JUST.surface,
    marginRight: -27,
  },
  qrSection: {
    alignItems: 'center',
    gap: 10,
  },
  qrTitle: {
    color: JUST.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  qrHint: {
    color: JUST.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  qrFrame: {
    position: 'relative',
    backgroundColor: JUST.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: JUST.border,
    padding: 16,
    marginTop: 4,
  },
  qrCornerTL: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 22,
    height: 22,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: JUST.green,
    borderTopLeftRadius: 6,
  },
  qrCornerTR: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: JUST.green,
    borderTopRightRadius: 6,
  },
  qrCornerBL: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    width: 22,
    height: 22,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: JUST.green,
    borderBottomLeftRadius: 6,
  },
  qrCornerBR: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 22,
    height: 22,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: JUST.green,
    borderBottomRightRadius: 6,
  },
  qrImage: {
    width: 220,
    height: 220,
    borderRadius: 8,
  },
  qrEmpty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: JUST.surface,
    width: '100%',
  },
  qrEmptyText: {
    color: JUST.muted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  scanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: JUST.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  scanBadgeText: {
    color: JUST.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  blockedPass: {
    alignItems: 'center',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: JUST.dangerBorder,
    backgroundColor: JUST.dangerBg,
    padding: 24,
  },
  blockedTitle: {
    color: JUST.danger,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  blockedText: {
    color: JUST.danger,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    textAlign: 'center',
  },
  requestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: JUST.green,
    shadowColor: JUST.green,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 5,
  },
  requestButtonText: {
    color: JUST.white,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    backgroundColor: JUST.white,
    padding: 28,
    shadowColor: JUST.blueDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: JUST.ink,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyText: {
    color: JUST.muted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  modalShade: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
    backgroundColor: JUST.white,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    gap: 4,
  },
  modalTitle: {
    color: JUST.ink,
    fontSize: 20,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: JUST.muted,
    fontSize: 14,
  },
  modalNotice: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    padding: 12,
  },
  modalNoticeText: {
    flex: 1,
    color: JUST.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: JUST.border,
    backgroundColor: JUST.surface,
    color: JUST.ink,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  evcHint: {
    color: JUST.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  acceptRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    backgroundColor: JUST.surface,
    padding: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: JUST.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: JUST.white,
  },
  checkboxChecked: {
    borderColor: JUST.green,
    backgroundColor: JUST.green,
  },
  acceptText: {
    flex: 1,
    color: JUST.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelButton: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: JUST.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  cancelButtonText: {
    color: JUST.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  payButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: JUST.green,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  payButtonDisabled: {
    opacity: 0.55,
  },
  payButtonText: {
    color: JUST.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
