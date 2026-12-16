import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RecargaService } from '../compartido/recarga.service';
import { RemotoNoDisponiblePage } from './remoto-no-disponible.page';

describe('RemotoNoDisponiblePage', () => {
  const recargar = vi.fn();

  beforeEach(() => {
    recargar.mockReset();
    TestBed.configureTestingModule({
      imports: [RemotoNoDisponiblePage],
      providers: [{ provide: RecargaService, useValue: { recargar } }],
    });
  });

  it('informa que el módulo no está disponible', async () => {
    const fixture = TestBed.createComponent(RemotoNoDisponiblePage);
    await fixture.whenStable();
    const html: HTMLElement = fixture.nativeElement;

    expect(html.querySelector('h1')?.textContent).toContain(
      'El módulo no está disponible en este momento',
    );
  });

  it('recarga la página completa al pulsar "Reintentar"', async () => {
    const fixture = TestBed.createComponent(RemotoNoDisponiblePage);
    await fixture.whenStable();
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');

    expect(boton.textContent?.trim()).toBe('Reintentar');
    boton.click();

    expect(recargar).toHaveBeenCalledTimes(1);
  });
});
