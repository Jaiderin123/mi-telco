import { expect, type Locator, type Page } from '@playwright/test';
import { TEXTO_UI } from '../datos';

/**
 * Page object de la pantalla "Mi consumo" (shell + remote). Los localizadores usan
 * roles, etiquetas y clases reales del DOM (guía §9).
 */
export class ConsumoPagina {
  constructor(private readonly page: Page) {}

  /** Navega a la pantalla de consumo; sin id se usa el cliente por defecto. */
  async ir(clienteId?: string): Promise<void> {
    await this.page.goto(clienteId === undefined ? '/consumo' : `/consumo?cliente=${clienteId}`);
  }

  saludo(): Locator {
    return this.page.locator('h1.saludo');
  }

  documento(): Locator {
    return this.page.locator('p.documento');
  }

  filas(): Locator {
    return this.page.locator(`ul[aria-label="${TEXTO_UI.listaLineas}"] li`);
  }

  medidor(indice: number): Locator {
    return this.filas().nth(indice).locator('.medidor[role="progressbar"]');
  }

  segmentosLlenos(indice: number): Locator {
    return this.medidor(indice).locator('.segmento.lleno');
  }

  selector(): Locator {
    return this.page.getByLabel(TEXTO_UI.selectorEtiqueta);
  }

  async seleccionarCliente(id: string): Promise<void> {
    await this.selector().selectOption(id);
  }

  aviso(): Locator {
    return this.page.getByRole('status');
  }

  alerta(): Locator {
    return this.page.getByRole('alert');
  }

  reintentar(): Locator {
    return this.page.getByRole('button', { name: TEXTO_UI.reintentar });
  }

  marca(): Locator {
    return this.page.getByRole('link', { name: TEXTO_UI.marca });
  }

  navegacion(): Locator {
    return this.page.getByRole('navigation', { name: TEXTO_UI.navegacion });
  }
}

/** Datos esperados de una fila de línea (helper `esperarFila`, guía §5). */
export interface EsperadoFila {
  numero: string;
  tipo: 'Postpago' | 'Prepago';
  plan: string;
  porcentaje?: string;
  nivel?: 'normal' | 'advertencia' | 'critico';
  segmentosLlenos?: number;
  datos?: string;
  minutos?: string;
}

/** Valida una fila de línea completa (guía §5: helper `esperarFila`). */
export async function esperarFila(fila: Locator, esperado: EsperadoFila): Promise<void> {
  await expect(fila.locator('.numero')).toHaveText(esperado.numero);
  await expect(fila.locator('.etiqueta')).toHaveText(esperado.tipo);
  await expect(fila.locator('.descripcion')).toContainText(esperado.plan);

  if (esperado.porcentaje !== undefined) {
    const porcentaje = fila.locator('.porcentaje');
    await expect(porcentaje).toHaveText(esperado.porcentaje);
    if (esperado.nivel !== undefined) {
      await expect(porcentaje).toHaveAttribute('data-nivel', esperado.nivel);
    }
  }

  if (esperado.segmentosLlenos !== undefined) {
    await expect(fila.locator('.segmento.lleno')).toHaveCount(esperado.segmentosLlenos);
  }

  if (esperado.datos !== undefined) {
    await expect(fila.locator('.detalle').first()).toHaveText(esperado.datos);
  }

  if (esperado.minutos !== undefined) {
    await expect(fila.locator('.detalle.minutos')).toHaveText(esperado.minutos);
  }
}
