import { useState } from 'react';
import { Button } from '../shared/Button.tsx';

interface Props {
  name: string;
  pots: number;
  /** Resolves to true when the current value was read again. */
  onCheck: () => Promise<boolean>;
  onRelease: () => void;
}

/** Blocks further changes to a pot until its value is read again after a lost answer. */
export function UnknownOutcome({ name, pots, onCheck, onRelease }: Props) {
  const [checked, setChecked] = useState(false);
  const [checking, setChecking] = useState(false);
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-amber p-3">
      <p className="font-bold text-amber">No sabemos si el último cambio de {name} se guardó.</p>
      {checked ? (
        <>
          <p>Valor actual: <strong>{pots} potes</strong>. Mirá también el historial de abajo: si tu cambio ya figura, no lo repitas.</p>
          <Button onClick={onRelease}>Ya lo revisé, habilitar</Button>
        </>
      ) : (
        <Button pending={checking} onClick={async () => {
          setChecking(true);
          setChecked(await onCheck());
          setChecking(false);
        }}>Ver valor actual</Button>
      )}
    </div>
  );
}
