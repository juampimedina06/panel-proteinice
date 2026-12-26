import { useStaff } from '../auth/useStaff.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { SettingsStoreBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { DeviceSection } from './DeviceSection.tsx';
import { StaffSection } from './StaffSection.tsx';
import { StoreSection } from './StoreSection.tsx';
import { useSettings } from './useSettings.ts';
import { VoteSection } from './VoteSection.tsx';

export default function SettingsPage() {
  const settings = useSettings();
  const canEdit = useStaff().data?.role === 'owner';
  return (
    <>
      <PageHeader title="Configuración"
        help={canEdit ? 'La tienda web, este dispositivo, la votación y el equipo.' : 'Solo los dueños pueden cambiar la tienda: acá la podés consultar.'} />
      <QueryGate query={settings} label="Cargando configuración…" skeleton={<SettingsStoreBones />}>
        {(data) => <StoreSection settings={data} canEdit={canEdit} />}
      </QueryGate>
      <DeviceSection />
      <VoteSection canEdit={canEdit} />
      {canEdit && <StaffSection />}
    </>
  );
}
