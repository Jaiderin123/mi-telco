import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ConsumoCliente } from './consumo.model';
import { ConsumoPage } from './consumo.page';
import { ConsumoService } from './consumo.service';
import { BFF_CONSUMO_URL } from './consumo.tokens';

const BFF = 'http://bff.test';

const CLIENTE_ANA = { id: '1', nombre: 'Ana Quispe', documentoEnmascarado: '****9632' };

const CONSUMO_OK: ConsumoCliente = {
  cliente: CLIENTE_ANA,
  consumoDisponible: true,
  mensaje: null,
  lineas: [
    {
      numero: '987654321',
      tipo: 'POSTPAGO',
      plan: 'Postpago Ilimitado 69.90',
      datosUsadosGB: 18.5,
      datosTotalesGB: 40,
      porcentajeDatosUsados: 46.3,
      minutosUsados: 320,
    },
    {
      numero: '912345678',
      tipo: 'PREPAGO',
      plan: 'Prepago Recarga 10',
      datosUsadosGB: 2.1,
      datosTotalesGB: 3,
      porcentajeDatosUsados: 70,
      minutosUsados: 45,
    },
  ],
};

describe('ConsumoPage', () => {
  let http: HttpTestingController;
  let queryParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  function crear(cliente?: string) {
    queryParams = new BehaviorSubject(convertToParamMap(cliente ? { cliente } : {}));
    TestBed.configureTestingModule({
      imports: [ConsumoPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BFF_CONSUMO_URL, useValue: BFF },
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParams } },
        ConsumoService,
      ],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.createComponent(ConsumoPage);
  }

  afterEach(() => http.verify());

  it('muestra "Cargando" y luego el saludo y una fila por línea', async () => {
    const fixture = crear();
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const peticion = http.expectOne(`${BFF}/bff/consumo/1`);
    expect(html.textContent).toContain('Cargando tu consumo…');

    peticion.flush(CONSUMO_OK);
    await fixture.whenStable();

    expect(html.querySelector('h1')?.textContent).toContain('Hola, Ana Quispe');
    expect(html.textContent).toContain('Documento ****9632');
    expect(html.querySelectorAll('app-fila-linea')).toHaveLength(2);
    expect(html.textContent).toContain('987 654 321');
    expect(html.textContent).toContain('912 345 678');
    expect(html.querySelector('[role="status"]')).toBeNull();
  });

  it('degradado: datos del cliente y aviso con el mensaje del BFF, sin panel', async () => {
    const fixture = crear();
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne(`${BFF}/bff/consumo/1`).flush({
      cliente: CLIENTE_ANA,
      consumoDisponible: false,
      mensaje: 'Tu consumo no está disponible en este momento. Inténtalo en unos minutos.',
      lineas: [],
    });
    await fixture.whenStable();

    expect(html.textContent).toContain('Hola, Ana Quispe');
    expect(html.querySelector('[role="status"]')?.textContent).toContain('no está disponible');
    expect(html.querySelector('.panel')).toBeNull();
    expect(html.textContent).not.toContain('No tienes líneas registradas.');
  });

  it('sin líneas: datos del cliente y "No tienes líneas registradas."', async () => {
    const fixture = crear('3');
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne(`${BFF}/bff/consumo/3`).flush({
      cliente: { id: '3', nombre: 'Rosa Huamán', documentoEnmascarado: '****3847' },
      consumoDisponible: true,
      mensaje: null,
      lineas: [],
    });
    await fixture.whenStable();

    expect(html.textContent).toContain('Hola, Rosa Huamán');
    expect(html.textContent).toContain('No tienes líneas registradas.');
    expect(html.querySelector('[role="status"]')).toBeNull();
  });

  it('404: "No encontramos al cliente {id}."', async () => {
    const fixture = crear('99');
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http
      .expectOne(`${BFF}/bff/consumo/99`)
      .flush({ status: 404 }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(html.querySelector('h1')?.textContent).toContain('No encontramos al cliente 99.');
    expect(html.querySelector('button')).toBeNull();
  });

  it.each([400, 503, 0])(
    'error %s: mensaje y botón Reintentar que repite la consulta',
    async (status) => {
      const fixture = crear();
      const html = fixture.nativeElement as HTMLElement;
      await fixture.whenStable();
      const fallo = http.expectOne(`${BFF}/bff/consumo/1`);
      if (status === 0) {
        fallo.error(new ProgressEvent('error'));
      } else {
        fallo.flush({ status }, { status, statusText: 'Error' });
      }
      await fixture.whenStable();

      expect(html.querySelector('h1')?.textContent).toContain('No pudimos cargar tu información.');
      const boton = html.querySelector('button')!;
      expect(boton.textContent).toContain('Reintentar');

      boton.click();
      await fixture.whenStable();
      expect(html.textContent).toContain('Cargando tu consumo…');
      http.expectOne(`${BFF}/bff/consumo/1`).flush(CONSUMO_OK);
      await fixture.whenStable();
      expect(html.querySelector('h1')?.textContent).toContain('Hola, Ana Quispe');
    },
  );

  it('al cambiar el query param cliente vuelve a consultar mostrando "Cargando"', async () => {
    const fixture = crear('1');
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    http.expectOne(`${BFF}/bff/consumo/1`).flush(CONSUMO_OK);
    await fixture.whenStable();

    queryParams.next(convertToParamMap({ cliente: '2' }));
    await fixture.whenStable();
    expect(html.textContent).toContain('Cargando tu consumo…');
    http.expectOne(`${BFF}/bff/consumo/2`).flush({
      cliente: { id: '2', nombre: 'Luis Mamani', documentoEnmascarado: '****3456' },
      consumoDisponible: true,
      mensaje: null,
      lineas: [],
    });
    await fixture.whenStable();
    expect(html.querySelector('h1')?.textContent).toContain('Hola, Luis Mamani');
  });

  it('si las respuestas llegan desordenadas gana la última selección', async () => {
    const fixture = crear('1');
    const html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const primera = http.expectOne(`${BFF}/bff/consumo/1`);

    queryParams.next(convertToParamMap({ cliente: '2' }));
    await fixture.whenStable();
    const segunda = http.expectOne(`${BFF}/bff/consumo/2`);
    expect(primera.cancelled).toBe(true);

    segunda.flush({
      cliente: { id: '2', nombre: 'Luis Mamani', documentoEnmascarado: '****3456' },
      consumoDisponible: true,
      mensaje: null,
      lineas: [],
    });
    await fixture.whenStable();
    expect(html.querySelector('h1')?.textContent).toContain('Hola, Luis Mamani');
  });
});
