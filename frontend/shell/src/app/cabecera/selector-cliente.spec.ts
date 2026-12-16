import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SelectorCliente } from './selector-cliente';

@Component({ template: '' })
class PaginaFalsa {}

describe('SelectorCliente', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'consumo', component: PaginaFalsa }])],
    });
    harness = await RouterTestingHarness.create();
  });

  async function crear(url: string) {
    await harness.navigateByUrl(url);
    const fixture = TestBed.createComponent(SelectorCliente);
    await fixture.whenStable();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    return { fixture, select };
  }

  function elegir(select: HTMLSelectElement, valor: string) {
    select.value = valor;
    select.dispatchEvent(new Event('change'));
  }

  it('selecciona el cliente 1 cuando la URL no trae "cliente"', async () => {
    const { select } = await crear('/consumo');

    expect(select.value).toBe('1');
  });

  it('refleja el cliente que viene en la URL', async () => {
    const { select } = await crear('/consumo?cliente=3');

    expect(select.value).toBe('3');
  });

  it('cambia el query param "cliente" de la URL actual', async () => {
    const { fixture, select } = await crear('/consumo');

    elegir(select, '2');
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/consumo?cliente=2');
  });

  it('conserva los demás query params al cambiar de cliente', async () => {
    const { fixture, select } = await crear('/consumo?cliente=1&otro=x');

    elegir(select, '99');
    await fixture.whenStable();

    const url = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url);
    expect(url.queryParams).toEqual({ cliente: '99', otro: 'x' });
  });

  it('actualiza la selección cuando cambia la URL', async () => {
    const { fixture, select } = await crear('/consumo?cliente=2');

    await harness.navigateByUrl('/consumo?cliente=4');
    await fixture.whenStable();

    expect(select.value).toBe('4');
  });
});
