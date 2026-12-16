import { expect, test } from '@playwright/test';
import { URLS } from '../../src/entorno';

const SERVICIOS = [
  { nombre: 'ms-clientes', url: URLS.clientes, titulo: 'MiTelco · ms-clientes' },
  { nombre: 'ms-lineas', url: URLS.lineas, titulo: 'MiTelco · ms-lineas' },
  { nombre: 'bff-consumo', url: URLS.bff, titulo: 'MiTelco · bff-consumo' },
] as const;

test.describe('Operación y documentación (casos API-OPE-*)', () => {
  test('API-OPE-01 salud de los 3 servicios en UP', async ({ request }) => {
    for (const servicio of SERVICIOS) {
      const respuesta = await request.get(`${servicio.url}/actuator/health`);
      expect(respuesta.status()).toBe(200);
      expect((await respuesta.json()).status).toBe('UP');
    }
  });

  test('API-OPE-02 salud del BFF incluye el circuit breaker en CLOSED', async ({ request }) => {
    const respuesta = await request.get(`${URLS.bff}/actuator/health`);
    const cuerpo = await respuesta.json();
    expect(cuerpo.status).toBe('UP');
    // Forma verificada en el entorno real (guía §10b).
    expect(cuerpo.components.circuitBreakers.details.lineas.details.state).toBe('CLOSED');
    expect(cuerpo.components.circuitBreakers.status).toBe('UP');
  });

  test('API-OPE-03 endpoints de métricas y circuit breaker expuestos', async ({ request }) => {
    for (const servicio of SERVICIOS) {
      const respuesta = await request.get(`${servicio.url}/actuator/metrics`);
      expect(respuesta.status()).toBe(200);
      expect(Array.isArray((await respuesta.json()).names)).toBe(true);
    }
    const circuitos = await request.get(`${URLS.bff}/actuator/circuitbreakers`);
    expect(circuitos.status()).toBe(200);
    expect((await circuitos.json()).circuitBreakers.lineas).toBeDefined();
  });

  test('API-OPE-04 no se expone nada más (env y beans → 404)', async ({ request }) => {
    for (const servicio of SERVICIOS) {
      expect((await request.get(`${servicio.url}/actuator/env`)).status()).toBe(404);
      expect((await request.get(`${servicio.url}/actuator/beans`)).status()).toBe(404);
    }
  });

  test('API-OPE-05 OpenAPI: título y versión', async ({ request }) => {
    for (const servicio of SERVICIOS) {
      const respuesta = await request.get(`${servicio.url}/v3/api-docs`);
      expect(respuesta.status()).toBe(200);
      const info = (await respuesta.json()).info;
      expect(info.title).toBe(servicio.titulo);
      expect(info.version).toBe('0.1.0');
    }
  });

  test('API-OPE-06 OpenAPI: endpoint y errores documentados', async ({ request }) => {
    const clientes = await (await request.get(`${URLS.clientes}/v3/api-docs`)).json();
    for (const codigo of ['200', '400', '404']) {
      expect(clientes.paths['/clientes/{id}'].get.responses[codigo]).toBeDefined();
    }

    const lineas = await (await request.get(`${URLS.lineas}/v3/api-docs`)).json();
    for (const codigo of ['200', '400', '500']) {
      expect(lineas.paths['/clientes/{clienteId}/lineas'].get.responses[codigo]).toBeDefined();
    }

    const bff = await (await request.get(`${URLS.bff}/v3/api-docs`)).json();
    for (const codigo of ['200', '400', '404', '503', '500']) {
      expect(bff.paths['/bff/consumo/{clienteId}'].get.responses[codigo]).toBeDefined();
    }
  });

  test('API-OPE-07 Swagger UI disponible', async ({ request }) => {
    for (const servicio of SERVICIOS) {
      const respuesta = await request.get(`${servicio.url}/swagger-ui.html`);
      expect(respuesta.status()).toBe(200);
      expect(await respuesta.text()).toContain('Swagger UI');
    }
  });
});
