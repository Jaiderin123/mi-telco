import { expect, test as base } from '@playwright/test';

/**
 * Fixture automática "sin errores" (guía §8). Durante cada prueba de UI registra
 * excepciones no capturadas, errores de consola, respuestas ≥ 400 y peticiones fallidas;
 * al terminar, falla si hubo alguno no permitido.
 */

export interface OpcionesFixture {
  /**
   * Regex o cadena que permite un error esperado en la prueba. Para varios patrones
   * se combinan con `|` (p. ej. `/a|b/`). Se pasa con `test.use({ permitirErrores: ... })`.
   */
  permitirErrores?: string | RegExp;
}

type Fixture = OpcionesFixture & { sinErrores: void };

/** Dominios de la fuente tipográfica; se abortan para no depender de internet (hermetismo, §8). */
const FUENTE = /fonts\.(googleapis|gstatic)\.com/;

/** Nada por defecto: sin `permitirErrores` no se permite ningún error. */
const SIN_PERMISOS = /(?!)/;

export const test = base.extend<Fixture>({
  permitirErrores: [undefined, { option: true }],

  sinErrores: [
    async ({ page, permitirErrores }, use) => {
      const errores: string[] = [];

      // La página pide la fuente a Google Fonts; se aborta y se excluye de los errores.
      await page.route(FUENTE, (ruta) => ruta.abort());

      page.on('pageerror', (error) => errores.push(`pageerror: ${error.message}`));

      page.on('console', (mensaje) => {
        if (mensaje.type() !== 'error') return;
        const texto = mensaje.text();
        // La fuente abortada deja estos mensajes en consola; no son fallos de la aplicación.
        if (texto === 'Failed to load resource: net::ERR_FAILED') return;
        if (texto === 'Failed to load resource: net::ERR_ABORTED') return;
        errores.push(`consola: ${texto}`);
      });

      page.on('response', (respuesta) => {
        if (respuesta.status() >= 400 && !FUENTE.test(respuesta.url())) {
          errores.push(`respuesta ${respuesta.status()}: ${respuesta.url()}`);
        }
      });

      page.on('requestfailed', (peticion) => {
        // Las peticiones abortadas por navegación SPA o switchMap no son fallos reales.
        if (peticion.failure()?.errorText === 'net::ERR_ABORTED') return;
        if (!FUENTE.test(peticion.url())) {
          errores.push(`petición fallida: ${peticion.url()}`);
        }
      });

      await use();

      const permitido = permitirErrores ?? SIN_PERMISOS;
      const esPermitido = (error: string): boolean =>
        typeof permitido === 'string' ? error.includes(permitido) : permitido.test(error);

      const noPermitidos = errores.filter((error) => !esPermitido(error));

      expect(noPermitidos, `Errores no permitidos:\n${noPermitidos.join('\n')}`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
