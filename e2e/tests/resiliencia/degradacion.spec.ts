import { expect, test } from '../../src/fixtures';
import { MENSAJE_DEGRADADO, TEXTO_UI } from '../../src/datos';
import {
  URLS,
  LINEAS_SANAS,
  detenerServicio,
  iniciarServicio,
  recrearServicio,
  esperarSaludable,
  esperarConsumoNormal,
} from '../../src/entorno';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe.configure({ mode: 'serial' });

test.describe('ms-lineas caído (RES-DEG-*)', () => {
  // El 404 del cliente 99 es esperado (RES-DEG-05).
  test.use({ permitirErrores: /the server responded with a status of 404|consumo\/99/ });

  test.beforeAll(async () => {
    await recrearServicio('ms-lineas', LINEAS_SANAS);
    await esperarSaludable('ms-lineas');
  });

  test.afterAll(async () => {
    await recrearServicio('ms-lineas', LINEAS_SANAS);
    await esperarSaludable('ms-lineas');
    // Dejar el circuito cerrado para no afectar a ejecuciones posteriores.
    await esperarConsumoNormal();
  });

  test('RES-DEG-01 API degradada al caer ms-lineas', async ({ request }) => {
    await detenerServicio('ms-lineas');
    const inicio = Date.now();
    const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`);
    const duracion = Date.now() - inicio;
    expect(respuesta.status()).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo.consumoDisponible).toBe(false);
    expect(cuerpo.mensaje).toBe(MENSAJE_DEGRADADO);
    expect(cuerpo.lineas).toEqual([]);
    expect(cuerpo.cliente.nombre).toBe('Ana Quispe');
    expect(cuerpo.cliente.documentoEnmascarado).toBe('****9632');
    expect(duracion).toBeLessThanOrEqual(3000);
  });

  test('RES-DEG-02 el BFF sigue sano', async ({ request }) => {
    const respuesta = await request.get(`${URLS.bff}/actuator/health`);
    expect(respuesta.status()).toBe(200);
    expect((await respuesta.json()).status).toBe('UP');
  });

  test('RES-DEG-03 UI degradada', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.documento()).toHaveText('Documento ****9632');
    await expect(pagina.aviso()).toContainText(MENSAJE_DEGRADADO);
    await expect(pagina.filas()).toHaveCount(0);
    await expect(page.getByText(TEXTO_UI.sinLineas)).toHaveCount(0);
  });

  test('RES-DEG-04 cliente sin líneas también degrada', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('3');
    await expect(pagina.saludo()).toHaveText('Hola, Rosa Huamán');
    await expect(pagina.aviso()).toContainText(MENSAJE_DEGRADADO);
    await expect(page.getByText(TEXTO_UI.sinLineas)).toHaveCount(0);
  });

  test('RES-DEG-05 cliente inexistente sigue siendo 404', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('99');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(
      'No encontramos al cliente 99.',
    );
  });

  test('RES-DEG-06 recuperación', async ({ page }) => {
    await iniciarServicio('ms-lineas');
    await esperarSaludable('ms-lineas');
    // Esperar a que el BFF vuelva a responder consumo normal (el circuito y las conexiones
    // del BFF pueden tardar en recuperarse tras reiniciar ms-lineas).
    await esperarConsumoNormal();
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.filas()).toHaveCount(2);
  });

  test('RES-DEG-07 lentitud: todas ≤ 3 s y al menos una degradada', async ({ request }) => {
    await recrearServicio('ms-lineas', { LINEAS_RETRASO_MAXIMO: '10s', LINEAS_TASA_FALLO: '0.0' });
    await esperarSaludable('ms-lineas');
    let degradadas = 0;
    for (let i = 0; i < 8; i++) {
      const inicio = Date.now();
      const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`);
      expect(respuesta.status()).toBe(200);
      expect(Date.now() - inicio).toBeLessThanOrEqual(3000);
      const cuerpo = await respuesta.json();
      if (!cuerpo.consumoDisponible) degradadas += 1;
    }
    expect(degradadas).toBeGreaterThanOrEqual(1);
  });
});
