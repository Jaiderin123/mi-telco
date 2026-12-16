import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TEXTOS } from '../../textos';
import { formatearDecimal, formatearNumeroLinea } from '../consumo.formato';
import { LineaConsumo } from '../consumo.model';
import { nivelDeConsumo } from '../consumo.reglas';
import { Medidor } from '../medidor/medidor';

/** Fila de una línea dentro del panel de consumo (guía visual 13 §4). Presentacional: solo recibe la línea. */
@Component({
  selector: 'app-fila-linea',
  imports: [Medidor],
  templateUrl: './fila-linea.html',
  styleUrl: './fila-linea.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilaLinea {
  readonly linea = input.required<LineaConsumo>();

  protected readonly textos = TEXTOS.consumo;
  protected readonly numero = computed(() => formatearNumeroLinea(this.linea().numero));
  protected readonly tipo = computed(() => TEXTOS.consumo.tipoLinea[this.linea().tipo]);
  protected readonly nivel = computed(() => nivelDeConsumo(this.linea().porcentajeDatosUsados));
  protected readonly tieneDatos = computed(() => this.linea().datosTotalesGB > 0);
  protected readonly porcentaje = computed(() =>
    TEXTOS.consumo.porcentaje(formatearDecimal(this.linea().porcentajeDatosUsados)),
  );
  protected readonly datosUsados = computed(() =>
    TEXTOS.consumo.datosUsados(
      formatearDecimal(this.linea().datosUsadosGB),
      formatearDecimal(this.linea().datosTotalesGB),
    ),
  );
  protected readonly minutos = computed(() => TEXTOS.consumo.minutos(this.linea().minutosUsados));
}
