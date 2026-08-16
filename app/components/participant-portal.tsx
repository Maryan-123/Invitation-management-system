import { clearAuthSession, requireStoredRole } from '@/services/auth-session';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand } from '@/constants/theme';
import { GraduatePortalLayout } from '@/components/graduate-portal-layout';
import { useAutoRefresh } from '@/hooks/use-auto-refresh';
import {
  asRecord,
  eventIdOf,
  loadInvitationForEvent,
  loadMyPortalData,
  PortalEvent,
  PortalInvitation,
  requestMoreInvitation,
  titleOf,
  valueText,
} from '@/services/portal-api';

type PortalKind = 'graduate' | 'guest' | 'vip';

type ParticipantPortalProps = {
  kind: PortalKind;
  title: string;
  accent: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  canRequestMore?: boolean;
};

const roleLabels: Record<PortalKind, string> = {
  graduate: 'Graduate',
  guest: 'Guest',
  vip: 'VIP Guest',
};

const invitationPaymentAmount = '0.01';
const invitationPaymentCurrency = 'USD';
const evcPlusCountryCode = '252';

function onlyDigits(value: string) {
  return String(value || '').replace(/\D/g, '');
}

function formatDate(value: unknown) {
  if (!value) return 'Date not set';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getQrImage(invitation: PortalInvitation | null) {
  const qr = valueText(invitation?.qr_code || invitation?.qr_token, '');
  if (!qr) return '';
  return qr.startsWith('data:image') || qr.startsWith('http') ? qr : `data:image/png;base64,${qr}`;
}

function attendanceLabel(invitation: PortalInvitation | null) {
  const status = valueText(invitation?.attendance_status || asRecord(invitation?.metadata).attendance_status, 'NOT_ATTENDED');
  return status === 'ATTENDED' ? 'Attended' : 'Not attended';
}

function participantStatusOf(record: PortalInvitation | PortalEvent | null | undefined) {
  const metadata = asRecord(record?.metadata);
  return valueText(metadata.participant_status || record?.participant_status, '');
}

function statusReasonOf(record: PortalInvitation | PortalEvent | null | undefined) {
  const metadata = asRecord(record?.metadata);
  return valueText(metadata.status_reason || record?.status_reason, '');
}

export function ParticipantPortal({ kind, title, accent, icon, canRequestMore = false }: ParticipantPortalProps) {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const palette = getPalette(dark, accent);
  const styles = useMemo(() => createStyles(palette), [palette]);

  const [events, setEvents] = useState<PortalEvent[]>([]);
  const [invitations, setInvitations] = useState<PortalInvitation[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedInvitation, setSelectedInvitation] = useState<PortalInvitation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [requestOpen, setRequestOpen] = useState(false);
  const [receiverType, setReceiverType] = useState('Family');
  const [receiverName, setReceiverName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [payerAccountNo, setPayerAccountNo] = useState('');
  const [acceptedPayment, setAcceptedPayment] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const selectedEventIdRef = useRef('');

  const selectedEvent = useMemo(
    () => events.find((event) => eventIdOf(event) === selectedEventId) || events[0],
    [events, selectedEventId],
  );

  const profileInvitation = selectedInvitation || invitations[0] || null;
  const participantStatus = participantStatusOf(selectedInvitation) || participantStatusOf(selectedEvent) || 'eligible';
  const isEligible = participantStatus === 'eligible';
  const statusReason = statusReasonOf(selectedInvitation) || statusReasonOf(selectedEvent);
  const hasEvents = events.length > 0;

  const relatedInvitations = useMemo(() => {
    const selectedRecord = asRecord(selectedInvitation);
    const raw = selectedRecord.related_invitations || asRecord(selectedRecord.data).related_invitations;
    if (Array.isArray(raw) && raw.length > 0) return raw as PortalInvitation[];
    const filtered = invitations.filter((item) => String(item.event_id) === String(selectedEventId));
    if (filtered.length > 0) return filtered;
    return selectedInvitation ? [selectedInvitation] : [];
  }, [selectedInvitation, invitations, selectedEventId]);

  useEffect(() => {
    const allowedRoles = kind === 'graduate' ? ['Graduate'] : kind === 'guest' ? ['Guest'] : ['Special Guest'];
    void requireStoredRole(allowedRoles);
  }, [kind]);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const data = await loadMyPortalData();
      setEvents(data.events);
      setInvitations(data.invitations);
      setFullName(data.fullName || valueText(data.invitations[0]?.full_name, ''));
      const nextEventId = selectedEventIdRef.current || eventIdOf(data.events[0]) || valueText(data.invitations[0]?.event_id, '');
      selectedEventIdRef.current = nextEventId;
      setSelectedEventId(nextEventId);
      if (nextEventId) {
        setSelectedInvitation(await loadInvitationForEvent(nextEventId));
      } else {
        setSelectedInvitation(data.invitations[0] || null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load portal data.');
    }
  }, []);

  useEffect(() => {
    loadData().finally(() => setIsLoading(false));
  }, [loadData]);

  useAutoRefresh(loadData, [loadData], {
    enabled: !isLoading,
    intervalMs: 45,
  });

  const selectEvent = useCallback(async (event: PortalEvent) => {
    const id = eventIdOf(event);
    selectedEventIdRef.current = id;
    setSelectedEventId(id);
    setSelectedInvitation(null);
    setError('');
    try {
      setSelectedInvitation(await loadInvitationForEvent(id));
    } catch (eventError) {
      setError(eventError instanceof Error ? eventError.message : 'Unable to load this invitation.');
    }
  }, []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  }, [loadData]);

  const logout = useCallback(async () => {
    await clearAuthSession();
    router.replace('/');
  }, []);

  const submitRequest = useCallback(async () => {
    const evcPlusNumber = onlyDigits(payerAccountNo).slice(-9);
    if (!/^\d{9}$/.test(evcPlusNumber)) {
      setRequestMessage('EVC Plus number must be exactly 9 digits.');
      return;
    }
    if (!acceptedPayment) {
      setRequestMessage('Accept the payment before submitting this request.');
      return;
    }
    if (!selectedEventId || !receiverName.trim() || !relationship.trim()) {
      setRequestMessage('Complete receiver name and relationship before submitting.');
      return;
    }
    setRequestMessage('');
    try {
      await requestMoreInvitation({
        event_id: selectedEventId,
        receiver_type: receiverType.trim() || 'Family',
        receiver_name: receiverName.trim(),
        relationship: relationship.trim(),
        accept_payment: true,
        payer_account_no: evcPlusNumber,
      });
      setReceiverType('Family');
      setReceiverName('');
      setRelationship('');
      setPayerAccountNo('');
      setAcceptedPayment(false);
      setRequestOpen(false);
      setRequestMessage('Payment received. Your request is waiting for admin approval. After admin accepts, the extra QR invitation will appear here.');
    } catch (requestError) {
      const errMsg = typeof requestError === 'string' ? requestError : ((requestError as any)?.error || (requestError as any)?.message || 'Unable to submit request.');
      setRequestMessage(errMsg);
    }
  }, [acceptedPayment, payerAccountNo, receiverName, receiverType, relationship, selectedEventId]);

  if (kind === 'graduate') {
    return (
      <GraduatePortalLayout
        title={title}
        fullName={fullName}
        profileEmail={valueText(profileInvitation?.email || profileInvitation?.username, roleLabels[kind])}
        invitationStatus={valueText(selectedInvitation?.status, 'Pending')}
        attendanceLabel={attendanceLabel(selectedInvitation)}
        error={error}
        requestMessage={requestMessage}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        hasEvents={hasEvents}
        events={events}
        selectedEventId={selectedEventId}
        selectedEvent={selectedEvent}
        selectedInvitation={selectedInvitation}
        relatedInvitations={relatedInvitations}
        isEligible={isEligible}
        statusReason={statusReason}
        canRequestMore={canRequestMore}
        requestOpen={requestOpen}
        receiverType={receiverType}
        receiverName={receiverName}
        relationship={relationship}
        payerAccountNo={payerAccountNo}
        acceptedPayment={acceptedPayment}
        invitationPaymentAmount={invitationPaymentAmount}
        invitationPaymentCurrency={invitationPaymentCurrency}
        evcPlusCountryCode={evcPlusCountryCode}
        formatDate={formatDate}
        titleOf={titleOf}
        valueText={valueText}
        eventIdOf={eventIdOf}
        getQrImage={getQrImage}
        onRefresh={refresh}
        onLogout={logout}
        onSelectEvent={selectEvent}
        onOpenRequest={() => setRequestOpen(true)}
        onCloseRequest={() => setRequestOpen(false)}
        onSubmitRequest={submitRequest}
        onReceiverTypeChange={setReceiverType}
        onReceiverNameChange={setReceiverName}
        onRelationshipChange={setRelationship}
        onPayerAccountNoChange={(value) => setPayerAccountNo(onlyDigits(value))}
        onAcceptedPaymentChange={setAcceptedPayment}
        participantStatusOf={participantStatusOf}
      />
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.center}>
          <ActivityIndicator color={accent} />
          <Text style={styles.muted}>Loading portal...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={accent} />}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Image source={require('@/assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{roleLabels[kind]}</Text>
            <Text style={styles.title}>{title}</Text>
          </View>
          <Pressable style={styles.iconButton} onPress={logout}>
            <Ionicons name="log-out-outline" size={21} color={palette.text} />
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {requestMessage ? <Text style={styles.notice}>{requestMessage}</Text> : null}

        <View style={styles.profileCard}>
          <Text style={styles.cardLabel}>Profile</Text>
          <Text style={styles.profileName}>{fullName || valueText(profileInvitation?.full_name, 'Signed in user')}</Text>
          <Text style={styles.muted}>{valueText(profileInvitation?.email || profileInvitation?.username, roleLabels[kind])}</Text>
          <View style={styles.statusRow}>
            <InfoPill label="Invitation" value={valueText(selectedInvitation?.status, 'Pending')} styles={styles} />
            <InfoPill label="Attendance" value={attendanceLabel(selectedInvitation)} styles={styles} />
          </View>
        </View>

        {hasEvents ? (
          <>
            <Text style={styles.sectionTitle}>Assigned Events</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.eventRow}>
              {events.map((event) => {
                const id = eventIdOf(event);
                const active = id === selectedEventId;
                const eventStatus = participantStatusOf(event);
                return (
                  <Pressable key={id} style={[styles.eventCard, active && styles.eventCardActive]} onPress={() => selectEvent(event)}>
                    <Text style={[styles.eventName, active && styles.activeText]}>{titleOf(event)}</Text>
                    <Text style={styles.muted}>{formatDate(event.event_date)}</Text>
                    <Text style={styles.muted}>{valueText(event.location, 'Location not set')}</Text>
                    {eventStatus ? (
                      <Text style={[styles.statusText, eventStatus === 'eligible' ? styles.eligibleText : styles.notEligibleText]}>
                        {eventStatus === 'eligible' ? 'Eligible' : 'Non-eligible'}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.invitationCard}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.cardLabel}>Invitation</Text>
                  <Text style={styles.cardTitle}>{titleOf(asRecord(selectedEvent || selectedInvitation || {}))}</Text>
                </View>
                <MaterialCommunityIcons name="ticket-confirmation-outline" size={24} color={accent} />
              </View>
              <View style={styles.detailGrid}>
                <Detail label="Date" value={formatDate(selectedInvitation?.event_date || selectedEvent?.event_date)} styles={styles} />
                <Detail label="Venue" value={valueText(selectedInvitation?.location || selectedEvent?.location, 'Location not set')} styles={styles} />
                <Detail label="Eligibility" value={isEligible ? 'Eligible' : 'Non-eligible'} styles={styles} />
                {!isEligible ? <Detail label="Reason" value={statusReason || 'Not specified'} styles={styles} /> : null}
                {/* <Detail label="Seat" value={valueText(selectedInvitation?.seat_number || selectedInvitation?.seat_group, 'Not assigned')} styles={styles} /> */}
                {(selectedInvitation?.seat_number || selectedInvitation?.seat_group) ? (
                  <Detail label="Seat" value={valueText(selectedInvitation.seat_number || selectedInvitation.seat_group)} styles={styles} />
                ) : null}
              </View>
              {!isEligible ? (
                <View style={styles.warningCard}>
                  <Text style={styles.warningTitle}>Not eligible for this event</Text>
                  <Text style={styles.warningText}>
                    {statusReason || 'No reason has been recorded yet. Please contact the administration office for clarification.'}
                  </Text>
                </View>
              ) : null}
              {isEligible ? (
                <View style={{ gap: 12, marginTop: 8 }}>
                  <Text style={styles.cardLabel}>Issued Invitations ({relatedInvitations.length})</Text>
                  {relatedInvitations.map((inv, idx) => {
                    const itemQr = getQrImage(inv);
                    const rawRole = inv.invitation_type || inv.attendee_type || inv.role || 'Participant';
                    const isGuest = String(rawRole).toLowerCase() === 'guest';
                    const itemRole = isGuest ? 'Guest' : valueText(rawRole, 'Participant');
                    const baseName = valueText(inv.full_name, fullName || 'Participant');
                    const itemName = isGuest ? 'Guest' : baseName;
                    const hasSeat = !!(inv.seat_number || inv.seat_group);
                    return (
                      <View key={valueText(inv.id, String(idx))} style={styles.ticketContainer}>
                        <View style={styles.ticketTop}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                            <Text style={styles.ticketName}>{itemName}</Text>
                            <Text style={[styles.ticketRole, { color: palette.accent }]}>{itemRole}</Text>
                          </View>
                          {hasSeat ? <Text style={styles.ticketSeat}>Seat: {valueText(inv.seat_number || inv.seat_group)}</Text> : null}
                        </View>
                        <View style={styles.ticketDivider}>
                          <View style={[styles.ticketNotch, styles.ticketNotchLeft]} />
                          <View style={styles.ticketDashedLine} />
                          <View style={[styles.ticketNotch, styles.ticketNotchRight]} />
                        </View>
                        <View style={styles.ticketBottom}>
                          <View style={styles.qrPanel}>
                            {itemQr ? (
                              <View style={styles.qrCodeWrapper}>
                                <Image source={{ uri: itemQr }} style={styles.qrImage} resizeMode="contain" />
                              </View>
                            ) : (
                              <View style={styles.qrPlaceholder}>
                                <MaterialCommunityIcons name="qrcode" size={44} color={palette.muted} />
                                <Text style={styles.muted}>QR code not available yet.</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.qrPanel}>
                  <View style={styles.qrPlaceholder}>
                    <MaterialCommunityIcons name="ticket-outline" size={44} color={palette.danger} />
                    <Text style={styles.warningTitle}>No invitation issued</Text>
                    <Text style={styles.warningText}>
                      {statusReason || 'This event is currently marked as non-eligible for you.'}
                    </Text>
                  </View>
                </View>
              )}
              {canRequestMore && isEligible ? (
                <Pressable style={styles.primaryButton} onPress={() => setRequestOpen(true)}>
                  <MaterialCommunityIcons name="account-plus-outline" size={19} color="#ffffff" />
                  <Text style={styles.primaryButtonText}>Request More Invitation</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons name="ticket-outline" size={30} color={accent} />
            </View>
            <Text style={styles.emptyTitle}>No invitations assigned yet</Text>
            <Text style={styles.emptyText}>
              Your account is ready. When an administrator sends an active event invitation, the event details and QR code will appear here.
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={requestOpen} transparent animationType="fade" onRequestClose={() => setRequestOpen(false)}>
        <View style={styles.modalShade}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Request More Invitation</Text>
            <Text style={styles.muted}>Additional invitation fee: {invitationPaymentAmount} {invitationPaymentCurrency} via EVC Plus</Text>
            {requestMessage ? <Text style={styles.error}>{requestMessage}</Text> : null}
            <View style={styles.paymentNotice}>
              <MaterialCommunityIcons name="cellphone-check" size={22} color={palette.accent} />
              <Text style={styles.paymentNoticeText}>
                Enter your 9 digit local number. The system will send the payment request to {evcPlusCountryCode} + your number, then admin approval is required.
              </Text>
            </View>
            <TextInput
              placeholder="Receiver type (Family, Friend, Other)"
              placeholderTextColor={palette.muted}
              style={styles.input}
              value={receiverType}
              onChangeText={setReceiverType}
            />
            <TextInput
              placeholder="Guest full name"
              placeholderTextColor={palette.muted}
              style={styles.input}
              value={receiverName}
              onChangeText={setReceiverName}
            />
            <TextInput
              placeholder="Relationship (e.g. Brother, Parent)"
              placeholderTextColor={palette.muted}
              style={styles.input}
              value={relationship}
              onChangeText={setRelationship}
            />
            <TextInput
              placeholder="EVC Plus Phone Number (e.g. 618827482)"
              placeholderTextColor={palette.muted}
              keyboardType="phone-pad"
              maxLength={12}
              style={styles.input}
              value={payerAccountNo}
              onChangeText={(value) => setPayerAccountNo(onlyDigits(value))}
            />
            <Text style={styles.muted}>
              EVC Plus account used for payment: {payerAccountNo.length >= 9 ? `${evcPlusCountryCode}${payerAccountNo.slice(-9)}` : 'Enter 9 digits'}
            </Text>
            <Pressable style={styles.acceptRow} onPress={() => setAcceptedPayment((current) => !current)}>
              <View style={[styles.checkbox, acceptedPayment && styles.checkboxChecked]}>
                {acceptedPayment ? <Ionicons name="checkmark" size={16} color="#ffffff" /> : null}
              </View>
              <Text style={styles.acceptText}>
                I accept the payment and want to generate this additional invitation after successful payment.
              </Text>
            </Pressable>
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setRequestOpen(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.primaryButtonSmall, !acceptedPayment && styles.disabledButton]} onPress={submitRequest}>
                <Text style={styles.primaryButtonText}>Pay and Generate</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoPill({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillLabel}>{label}</Text>
      <Text style={styles.pillValue}>{value}</Text>
    </View>
  );
}

function Detail({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.cardLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function getPalette(dark: boolean, accent: string) {
  return {
    accent: accent || Brand.primary,
    screen: dark ? '#0f1720' : Brand.canvas,
    card: dark ? '#17212f' : Brand.surface,
    cardAlt: dark ? '#1f2b3d' : '#eef8f1',
    text: dark ? '#f8fafc' : '#0f172a',
    muted: dark ? '#a6b3c4' : Brand.muted,
    border: dark ? '#2d3a4f' : '#d8e2ef',
    dangerBg: dark ? '#3f1d25' : '#fff1f2',
    danger: dark ? '#fda4af' : '#be123c',
  };
}

function createStyles(palette: ReturnType<typeof getPalette>) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: palette.screen },
    content: { gap: 16, padding: 18, paddingBottom: 32 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerIcon: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.border },
    logoImage: { width: 46, height: 46 },
    headerText: { flex: 1 },
    eyebrow: { color: palette.muted, fontSize: 13, fontWeight: '800' },
    title: { color: palette.text, fontSize: 28, fontWeight: '800' },
    iconButton: { width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.card },
    profileCard: { gap: 8, padding: 16, borderRadius: 8, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.card },
    cardLabel: { color: palette.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
    profileName: { color: palette.text, fontSize: 24, fontWeight: '800' },
    muted: { color: palette.muted, fontSize: 14, lineHeight: 20 },
    statusRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
    pill: { flex: 1, gap: 3, borderRadius: 8, backgroundColor: palette.cardAlt, padding: 10 },
    pillLabel: { color: palette.muted, fontSize: 11, fontWeight: '800' },
    pillValue: { color: palette.text, fontSize: 13, fontWeight: '800' },
    sectionTitle: { color: palette.text, fontSize: 18, fontWeight: '800', marginTop: 4 },
    eventRow: { gap: 12, paddingRight: 18 },
    eventCard: { width: 230, minHeight: 128, gap: 8, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.card },
    eventCardActive: { borderColor: palette.accent, backgroundColor: palette.cardAlt },
    activeText: { color: palette.accent },
    eventName: { color: palette.text, fontSize: 16, fontWeight: '800' },
    statusText: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
    eligibleText: { color: palette.accent },
    notEligibleText: { color: palette.danger },
    invitationCard: { gap: 14, padding: 16, borderRadius: 8, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.card },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
    cardTitle: { color: palette.text, fontSize: 20, fontWeight: '800' },
    detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    detail: { width: '47%', minHeight: 70, gap: 5, borderRadius: 8, backgroundColor: palette.cardAlt, padding: 10 },
    detailValue: { color: palette.text, fontSize: 14, fontWeight: '700' },
    
    // Updated Ticket / QR Styles
    ticketContainer: { backgroundColor: palette.cardAlt, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: palette.border },
    ticketTop: { padding: 16, paddingBottom: 12 },
    ticketName: { color: palette.text, fontSize: 18, fontWeight: '900' },
    ticketRole: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
    ticketSeat: { color: palette.muted, fontSize: 14, fontWeight: '700', marginTop: 4 },
    ticketDivider: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
    ticketNotch: { width: 20, height: 20, borderRadius: 10, backgroundColor: palette.card, borderWidth: 1, borderColor: palette.border },
    ticketNotchLeft: { marginLeft: -11, borderRightWidth: 0 },
    ticketNotchRight: { marginRight: -11, borderLeftWidth: 0 },
    ticketDashedLine: { flex: 1, height: 1, borderStyle: 'dashed', borderWidth: 1, borderColor: palette.border, marginHorizontal: 8 },
    ticketBottom: { padding: 20, alignItems: 'center', backgroundColor: palette.screen },
    qrPanel: { width: '100%', alignItems: 'center', justifyContent: 'center' },
    qrCodeWrapper: { backgroundColor: '#ffffff', padding: 12, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    qrImage: { width: 220, height: 220, borderRadius: 4 },
    qrPlaceholder: { alignItems: 'center', gap: 10, padding: 20 },

    warningCard: { gap: 6, borderRadius: 8, backgroundColor: palette.dangerBg, padding: 12 },
    warningTitle: { color: palette.danger, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', textAlign: 'center' },
    warningText: { color: palette.danger, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
    primaryButton: { minHeight: 52, borderRadius: 8, backgroundColor: palette.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
    primaryButtonSmall: { minHeight: 48, borderRadius: 8, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
    primaryButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
    secondaryButton: { minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
    secondaryButtonText: { color: palette.text, fontSize: 15, fontWeight: '800' },
    error: { borderRadius: 8, backgroundColor: palette.dangerBg, color: palette.danger, fontWeight: '800', padding: 12, textAlign: 'center' },
    notice: { borderRadius: 8, backgroundColor: palette.cardAlt, color: palette.text, fontWeight: '800', padding: 12, textAlign: 'center' },
    emptyState: { gap: 10, alignItems: 'center', borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.border, backgroundColor: palette.card, padding: 20 },
    emptyIcon: { width: 58, height: 58, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.cardAlt },
    emptyTitle: { color: palette.text, fontSize: 18, fontWeight: '800', textAlign: 'center' },
    emptyText: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
    modalShade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15, 23, 42, 0.58)', padding: 18 },
    modalCard: { width: '100%', maxWidth: 420, gap: 12, borderRadius: 8, backgroundColor: palette.card, padding: 16 },
    input: { minHeight: 52, borderRadius: 8, borderWidth: 1, borderColor: palette.border, color: palette.text, paddingHorizontal: 14, backgroundColor: palette.screen },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    paymentNotice: { flexDirection: 'row', gap: 10, borderRadius: 8, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.cardAlt, padding: 12 },
    paymentNoticeText: { flex: 1, color: palette.text, fontSize: 13, lineHeight: 19, fontWeight: '700' },
    acceptRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 8, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.screen, padding: 12 },
    checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.card },
    checkboxChecked: { borderColor: palette.accent, backgroundColor: palette.accent },
    acceptText: { flex: 1, color: palette.text, fontSize: 13, lineHeight: 19, fontWeight: '700' },
    disabledButton: { opacity: 0.55 },
  });
}

