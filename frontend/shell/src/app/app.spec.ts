import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { CLIENTES_DEMO } from './config/clientes-demo';
import { TEXTOS } from './textos';

@Component({ template: '<p>Contenido de prueba</p>' })
class PaginaFalsa {}

describe('App', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'consumo', component: PaginaFalsa },
          { path: 'facturas', component: PaginaFalsa },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/consumo');
  });

  function renderizar() {
    const fixture = TestBed.createComponent(App);
    return fixture;
  }

  it('renderiza los landmarks header, nav y main', async () => {
    const fixture = renderizar();
    await fixture.whenStable();
    const html: HTMLElement = fixture.nativeElement;

    expect(html.querySelector('header')).toBeTruthy();
    expect(html.querySelector('header nav')).toBeTruthy();
    expect(html.querySelector('main')).toBeTruthy();
    expect(html.querySelector('header')?.textContent).toContain(TEXTOS.marca);
  });

  it('muestra los enlaces de navegación y marca el activo', async () => {
    const fixture = renderizar();
    await fixture.whenStable();
    const enlaces = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('nav a'),
    );

    expect(enlaces.map((a) => a.textContent?.trim())).toEqual(['Mi consumo', 'Mis facturas']);
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(['/consumo', '/facturas']);
    expect(enlaces[0].classList).toContain('activo');
    expect(enlaces[0].getAttribute('aria-current')).toBe('page');
    expect(enlaces[1].classList).not.toContain('activo');
  });

  it('incluye el selector "Cliente de demostración" con los clientes del catálogo', async () => {
    const fixture = renderizar();
    await fixture.whenStable();
    const html: HTMLElement = fixture.nativeElement;
    const opciones = Array.from(html.querySelectorAll('select option')).map((o) =>
      o.textContent?.trim(),
    );

    expect(html.querySelector('label')?.textContent).toContain('Cliente de demostración');
    expect(opciones).toEqual([
      '1 · Ana Quispe',
      '2 · Luis Mamani',
      '3 · Rosa Huamán',
      '4 · Carlos Rojas',
      '99 · Cliente inexistente',
    ]);
    expect(opciones).toHaveLength(CLIENTES_DEMO.length);
  });
});
