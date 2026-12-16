import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ITEMS_NAVEGACION, RUTAS } from '../config/navegacion';
import { TEXTOS } from '../textos';
import { SelectorCliente } from './selector-cliente';

/** Cabecera del portal: marca, navegación y selector de cliente (docs/13-guia-visual.md §3). */
@Component({
  selector: 'app-cabecera',
  imports: [RouterLink, RouterLinkActive, SelectorCliente],
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cabecera {
  protected readonly textos = TEXTOS;
  protected readonly rutaInicio = `/${RUTAS.consumo}`;
  protected readonly items = ITEMS_NAVEGACION;
}
