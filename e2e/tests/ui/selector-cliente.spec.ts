import { expect, test } from '../../src/fixtures';
import { CLIENTES_DEMO, TEXTO_UI } from '../../src/datos';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe('Selector de cliente de demostración (casos UI-SEL-*)', () => {
  test('UI-SEL-01 opciones del selector', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir();
    const opciones = pagina.selector().locator('option');
    await expect(opciones).toHaveCount(5);
    for (let i = 0; i < CLIENTES_DEMO.length; i++) {
      await expect(opciones.nth(i)).toHaveText(`${CLIENTES_DEMO[i].id} · ${CLIENTES_DEMO[i].nombre}`);
    }
  });

  test('UI-SEL-02 cambia el parámetro de la URL sin recargar la página', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await page.evaluate(() => {
      (window as unknown as { __marca?: boolean }).__marca = true;
    });
    await pagina.seleccionarCliente('2');
    await expect(page).toHaveURL(/\/consumo\?cliente=2/);
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    // La marca en window sigue presente: no hubo recarga completa.
    expect(await page.evaluate(() => (window as unknown as { __marca?: boolean }).__marca)).toBe(true);
  });

  test('UI-SEL-04 estado inicial desde la URL', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('4');
    await expect(pagina.selector()).toHaveValue('4');
    await expect(pagina.saludo()).toHaveText('Hola, Carlos Rojas');
  });

  test('UI-SEL-05 navegación del navegador (atrás/adelante)', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await pagina.seleccionarCliente('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await pagina.seleccionarCliente('3');
    await expect(pagina.saludo()).toHaveText('Hola, Rosa Huamán');

    await page.goBack();
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await expect(pagina.selector()).toHaveValue('2');

    await page.goForward();
    await expect(pagina.saludo()).toHaveText('Hola, Rosa Huamán');
  });

  test('UI-SEL-06 el cliente se conserva al navegar entre secciones', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('2');
    await page.getByRole('link', { name: TEXTO_UI.facturas }).click();
    await expect(page).toHaveURL(/\/facturas\?cliente=2/);
    await page.getByRole('link', { name: TEXTO_UI.consumo }).click();
    await expect(page).toHaveURL(/\/consumo\?cliente=2/);
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
  });

  test('UI-SEL-07 la última selección gana', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    let peticionLentaCompleta = false;
    // El cliente 1 responde lento; el 2 responde rápido.
    await page.route('**/bff/consumo/1', async (ruta) => {
      await new Promise((resolver) => setTimeout(resolver, 2000));
      peticionLentaCompleta = true;
      // La petición pudo ser cancelada por switchMap al elegir el cliente 2.
      await ruta.continue().catch(() => {});
    });
    await pagina.ir('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await pagina.seleccionarCliente('1');
    await pagina.seleccionarCliente('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await expect.poll(() => peticionLentaCompleta, { timeout: 6000 }).toBe(true);
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
  });

  test('UI-SEL-10 teclado: flechas cambian la selección', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await pagina.selector().focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
  });
});

test.describe('Selector con errores esperados', () => {
  test.use({
    permitirErrores: /the server responded with a status of (404|400)|consumo\/(99|77|abc)/,
  });

  test('UI-SEL-03 recorrido de los 5 clientes', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir();
    const casos: Array<[string, string]> = [
      ['1', 'Hola, Ana Quispe'],
      ['2', 'Hola, Luis Mamani'],
      ['3', 'Hola, Rosa Huamán'],
      ['4', 'Hola, Carlos Rojas'],
      ['99', 'No encontramos al cliente 99.'],
    ];
    for (const [id, texto] of casos) {
      await pagina.seleccionarCliente(id);
      await expect(page).toHaveURL(new RegExp(`cliente=${id}`));
      await expect(pagina.selector()).toHaveValue(id);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(texto);
    }
  });

  test('UI-SEL-08 cliente desconocido en la URL', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('77');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(
      'No encontramos al cliente 77.',
    );
    // El selector no se rompe: muestra la primera opción.
    await expect(pagina.selector()).toHaveValue('1');
  });

  test('UI-SEL-09 parámetro inválido muestra error con Reintentar', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('abc');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.error);
    await expect(pagina.reintentar()).toBeVisible();
  });
});
