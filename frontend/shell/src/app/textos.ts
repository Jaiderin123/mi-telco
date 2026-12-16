/** Textos de la interfaz del shell (docs/12-especificacion.md §11.6). */
export const TEXTOS = {
  marca: 'MiTelco',
  saltarAlContenido: 'Saltar al contenido',
  navegacion: {
    etiqueta: 'Principal',
    consumo: 'Mi consumo',
    facturas: 'Mis facturas',
  },
  selector: {
    etiqueta: 'Cliente de demostración',
  },
  titulos: {
    consumo: 'Mi consumo · MiTelco',
    facturas: 'Mis facturas · MiTelco',
    noEncontrada: 'Página no encontrada · MiTelco',
  },
  remotoNoDisponible: {
    titulo: 'El módulo no está disponible en este momento',
    detalle: 'No pudimos cargar esta sección. Vuelve a intentarlo en unos minutos.',
    reintentar: 'Reintentar',
  },
  proximamente: {
    titulo: 'Próximamente',
    detalle: 'Estamos preparando esta sección.',
  },
  noEncontrada: {
    titulo: 'Página no encontrada',
    detalle: 'La dirección que buscas no existe en MiTelco.',
  },
} as const;
