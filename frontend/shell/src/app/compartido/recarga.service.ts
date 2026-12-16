import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Recarga la página completa; se aísla en un servicio para poder sustituirlo en las pruebas. */
@Injectable({ providedIn: 'root' })
export class RecargaService {
  private readonly documento = inject(DOCUMENT);

  recargar(): void {
    this.documento.location.reload();
  }
}
