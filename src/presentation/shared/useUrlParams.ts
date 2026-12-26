import { useSearchParams } from 'react-router';

/** Filters and page live in the URL. Changing anything but the page goes back to page 1. */
export function useUrlParams() {
  const [params, setParams] = useSearchParams();
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'pagina') next.delete('pagina');
    setParams(next, { replace: name !== 'pagina' });
  };
  const page = Number(params.get('pagina'));
  return { params, change, page: Number.isInteger(page) && page > 1 && page <= 100_000 ? page : 1 };
}
