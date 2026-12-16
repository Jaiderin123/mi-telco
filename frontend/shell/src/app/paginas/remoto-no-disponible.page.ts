import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MensajeEstado } from '../compartido/mensaje-estado';
import { RecargaService } from '../compartido/recarga.service';
import { TEXTOS } from '../textos';

/** Fallback local cuando el remote no se puede cargar: el shell nunca queda en blanco. */
@Component({
  selector: 'app-remoto-no-disponible-page',
  imports: [MensajeEstado],
  template: `
    <app-mensaje-estado
      tono="critico"
      [titulo]="textos.titulo"
      [detalle]="textos.detalle"
      [textoAccion]="textos.reintentar"
      (accion)="recarga.recargar()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemotoNoDisponiblePage {
  protected readonly textos = TEXTOS.remotoNoDisponible;
  protected readonly recarga = inject(RecargaService);
}
