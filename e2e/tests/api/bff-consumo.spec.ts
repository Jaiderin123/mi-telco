import { expect, test } from '@playwright/test';
import { CLIENTES, LINEAS, TIPO_ERROR, TITULO_ERROR, CABECERA_CORRELACION } from '../../src/datos';
import { esperarProblema, esUuid } from '../../src/ayudantes';
import { URLS } from '../../src/entorno';

const BASE = `${URLS.bff}/bff/consumo`;

/** Cuerpo esperado del BFF para un cliente (spec §5.3). */
function consumoBff(clienteId: string) {
  const cliente = CLIENTES.find((c) => c.id === clienteId);
  if (!cliente) throw new Error(`Cliente desconocido: ${clienteId}`);
  return {
    cliente: {
      id: cliente.id,
      nombre: cliente.nombre,
      documentoEnmascarado: cliente.documentoEnmascarado,
    },
    consumoDisponible: true,
    mensaje: null,
    lineas: LINEAS[clienteId].map((linea) => ({
      numero: linea.numero,
      tipo: linea.tipo,
      plan: linea.plan,
      datosUsadosGB: linea.datosUsadosGB,
      datosTotalesGB: linea.datosTotalesGB,
      porcentajeDatosUsados: linea.porcentaje,
      minutosUsados: linea.minutosUsados,
    })),
  };
}

test.describe('bff-consumo — GET /bff/consumo/{clienteId} (casos API-BFF-*)', () => {
  test('API-BFF-01 consumo normal con 2 líneas', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1`);
    expect(respuesta.status()).toBe(200);
    const cuerpo = await respuesta.json();
    expect(cuerpo).toEqual(consumoBff('1'));
    expect(cuerpo.cliente.documentoEnmascarado).toBe('****9632');
    expect(cuerpo.lineas).toHaveLength(2);
  });

  test('API-BFF-02 porcentajes y minutos en el orden de ms-lineas', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/1`)).json();
    expect(cuerpo.lineas.map((l: { porcentajeDatosUsados: number }) => l.porcentajeDatosUsados)).toEqual([
      46.3, 70.0,
    ]);
    expect(cuerpo.lineas.map((l: { minutosUsados: number }) => l.minutosUsados)).toEqual([320, 45]);
  });

  test('API-BFF-03 cliente 2 con porcentaje crítico', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/2`)).json();
    expect(cuerpo).toEqual(consumoBff('2'));
    expect(cuerpo.cliente.documentoEnmascarado).toBe('****3456');
    expect(cuerpo.lineas).toHaveLength(1);
    expect(cuerpo.lineas[0].porcentajeDatosUsados).toBe(95.0);
  });

  test('API-BFF-04 cliente sin líneas', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/3`)).json();
    expect(cuerpo).toEqual(consumoBff('3'));
    expect(cuerpo.cliente.documentoEnmascarado).toBe('****3847');
    expect(cuerpo.lineas).toEqual([]);
  });

  test('API-BFF-05 plan solo voz sin dividir por cero', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/4`)).json();
    expect(cuerpo).toEqual(consumoBff('4'));
    expect(cuerpo.lineas[0].porcentajeDatosUsados).toBe(0.0);
    expect(cuerpo.lineas[0].datosTotalesGB).toBe(0.0);
    expect(cuerpo.cliente.documentoEnmascarado).toBe('****5432');
  });

  test('API-BFF-06 privacidad: nunca expone email ni documento completo', async ({ request }) => {
    for (const cliente of CLIENTES) {
      const respuesta = await request.get(`${BASE}/${cliente.id}`);
      expect(respuesta.status()).toBe(200);
      const texto = await respuesta.text();
      expect(texto).not.toContain(cliente.email);
      expect(texto).not.toContain(cliente.documento);
      expect(texto).not.toContain('@mitelco.dev');
    }
  });

  test('API-BFF-07 forma exacta del JSON', async ({ request }) => {
    const cuerpo = await (await request.get(`${BASE}/1`)).json();
    expect(Object.keys(cuerpo).sort()).toEqual([
      'cliente',
      'consumoDisponible',
      'lineas',
      'mensaje',
    ]);
    for (const linea of cuerpo.lineas) {
      expect(Object.keys(linea).sort()).toEqual([
        'datosTotalesGB',
        'datosUsadosGB',
        'minutosUsados',
        'numero',
        'plan',
        'porcentajeDatosUsados',
        'tipo',
      ]);
    }
  });

  test('API-BFF-08 cliente inexistente devuelve 404', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/99`), {
      status: 404,
      tipo: TIPO_ERROR.clienteNoEncontrado,
      titulo: TITULO_ERROR.clienteNoEncontrado,
      detalle: 'No existe el cliente 99',
      instance: '/bff/consumo/99',
    });
  });

  test('API-BFF-09 id inválido devuelve 400', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/abc`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
      detalle: "El id 'abc' no es válido: debe ser numérico",
    });
  });

  test('API-BFF-11 correlación con y sin cabecera', async ({ request }) => {
    const con = await request.get(`${BASE}/1`, { headers: { 'X-Correlation-Id': 'e2e-bff-1' } });
    expect(con.headers()[CABECERA_CORRELACION]).toBe('e2e-bff-1');

    const sin = await request.get(`${BASE}/1`);
    expect(esUuid(sin.headers()[CABECERA_CORRELACION] ?? '')).toBe(true);
  });

  test('API-BFF-12 correlación inválida genera un UUID nuevo', async ({ request }) => {
    const invalidas = ['con espacios', '<script>alert(1)</script>', 'x'.repeat(65)];
    for (const valor of invalidas) {
      const respuesta = await request.get(`${BASE}/1`, { headers: { 'X-Correlation-Id': valor } });
      expect(respuesta.status()).toBe(200);
      expect(esUuid(respuesta.headers()[CABECERA_CORRELACION] ?? '')).toBe(true);
    }
  });

  test('API-BFF-13 CORS: orígenes permitidos', async ({ request }) => {
    for (const origen of ['http://localhost:4200', 'http://localhost:4201']) {
      const respuesta = await request.get(`${BASE}/1`, { headers: { Origin: origen } });
      expect(respuesta.headers()['access-control-allow-origin']).toBe(origen);
    }
  });

  test('API-BFF-14 CORS: origen no permitido', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1`, { headers: { Origin: 'http://evil.example' } });
    expect(respuesta.headers()['access-control-allow-origin']).toBeUndefined();
  });

  test('API-BFF-15 CORS: preflight OPTIONS', async ({ request }) => {
    const respuesta = await request.fetch(`${BASE}/1`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:4200',
        'Access-Control-Request-Method': 'GET',
      },
    });
    expect([200, 204]).toContain(respuesta.status());
    expect(respuesta.headers()['access-control-allow-methods']).toContain('GET');
  });

  test('API-BFF-16 solo GET: POST devuelve 405', async ({ request }) => {
    const respuesta = await request.post(`${BASE}/1`);
    expect(respuesta.status()).toBe(405);
    expect(respuesta.headers()['content-type']).toContain('application/problem+json');
  });

  test('API-BFF-17 idempotencia: 5 respuestas idénticas', async ({ request }) => {
    const cuerpos: string[] = [];
    for (let i = 0; i < 5; i++) {
      const respuesta = await request.get(`${BASE}/1`);
      expect(respuesta.status()).toBe(200);
      cuerpos.push(await respuesta.text());
    }
    expect(new Set(cuerpos).size).toBe(1);
  });
});
