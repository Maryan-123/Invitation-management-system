import { ParticipantPortal } from '@/components/participant-portal';
import { Brand } from '@/constants/theme';

export default function VipPortalScreen() {
  return (
    <ParticipantPortal
      kind="vip"
      title="VIP Guest Portal"
      accent={Brand.primary}
      icon="star-circle-outline"
    />
  );
}
