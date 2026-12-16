import { expect, test as base } from '@playwright/test';

/**
 * Fixture automática "sin errores" (guía §8). Durante cada prueba de UI registra
 * excepciones no capturadas, errores de consola, respuestas ≥ 400 y peticiones fallidas;
 * al terminar, falla si hubo alguno no permitido.
 */

export interface OpcionesFixture {
  /** Patrones (cadena o regex) que permiten un error esperado en la prueba. */
  permitirErrores?: Array<string | RegExp>;
}

type Fixture = OpcionesFixture & { sinErrores: void };

/** Dominios de la fuente tipográfica; se abortan para no depender de internet (hermetismo, §8). */
const FUENTE = /fonts\.(googleapis|gstatic)\.com/;

export const test = base.extend<Fixture>({
  permitirErrores: [[], { option: true }],

  sinErrores: [
    async ({ page, permitirErrores }, use) => {
      const errores: string[] = [];

      // La página pide la fuente a Google Fonts; se aborta y se excluye de los errores.
      await page.route(FUENTE, (ruta) => ruta.abort());

      page.on('pageerror', (error) => errores.push(`pageerror: ${error.message}`));

      page.on('console', (mensaje) => {
        if (mensaje.type() !== 'error') return;
        // La fuente abortada deja este mensaje en consola; no es un fallo de la aplicación.
        if (mensaje.text() === 'Failed to load resource: net::ERR_FAILED') return;
        errores.push(`consola: ${mensaje.text()}`);
      });

      page.on('response', (respuesta) => {
        if (respuesta.status() >= 400 && !FUENTE.test(respuesta.url())) {
          errores.push(`respuesta ${respuesta.status()}: ${respuesta.url()}`);
        }
      });

      page.on('requestfailed', (peticion) => {
        if (!FUENTE.test(peticion.url())) {
          errores.push(`petición fallida: ${peticion.url()}`);
        }
      });

      await use();

      const permitidos = permitirErrores ?? [];
      const noPermitidos = errores.filter(
        (error) =>
          !permitidos.some((patron) =>
            typeof patron === 'string' ? error.includes(patron) : patron.test(error),
          ),
      );

      expect(noPermitidos, `Errores no permitidos:\n${noPermitidos.join('\n')}`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
