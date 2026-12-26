import { DESCRIPTION_MAX, NAME_LIMITS } from '../../core/products/products.ts';
import { Field } from '../shared/Field.tsx';

interface Props {
  values: { name: string; description: string };
  errors: { name?: string; description?: string };
  readOnly: boolean;
  onChange: (key: 'name' | 'description', value: string) => void;
}

export function TextFields({ values, errors, readOnly, onChange }: Props) {
  return (
    <>
      <Field label="Nombre" error={errors.name}>
        {(aria) => (
          <input {...aria} className="input" readOnly={readOnly} maxLength={NAME_LIMITS.max} value={values.name}
            onChange={(event) => onChange('name', event.target.value)} />
        )}
      </Field>
      <Field label="Descripción" error={errors.description}>
        {(aria) => (
          <textarea {...aria} rows={2} className="input" readOnly={readOnly} maxLength={DESCRIPTION_MAX} value={values.description}
            onChange={(event) => onChange('description', event.target.value)} />
        )}
      </Field>
    </>
  );
}
