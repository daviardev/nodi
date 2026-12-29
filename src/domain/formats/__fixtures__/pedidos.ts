export const data = {
  pedidos: [
    {
      id: 1,
      cliente: 'Ana',
      total: 59.9,
      pagado: true,
      notas: null
    },
    {
      id: 2,
      cliente: 'Luis',
      total: 12,
      pagado: false,
      'notas extra': ['urgente', 'regalo']
    }
  ],
  moneda: 'EUR'
} as const
export type Nodo = typeof data
export default data
