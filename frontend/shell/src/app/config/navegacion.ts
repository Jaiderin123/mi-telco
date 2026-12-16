import { TEXTOS } from '../textos';

/** Segmentos de ruta del shell. */
export const RUTAS = {
  consumo: 'consumo',
  facturas: 'facturas',
} as const;

/** Query param con el que el shell comunica el cliente al remote (la URL es el único canal). */
export const PARAM_CLIENTE = 'cliente';

/** Cliente asumido cuando la URL no trae `cliente`. */
export const CLIENTE_POR_DEFECTO = '1';

/** Nombre y módulo expuesto del remote de consumo, según `federation.manifest.json`. */
export const REMOTO_CONSUMO = {
  nombre: 'mf-consumo',
  modulo: './routes',
} as const;

export interface ItemNavegacion {
  readonly ruta: string;
  readonly texto: string;
}

export const ITEMS_NAVEGACION: readonly ItemNavegacion[] = [
  { ruta: `/${RUTAS.consumo}`, texto: TEXTOS.navegacion.consumo },
  { ruta: `/${RUTAS.facturas}`, texto: TEXTOS.navegacion.facturas },
];
