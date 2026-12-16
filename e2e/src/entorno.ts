import { execFileSync } from 'node:child_process';
import path from 'node:path';

/**
 * URLs bajo prueba y ayudantes de docker compose (guía §5 y §7).
 * Todas las URLs salen de variables de entorno con valor por defecto; nada quemado.
 */

/** Raíz del monorepo: la carpeta e2e/ está justo debajo. Permite sobrescribirla con E2E_REPO_ROOT. */
const RAIZ_REPO = process.env.E2E_REPO_ROOT ?? path.resolve(__dirname, '..', '..');

export const URLS = {
  shell: process.env.E2E_SHELL_URL ?? 'http://localhost:4200',
  remote: process.env.E2E_REMOTE_URL ?? 'http://localhost:4201',
  bff: process.env.E2E_BFF_URL ?? 'http://localhost:8081',
  clientes: process.env.E2E_CLIENTES_URL ?? 'http://localhost:9001',
  lineas: process.env.E2E_LINEAS_URL ?? 'http://localhost:9002',
} as const;

const ARCHIVOS_COMPOSE = (process.env.E2E_COMPOSE_FILE ?? 'docker-compose.yml:docker-compose.prod.yml')
  .split(':')
  .map((archivo) => archivo.trim())
  .filter(Boolean);

const VERSION = process.env.E2E_VERSION ?? 'v0.1.0';

/** Entorno determinista de ms-lineas: sin retraso y sin fallos (guía §7). */
export const LINEAS_SANAS = {
  LINEAS_RETRASO_MAXIMO: '0s',
  LINEAS_TASA_FALLO: '0.0',
} as const;

/** Ejecuta `docker compose` desde la raíz del repo usando los archivos de E2E_COMPOSE_FILE. */
function compose(args: string[], env: Record<string, string> = {}): string {
  const banderas = ARCHIVOS_COMPOSE.flatMap((archivo) => ['-f', archivo]);
  return execFileSync('docker', ['compose', ...banderas, ...args], {
    cwd: RAIZ_REPO,
    encoding: 'utf8',
    env: { ...process.env, VERSION, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

/** Detiene un contenedor sin eliminarlo. */
export function detenerServicio(nombre: string): void {
  compose(['stop', nombre]);
}

/** Arranca un contenedor previamente detenido (conserva su configuración). */
export function iniciarServicio(nombre: string): void {
  compose(['start', nombre]);
}

/** Recrea un contenedor aplicando variables de entorno nuevas (p. ej. LINEAS_TASA_FALLO). */
export function recrearServicio(nombre: string, env: Record<string, string> = {}): void {
  compose(['up', '-d', '--no-deps', '--force-recreate', nombre], env);
}

export interface EstadoServicio {
  servicio: string;
  salud: string;
  estado: string;
}

/** Devuelve el estado de los servicios (compose ps). */
export function estadoServicios(): EstadoServicio[] {
  const salida = compose(['ps', '--format', 'json']);
  return salida
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean)
    .map((linea) => {
      const dato = JSON.parse(linea) as { Service?: string; Health?: string; State?: string };
      return { servicio: dato.Service ?? '', salud: dato.Health ?? '', estado: dato.State ?? '' };
    });
}

/** Espera a que un servicio quede `healthy`. */
export async function esperarSaludable(nombre: string, tiempoMaximoMs = 120_000): Promise<void> {
  const inicio = Date.now();
  while (Date.now() - inicio < tiempoMaximoMs) {
    const servicio = estadoServicios().find((s) => s.servicio === nombre);
    if (servicio?.salud === 'healthy') return;
    await new Promise((resolver) => setTimeout(resolver, 1000));
  }
  throw new Error(`El servicio ${nombre} no quedó healthy en ${tiempoMaximoMs} ms`);
}

/** Espera a que una URL responda con 2xx. */
export async function esperarUrl(url: string, tiempoMaximoMs = 60_000): Promise<void> {
  const inicio = Date.now();
  while (Date.now() - inicio < tiempoMaximoMs) {
    try {
      const respuesta = await fetch(url);
      if (respuesta.ok) return;
    } catch {
      // Aún no disponible; se reintenta.
    }
    await new Promise((resolver) => setTimeout(resolver, 500));
  }
  throw new Error(`La URL ${url} no respondió en ${tiempoMaximoMs} ms`);
}

/**
 * Espera a que el BFF vuelva a responder consumo normal (`consumoDisponible === true`) **y** a que el
 * circuit breaker `lineas` esté en `CLOSED`. No basta con una respuesta normal: en `HALF_OPEN` el circuito
 * solo admite unas pocas llamadas de prueba y rechaza (degrada) las demás, lo que haría fallar a las pruebas
 * que se ejecuten después en paralelo. Cada consulta de consumo impulsa la transición HALF_OPEN → CLOSED.
 */
export async function esperarConsumoNormal(
  urlBff = URLS.bff,
  tiempoMaximoMs = 60_000,
): Promise<void> {
  const inicio = Date.now();
  let ultimoEstado = 'desconocido';
  while (Date.now() - inicio < tiempoMaximoMs) {
    try {
      const consumo = await fetch(`${urlBff}/bff/consumo/1`);
      const cuerpo = (await consumo.json()) as { consumoDisponible?: boolean };
      const circuitos = await fetch(`${urlBff}/actuator/circuitbreakers`);
      const estado = (await circuitos.json()) as {
        circuitBreakers?: Record<string, { state?: string }>;
      };
      ultimoEstado = estado.circuitBreakers?.lineas?.state ?? 'desconocido';
      if (cuerpo.consumoDisponible === true && ultimoEstado === 'CLOSED') return;
    } catch {
      // Aún no disponible; se reintenta.
    }
    await new Promise((resolver) => setTimeout(resolver, 1000));
  }
  throw new Error(
    `El BFF no volvió a consumo normal con el circuito CLOSED en ${tiempoMaximoMs} ms (estado: ${ultimoEstado})`,
  );
}
