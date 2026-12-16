import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { vi } from 'vitest';
import { RecargaService } from './compartido/recarga.service';
import { cargarRutasConsumo, routes } from './app.routes';

vi.mock('@angular-architects/native-federation', () => ({ loadRemoteModule: vi.fn() }));

@Component({ template: '<h1>Consumo remoto</h1>' })
class ConsumoRemotoFalso {}

describe('rutas del shell', () => {
  const remoto = vi.mocked(loadRemoteModule);
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    remoto.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: RecargaService, useValue: { recargar: vi.fn() } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  function texto(): string {
    return (harness.routeNativeElement as HTMLElement).textContent ?? '';
  }

  it('redirige la raíz a /consumo conservando el query param', async () => {
    remoto.mockResolvedValue({
      CONSUMO_ROUTES: [{ path: '', component: ConsumoRemotoFalso }] satisfies Routes,
    });

    await harness.navigateByUrl('/?cliente=2');

    expect(TestBed.inject(Router).url).toBe('/consumo?cliente=2');
    expect(texto()).toContain('Consumo remoto');
  });

  it('carga las rutas del remote "mf-consumo" desde "./routes"', async () => {
    remoto.mockResolvedValue({
      CONSUMO_ROUTES: [{ path: '', component: ConsumoRemotoFalso }] satisfies Routes,
    });

    await harness.navigateByUrl('/consumo');

    expect(remoto).toHaveBeenCalledWith('mf-consumo', './routes');
    expect(texto()).toContain('Consumo remoto');
  });

  it('muestra "El módulo no está disponible" con "Reintentar" si el remote falla', async () => {
    remoto.mockRejectedValue(new Error('remote caído'));

    await harness.navigateByUrl('/consumo');

    expect(texto()).toContain('El módulo no está disponible en este momento');
    expect(texto()).toContain('Reintentar');
  });

  it('cargarRutasConsumo devuelve una ruta local de respaldo ante un fallo', async () => {
    remoto.mockRejectedValue(new Error('remote caído'));

    const rutas = await cargarRutasConsumo();

    expect(rutas).toHaveLength(1);
    expect(rutas[0].path).toBe('');
  });

  it('/facturas muestra "Próximamente"', async () => {
    await harness.navigateByUrl('/facturas');

    expect(texto()).toContain('Próximamente');
  });

  it('una ruta desconocida muestra "Página no encontrada"', async () => {
    await harness.navigateByUrl('/no-existe');

    expect(texto()).toContain('Página no encontrada');
  });
});
