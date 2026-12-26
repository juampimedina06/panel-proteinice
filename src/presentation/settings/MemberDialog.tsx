import { useState, type FormEvent } from 'react';
import type { Staff } from '../../core/auth/staff.ts';
import { checkMemberChange, ROLE_LABEL } from '../../core/staff/members.ts';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';
import { Field } from '../shared/Field.tsx';
import { useMemberUpdate } from './useMembers.ts';

interface Props {
  member: Staff;
  list: Staff[];
  myId: string;
  onClose: () => void;
}

export function MemberDialog({ member, list, myId, onClose }: Props) {
  const [name, setName] = useState(member.full_name);
  const [role, setRole] = useState(member.role);
  const [active, setActive] = useState(member.active);
  const [confirming, setConfirming] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const update = useMemberUpdate();
  const check = checkMemberChange(list, member, { role, active }, myId);
  // Renaming alone needs no warning.
  const warning = role !== member.role || active !== member.active ? check.confirm : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const length = name.trim().length;
    if (length < 2 || length > 80) return setNameError('El nombre tiene que tener entre 2 y 80 caracteres.');
    setNameError(undefined);
    if (warning && !confirming) return setConfirming(true);
    update.mutate({ userId: member.user_id, role, active, fullName: name.trim() }, { onSuccess: onClose });
  };
  const edit = () => {
    setConfirming(false);
    update.reset();
  };

  return (
    <Dialog variant="modal" title={`Editar a ${member.full_name}`} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3 break-words">
        <Field label="Nombre" error={nameError}>
          {(aria) => <input {...aria} className="input" maxLength={80} value={name} onChange={(event) => { setName(event.target.value); edit(); }} />}
        </Field>
        <Field label="Rol">
          {(aria) => (
            <select {...aria} className="input" value={role} onChange={(event) => { setRole(event.target.value as Staff['role']); edit(); }}>
              <option value="seller">{ROLE_LABEL.seller}</option>
              <option value="owner">{ROLE_LABEL.owner}</option>
            </select>
          )}
        </Field>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input type="checkbox" className="size-6" checked={active} onChange={(event) => { setActive(event.target.checked); edit(); }} />
          Puede usar el panel
        </label>
        {check.blocked && <p role="alert" className="font-bold text-amber">{check.blocked}</p>}
        {confirming && warning && <p role="alert" className="font-bold text-amber">{warning}</p>}
        <MutationError error={update.error} />
        <div className="flex flex-wrap justify-end gap-3">
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" pending={update.isPending} disabled={Boolean(check.blocked)}>
            {confirming && warning ? 'Sí, confirmar' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
