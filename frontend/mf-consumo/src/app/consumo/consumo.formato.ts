/** Número de línea de 9 dígitos con grupos de tres: `987654321` → `987 654 321`. Otros formatos se devuelven igual. */
export function formatearNumeroLinea(numero: string): string {
  return /^\d{9}$/.test(numero) ? numero.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3') : numero;
}

/** GB y porcentajes, siempre con un decimal y punto decimal (convención es-PE): `18.5`, `40.0`. */
export function formatearDecimal(valor: number): string {
  return valor.toFixed(1);
}
