/** Espejo del contrato del BFF `GET /bff/consumo/{clienteId}` (docs/12-especificacion.md §5.3). */
export type TipoLinea = 'POSTPAGO' | 'PREPAGO';

export interface ClienteResumen {
  id: string;
  nombre: string;
  documentoEnmascarado: string;
}

export interface LineaConsumo {
  numero: string;
  tipo: TipoLinea;
  plan: string;
  datosUsadosGB: number;
  datosTotalesGB: number;
  porcentajeDatosUsados: number;
  minutosUsados: number;
}

export interface ConsumoCliente {
  cliente: ClienteResumen;
  consumoDisponible: boolean;
  mensaje: string | null;
  lineas: LineaConsumo[];
}

/** Niveles del medidor según el porcentaje de datos usados. */
export type NivelConsumo = 'normal' | 'advertencia' | 'critico';
