import { ParticipantPortal } from '@/components/participant-portal';
import { Brand } from '@/constants/theme';

export default function GuestPortalScreen() {
  return (
    <ParticipantPortal
      kind="guest"
      title="Guest Portal"
      accent={Brand.secondary}
      icon="account-multiple-outline"
    />
  );
}
