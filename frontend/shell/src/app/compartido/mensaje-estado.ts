import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type TonoMensaje = 'neutro' | 'advertencia' | 'critico';

/** Mensaje de estado con franja lateral, fondo tintado y glifo (docs/13-guia-visual.md §4.4). */
@Component({
  selector: 'app-mensaje-estado',
  templateUrl: './mensaje-estado.html',
  styleUrl: './mensaje-estado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tono]': 'tono()' },
})
export class MensajeEstado {
  readonly tono = input<TonoMensaje>('neutro');
  readonly titulo = input.required<string>();
  readonly detalle = input<string>();
  /** Texto del botón de acción; sin valor, no se muestra botón. */
  readonly textoAccion = input<string>();
  readonly accion = output<void>();
}
