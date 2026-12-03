/** PostgreSQL returns numeric as text: the PIP numbers are read as numbers. */
export const NUMBER_OR_NULL = {
  to: (value: number | null) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
