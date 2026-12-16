import { expect, test } from '../../src/fixtures';
import { TIPO_ERROR, TITULO_ERROR, DETALLE_SERVICIO_NO_DISPONIBLE, TEXTO_UI } from '../../src/datos';
import { esperarProblema } from '../../src/ayudantes';
import {
  URLS,
  detenerServicio,
  iniciarServicio,
  esperarSaludable,
  esperarConsumoNormal,
} from '../../src/entorno';
import { ConsumoPagina } from '../../src/paginas/consumo.pagina';

test.describe.configure({ mode: 'serial' });

test.describe('ms-clientes caído (RES-CLI-*)', () => {
  // El 503 es el error esperado cuando la dependencia crítica está caída.
  test.use({ permitirErrores: /the server responded with a status of 503|bff\/consumo\// });

  test.afterAll(async () => {
    await iniciarServicio('ms-clientes');
    await esperarSaludable('ms-clientes');
  });

  test('RES-CLI-01 API 503 al caer ms-clientes', async ({ request }) => {
    await detenerServicio('ms-clientes');
    const inicio = Date.now();
    const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`);
    const duracion = Date.now() - inicio;
    await esperarProblema(respuesta, {
      status: 503,
      tipo: TIPO_ERROR.servicioNoDisponible,
      titulo: TITULO_ERROR.servicioNoDisponible,
      detalle: DETALLE_SERVICIO_NO_DISPONIBLE,
      instance: '/bff/consumo/1',
    });
    expect(duracion).toBeLessThanOrEqual(3000);
  });

  test('RES-CLI-02 validación primero: 400 y no 503', async ({ request }) => {
    await esperarProblema(await request.get(`${URLS.bff}/bff/consumo/abc`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
    });
  });

  test('RES-CLI-03 UI de error con Reintentar', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.alerta().getByRole('heading', { level: 1 })).toHaveText(TEXTO_UI.error);
    await expect(pagina.reintentar()).toBeVisible();
    await expect(pagina.saludo()).toHaveCount(0);
  });

  test('RES-CLI-05 Reintentar sigue fallando con ms-clientes caído', async ({ page }) => {
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.alerta()).toBeVisible();
    await pagina.reintentar().click();
    await expect(pagina.alerta()).toBeVisible();
    await expect(pagina.saludo()).toHaveCount(0);
  });

  test('RES-CLI-06 salud del BFF sigue UP', async ({ request }) => {
    const salud = await (await request.get(`${URLS.bff}/actuator/health`)).json();
    expect(salud.status).toBe('UP');
  });

  test('RES-CLI-04 Reintentar tras recuperar', async ({ page }) => {
    await iniciarServicio('ms-clientes');
    await esperarSaludable('ms-clientes');
    // Esperar a que el BFF vuelva a responder (las conexiones a ms-clientes tardan en recuperarse).
    await esperarConsumoNormal();
    const pagina = new ConsumoPagina(page);
    await pagina.ir('1');
    await expect(pagina.saludo()).toHaveText('Hola, Ana Quispe');
    await expect(pagina.filas()).toHaveCount(2);
  });
});
