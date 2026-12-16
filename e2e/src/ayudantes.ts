import { expect, type APIResponse } from '@playwright/test';
import { UUID_REGEX } from './datos';

/** Detalle de un ProblemDetail esperado (spec §5). */
export interface ProblemaEsperado {
  status: number;
  tipo: string;
  titulo: string;
  detalle?: string;
  instance?: string;
}

/**
 * Valida una respuesta ProblemDetail (RFC 9457): estado HTTP, `content-type` y los campos
 * `type`, `title`, `status`, `detail` e `instance`. Además garantiza que el cuerpo no
 * contenga un stacktrace (guía §1 de casos API).
 */
export async function esperarProblema(respuesta: APIResponse, esperado: ProblemaEsperado): Promise<void> {
  expect(respuesta.status()).toBe(esperado.status);
  expect(respuesta.headers()['content-type'] ?? '').toContain('application/problem+json');

  const cuerpo = (await respuesta.json()) as Record<string, unknown>;
  expect(cuerpo.type).toBe(esperado.tipo);
  expect(cuerpo.title).toBe(esperado.titulo);
  expect(cuerpo.status).toBe(esperado.status);
  if (esperado.detalle !== undefined) expect(cuerpo.detail).toBe(esperado.detalle);
  if (esperado.instance !== undefined) expect(cuerpo.instance).toBe(esperado.instance);

  // Nunca debe filtrarse un stacktrace en el cuerpo del error.
  const texto = JSON.stringify(cuerpo);
  expect(texto).not.toMatch(/trace|exception|at com\./i);
}

/** Valida que una cabecera de correlación tenga formato UUID. */
export function esUuid(valor: string): boolean {
  return UUID_REGEX.test(valor);
}
