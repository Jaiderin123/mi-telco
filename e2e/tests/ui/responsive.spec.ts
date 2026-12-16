import { expect, test } from '../../src/fixtures';
import { LINEAS } from '../../src/datos';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe('Responsive móvil (casos UI-RES-*)', () => {
  test('UI-RES-01 sin desbordamiento horizontal a 375 y 360 px', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    for (const ancho of [375, 360]) {
      await page.setViewportSize({ width: ancho, height: 800 });
      const sinDesborde = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(sinDesborde, `desborde horizontal a ${ancho}px`).toBe(true);
    }
  });

  test('UI-RES-02 cabecera adaptada y selector operable', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.selector()).toBeVisible();
    await expect(pagina.navegacion()).toBeVisible();
    await pagina.seleccionarCliente('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
  });

  test('UI-RES-03 contenido completo sin recortes', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    for (const id of ['1', '2', '4']) {
      await pagina.ir(id);
      for (const linea of LINEAS[id]) {
        await expect(page.getByText(linea.numeroFormateado).first()).toBeVisible();
        await expect(page.getByText(linea.plan).first()).toBeVisible();
        await expect(
          page.getByText(`${linea.datosUsadosGB.toFixed(1)} GB de ${linea.datosTotalesGB.toFixed(1)} GB usados`).first(),
        ).toBeVisible();
        await expect(page.getByText(`${linea.minutosUsados} min`).first()).toBeVisible();
        if (linea.datosTotalesGB > 0) {
          await expect(page.getByText(`${linea.porcentajeTexto} %`).first()).toBeVisible();
        }
      }
    }
  });

  test('UI-RES-04 objetivos táctiles de al menos 40 px', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    const alturaSelector = (await pagina.selector().boundingBox())?.height ?? 0;
    const alturaEnlace = (await page.getByRole('link', { name: 'Mi consumo' }).boundingBox())?.height ?? 0;
    // Valores medidos en el entorno real; se documenta el resultado.
    expect(alturaSelector).toBeGreaterThanOrEqual(40);
    expect(alturaEnlace).toBeGreaterThanOrEqual(40);
  });
});

test.describe('Responsive en escritorio ancho', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('UI-RES-05 contenido centrado con ancho máximo', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    const caja = await page.locator('#contenido').boundingBox();
    expect(caja).not.toBeNull();
    expect(caja!.width).toBeLessThan(1440);
    expect(caja!.x).toBeGreaterThan(100);
    const sinDesborde = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(sinDesborde).toBe(true);
  });
});

test.describe('Capturas de referencia', () => {
  test.use({ permitirErrores: /the server responded with a status of 404|consumo\/99/ });

  test('UI-RES-06 capturas de los 5 clientes', async ({ page }, testInfo) => {
    const pagina = new ConsumoPagina(page);
    for (const id of ['1', '2', '3', '4', '99']) {
      await pagina.ir(id);
      const captura = await page.screenshot({ fullPage: true });
      await testInfo.attach(`cliente-${id}.png`, { body: captura, contentType: 'image/png' });
    }
  });
});
