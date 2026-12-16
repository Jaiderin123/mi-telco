import { expect, test } from '../../src/fixtures';
import { TEXTO_UI, TIPO_ERROR, TITULO_ERROR } from '../../src/datos';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

/**
 * Respuestas lentas y errores simulados desde el navegador (casos RES-NAV-*).
 * No requieren Docker: se intercepta el BFF con `page.route`.
 */
test.describe('Errores simulados desde el navegador (casos RES-NAV-*)', () => {
  // Errores esperados de las peticiones simuladas (respuestas 4xx/5xx y red).
  test.use({
    permitirErrores: /the server responded with a status of (400|404|500)|bff\/consumo\//,
  });

  test('RES-NAV-01 BFF devuelve 500 y luego se recupera', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    let fallo = true;
    await page.route('**/bff/consumo/**', async (ruta) => {
      if (fallo) {
        await ruta.fulfill({
          status: 500,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: TIPO_ERROR.errorInterno,
            title: TITULO_ERROR.errorInterno,
            status: 500,
            detail: 'Ocurrió un error inesperado.',
            instance: '/bff/consumo/1',
          }),
        });
      } else {
        await ruta.continue();
      }
    });
    await pagina.ir('1');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.error);
    await expect(pagina.reintentar()).toBeVisible();

    fallo = false;
    await pagina.reintentar().click();
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
  });

  test('RES-NAV-02 fallo de red y luego se recupera', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    let fallo = true;
    await page.route('**/bff/consumo/**', (ruta) => (fallo ? ruta.abort('failed') : ruta.continue()));
    await pagina.ir('1');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.error);
    await expect(pagina.reintentar()).toBeVisible();

    fallo = false;
    await pagina.reintentar().click();
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
  });

  test('RES-NAV-03 degradado simulado con mensaje nulo usa el texto estándar', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await page.route('**/bff/consumo/1', (ruta) =>
      ruta.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          cliente: { id: '1', nombre: 'Ana Quispe', documentoEnmascarado: '****9632' },
          consumoDisponible: false,
          mensaje: null,
          lineas: [],
        }),
      }),
    );
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.aviso()).toContainText(TEXTO_UI.noDisponible);
  });

  test('RES-NAV-04 cliente con una línea sin datos y degradado no rompe la vista', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await page.route('**/bff/consumo/1', (ruta) =>
      ruta.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          cliente: { id: '1', nombre: 'Ana Quispe', documentoEnmascarado: '****9632' },
          consumoDisponible: false,
          mensaje: TEXTO_UI.noDisponible,
          lineas: [
            {
              numero: '956781234',
              tipo: 'POSTPAGO',
              plan: 'Plan Solo Voz 19.90',
              datosUsadosGB: 0.0,
              datosTotalesGB: 0.0,
              porcentajeDatosUsados: 0.0,
              minutosUsados: 410,
            },
          ],
        }),
      }),
    );
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.aviso()).toContainText(TEXTO_UI.noDisponible);
    await expect(pagina.filas()).toHaveCount(1);
    await expect(pagina.filas().nth(0).locator('.sin-datos')).toHaveText(TEXTO_UI.sinDatosIncluidos);
  });

  test('RES-NAV-05 cambio rápido con errores: gana la última selección', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await page.route('**/bff/consumo/99', (ruta) =>
      ruta.fulfill({
        status: 404,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: TIPO_ERROR.clienteNoEncontrado,
          title: TITULO_ERROR.clienteNoEncontrado,
          status: 404,
          detail: 'No existe el cliente 99',
          instance: '/bff/consumo/99',
        }),
      }),
    );
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await pagina.seleccionarCliente('99');
    await expect(pagina.alerta()).toBeVisible();
    await pagina.seleccionarCliente('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await expect(pagina.alerta()).toHaveCount(0);
  });
});
