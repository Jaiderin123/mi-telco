/** Cliente de demostración que simula la "sesión" del portal (el MVP no tiene autenticación). */
export interface ClienteDemo {
  readonly id: string;
  readonly nombre: string;
}

export const CLIENTES_DEMO: readonly ClienteDemo[] = [
  { id: '1', nombre: 'Ana Quispe' },
  { id: '2', nombre: 'Luis Mamani' },
  { id: '3', nombre: 'Rosa Huamán' },
  { id: '4', nombre: 'Carlos Rojas' },
  { id: '99', nombre: 'Cliente inexistente' },
];
