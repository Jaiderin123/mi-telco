import { expect, test } from '@playwright/test';
import { LINEAS, TIPO_ERROR, TITULO_ERROR, CABECERA_CORRELACION } from '../../src/datos';
import { esperarProblema, esUuid } from '../../src/ayudantes';
import { URLS } from '../../src/entorno';
import type { LineaEsperada } from '../../src/datos';

const BASE = `${URLS.lineas}/clientes`;

/** Devuelve solo los 6 campos que expone ms-lineas (sin porcentaje ni campos derivados). */
function cruda(linea: LineaEsperada) {
  return {
    numero: linea.numero,
    tipo: linea.tipo,
    plan: linea.plan,
    datosUsadosGB: linea.datosUsadosGB,
    datosTotalesGB: linea.datosTotalesGB,
    minutosUsados: linea.minutosUsados,
  };
}

test.describe('ms-lineas — GET /clientes/{clienteId}/lineas (casos API-LIN-*)', () => {
  test('API-LIN-01 cliente 1 tiene 2 líneas con los 6 campos exactos', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1/lineas`);
    expect(respuesta.status()).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo).toHaveLength(2);
    for (const linea of cuerpo) {
      expect(Object.keys(linea).sort()).toEqual([
        'datosTotalesGB',
        'datosUsadosGB',
        'minutosUsados',
        'numero',
        'plan',
        'tipo',
      ]);
      // La línea no incluye el clienteId.
      expect(linea.clienteId).toBeUndefined();
    }
  });

  test('API-LIN-02 tipos de dato correctos', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/1/lineas`)).json();
    for (const linea of cuerpo) {
      expect(typeof linea.numero).toBe('string');
      expect(typeof linea.plan).toBe('string');
      expect(typeof linea.tipo).toBe('string');
      expect(typeof linea.datosUsadosGB).toBe('number');
      expect(typeof linea.datosTotalesGB).toBe('number');
      expect(typeof linea.minutosUsados).toBe('number');
    }
  });

  test('API-LIN-03 clientes 2 y 4 con sus valores', async ({ request }) => {
    const cliente2 = await (await request.get(`${BASE}/2/lineas`)).json();
    expect(cliente2).toHaveLength(1);
    expect(cliente2[0]).toEqual(cruda(LINEAS['2'][0]));

    const cliente4 = await (await request.get(`${BASE}/4/lineas`)).json();
    expect(cliente4).toHaveLength(1);
    expect(cliente4[0]).toEqual(cruda(LINEAS['4'][0]));
  });

  test('API-LIN-04 cliente sin líneas devuelve arreglo vacío', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/3/lineas`)).json();
    expect(cuerpo).toEqual([]);
  });

  test('API-LIN-05 cliente inexistente devuelve arreglo vacío (no valida el cliente)', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/99/lineas`)).json();
    expect(cuerpo).toEqual([]);
  });

  test('API-LIN-06 id inválido devuelve 400', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/abc/lineas`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
      instance: '/clientes/abc/lineas',
    });
  });

  test('API-LIN-07 id demasiado largo devuelve 400', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/12345678901/lineas`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
    });
  });

  test('API-LIN-08 correlación con y sin cabecera', async ({ request }) => {
    const con = await request.get(`${BASE}/1/lineas`, { headers: { 'X-Correlation-Id': 'e2e-lin' } });
    expect(con.headers()[CABECERA_CORRELACION]).toBe('e2e-lin');

    const sin = await request.get(`${BASE}/1/lineas`);
    expect(esUuid(sin.headers()[CABECERA_CORRELACION] ?? '')).toBe(true);
  });

  test('API-LIN-09 retraso cero: 5 llamadas responden en menos de 1 s', async ({ request }) => {
    for (let i = 0; i < 5; i++) {
      const inicio = Date.now();
      const respuesta = await request.get(`${BASE}/1/lineas`);
      expect(respuesta.status()).toBe(200);
      expect(Date.now() - inicio).toBeLessThan(1000);
    }
  });
});
