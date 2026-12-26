import { Button } from './Button.tsx';

/** Shown when another device changed something that is being edited here. */
export function StaleNotice({ onReload }: { onReload: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-amber p-3">
      <p className="text-amber">Alguien lo cambió desde otro dispositivo mientras lo editabas.</p>
      <Button onClick={onReload}>Descartar lo mío y ver lo actual</Button>
    </div>
  );
}
