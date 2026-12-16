import { TestBed } from '@angular/core/testing';
import { LineaConsumo } from '../consumo.model';
import { FilaLinea } from './fila-linea';

const LINEA: LineaConsumo = {
  numero: '987654321',
  tipo: 'POSTPAGO',
  plan: 'Postpago Ilimitado 69.90',
  datosUsadosGB: 18.5,
  datosTotalesGB: 40,
  porcentajeDatosUsados: 46.3,
  minutosUsados: 320,
};

async function render(linea: LineaConsumo): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(FilaLinea);
  fixture.componentRef.setInput('linea', linea);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('FilaLinea', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [FilaLinea] }));

  it('muestra número, tipo, plan, porcentaje, datos y minutos formateados', async () => {
    const html = await render(LINEA);
    const texto = html.textContent!;
    expect(texto).toContain('987 654 321');
    expect(texto).toContain('Postpago');
    expect(texto).toContain('Postpago Ilimitado 69.90');
    expect(texto).toContain('46.3 %');
    expect(texto).toContain('18.5 GB de 40.0 GB usados');
    expect(texto).toContain('320 min');
    expect(html.querySelector('[role="progressbar"]')).not.toBeNull();
  });

  it('sin datos incluidos reemplaza el medidor y el porcentaje', async () => {
    const html = await render({
      ...LINEA,
      numero: '956781234',
      plan: 'Plan Solo Voz 19.90',
      datosUsadosGB: 0,
      datosTotalesGB: 0,
      porcentajeDatosUsados: 0,
      minutosUsados: 410,
    });
    expect(html.textContent).toContain('Sin datos incluidos');
    expect(html.textContent).toContain('410 min');
    expect(html.querySelector('[role="progressbar"]')).toBeNull();
    expect(html.querySelector('.porcentaje')).toBeNull();
  });
});
