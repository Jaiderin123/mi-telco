import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConsumoCliente } from './consumo.model';
import { BFF_CONSUMO_URL } from './consumo.tokens';

/** Acceso al bff-consumo. */
@Injectable()
export class ConsumoService {
  private readonly http = inject(HttpClient);
  private readonly bffUrl = inject(BFF_CONSUMO_URL);

  obtener(clienteId: string): Observable<ConsumoCliente> {
    return this.http.get<ConsumoCliente>(
      `${this.bffUrl}/bff/consumo/${encodeURIComponent(clienteId)}`,
    );
  }
}
