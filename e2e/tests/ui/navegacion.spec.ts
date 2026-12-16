import { expect, test } from '../../src/fixtures';
import { TEXTO_UI, TITULO } from '../../src/datos';
import { URLS } from '../../src/entorno';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe('Navegación del shell (casos UI-NAV-*)', () => {
  test('UI-NAV-01 la raíz redirige a /consumo', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/consumo$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, Ana Quispe');
  });

  test('UI-NAV-02 la raíz conserva el parámetro', async ({ page }) => {
    await page.goto('/?cliente=2');
    await expect(page).toHaveURL(/\/consumo\?cliente=2/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, Luis Mamani');
  });

  test('UI-NAV-03 cabecera con marca, navegación y selector', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(pagina.marca()).toBeVisible();
    await expect(pagina.navegacion()).toBeVisible();
    await expect(page.getByRole('link', { name: TEXTO_UI.consumo })).toBeVisible();
    await expect(page.getByRole('link', { name: TEXTO_UI.facturas })).toBeVisible();
    await expect(pagina.selector()).toBeVisible();
  });

  test('UI-NAV-04 enlace activo según la sección', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('link', { name: TEXTO_UI.consumo })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('link', { name: TEXTO_UI.facturas })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.goto('/facturas');
    await expect(page.getByRole('link', { name: TEXTO_UI.facturas })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('UI-NAV-05 Mis facturas', async ({ page }) => {
    await page.goto('/facturas');
    await expect(page).toHaveTitle(TITULO.facturas);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.proximamenteTitulo);
    await expect(page.getByText(TEXTO_UI.proximamenteDetalle)).toBeVisible();
  });

  test('UI-NAV-06 ruta inexistente', async ({ page }) => {
    await page.goto('/no-existe');
    await expect(page).toHaveTitle(TITULO.noEncontrada);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.noEncontradaTitulo);
    await expect(page.getByText(TEXTO_UI.noEncontradaDetalle)).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();

    await page.goto('/consumo/algo/mas');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.noEncontradaTitulo);
  });

  test('UI-NAV-07 el enlace de marca vuelve a /consumo', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await page.goto('/facturas');
    await pagina.marca().click();
    await expect(page).toHaveURL(/\/consumo/);
  });

  test('UI-NAV-08 recarga profunda resuelve la ruta', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await page.reload();
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');

    await page.goto('/facturas');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.proximamenteTitulo);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.proximamenteTitulo);
  });

  test('UI-NAV-09 fuente tipográfica en el head y en el body', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    // El build inlinea la fuente en un <style> con @font-face (no queda un <link> de hoja de estilos).
    const headHtml = await page.locator('head').innerHTML();
    expect(headHtml).toContain('Atkinson Hyperlegible Next');
    expect(headHtml).toContain('fonts.googleapis.com');
    const familia = await page
      .locator('body')
      .evaluate((elemento) => getComputedStyle(elemento).fontFamily);
    expect(familia).toContain('Atkinson Hyperlegible Next');
  });

  test('UI-NAV-10 remote standalone muestra la misma pantalla', async ({ page }) => {
    await page.goto(`${URLS.remote}/?cliente=1`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, Ana Quispe');
    await expect(page.getByText('Documento ****9632')).toBeVisible();
  });

  test('UI-NAV-11 manifiesto de federación y remoteEntry', async ({ request }) => {
    const manifiesto = await request.get(`${URLS.shell}/federation.manifest.json`);
    expect(manifiesto.status()).toBe(200);
    expect((await manifiesto.json())['mf-consumo']).toContain('remoteEntry.json');

    const remoteEntry = await request.get(`${URLS.remote}/remoteEntry.json`);
    expect(remoteEntry.status()).toBe(200);
    const cuerpo = await remoteEntry.json();
    expect(cuerpo.name).toBe('mf-consumo');
    // El campo exposes es un arreglo de { key, outFileName }.
    const expuestos = cuerpo.exposes as Array<{ key: string }>;
    expect(expuestos.some((entrada) => entrada.key === './routes')).toBe(true);
  });
});
