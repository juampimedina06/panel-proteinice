import { useStaff } from '../auth/useStaff.ts';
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
      <h1 className="mb-2 text-2xl font-bold">Configuración</h1>
      {!canEdit && <p className="mb-4 text-muted">Solo los dueños pueden cambiar la tienda: acá la podés consultar.</p>}
      <QueryGate query={settings} label="Cargando configuración…">
        {(data) => <StoreSection settings={data} canEdit={canEdit} />}
      </QueryGate>
      <DeviceSection />
      <VoteSection canEdit={canEdit} />
      {canEdit && <StaffSection />}
    </>
  );
}
