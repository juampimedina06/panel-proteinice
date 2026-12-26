import { useState, type FormEvent } from 'react';
import { CANDIDATE_NAME_LIMITS, candidateNameError, type Candidate } from '../../core/settings/settings.ts';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '../shared/Button.tsx';
import { Field } from '../shared/Field.tsx';
import { CandidateBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Section } from '../shared/Section.tsx';
import { StaleNotice } from '../shared/StaleNotice.tsx';
import { useEdit } from '../shared/useEdit.ts';
import { useCandidateMutation, useCandidates } from './useSettings.ts';

function CandidateCard({ candidate, canEdit }: { candidate: Candidate; canEdit: boolean }) {
  const form = useEdit({ name: candidate.name });
  const [error, setError] = useState<string>();
  const save = useCandidateMutation();
  const toggle = useCandidateMutation();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = candidateNameError(form.values.name);
    setError(found);
    if (found) return;
    save.mutate({ id: candidate.id, expected: { name: form.base.name }, changes: { name: form.values.name.trim() } }, { onSuccess: form.reset });
  };

  return (
    <article className="panel flex min-w-0 flex-col gap-3">
      <h3 className="text-lg font-bold break-words">{candidate.name}</h3>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span data-tone={candidate.active ? 'ok' : 'warn'} className="chip">
          {candidate.active ? <Eye aria-hidden className="size-4" /> : <EyeOff aria-hidden className="size-4" />}
          {candidate.active ? 'Se puede votar' : 'Oculto'}
        </span>
        {canEdit && (
          <Button pending={toggle.isPending} aria-label={`${candidate.active ? 'Ocultar' : 'Mostrar'} ${candidate.name}`}
            onClick={() => toggle.mutate({ id: candidate.id, expected: { active: candidate.active }, changes: { active: !candidate.active } })}>
            {candidate.active ? 'Ocultar' : 'Mostrar'}
          </Button>
        )}
      </div>
      {canEdit && (
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Nombre" error={error}>
            {(aria) => (
              <input {...aria} className="input" maxLength={CANDIDATE_NAME_LIMITS.max} value={form.values.name} disabled={save.isPending}
                onChange={(event) => form.set('name', event.target.value)} />
            )}
          </Field>
          {form.stale.length > 0 && <StaleNotice onReload={form.reset} />}
          {form.changed.length > 0 && <Button type="submit" variant="primary" pending={save.isPending}>Guardar nombre</Button>}
        </form>
      )}
    </article>
  );
}

export function VoteSection({ canEdit }: { canEdit: boolean }) {
  const candidates = useCandidates();
  return (
    <Section title="Votación del próximo sabor">
      <p className="mb-2 text-sm text-muted">La web muestra los candidatos que se pueden votar. Los votos se ven en Resumen.</p>
      <QueryGate query={candidates} label="Cargando candidatos…" skeleton={<CandidateBones />}>
        {(rows) => (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {rows.map((candidate) => <CandidateCard key={candidate.id} candidate={candidate} canEdit={canEdit} />)}
          </div>
        )}
      </QueryGate>
    </Section>
  );
}
