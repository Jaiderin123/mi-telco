# 06 · Guía Frontend (Angular 22 + Native Federation)

## 1. Conceptos de microfrontends

| Concepto | Qué es | En el proyecto |
|---|---|---|
| **Host / Shell** | App que arranca primero y carga a las demás en runtime | `shell` (:4200) |
| **Remote** | App que **expone** módulos (rutas/componentes) para que otro los cargue | `mf-consumo` (:4201) |
| **exposes** | Qué publica el remote | `'./routes'` → sus rutas |
| **shared** | Librerías compartidas (Angular, RxJS) para no descargarlas dos veces | `fromPackageJson()` (comparte lo de `package.json`) |
| **remoteEntry.json** | Metadatos que genera el build del remote (qué expone, qué comparte) | `http://localhost:4201/remoteEntry.json` |
| **Manifest** | Mapa nombre → URL del remote, leído al arrancar | `public/federation.manifest.json` del shell |
| **Import maps** | Estándar del navegador que Native Federation usa para resolver los módulos compartidos | Lo genera la librería |

**¿Por qué microfrontends?** Equipos autónomos, despliegues independientes, cada módulo de negocio con su ciclo.
**Costos:** versiones compartidas que deben alinearse, más complejidad de build/infra, UX consistente más difícil
(→ design system común), comunicación entre MFs (preferir URL/eventos, evitar acoplamiento).

## 2. Crear los proyectos

```bash
cd frontend
ng new shell      --style=scss --ssr=false --routing --skip-git --defaults --interactive=false
ng new mf-consumo --style=scss --ssr=false --routing --skip-git --defaults --interactive=false

cd shell         && ng add @angular-architects/native-federation@22.3.1 --project shell      --port 4200 --type dynamic-host --skip-confirmation
cd ../mf-consumo && ng add @angular-architects/native-federation@22.3.1 --project mf-consumo --port 4201 --type remote       --skip-confirmation
```

> ✅ Validado en el paso 0 y aplicado en el repo ([10](10-hallazgos-paso-0.md)). Tras `ng generate environments`, mover
> los `fileReplacements` del target `build` al target **`esbuild`** (si no, no se aplican). `ng new` en Angular 22 ya trae **Vitest 5**, **zoneless** y TypeScript 6.0.

El schematic (verificado con la 22.3.1):
- Crea **`federation.config.mjs`** (ESM), `tsconfig.federation.json`, `src/bootstrap.ts` y, en el host, `public/federation.manifest.json`.
- Cambia los targets `build`/`serve` de `angular.json` a `@angular-architects/native-federation:build`, que **envuelve**
  los targets originales, renombrados como `esbuild` (`@angular/build:application`) y `serve-original` (`@angular/build:dev-server`).
- Divide `main.ts` en `main.ts` (inicializa la federación) + `bootstrap.ts` (arranca Angular).
- Agrega la dependencia `@softarc/native-federation-orchestrator`.

```ts
// shell/src/main.ts (tal cual lo genera el schematic)
import { initFederation } from '@angular-architects/native-federation';

initFederation('federation.manifest.json', {
  hostRemoteEntry: { url: './remoteEntry.json' },
})
  .catch((err) => console.error(err))
  .then((_) => import('./bootstrap'))
  .catch((err) => console.error(err));
```

El remote genera lo mismo, pero con `initFederation({}, {...})` porque no carga a otros remotes.

> ¿Por qué el `import('./bootstrap')` dinámico? Porque **primero** hay que resolver qué librerías compartidas usar
> (import map) y **después** cargar Angular. Si Angular se importara estáticamente, se cargaría antes de negociar versiones.

## 3. Configurar el remote (`mf-consumo`)

```js
// mf-consumo/federation.config.mjs (generado por ng add; solo se cambia `exposes`)
import {
  withNativeFederation,
  fromPackageJson,
} from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'mf-consumo',

  exposes: {
    './routes': './src/app/consumo.routes.ts',   // el schematic pone './Component': './src/app/app.ts'
  },

  // Comparte las dependencias de package.json; @angular/* con todos sus entry points secundarios
  shared: fromPackageJson().patch(['@angular/*'], { includeSecondaries: { keepAll: true } }),

  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],

  features: {
    denseChunking: true,
    denseExternals: true,
    strictImports: false,
  },
});
```

> ⚠️ Muchos tutoriales muestran `federation.config.js` con `require` y `shareAll({ singleton, strictVersion })`: es la API
> **anterior**. La 22.x usa ESM y `fromPackageJson()`. Documentación vigente: `native-federation.com/docs/v4/angular-adapter/configuration/`.

```ts
// mf-consumo/src/app/consumo/consumo.routes.ts
// ⚠️ Trampa F1 (spec §12.2): dentro del shell NO se ejecuta el app.config.ts del remote,
// por eso TODOS sus providers van en la ruta raíz.
export const CONSUMO_ROUTES: Routes = [
  {
    path: '',
    component: ConsumoPage,
    providers: [
      provideHttpClient(withFetch()),
      { provide: BFF_CONSUMO_URL, useValue: environment.bffConsumoUrl }, // único lugar que importa environment
      ConsumoService,
    ],
  },
];
```

## 4. Configurar el shell

```json
// shell/public/federation.manifest.json
{ "mf-consumo": "http://localhost:4201/remoteEntry.json" }
```

```ts
// shell/src/app/app.routes.ts
import { loadRemoteModule } from '@angular-architects/native-federation';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: RUTAS.consumo },
  {
    path: RUTAS.consumo,
    loadChildren: () =>
      loadRemoteModule('mf-consumo', './routes')
        .then((m) => m.CONSUMO_ROUTES)
        // Si el remote está caído, rutas locales con "El módulo no está disponible" + "Reintentar"
        .catch(() => [{ path: '', component: RemotoNoDisponiblePage }]),
  },
  { path: RUTAS.facturas, component: ProximamentePage },
  { path: '**', component: PaginaNoEncontradaPage },
];
```

**Resiliencia en el frontend:** verificado en el paso 0: si el remote está caído, el shell **no se cae** (header visible),
pero sin el `.catch` la ruta queda **en blanco y sin mensaje**.

## 5. Angular moderno en `mf-consumo` (ilustrativo; la especificación manda)

```ts
// consumo.model.ts — espejo exacto del contrato del BFF (spec §5.3)
export type TipoLinea = 'POSTPAGO' | 'PREPAGO';
export interface ConsumoCliente {
  cliente: { id: string; nombre: string; documentoEnmascarado: string };
  consumoDisponible: boolean;
  mensaje: string | null;
  lineas: LineaConsumo[];
}
export interface LineaConsumo {
  numero: string; tipo: TipoLinea; plan: string; datosUsadosGB: number; datosTotalesGB: number;
  porcentajeDatosUsados: number; minutosUsados: number;
}
```

```ts
// consumo.tokens.ts y consumo.service.ts — la URL llega por InjectionToken (spec §11.5)
export const BFF_CONSUMO_URL = new InjectionToken<string>('BFF_CONSUMO_URL');

@Injectable()
export class ConsumoService {
  private readonly http = inject(HttpClient);
  private readonly bffUrl = inject(BFF_CONSUMO_URL);

  obtener(clienteId: string) {
    return this.http.get<ConsumoCliente>(`${this.bffUrl}/bff/consumo/${clienteId}`);
  }
}
```

```ts
// consumo.page.ts — contenedor: estado en signals, cliente desde la URL, "gana la última selección"
type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'ok'; datos: ConsumoCliente }
  | { tipo: 'no-encontrado'; clienteId: string }
  | { tipo: 'error' };

@Component({
  selector: 'app-consumo-page',
  imports: [FilaLinea, MensajeEstado],
  templateUrl: './consumo.page.html',
  styleUrl: './consumo.page.scss',          // aplica @include mt-tokens en :host (guía 13 §7)
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsumoPage {
  private readonly service = inject(ConsumoService);
  protected readonly textos = TEXTOS.consumo;
  private readonly reintentos = signal(0);

  private readonly clienteId = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((q) => q.get('cliente') ?? CLIENTE_POR_DEFECTO)),
    { initialValue: CLIENTE_POR_DEFECTO },
  );

  protected readonly estado = toSignal(
    toObservable(computed(() => ({ id: this.clienteId(), intento: this.reintentos() }))).pipe(
      switchMap(({ id }) =>
        this.service.obtener(id).pipe(
          map((datos): Estado => ({ tipo: 'ok', datos })),
          catchError((e: HttpErrorResponse) =>
            of<Estado>(e.status === 404 ? { tipo: 'no-encontrado', clienteId: id } : { tipo: 'error' })),
          startWith<Estado>({ tipo: 'cargando' }),
        )),
    ),
    { initialValue: { tipo: 'cargando' } as Estado },
  );

  protected reintentar() { this.reintentos.update((n) => n + 1); }
}
```

```html
<!-- consumo.page.html — textos desde TEXTOS (spec §11.6), sin literales -->
@switch (estado().tipo) { ... }
<!-- ok: <h1>{{ textos.saludo(datos.cliente.nombre) }}</h1> · documento · aviso degradado (role="status")
     entre saludo y panel · panel único con @for (linea of datos.lineas; track linea.numero) { <app-fila-linea /> }
     @empty { textos.sinLineas } -->
```

```ts
// medidor.ts — presentacional: 20 segmentos (guía 13 §4.2); umbrales desde consumo.config.ts
@Component({
  selector: 'app-medidor',
  template: `
    <div class="medidor" [attr.data-nivel]="nivel()" role="progressbar"
         aria-valuemin="0" aria-valuemax="100"
         [attr.aria-valuenow]="porcentaje()" [attr.aria-valuetext]="textoAccesible()">
      @for (lleno of segmentos(); track $index) {
        <span class="segmento" [class.lleno]="lleno" aria-hidden="true"></span>
      }
    </div>`,
  styleUrl: './medidor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Medidor {
  readonly porcentaje = input.required<number>();
  readonly nivel = computed(() => nivelDeConsumo(this.porcentaje()));        // función pura en consumo.config.ts
  readonly segmentos = computed(() => {
    const llenos = segmentosLlenos(this.porcentaje(), CONSUMO_CONFIG.segmentos); // 46.3 → 9 de 20
    return Array.from({ length: CONSUMO_CONFIG.segmentos }, (_, i) => i < llenos);
  });
  readonly textoAccesible = computed(() => TEXTOS.consumo.medidorAccesible(formatearDecimal(this.porcentaje())));
}
```

```ts
// app.config.ts del remote: solo se usa en modo standalone (puerto 4201).
// Dentro del shell manda la ruta raíz de CONSUMO_ROUTES (trampa F1).
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes)],
};
```

**Glosario rápido:**

| API | Qué es |
|---|---|
| `signal()` | Estado reactivo; se lee llamándolo `estado()` |
| `computed()` | Valor derivado y memoizado de otros signals |
| `input()` / `input.required()` | Inputs como signals (reemplazan `@Input()`) |
| `inject()` | Inyección de dependencias sin constructor |
| `toSignal()` / `toObservable()` | Puente entre RxJS y signals |
| `@if / @for / @switch` | Control flow nativo (reemplaza `*ngIf`/`*ngFor`); `@for` exige `track` |
| Standalone | Sin `NgModule`; cada componente declara sus `imports` |
| Zoneless | Detección de cambios guiada por signals, sin Zone.js |
| `httpResource()` (mención) | Alternativa declarativa para GET con signals; aquí usamos `HttpClient` por ser lo más conocido |

## 6. Prueba de componente (Vitest, runner por defecto)

```ts
// consumo.page.spec.ts — los providers replican los de la ruta (trampa F1); zoneless → whenStable (F5)
describe('ConsumoPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ConsumoPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BFF_CONSUMO_URL, useValue: 'http://bff.test' },
        ConsumoService,
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('muestra el aviso cuando el consumo no está disponible', async () => {
    const fixture = TestBed.createComponent(ConsumoPage);
    await fixture.whenStable();
    http.expectOne('http://bff.test/bff/consumo/1').flush({
      cliente: { id: '1', nombre: 'Ana Quispe', documentoEnmascarado: '****9632' },
      consumoDisponible: false,
      mensaje: 'Tu consumo no está disponible en este momento. Inténtalo en unos minutos.',
      lineas: [],
    });
    await fixture.whenStable();

    const html: HTMLElement = fixture.nativeElement;
    expect(html.textContent).toContain('Ana Quispe');
    expect(html.querySelector('[role="status"]')?.textContent).toContain('no está disponible');
  });

  afterEach(() => http.verify());
});
```

Correr: `ng test` (interactivo) o `ng test --watch=false` (CI).

> ⚠️ En un proyecto con Native Federation, `ng test` avisa que su `buildTarget` (`native-federation:build`) no está soportado.
> Solución verificada: apuntar las pruebas al target esbuild interno en `angular.json`:
>
> ```json
> "test": { "builder": "@angular/build:unit-test", "options": { "buildTarget": "mf-consumo:esbuild:development" } }
> ```

## 7. Consideraciones de diseño

- **URL del BFF por ambiente y textos de UI:** ver [12 §11.5–11.6](12-especificacion.md#115-frontend-configuración): `environment.*.ts` + `InjectionToken`, y textos centralizados en `src/app/textos.ts`.
- **Compartir estado entre MFs:** evitarlo. Preferir la URL (`/consumo?cliente=1`), eventos del navegador o un servicio
  *singleton* compartido solo si es imprescindible.
- **Versionado:** si shell y remote usan versiones incompatibles de Angular compartido, la carga falla o se duplica
  Angular → por eso conviene alinear versiones entre equipos (y fijar la misma versión de Native Federation en todos).
- **CORS de los remotes:** el dev server del remote responde `Access-Control-Allow-Origin: *` (verificado). En producción
  (S3/CloudFront) hay que configurar CORS para que el dominio del shell pueda descargar `remoteEntry.json` y los chunks.
