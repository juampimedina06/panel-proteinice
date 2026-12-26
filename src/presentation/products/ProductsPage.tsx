import { useStaff } from '../auth/useStaff.ts';
import { PageHeader } from '../shared/PageHeader.tsx';
import { ProductsBones } from '../shared/screenSkeletons.tsx';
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
      <PageHeader title="Productos"
        help={`La tienda tarda alrededor de medio minuto en mostrar los cambios.${canEdit ? '' : ' Solo los dueños pueden editar: acá los podés consultar.'}`} />
      <QueryGate query={products} label="Cargando productos…" skeleton={<ProductsBones />}>
        {({ flavors, sizes, combos }) => (
          <>
            <Section title="Sabores">
              <div className="cards items-start">
                {flavors.map((flavor) => <FlavorCard key={flavor.id} flavor={flavor} canEdit={canEdit} />)}
              </div>
            </Section>
            <Section title="Precios por tamaño">
              <div className="cards">
                {sizes.map((size) => <SizeCard key={size.id} size={size} canEdit={canEdit} />)}
              </div>
            </Section>
            <Section title="Combos">
              <div className="cards items-start">
                {combos.map((combo) => <ComboCard key={combo.id} combo={combo} canEdit={canEdit} />)}
              </div>
            </Section>
          </>
        )}
      </QueryGate>
    </>
  );
}
