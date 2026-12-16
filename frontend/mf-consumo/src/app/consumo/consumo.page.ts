import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { TEXTOS } from '../textos';
import { CONSUMO_CONFIG } from './consumo.config';
import { ConsumoCliente } from './consumo.model';
import { ConsumoService } from './consumo.service';
import { FilaLinea } from './fila-linea/fila-linea';
import { Medidor } from './medidor/medidor';
import { MensajeEstado } from './mensaje-estado/mensaje-estado';

/** Estados de la pantalla (spec §6.2). "Degradado" y "sin líneas" son variantes de `ok`. */
type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'ok'; datos: ConsumoCliente }
  | { tipo: 'no-encontrado'; clienteId: string }
  | { tipo: 'error' };

const ESTADO_CARGANDO: Estado = { tipo: 'cargando' };
const HTTP_NO_ENCONTRADO = 404;

/** Página "Mi consumo": lee el cliente de la URL, consulta el BFF y delega el dibujo en componentes presentacionales. */
@Component({
  selector: 'app-consumo-page',
  imports: [FilaLinea, Medidor, MensajeEstado],
  templateUrl: './consumo.page.html',
  styleUrl: './consumo.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsumoPage {
  private readonly servicio = inject(ConsumoService);
  private readonly reintentos = signal(0);

  protected readonly textos = TEXTOS.consumo;

  private readonly clienteId = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map(
        (params) =>
          params.get(CONSUMO_CONFIG.parametroCliente)?.trim() || CONSUMO_CONFIG.clientePorDefecto,
      ),
    ),
    { initialValue: CONSUMO_CONFIG.clientePorDefecto },
  );

  /** `switchMap` cancela la consulta anterior: si las respuestas llegan desordenadas, gana la última selección. */
  protected readonly estado = toSignal(
    toObservable(computed(() => ({ id: this.clienteId(), intento: this.reintentos() }))).pipe(
      switchMap(({ id }) =>
        this.servicio.obtener(id).pipe(
          map((datos): Estado => ({ tipo: 'ok', datos })),
          catchError((error: HttpErrorResponse) =>
            of<Estado>(
              error.status === HTTP_NO_ENCONTRADO
                ? { tipo: 'no-encontrado', clienteId: id }
                : { tipo: 'error' },
            ),
          ),
          startWith(ESTADO_CARGANDO),
        ),
      ),
    ),
    { initialValue: ESTADO_CARGANDO },
  );

  /** Repite la consulta del cliente actual. */
  protected reintentar(): void {
    this.reintentos.update((n) => n + 1);
  }
}
