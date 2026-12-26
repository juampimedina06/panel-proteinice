import { useState } from 'react';
import { ROLE_LABEL } from '../../core/staff/members.ts';
import { useUserId } from '../auth/AuthProvider.tsx';
import { Button } from '../shared/Button.tsx';
import { RowListBones } from '../shared/screenSkeletons.tsx';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Section } from '../shared/Section.tsx';
import { AddMemberForm } from './AddMemberForm.tsx';
import { MemberDialog } from './MemberDialog.tsx';
import { useMembers } from './useMembers.ts';

/** Owners only; the database rejects anyone else regardless of what is shown. */
export function StaffSection() {
  const members = useMembers();
  const myId = useUserId()!;
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <Section title="Vendedores">
      <p className="mb-2 text-sm text-muted">
        Conviene una cuenta por persona: se ve quién hizo cada cambio y se le puede sacar el acceso a una sin cambiar la contraseña de todos.
      </p>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <QueryGate query={members} label="Cargando vendedores…" skeleton={<RowListBones count={3} />}>
          {(list) => {
            const member = list.find((row) => row.user_id === editing);
            return (
              <>
                <ul className="panel flex flex-col divide-y divide-line">
                  {list.map((row) => (
                    <li key={row.user_id} className="flex items-center justify-between gap-3 py-3">
                      <span aria-hidden className="font-display grid size-11 shrink-0 place-items-center rounded-full bg-raised text-lg font-bold text-ice">
                        {row.full_name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold break-words">{row.full_name}{row.user_id === myId && ' (vos)'}</p>
                        <p className={`text-sm ${row.active ? 'text-muted' : 'text-amber'}`}>
                          {ROLE_LABEL[row.role]} · {row.active ? 'Activo' : 'Desactivado'}
                        </p>
                      </div>
                      <Button className="shrink-0" onClick={() => setEditing(row.user_id)} aria-label={`Editar a ${row.full_name}`}>Editar</Button>
                    </li>
                  ))}
                </ul>
                {member && <MemberDialog member={member} list={list} myId={myId} onClose={() => setEditing(null)} />}
              </>
            );
          }}
        </QueryGate>
        <AddMemberForm />
      </div>
    </Section>
  );
}
