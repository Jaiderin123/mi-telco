import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Medidor } from './medidor';

describe('Medidor', () => {
  let fixture: ComponentFixture<Medidor>;

  async function render(porcentaje: number, cargando = false): Promise<HTMLElement> {
    fixture = TestBed.createComponent(Medidor);
    fixture.componentRef.setInput('porcentaje', porcentaje);
    fixture.componentRef.setInput('cargando', cargando);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [Medidor] }));

  it.each([
    [46.3, 'normal', 9],
    [70.0, 'advertencia', 14],
    [95.0, 'critico', 19],
  ])('con %s %% usa el nivel %s y llena %s segmentos', async (porcentaje, nivel, llenos) => {
    const html = await render(porcentaje);
    const medidor = html.querySelector('.medidor')!;
    expect(medidor.getAttribute('data-nivel')).toBe(nivel);
    expect(html.querySelectorAll('.segmento')).toHaveLength(20);
    expect(html.querySelectorAll('.segmento.lleno')).toHaveLength(llenos);
  });

  it('expone el progreso de forma accesible', async () => {
    const html = await render(46.3);
    const medidor = html.querySelector('.medidor')!;
    expect(medidor.getAttribute('role')).toBe('progressbar');
    expect(medidor.getAttribute('aria-valuenow')).toBe('46.3');
    expect(medidor.getAttribute('aria-valuemin')).toBe('0');
    expect(medidor.getAttribute('aria-valuemax')).toBe('100');
    expect(medidor.getAttribute('aria-valuetext')).toBe('46.3 % de datos usados');
    expect(html.querySelector('.segmento')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('en carga es un esqueleto decorativo sin segmentos llenos', async () => {
    const html = await render(0, true);
    const medidor = html.querySelector('.medidor')!;
    expect(medidor.getAttribute('role')).toBeNull();
    expect(medidor.getAttribute('aria-hidden')).toBe('true');
    expect(html.querySelectorAll('.segmento.lleno')).toHaveLength(0);
  });
});
