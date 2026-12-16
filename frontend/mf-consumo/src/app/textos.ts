// Textos de la interfaz de mf-consumo (spec §11.6). Los textos con variables son funciones.
export const TEXTOS = {
  consumo: {
    cargando: 'Cargando tu consumo…',
    saludo: (nombre: string) => `Hola, ${nombre}`,
    documento: (documentoEnmascarado: string) => `Documento ${documentoEnmascarado}`,
    sinLineas: 'No tienes líneas registradas.',
    noDisponible: 'Tu consumo no está disponible en este momento. Inténtalo en unos minutos.',
    clienteNoEncontrado: (clienteId: string) => `No encontramos al cliente ${clienteId}.`,
    error: 'No pudimos cargar tu información.',
    reintentar: 'Reintentar',
    listaLineas: 'Líneas y consumo del mes',
    sinDatosIncluidos: 'Sin datos incluidos',
    tipoLinea: {
      POSTPAGO: 'Postpago',
      PREPAGO: 'Prepago',
    },
    porcentaje: (valor: string) => `${valor} %`,
    datosUsados: (usados: string, totales: string) => `${usados} GB de ${totales} GB usados`,
    minutos: (cantidad: number) => `${cantidad} min`,
    medidorAccesible: (valor: string) => `${valor} % de datos usados`,
  },
} as const;
