import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TipoMensaje = 'advertencia' | 'error';

/**
 * Mensaje de estado con franja lateral y glifo (guía visual 13 §4.4). Sirve para el aviso degradado
 * (`advertencia`, rol `status`) y para los errores (`error`, rol `alert`). El contenido proyectado
 * (p. ej. el botón "Reintentar") se muestra debajo del texto.
 */
@Component({
  selector: 'app-mensaje-estado',
  templateUrl: './mensaje-estado.html',
  styleUrl: './mensaje-estado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MensajeEstado {
  readonly tipo = input<TipoMensaje>('error');
  readonly mensaje = input.required<string>();
  /** Cuando el mensaje es el contenido principal de la página, se marca como `h1`. */
  readonly comoTitulo = input(false);
}
