import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toAppError } from '../../core/errors/appError.ts';
import { fetchProducts, updateProduct, type ProductChange, type Products } from '../../core/products/products.actions.ts';
import { getClient } from '../../core/supabase/client.ts';
import { useToast } from '../shared/Toasts.tsx';

/** Under `catalog`, so an edit also refreshes what the manual order offers. */
const PRODUCTS_KEY = ['catalog', 'products'];

export function useProducts() {
  return useQuery({ queryKey: PRODUCTS_KEY, queryFn: () => fetchProducts(getClient()), refetchInterval: 60_000 });
}

export function useProductMutation() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (change: ProductChange) => updateProduct(getClient(), change),
    onSuccess: async (row, change) => {
      await queryClient.cancelQueries({ queryKey: PRODUCTS_KEY });
      queryClient.setQueryData<Products>(PRODUCTS_KEY, (data) =>
        data && { ...data, [change.table]: data[change.table].map((item) => (item.id === row.id ? row : item)) });
      toast({ message: 'Cambios guardados. La tienda los muestra en medio minuto.', tone: 'success' });
    },
    onError: (error) => toast({ message: toAppError(error).message, tone: 'error' }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['catalog'] }),
  });
}
