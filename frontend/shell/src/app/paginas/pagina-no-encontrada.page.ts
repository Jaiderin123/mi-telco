import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MensajeEstado } from '../compartido/mensaje-estado';
import { TEXTOS } from '../textos';

@Component({
  selector: 'app-pagina-no-encontrada-page',
  imports: [MensajeEstado],
  template: `<app-mensaje-estado
    tono="critico"
    [titulo]="textos.titulo"
    [detalle]="textos.detalle"
  />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaNoEncontradaPage {
  protected readonly textos = TEXTOS.noEncontrada;
}
