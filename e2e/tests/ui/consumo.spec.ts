import { expect, test } from '../../src/fixtures';
import { CLIENTES, LINEAS, TEXTO_UI, TITULO } from '../../src/datos';
import { ConsumoPagina, esperarFila } from '../../src/paginas/consumo.pagina';

test.describe('Pantalla "Mi consumo" por cliente (casos UI-CON-*)', () => {
  test('UI-CON-01 cliente 1: saludo, documento y título', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(page).toHaveTitle(TITULO.consumo);
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.documento()).toHaveText('Documento ****9632');
  });

  test('UI-CON-02 cliente 1: dos filas en un único panel', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.filas()).toHaveCount(2);
    await expect(pagina.filas().nth(0).locator('.numero')).toHaveText('987 654 321');
    await expect(pagina.filas().nth(1).locator('.numero')).toHaveText('912 345 678');
  });

  test('UI-CON-03 fila normal (46.3 %, 9 segmentos)', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    const fila = pagina.filas().nth(0);
    await esperarFila(fila, {
      numero: '987 654 321',
      tipo: 'Postpago',
      plan: 'Postpago Ilimitado 69.90',
      porcentaje: '46.3 %',
      nivel: 'normal',
      segmentosLlenos: 9,
      datos: '18.5 GB de 40.0 GB usados',
      minutos: '320 min',
    });
    await expect(fila.locator('.medidor[role="progressbar"]')).toHaveAttribute('data-nivel', 'normal');
    await expect(fila.locator('.medidor[role="progressbar"]')).toHaveAttribute('aria-valuenow', '46.3');
  });

  test('UI-CON-04 fila advertencia (70.0 %, 14 segmentos)', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await esperarFila(pagina.filas().nth(1), {
      numero: '912 345 678',
      tipo: 'Prepago',
      plan: 'Prepago Recarga 10',
      porcentaje: '70.0 %',
      nivel: 'advertencia',
      segmentosLlenos: 14,
      datos: '2.1 GB de 3.0 GB usados',
      minutos: '45 min',
    });
  });

  test('UI-CON-05 cliente 2: crítico (95.0 %, 19 segmentos)', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('2');
    await expect(pagina.saludo()).toHaveText('Hola, Luis Mamani');
    await expect(pagina.documento()).toHaveText('Documento ****3456');
    await expect(pagina.filas()).toHaveCount(1);
    await esperarFila(pagina.filas().nth(0), {
      numero: '945 612 378',
      tipo: 'Postpago',
      plan: 'Postpago Plus 49.90',
      porcentaje: '95.0 %',
      nivel: 'critico',
      segmentosLlenos: 19,
      datos: '9.5 GB de 10.0 GB usados',
      minutos: '120 min',
    });
  });

  test('UI-CON-06 cliente 3: sin líneas', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('3');
    await expect(pagina.saludo()).toHaveText('Hola, Rosa Huamán');
    await expect(pagina.documento()).toHaveText('Documento ****3847');
    await expect(page.getByText(TEXTO_UI.sinLineas)).toBeVisible();
    await expect(pagina.filas()).toHaveCount(0);
    await expect(pagina.aviso()).toHaveCount(0);
  });

  test('UI-CON-07 cliente 4: sin datos incluidos', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('4');
    await expect(pagina.saludo()).toHaveText('Hola, Carlos Rojas');
    await expect(pagina.documento()).toHaveText('Documento ****5432');
    const fila = pagina.filas().nth(0);
    await expect(fila.locator('.numero')).toHaveText('956 781 234');
    await expect(fila.locator('.sin-datos')).toHaveText(TEXTO_UI.sinDatosIncluidos);
    await expect(fila.locator('.porcentaje')).toHaveCount(0);
    await expect(fila.locator('[role="progressbar"]')).toHaveCount(0);
    await expect(fila.locator('.detalle').first()).toHaveText('0.0 GB de 0.0 GB usados');
    await expect(fila.locator('.detalle.minutos')).toHaveText('410 min');
  });

  test('UI-CON-09 sin parámetro se asume el cliente 1', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir();
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.selector()).toHaveValue('1');
  });

  test('UI-CON-10 privacidad: ni email ni documento completo en pantalla', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    for (const cliente of CLIENTES) {
      await pagina.ir(cliente.id);
      const texto = await page.locator('body').innerText();
      expect(texto).not.toContain(cliente.email);
      expect(texto).not.toContain(cliente.documento);
    }
  });

  test('UI-CON-11 formato de números en todas las filas', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    for (const id of ['1', '2', '4']) {
      await pagina.ir(id);
      for (const linea of LINEAS[id]) {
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

  test('UI-CON-12 animación sin reducedMotion llega a 9 segmentos', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    // Sin aserciones por tiempo fijo: se espera con reintento a que la animación llene los segmentos.
    await expect(pagina.segmentosLlenos(0)).toHaveCount(9);
  });

  test('UI-CON-13 estado cargando y luego el saludo', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await page.route('**/bff/consumo/*', async (ruta) => {
      await new Promise((resolver) => setTimeout(resolver, 1500));
      await ruta.continue();
    });
    await pagina.ir('1');
    await expect(page.getByText(TEXTO_UI.cargando)).toBeVisible();
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(page.getByText(TEXTO_UI.cargando)).toHaveCount(0);
  });
});

test.describe('Pantalla "Mi consumo" con errores esperados', () => {
  // El 404 del cliente 99 es un error esperado: se permite su respuesta y su línea de consola.
  test.use({ permitirErrores: /the server responded with a status of 404|consumo\/99/ });

  test('UI-CON-08 cliente 99: no encontrado', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('99');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(
      'No encontramos al cliente 99.',
    );
    await expect(pagina.reintentar()).toHaveCount(0);
  });

  test('UI-CON-14 los estados no se mezclan al cambiar de cliente', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('99');
    await expect(pagina.alerta()).toBeVisible();
    await pagina.seleccionarCliente('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.alerta()).toHaveCount(0);
  });
});
