import type { UseMutationResult } from '@tanstack/react-query';
import { MutationError } from '../orderDetail/MutationError.tsx';
import { Button } from '../shared/Button.tsx';
import { Dialog } from '../shared/Dialog.tsx';

interface Props {
  title: string;
  detail: string;
  id: string;
  mutation: UseMutationResult<unknown, Error, string>;
  onClose: () => void;
}

export function DeleteDialog({ title, detail, id, mutation, onClose }: Props) {
  return (
    <Dialog variant="modal" title={title} onClose={onClose}>
      <p className="mb-4 text-muted">{detail}</p>
      <MutationError error={mutation.error} />
      <div className="mt-3 flex flex-wrap justify-end gap-3">
        <Button autoFocus onClick={onClose}>No, volver</Button>
        <Button variant="danger" pending={mutation.isPending} pendingText="Borrando…"
          onClick={() => mutation.mutate(id, { onSuccess: onClose })}>
          Sí, borrar
        </Button>
      </div>
    </Dialog>
  );
}
