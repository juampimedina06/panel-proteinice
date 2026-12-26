import { Button } from '../shared/Button.tsx';

interface Props {
  name: string;
  available: boolean;
  canEdit: boolean;
  pending: boolean;
  onToggle: () => void;
}

export function AvailabilitySwitch({ name, available, canEdit, pending, onToggle }: Props) {
  const state = <span className={`font-bold ${available ? 'text-ok' : 'text-amber'}`}>{available ? 'Disponible' : 'No disponible'}</span>;
  if (!canEdit) return state;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {state}
      <Button pending={pending} onClick={onToggle} aria-label={`${available ? 'Pausar' : 'Ofrecer'} ${name}`}>
        {available ? 'Pausar' : 'Ofrecer'}
      </Button>
    </div>
  );
}
