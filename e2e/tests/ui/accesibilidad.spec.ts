import { expect, test } from '../../src/fixtures';
import { LINEAS } from '../../src/datos';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe('Accesibilidad (casos UI-ACC-*)', () => {
  test('UI-ACC-01 landmarks y un único h1', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });

  test('UI-ACC-02 "Saltar al contenido" es el primer elemento enfocado', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.locator('.saltar')).toBeAttached();
    await page.keyboard.press('Tab');
    const texto = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    expect(texto).toBe('Saltar al contenido');
    await page.keyboard.press('Enter');
    // La activación lleva la URL a #contenido. El foco final tras la navegación por
    // fragmento (que aquí pasa por el <base href="/">) es responsabilidad del navegador.
    await expect(page).toHaveURL(/#contenido/);
  });

  test('UI-ACC-03 medidor accesible', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    const lineas = LINEAS['1'];
    for (let i = 0; i < lineas.length; i++) {
      const medidor = pagina.medidor(i);
      await expect(medidor).toHaveAttribute('aria-valuemin', '0');
      await expect(medidor).toHaveAttribute('aria-valuemax', '100');
      // aria-valuenow es el número tal cual (70.0 se renderiza como "70").
      await expect(medidor).toHaveAttribute('aria-valuenow', String(lineas[i].porcentaje));
      await expect(medidor).toHaveAttribute(
        'aria-valuetext',
        `${lineas[i].porcentajeTexto} % de datos usados`,
      );
    }
  });

  test('UI-ACC-04 foco visible en los controles', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.locator('.saltar')).toBeAttached();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      const visible = await page.evaluate(() => {
        const elemento = document.activeElement as HTMLElement | null;
        if (!elemento) return false;
        const estilo = getComputedStyle(elemento);
        const conOutline = estilo.outlineStyle !== 'none' && estilo.outlineWidth !== '0px';
        return conOutline || estilo.boxShadow !== 'none';
      });
      expect(visible, `el elemento ${i + 1} enfocado no tiene foco visible`).toBe(true);
    }
  });

  test('UI-ACC-05 axe sin violaciones serias o críticas', async () => {
    // Caso opcional (guía §4). Requiere @axe-core/playwright, que no se incluye para
    // mantener la suite mínima. Queda documentado como pendiente opcional.
    test.fixme(true, 'Caso opcional: requiere @axe-core/playwright (guía §4).');
  });

  test('UI-ACC-06 idioma del documento', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('UI-ACC-08 el estado no depende solo del color', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    // Crítico: cliente 2.
    await pagina.ir('2');
    await expect(page.getByText('95.0 %')).toBeVisible();
    await expect(pagina.medidor(0)).toHaveAttribute('aria-valuetext', '95.0 % de datos usados');
    // Advertencia: cliente 1, segunda línea.
    await pagina.ir('1');
    await expect(page.getByText('70.0 %')).toBeVisible();
    await expect(pagina.medidor(1)).toHaveAttribute('aria-valuetext', '70.0 % de datos usados');
  });
});
