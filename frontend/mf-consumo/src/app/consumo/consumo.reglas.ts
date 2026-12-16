import { CONSUMO_CONFIG } from './consumo.config';
import { NivelConsumo } from './consumo.model';

/** Nivel del medidor: `p < 70` normal, `70 <= p < 90` advertencia, `p >= 90` crítico. */
export function nivelDeConsumo(porcentaje: number): NivelConsumo {
  if (porcentaje >= CONSUMO_CONFIG.umbralCritico) {
    return 'critico';
  }
  if (porcentaje >= CONSUMO_CONFIG.umbralAdvertencia) {
    return 'advertencia';
  }
  return 'normal';
}

/** Segmentos llenos: `round(porcentaje / 5)`, con mínimo 1 si el porcentaje es mayor que 0 y tope en el total. */
export function segmentosLlenos(porcentaje: number, segmentos: number): number {
  if (!(porcentaje > 0)) {
    return 0;
  }
  const llenos = Math.round((porcentaje / 100) * segmentos);
  return Math.min(segmentos, Math.max(1, llenos));
}
