import { ParticipantPortal } from '@/components/participant-portal';

export default function GraduatePortalScreen() {
  return (
    <ParticipantPortal
      kind="graduate"
      title="Graduate Portal"
      accent="#1B3A8C"
      icon="school-outline"
      canRequestMore
    />
  );
}
