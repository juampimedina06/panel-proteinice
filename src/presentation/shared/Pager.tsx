import { Button } from './Button.tsx';

interface Props {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}

export function Pager({ page, total, pageSize, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Páginas" className="mt-4 flex items-center justify-center gap-3">
      <Button disabled={page <= 1} onClick={() => onChange(Math.min(page - 1, pages))}>Anterior</Button>
      <span className="text-muted">Página {page} de {pages}</span>
      <Button disabled={page >= pages} onClick={() => onChange(page + 1)}>Siguiente</Button>
    </nav>
  );
}
