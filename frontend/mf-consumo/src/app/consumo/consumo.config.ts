/** Valores de negocio de la pantalla "Mi consumo" (spec §6.2 y guía visual 13 §4.2). */
export const CONSUMO_CONFIG = {
  /** Nombre del query param con el que el shell indica el cliente de demostración. */
  parametroCliente: 'cliente',
  /** Cliente que se asume cuando la URL no trae el parámetro. */
  clientePorDefecto: '1',
  /** Porcentaje desde el cual el medidor pasa a nivel advertencia. */
  umbralAdvertencia: 70,
  /** Porcentaje desde el cual el medidor pasa a nivel crítico. */
  umbralCritico: 90,
  /** Segmentos del medidor (cada uno representa 100 / segmentos %). */
  segmentos: 20,
} as const;
