import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MensajeEstado } from '../compartido/mensaje-estado';
import { TEXTOS } from '../textos';

@Component({
  selector: 'app-proximamente-page',
  imports: [MensajeEstado],
  template: `<app-mensaje-estado [titulo]="textos.titulo" [detalle]="textos.detalle" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProximamentePage {
  protected readonly textos = TEXTOS.proximamente;
}
