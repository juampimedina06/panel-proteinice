import { useState, type FormEvent } from 'react';
import { parseDelta } from '../../core/stock/stock.ts';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';

interface Props {
  name: string;
  pots: number;
  pending: boolean;
  onClose: () => void;
  onSubmit: (delta: number, note: string) => void;
}

export function CorrectionDialog({ name, pots, pending, onClose, onSubmit }: Props) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ delta?: string; note?: string }>({});
  const delta = parseDelta(text);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = {
      ...((delta === null || pots + delta < 0) && { delta: 'Poné cuántos potes sumar o restar, sin quedar bajo cero. Ejemplo: -2' }),
      ...(!note.trim() && { note: 'Contá por qué corregís.' }),
    };
    setErrors(found);
    if (delta !== null && Object.keys(found).length === 0) onSubmit(delta, note);
  };

  return (
    <Dialog variant="modal" title={`Corregir ${name}`} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Sumar (+) o restar (-) potes" error={errors.delta}
          hint={delta === null ? `Hay ${pots}.` : `Hay ${pots}, quedarían ${pots + delta}.`}>
          {(aria) => <input {...aria} autoFocus className="input" value={text} onChange={(event) => setText(event.target.value)} />}
        </Field>
        <Field label="Motivo" error={errors.note}>
          {(aria) => <input {...aria} className="input" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />}
        </Field>
        <div className="flex flex-wrap justify-end gap-3">
          <Button onClick={onClose}>Volver</Button>
          <Button type="submit" variant="primary" pending={pending}>Guardar corrección</Button>
        </div>
      </form>
    </Dialog>
  );
}
