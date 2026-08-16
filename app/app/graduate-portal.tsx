import { ParticipantPortal } from '@/components/participant-portal';
import { Brand } from '@/constants/theme';

export default function GraduatePortalScreen() {
  return (
    <ParticipantPortal
      kind="graduate"
      title="Graduate Portal"
      accent={Brand.primary}
      icon="school-outline"
      canRequestMore
    />
  );
}
