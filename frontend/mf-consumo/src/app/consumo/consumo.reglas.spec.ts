import { nivelDeConsumo, segmentosLlenos } from './consumo.reglas';

describe('reglas del medidor', () => {
  it('calcula el nivel con los umbrales 70 y 90', () => {
    expect(nivelDeConsumo(0)).toBe('normal');
    expect(nivelDeConsumo(46.3)).toBe('normal');
    expect(nivelDeConsumo(69.9)).toBe('normal');
    expect(nivelDeConsumo(70)).toBe('advertencia');
    expect(nivelDeConsumo(89.9)).toBe('advertencia');
    expect(nivelDeConsumo(90)).toBe('critico');
    expect(nivelDeConsumo(95)).toBe('critico');
  });

  it('calcula los segmentos llenos de 20', () => {
    expect(segmentosLlenos(46.3, 20)).toBe(9);
    expect(segmentosLlenos(70, 20)).toBe(14);
    expect(segmentosLlenos(95, 20)).toBe(19);
    expect(segmentosLlenos(0, 20)).toBe(0);
    expect(segmentosLlenos(100, 20)).toBe(20);
  });

  it('llena al menos un segmento si el porcentaje es mayor que 0 y respeta el tope', () => {
    expect(segmentosLlenos(0.4, 20)).toBe(1);
    expect(segmentosLlenos(130, 20)).toBe(20);
  });
});
