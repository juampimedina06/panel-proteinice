import { useStaff } from '../auth/useStaff.ts';
import { QueryGate } from '../shared/QueryGate.tsx';
import { Section } from '../shared/Section.tsx';
import { ComboCard } from './ComboCard.tsx';
import { FlavorCard } from './FlavorCard.tsx';
import { SizeCard } from './SizeCard.tsx';
import { useProducts } from './useProducts.ts';

export default function ProductsPage() {
  const products = useProducts();
  const canEdit = useStaff().data?.role === 'owner';
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Productos</h1>
      <p className="mb-4 text-muted">
        La tienda tarda alrededor de medio minuto en mostrar los cambios.
        {!canEdit && ' Solo los dueños pueden editar: acá los podés consultar.'}
      </p>
      <QueryGate query={products} label="Cargando productos…">
        {({ flavors, sizes, combos }) => (
          <>
            <Section title="Sabores">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {flavors.map((flavor) => <FlavorCard key={flavor.id} flavor={flavor} canEdit={canEdit} />)}
              </div>
            </Section>
            <Section title="Precios por tamaño">
              <div className="grid gap-3 md:grid-cols-2">
                {sizes.map((size) => <SizeCard key={size.id} size={size} canEdit={canEdit} />)}
              </div>
            </Section>
            <Section title="Combos">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {combos.map((combo) => <ComboCard key={combo.id} combo={combo} canEdit={canEdit} />)}
              </div>
            </Section>
          </>
        )}
      </QueryGate>
    </>
  );
}
