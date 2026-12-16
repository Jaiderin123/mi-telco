import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { CLIENTES_DEMO } from '../config/clientes-demo';
import { CLIENTE_POR_DEFECTO, PARAM_CLIENTE } from '../config/navegacion';
import { TEXTOS } from '../textos';

/** Selector del cliente de demostración: la URL (`?cliente=`) es la fuente de verdad. */
@Component({
  selector: 'app-selector-cliente',
  templateUrl: './selector-cliente.html',
  styleUrl: './selector-cliente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorCliente {
  private readonly router = inject(Router);

  protected readonly textos = TEXTOS.selector;
  protected readonly clientes = CLIENTES_DEMO;
  protected readonly clienteActual = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((params) => params.get(PARAM_CLIENTE) ?? CLIENTE_POR_DEFECTO),
    ),
    { initialValue: CLIENTE_POR_DEFECTO },
  );

  protected seleccionar(clienteId: string): void {
    void this.router.navigate([], {
      queryParams: { [PARAM_CLIENTE]: clienteId },
      queryParamsHandling: 'merge',
    });
  }
}
