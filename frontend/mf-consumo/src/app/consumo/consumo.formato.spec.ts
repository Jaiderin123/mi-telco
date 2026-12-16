import { formatearDecimal, formatearNumeroLinea } from './consumo.formato';

describe('formato', () => {
  it('agrupa el número de línea de 9 dígitos de a tres', () => {
    expect(formatearNumeroLinea('987654321')).toBe('987 654 321');
    expect(formatearNumeroLinea('912345678')).toBe('912 345 678');
  });

  it('devuelve igual un número con otro formato', () => {
    expect(formatearNumeroLinea('1234')).toBe('1234');
  });

  it('formatea GB y porcentajes siempre con un decimal', () => {
    expect(formatearDecimal(18.5)).toBe('18.5');
    expect(formatearDecimal(40)).toBe('40.0');
    expect(formatearDecimal(0)).toBe('0.0');
    expect(formatearDecimal(46.3)).toBe('46.3');
  });
});
