import { expect, test } from '@playwright/test';
import { CLIENTES, TIPO_ERROR, TITULO_ERROR, CABECERA_CORRELACION } from '../../src/datos';
import { esperarProblema, esUuid } from '../../src/ayudantes';
import { URLS } from '../../src/entorno';

const BASE = `${URLS.clientes}/clientes`;

test.describe('ms-clientes — GET /clientes/{id} (casos API-CLI-*)', () => {
  test('API-CLI-01 cliente existente devuelve 200 con el cuerpo exacto', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1`);
    expect(respuesta.status()).toBe(200);
    expect(respuesta.headers()['content-type']).toContain('application/json');
    expect(await respuesta.json()).toEqual({
      id: '1',
      nombre: 'Ana Quispe',
      documento: '45879632',
      email: 'ana.quispe@mitelco.dev',
    });
  });

  test('API-CLI-02 los 4 clientes semilla coinciden con la tabla', async ({ request }) => {
    for (const cliente of CLIENTES) {
      const respuesta = await request.get(`${BASE}/${cliente.id}`);
      expect(respuesta.status()).toBe(200);
      const cuerpo = await respuesta.json();
      expect(cuerpo.id).toBe(cliente.id);
      expect(cuerpo.nombre).toBe(cliente.nombre);
      expect(cuerpo.documento).toBe(cliente.documento);
      expect(cuerpo.email).toBe(cliente.email);
      // El id y el documento son strings (el documento conserva el cero inicial).
      expect(typeof cuerpo.id).toBe('string');
      expect(typeof cuerpo.documento).toBe('string');
    }
  });

  test('API-CLI-03 cliente inexistente devuelve 404', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/99`), {
      status: 404,
      tipo: TIPO_ERROR.clienteNoEncontrado,
      titulo: TITULO_ERROR.clienteNoEncontrado,
      detalle: 'No existe el cliente 99',
      instance: '/clientes/99',
    });
  });

  test('API-CLI-04 id con letras devuelve 400', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/abc`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
      detalle: "El id 'abc' no es válido: debe ser numérico",
      instance: '/clientes/abc',
    });
  });

  test('API-CLI-05 id de 11 dígitos devuelve 400', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/12345678901`), {
      status: 400,
      tipo: TIPO_ERROR.parametroInvalido,
      titulo: TITULO_ERROR.parametroInvalido,
    });
  });

  test('API-CLI-06 id de 10 dígitos válido pero inexistente devuelve 404', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/1234567890`), {
      status: 404,
      tipo: TIPO_ERROR.clienteNoEncontrado,
      titulo: TITULO_ERROR.clienteNoEncontrado,
    });
  });

  test('API-CLI-07 id con ceros a la izquierda devuelve 404', async ({ request }) => {
    await esperarProblema(await request.get(`${BASE}/0001`), {
      status: 404,
      tipo: TIPO_ERROR.clienteNoEncontrado,
      titulo: TITULO_ERROR.clienteNoEncontrado,
    });
  });

  test('API-CLI-08 id con caracteres especiales devuelve 400 sin stacktrace', async ({ request }) => {
    for (const id of ['1%20or%201', '1%3B2']) {
      await esperarProblema(await request.get(`${BASE}/${id}`), {
        status: 400,
        tipo: TIPO_ERROR.parametroInvalido,
        titulo: TITULO_ERROR.parametroInvalido,
      });
    }
  });

  test('API-CLI-09 correlación: devuelve la cabecera recibida', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1`, { headers: { 'X-Correlation-Id': 'e2e-123' } });
    expect(respuesta.headers()[CABECERA_CORRELACION]).toBe('e2e-123');
  });

  test('API-CLI-10 correlación: genera un UUID si no se envía', async ({ request }) => {
    const respuesta = await request.get(`${BASE}/1`);
    const correlacion = respuesta.headers()[CABECERA_CORRELACION] ?? '';
    expect(esUuid(correlacion)).toBe(true);
  });

  test('API-CLI-11 método no permitido devuelve 405 problem+json', async ({ request }) => {
    const respuesta = await request.post(`${BASE}/1`);
    expect(respuesta.status()).toBe(405);
    // El detalle lo genera Spring; solo se verifica el tipo de contenido.
    expect(respuesta.headers()['content-type']).toContain('application/problem+json');
  });

  test('API-CLI-12 ruta inexistente devuelve 404 sin stacktrace', async ({ request }) => {
    const respuesta = await request.get(`${URLS.clientes}/clientes`);
    expect(respuesta.status()).toBe(404);
    expect(await respuesta.text()).not.toMatch(/trace|exception|at com\./i);
  });
});
