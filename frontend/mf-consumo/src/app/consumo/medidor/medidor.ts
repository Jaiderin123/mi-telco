import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TEXTOS } from '../../textos';
import { CONSUMO_CONFIG } from '../consumo.config';
import { formatearDecimal } from '../consumo.formato';
import { nivelDeConsumo, segmentosLlenos } from '../consumo.reglas';

/** Medidor segmentado de 20 barras (guía visual 13 §4.2). En modo `cargando` es un esqueleto vacío y decorativo. */
@Component({
  selector: 'app-medidor',
  templateUrl: './medidor.html',
  styleUrl: './medidor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Medidor {
  readonly porcentaje = input<number>(0);
  readonly cargando = input(false);

  protected readonly indices = Array.from({ length: CONSUMO_CONFIG.segmentos }, (_, i) => i);
  protected readonly nivel = computed(() => nivelDeConsumo(this.porcentaje()));
  protected readonly llenos = computed(() =>
    this.cargando() ? 0 : segmentosLlenos(this.porcentaje(), CONSUMO_CONFIG.segmentos),
  );
  protected readonly valorAccesible = computed(() => Math.min(100, Math.max(0, this.porcentaje())));
  protected readonly textoAccesible = computed(() =>
    TEXTOS.consumo.medidorAccesible(formatearDecimal(this.porcentaje())),
  );
}
