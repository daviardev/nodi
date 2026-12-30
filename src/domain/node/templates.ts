import { z } from 'zod'
import { dataValueSchema, formatIdSchema } from './schema'
import type { DataValue, FormatId } from './types'
import { deepCloneValue } from './value'

export const TEMPLATE_CATEGORIES = ['config', 'datos', 'comercio', 'tipos', 'personal'] as const
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

export interface NodeTemplate {
  /** Slug estable para URLs (`/app?plantilla=<id>`) y el generador CRUD. */
  id: string
  name: string
  description: string
  format: FormatId
  category: TemplateCategory
  data: DataValue
}

export const templateIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{1,39}$/, 'El id debe ser un slug en minúsculas (a-z, 0-9, _).')

const nodeTemplateBaseSchema = z.object({
  id: templateIdSchema,
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(200),
  format: formatIdSchema,
  category: z.enum(TEMPLATE_CATEGORIES),
  data: dataValueSchema
})

export const nodeTemplateSchema: z.ZodType<NodeTemplate> = nodeTemplateBaseSchema

/** Plantilla creada por el usuario a partir de un nodo (vive en `nodi:v1`). */
export interface CustomTemplate extends NodeTemplate {
  category: 'personal'
  createdAt: string
  updatedAt: string
}

export const customTemplateSchema: z.ZodType<CustomTemplate> = nodeTemplateBaseSchema.extend({
  category: z.literal('personal'),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1)
})

const rawTemplates: NodeTemplate[] = [
  {
    id: 'api_config',
    name: 'Configuración de API',
    description: 'Objeto anidado con ajustes típicos de una API: base, auth, límites y rutas.',
    format: 'json',
    category: 'config',
    data: {
      api: {
        name: 'Mi API',
        version: 'v1',
        baseUrl: 'https://api.miapi.dev/v1'
      },
      auth: {
        type: 'api_key',
        header: 'x-api-key'
      },
      rateLimit: {
        perMinute: 60,
        enabled: true
      },
      endpoints: ['/pedidos', '/clientes']
    }
  },
  {
    id: 'usuarios',
    name: 'Lista de usuarios',
    description: 'Tabla CSV con cabecera y filas de usuarios de ejemplo.',
    format: 'csv',
    category: 'datos',
    data: [
      { id: 1, nombre: 'Ana', email: 'ana@example.com', activo: true },
      { id: 2, nombre: 'Luis', email: 'luis@example.com', activo: false },
      { id: 3, nombre: 'Marta', email: 'marta@example.com', activo: true }
    ]
  },
  {
    id: 'producto',
    name: 'Producto XML',
    description: 'Elemento XML con atributos, etiquetas repetidas y valores numéricos.',
    format: 'xml',
    category: 'comercio',
    data: {
      '@id': '42',
      '@moneda': 'EUR',
      nombre: 'Auriculares inalámbricos',
      precio: 59.9,
      disponible: true,
      etiquetas: ['audio', 'oferta'],
      descripcion: {
        '#text': 'Sonido de alta calidad con cancelación de ruido.'
      }
    }
  },
  {
    id: 'settings',
    name: 'Ajustes TOML',
    description: 'Tablas TOML con la configuración de una aplicación y sus límites.',
    format: 'toml',
    category: 'config',
    data: {
      app: {
        name: 'Nodi',
        theme: 'claro',
        language: 'es'
      },
      server: {
        host: 'localhost',
        port: 4321,
        https: false
      },
      limits: {
        maxUploadMb: 10,
        retries: 3
      },
      features: {
        playground: true,
        apis: true
      }
    }
  },
  {
    id: 'tipos_pedido',
    name: 'Tipos de pedido',
    description: 'Estados y estructura de ejemplo de un pedido como módulo TS.',
    format: 'ts',
    category: 'tipos',
    data: {
      estados: ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'],
      moneda: 'EUR',
      pedido: {
        id: 1001,
        cliente: 'Ana',
        total: 59.9,
        estado: 'pagado',
        pagado: true,
        notas: null
      }
    }
  },
  {
    id: 'pedidos',
    name: 'Pedidos',
    description: 'Arreglo de pedidos con id; sirve para el generador CRUD de APIs.',
    format: 'json',
    category: 'datos',
    data: [
      {
        id: 1,
        cliente: 'Ana López',
        producto: 'Auriculares inalámbricos',
        cantidad: 1,
        total: 59.9,
        estado: 'pagado'
      },
      {
        id: 2,
        cliente: 'Luis Pérez',
        producto: 'Teclado mecánico',
        cantidad: 2,
        total: 129.9,
        estado: 'enviado'
      },
      {
        id: 3,
        cliente: 'Marta García',
        producto: 'Monitor 27"',
        cantidad: 1,
        total: 249,
        estado: 'pendiente'
      }
    ]
  }
]

/** Plantillas integradas de §8.3, validadas con Zod al cargar el módulo. */
export const BUILT_IN_TEMPLATES: readonly NodeTemplate[] = nodeTemplateSchema
  .array()
  .parse(rawTemplates)

export function getTemplateById(id: string): NodeTemplate | undefined {
  return BUILT_IN_TEMPLATES.find((template) => template.id === id)
}

/** Copia profunda de los datos de una plantilla para crear un nodo editable. */
export function cloneTemplateData(template: NodeTemplate): DataValue {
  return deepCloneValue(template.data)
}

/** Busca una plantilla integrada o personalizada por su id. */
export function findTemplateById<T extends NodeTemplate>(
  templates: readonly T[],
  id: string
): T | undefined {
  return templates.find((template) => template.id === id)
}
