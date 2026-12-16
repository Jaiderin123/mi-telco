import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Cabecera } from './cabecera/cabecera';
import { TEXTOS } from './textos';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Cabecera],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly textos = TEXTOS;
}
