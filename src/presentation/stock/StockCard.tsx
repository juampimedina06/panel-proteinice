import { useState, type FormEvent } from 'react';
import { Lock, LockOpen, TriangleAlert } from 'lucide-react';
import { isLowStock, parseDelta, potKey, type Stock } from '../../core/stock/stock.ts';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { potImage } from '../shared/productArt.ts';
import { PotImage } from '../shared/PotImage.tsx';
import { CorrectionDialog } from './CorrectionDialog.tsx';
import { TrackingDialog } from './TrackingDialog.tsx';
import { UnknownOutcome } from './UnknownOutcome.tsx';
import type { useAdjustStock } from './useAdjustStock.ts';

interface Props {
  stock: Stock;
  name: string;
  stocks: ReturnType<typeof useAdjustStock>;
  onCheck: () => Promise<boolean>;
}

export function StockCard({ stock, name, stocks, onCheck }: Props) {
  const [batch, setBatch] = useState('');
  const [invalid, setInvalid] = useState<string>();
  const [dialog, setDialog] = useState<'correct' | 'tracking' | null>(null);
  const key = potKey(stock.flavor_id, stock.size_id);
  const busy = stocks.state[key];
  const ids = { flavorId: stock.flavor_id, sizeId: stock.size_id };
  const low = isLowStock(stock);

  const addBatch = async (event: FormEvent) => {
    event.preventDefault();
    const delta = parseDelta(batch);
    if (delta === null || delta < 0) return setInvalid('Poné cuántos potes produjiste.');
    setInvalid(undefined);
    if (await stocks.adjust({ ...ids, delta, note: 'Producción' }, `Sumaste ${delta} a ${name}.`)) setBatch('');
  };

  return (
    <article className={`panel flex flex-col gap-3 ${low ? 'border-amber! border-2' : ''}`}>
      <div className="flex items-center gap-3">
        <PotImage src={potImage(stock.flavor_id, stock.size_id)} size={64} />
        <h3 className="min-w-0 flex-1 text-lg leading-snug font-bold">{name}</h3>
      </div>
      <p className="sunken flex flex-wrap items-center justify-center gap-x-3 px-3 py-2">
        <span className={`font-display text-7xl leading-none font-bold ${low ? 'text-amber' : ''}`}>{stock.pots}</span>{' '}
        <span className="text-lg font-bold text-muted">potes</span>
        <span className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
          {low && (
            <span data-tone="warn" className="chip bg-amber! text-navy!">
              <TriangleAlert aria-hidden className="size-4" />
              Stock bajo
            </span>
          )}
          <span className="flex items-center gap-1.5 text-sm text-muted">
            {stock.tracked ? <Lock aria-hidden className="size-4" /> : <LockOpen aria-hidden className="size-4" />}
            {stock.tracked ? 'Con control: los pedidos descuentan.' : 'Sin control: los pedidos no descuentan.'}
          </span>
        </span>
      </p>
      {busy === 'unknown' ? (
        <UnknownOutcome name={name} pots={stock.pots} onCheck={onCheck} onRelease={() => stocks.release(key)} />
      ) : (
        <>
          <form noValidate onSubmit={addBatch} className="flex items-start gap-2">
            <div className="flex-1">
              <Field label={<>Producción<span className="sr-only"> de {name}</span></>} error={invalid}>
                {(aria) => <input {...aria} inputMode="numeric" className="input" value={batch} onChange={(event) => setBatch(event.target.value)} />}
              </Field>
            </div>
            <Button type="submit" variant={low ? 'primary' : 'secondary'} className="mt-6" pending={busy === 'sending'}>Sumar</Button>
          </form>
          <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-3">
            <Button disabled={Boolean(busy)} onClick={() => setDialog('correct')} aria-label={`Corregir ${name}`}>Corregir</Button>
            <Button variant="ghost" disabled={Boolean(busy)} onClick={() => setDialog('tracking')}
              aria-label={`${stock.tracked ? 'Desactivar' : 'Activar'} control de ${name}`}>
              {stock.tracked ? 'Desactivar control' : 'Activar control'}
            </Button>
          </div>
        </>
      )}
      {dialog === 'correct' && (
        <CorrectionDialog name={name} pots={stock.pots} pending={busy === 'sending'} onClose={() => setDialog(null)}
          onSubmit={(delta, note) => void stocks.adjust({ ...ids, delta, note }, `Corregiste ${name}.`).then(() => setDialog(null))} />
      )}
      {dialog === 'tracking' && (
        <TrackingDialog name={name} pots={stock.pots} tracked={stock.tracked} pending={busy === 'sending'} onClose={() => setDialog(null)}
          onConfirm={() => void stocks
            .adjust({ ...ids, delta: 0, tracked: !stock.tracked }, `Control de ${name} ${stock.tracked ? 'desactivado' : 'activado'}.`)
            .then(() => setDialog(null))} />
      )}
    </article>
  );
}
