/**
 * Datos semilla y textos esperados de MiTelco (spec §4, §5 y §6).
 * Única fuente de los valores que verifican las pruebas; no repetirlos en cada prueba.
 */

export interface Cliente {
  readonly id: string;
  readonly nombre: string;
  readonly documento: string;
  readonly email: string;
  readonly documentoEnmascarado: string;
}

function enmascarar(documento: string): string {
  return `****${documento.slice(-4)}`;
}

export const CLIENTES: readonly Cliente[] = [
  {
    id: '1',
    nombre: 'Ana Quispe',
    documento: '45879632',
    email: 'ana.quispe@mitelco.dev',
    documentoEnmascarado: enmascarar('45879632'),
  },
  {
    id: '2',
    nombre: 'Luis Mamani',
    documento: '70123456',
    email: 'luis.mamani@mitelco.dev',
    documentoEnmascarado: enmascarar('70123456'),
  },
  {
    id: '3',
    nombre: 'Rosa Huamán',
    documento: '10293847',
    email: 'rosa.huaman@mitelco.dev',
    documentoEnmascarado: enmascarar('10293847'),
  },
  {
    id: '4',
    nombre: 'Carlos Rojas',
    documento: '08765432',
    email: 'carlos.rojas@mitelco.dev',
    documentoEnmascarado: enmascarar('08765432'),
  },
];

/** Opciones del selector de demostración del shell (spec §6.1). */
export const CLIENTES_DEMO = [
  { id: '1', nombre: 'Ana Quispe' },
  { id: '2', nombre: 'Luis Mamani' },
  { id: '3', nombre: 'Rosa Huamán' },
  { id: '4', nombre: 'Carlos Rojas' },
  { id: '99', nombre: 'Cliente inexistente' },
] as const;

export type Nivel = 'normal' | 'advertencia' | 'critico';

export interface LineaEsperada {
  readonly numero: string;
  readonly numeroFormateado: string;
  readonly tipo: 'POSTPAGO' | 'PREPAGO';
  readonly tipoEtiqueta: 'Postpago' | 'Prepago';
  readonly plan: string;
  readonly datosUsadosGB: number;
  readonly datosTotalesGB: number;
  readonly minutosUsados: number;
  readonly porcentaje: number;
  readonly porcentajeTexto: string;
  readonly nivel: Nivel;
  readonly segmentosLlenos: number;
  readonly textoDatos: string;
  readonly textoMinutos: string;
}

/** Líneas esperadas por cliente (spec §4). El cliente 3 no tiene líneas. */
export const LINEAS: Readonly<Record<string, readonly LineaEsperada[]>> = {
  '1': [
    {
      numero: '987654321',
      numeroFormateado: '987 654 321',
      tipo: 'POSTPAGO',
      tipoEtiqueta: 'Postpago',
      plan: 'Postpago Ilimitado 69.90',
      datosUsadosGB: 18.5,
      datosTotalesGB: 40.0,
      minutosUsados: 320,
      porcentaje: 46.3,
      porcentajeTexto: '46.3',
      nivel: 'normal',
      segmentosLlenos: 9,
      textoDatos: '18.5 GB de 40.0 GB usados',
      textoMinutos: '320 min',
    },
    {
      numero: '912345678',
      numeroFormateado: '912 345 678',
      tipo: 'PREPAGO',
      tipoEtiqueta: 'Prepago',
      plan: 'Prepago Recarga 10',
      datosUsadosGB: 2.1,
      datosTotalesGB: 3.0,
      minutosUsados: 45,
      porcentaje: 70.0,
      porcentajeTexto: '70.0',
      nivel: 'advertencia',
      segmentosLlenos: 14,
      textoDatos: '2.1 GB de 3.0 GB usados',
      textoMinutos: '45 min',
    },
  ],
  '2': [
    {
      numero: '945612378',
      numeroFormateado: '945 612 378',
      tipo: 'POSTPAGO',
      tipoEtiqueta: 'Postpago',
      plan: 'Postpago Plus 49.90',
      datosUsadosGB: 9.5,
      datosTotalesGB: 10.0,
      minutosUsados: 120,
      porcentaje: 95.0,
      porcentajeTexto: '95.0',
      nivel: 'critico',
      segmentosLlenos: 19,
      textoDatos: '9.5 GB de 10.0 GB usados',
      textoMinutos: '120 min',
    },
  ],
  '3': [],
  '4': [
    {
      numero: '956781234',
      numeroFormateado: '956 781 234',
      tipo: 'POSTPAGO',
      tipoEtiqueta: 'Postpago',
      plan: 'Plan Solo Voz 19.90',
      datosUsadosGB: 0.0,
      datosTotalesGB: 0.0,
      minutosUsados: 410,
      porcentaje: 0.0,
      porcentajeTexto: '0.0',
      nivel: 'normal',
      segmentosLlenos: 0,
      textoDatos: '0.0 GB de 0.0 GB usados',
      textoMinutos: '410 min',
    },
  ],
};

/** Textos de la interfaz que se verifican (spec §6). */
export const TEXTO_UI = {
  cargando: 'Cargando tu consumo…',
  sinLineas: 'No tienes líneas registradas.',
  noDisponible: 'Tu consumo no está disponible en este momento. Inténtalo en unos minutos.',
  error: 'No pudimos cargar tu información.',
  reintentar: 'Reintentar',
  sinDatosIncluidos: 'Sin datos incluidos',
  listaLineas: 'Líneas y consumo del mes',
  clienteNoEncontrado: (id: string): string => `No encontramos al cliente ${id}.`,
  saludo: (nombre: string): string => `Hola, ${nombre}`,
  documento: (documentoEnmascarado: string): string => `Documento ${documentoEnmascarado}`,
  // Shell
  marca: 'MiTelco',
  navegacion: 'Principal',
  consumo: 'Mi consumo',
  facturas: 'Mis facturas',
  selectorEtiqueta: 'Cliente de demostración',
  remotoNoDisponibleTitulo: 'El módulo no está disponible en este momento',
  remotoNoDisponibleDetalle: 'No pudimos cargar esta sección. Vuelve a intentarlo en unos minutos.',
  proximamenteTitulo: 'Próximamente',
  proximamenteDetalle: 'Estamos preparando esta sección.',
  noEncontradaTitulo: 'Página no encontrada',
  noEncontradaDetalle: 'La dirección que buscas no existe en MiTelco.',
} as const;

export const TITULO = {
  consumo: 'Mi consumo · MiTelco',
  facturas: 'Mis facturas · MiTelco',
  noEncontrada: 'Página no encontrada · MiTelco',
} as const;

/** URI base de los `type` de ProblemDetail (spec §5). */
export const TIPO_ERROR = {
  parametroInvalido: 'https://mitelco.dev/errores/parametro-invalido',
  clienteNoEncontrado: 'https://mitelco.dev/errores/cliente-no-encontrado',
  servicioNoDisponible: 'https://mitelco.dev/errores/servicio-no-disponible',
  errorInterno: 'https://mitelco.dev/errores/error-interno',
} as const;

export const TITULO_ERROR = {
  parametroInvalido: 'Parámetro inválido',
  clienteNoEncontrado: 'Cliente no encontrado',
  servicioNoDisponible: 'Servicio no disponible',
  errorInterno: 'Error interno',
} as const;

export const MENSAJE_DEGRADADO =
  'Tu consumo no está disponible en este momento. Inténtalo en unos minutos.';

export const DETALLE_SERVICIO_NO_DISPONIBLE =
  'No pudimos obtener los datos del cliente. Inténtalo más tarde.';

/** Cabecera de correlación tal como la expone el cliente HTTP (Playwright la devuelve en minúsculas). */
export const CABECERA_CORRELACION = 'x-correlation-id';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Errores de consola/red esperados en casos concretos (guía §8). Se pasan a la fixture
 * mediante `permitirErrores`. Los de fuente tipográfica ya los excluye la propia fixture.
 */
export const ERRORES_ESPERADOS = {
  /** La petición 404 del cliente inexistente deja esta línea en consola. */
  recurso404: /the server responded with a status of 404/,
  recurso400: /the server responded with a status of 400/,
  recurso503: /the server responded with a status of 503/,
  /** Fallo de red simulado (route.abort) al BFF. */
  redFallida: /net::ERR_FAILED/,
} as const;
