import { defineConfig, devices } from '@playwright/test';
import { URLS } from './src/entorno';

/**
 * Configuración de las pruebas E2E de MiTelco (guía §6).
 * Cuatro proyectos: `api` (sin navegador), `ui-escritorio`, `ui-movil` (solo responsive)
 * y `resiliencia` (1 worker, se ejecuta al final porque modifica el entorno).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }], ['github']]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'es-PE',
    timezoneId: 'America/Lima',
  },
  expect: { timeout: 7000 },
  timeout: 30000,

  projects: [
    {
      name: 'api',
      testMatch: 'api/*.spec.ts',
      // Sin navegador: solo la fixture `request` con URLs absolutas desde entorno.ts.
    },
    {
      name: 'ui-escritorio',
      testMatch: 'ui/*.spec.ts',
      testIgnore: 'ui/responsive.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: URLS.shell },
    },
    {
      name: 'ui-movil',
      testMatch: 'ui/responsive.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: URLS.shell,
        viewport: { width: 375, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'resiliencia',
      testMatch: 'resiliencia/*.spec.ts',
      fullyParallel: false,
      workers: 1,
      timeout: 60000,
      dependencies: ['api', 'ui-escritorio', 'ui-movil'],
      use: { ...devices['Desktop Chrome'], baseURL: URLS.shell },
    },
  ],
});
