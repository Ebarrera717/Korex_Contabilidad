// Los asientos guardan fecha contable sin zona horaria. Conservar el día del calendario.
export function boundary(value: string, end = false) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(day ? value + (end ? 'T23:59:59.999Z' : 'T00:00:00.000Z') : value);
  if (!Number.isFinite(date.valueOf()) || (day && !date.toISOString().startsWith(value))) return null;
  return date.toISOString();
}

export function validId(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}
