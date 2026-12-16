import { expect, test } from '@playwright/test';
import { TIPO_ERROR, TITULO_ERROR, CABECERA_CORRELACION } from '../../src/datos';
import { esperarProblema } from '../../src/ayudantes';
import {
  URLS,
  LINEAS_SANAS,
  recrearServicio,
  esperarSaludable,
  esperarConsumoNormal,
} from '../../src/entorno';

test.describe.configure({ mode: 'serial' });

test.describe('Circuit breaker (RES-CB-*)', () => {
  test.beforeAll(async () => {
    await recrearServicio('ms-lineas', { LINEAS_RETRASO_MAXIMO: '0s', LINEAS_TASA_FALLO: '1.0' });
    await esperarSaludable('ms-lineas');
  });

  test.afterAll(async () => {
    await recrearServicio('ms-lineas', LINEAS_SANAS);
    await esperarSaludable('ms-lineas');
    // Dejar el circuito CLOSED: las pruebas siguientes no deben heredar un HALF_OPEN
    await esperarConsumoNormal();
  });

  test('RES-CB-01 ms-lineas responde 500 error-interno con tasa 1.0', async ({ request }) => {
    await esperarProblema(await request.get(`${URLS.lineas}/clientes/1/lineas`), {
      status: 500,
      tipo: TIPO_ERROR.errorInterno,
      titulo: TITULO_ERROR.errorInterno,
    });
  });

  test('RES-CB-02 el BFF degrada ante el 500', async ({ request }) => {
    const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`);
    expect(respuesta.status()).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo.consumoDisponible).toBe(false);
    expect(cuerpo.lineas).toEqual([]);
  });

  test('RES-CB-07 correlación en la respuesta degradada', async ({ request }) => {
    const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`, {
      headers: { 'X-Correlation-Id': 'e2e-res-1' },
    });
    expect(respuesta.status()).toBe(200);
    expect(respuesta.headers()[CABECERA_CORRELACION]).toBe('e2e-res-1');
  });

  test('RES-CB-03 el circuito se abre tras varios fallos', async ({ request }) => {
    for (let i = 0; i < 12; i++) {
      await request.get(`${URLS.bff}/bff/consumo/1`);
    }
    const circuito = await (await request.get(`${URLS.bff}/actuator/circuitbreakers`)).json();
    expect(circuito.circuitBreakers.lineas.state).toBe('OPEN');
    const salud = await (await request.get(`${URLS.bff}/actuator/health`)).json();
    expect(salud.status).toBe('UP');
  });

  test('RES-CB-04 circuito abierto responde de inmediato', async ({ request }) => {
    const inicio = Date.now();
    const respuesta = await request.get(`${URLS.bff}/bff/consumo/1`);
    const duracion = Date.now() - inicio;
    expect(respuesta.status()).toBe(200);
    expect((await respuesta.json()).consumoDisponible).toBe(false);
    expect(duracion).toBeLessThan(500);
  });

  test('RES-CB-06 sin efecto en otros endpoints', async ({ request }) => {
    await esperarProblema(await request.get(`${URLS.bff}/bff/consumo/99`), {
      status: 404,
      tipo: TIPO_ERROR.clienteNoEncontrado,
      titulo: TITULO_ERROR.clienteNoEncontrado,
    });
    await esperarProblema(await request.get(`${URLS.bff}/bff/consumo/abc`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
    });
  });

  test('RES-CB-05 recuperación: HALF_OPEN y luego CLOSED', async ({ request }) => {
    await recrearServicio('ms-lineas', LINEAS_SANAS);
    await esperarSaludable('ms-lineas');
    // Esperar el tiempo de apertura del circuito (wait-duration-in-open-state = 10 s).
    await new Promise((resolver) => setTimeout(resolver, 10000));
    // Una petición exitosa durante HALF_OPEN cierra el circuito.
    await expect
      .poll(
        async () => {
          const consumo = await request.get(`${URLS.bff}/bff/consumo/1`);
          const normal =
            consumo.status() === 200 && (await consumo.json()).consumoDisponible === true;
          const circuito = await (await request.get(`${URLS.bff}/actuator/circuitbreakers`)).json();
          return { normal, estado: circuito.circuitBreakers.lineas.state };
        },
        { timeout: 30000 },
      )
      .toEqual({ normal: true, estado: 'CLOSED' });
  });
});
