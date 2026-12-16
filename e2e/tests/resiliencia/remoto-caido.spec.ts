import { expect, test } from '../../src/fixtures';
import { TEXTO_UI } from '../../src/datos';
import {
  detenerServicio,
  iniciarServicio,
  esperarSaludable,
} from '../../src/entorno';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe.configure({ mode: 'serial' });

test.describe('Remote caído (RES-REM-*)', () => {
  // Los errores de red del remote caído son esperados (conexión rechazada y error de Native Federation).
  test.use({ permitirErrores: /localhost:4201|net::ERR_CONNECTION_REFUSED|Failed to load module/ });

  test.afterAll(async () => {
    await iniciarServicio('mf-consumo');
    await esperarSaludable('mf-consumo');
  });

  test('RES-REM-01 fallback del shell', async ({ page }) => {
    await detenerServicio('mf-consumo');
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.remotoNoDisponibleTitulo);
    await expect(page.getByText(TEXTO_UI.remotoNoDisponibleDetalle)).toBeVisible();
    await expect(page.getByRole('button', { name: TEXTO_UI.reintentar })).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(pagina.selector()).toBeVisible();
  });

  test('RES-REM-02 otras rutas siguen funcionando', async ({ page }) => {
    await page.goto('/facturas');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.proximamenteTitulo);
    await page.goto('/no-existe');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.noEncontradaTitulo);
  });

  test('RES-REM-03 Reintentar recarga la página', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.remotoNoDisponibleTitulo);
    let navegaciones = 0;
    page.on('framenavigated', () => {
      navegaciones += 1;
    });
    await page.getByRole('button', { name: TEXTO_UI.reintentar }).click();
    await page.waitForLoadState('load');
    expect(navegaciones).toBeGreaterThanOrEqual(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.remotoNoDisponibleTitulo);
  });

  test('RES-REM-05 el selector sigue operativo con el remote caído', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await pagina.seleccionarCliente('2');
    await expect(page).toHaveURL(/cliente=2/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.remotoNoDisponibleTitulo);
  });

  test('RES-REM-04 recuperación', async ({ page }) => {
    await iniciarServicio('mf-consumo');
    await esperarSaludable('mf-consumo');
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hola, Ana Quispe');
  });
});
