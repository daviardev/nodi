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
  },
  {
    id: 'inventario',
    name: 'Inventario',
    description: 'Tabla CSV de stock con SKU, producto, categoría, existencias y precio.',
    format: 'csv',
    category: 'comercio',
    data: [
      {
        sku: 'AUR-001',
        producto: 'Auriculares inalámbricos',
        categoria: 'Audio',
        stock: 24,
        precio: 59.9,
        proveedor: 'SoundTech'
      },
      {
        sku: 'TEC-014',
        producto: 'Teclado mecánico',
        categoria: 'Periféricos',
        stock: 8,
        precio: 89.5,
        proveedor: 'KeyWorks'
      },
      {
        sku: 'MON-027',
        producto: 'Monitor 27"',
        categoria: 'Pantallas',
        stock: 5,
        precio: 249,
        proveedor: 'ViewPlus'
      }
    ]
  },
  {
    id: 'clientes',
    name: 'Clientes',
    description: 'Base de clientes en JSON con contacto, empresa y estado; lista para CRUD.',
    format: 'json',
    category: 'comercio',
    data: [
      {
        id: 1,
        nombre: 'Ana López',
        empresa: 'Estudio Norte',
        email: 'ana@estudionorte.dev',
        telefono: '+34 600 111 222',
        estado: 'activo'
      },
      {
        id: 2,
        nombre: 'Luis Pérez',
        empresa: 'Taller Sur',
        email: 'luis@tallersur.dev',
        telefono: '+34 600 333 444',
        estado: 'activo'
      },
      {
        id: 3,
        nombre: 'Marta García',
        empresa: 'Libre',
        email: 'marta@example.com',
        telefono: '+34 600 555 666',
        estado: 'prospecto'
      }
    ]
  },
  {
    id: 'presupuesto',
    name: 'Presupuesto',
    description: 'Presupuesto de proyecto por partidas con horas, precio y total calculable.',
    format: 'json',
    category: 'datos',
    data: {
      proyecto: 'Rediseño web',
      cliente: 'Estudio Norte',
      moneda: 'EUR',
      fecha: '2026-12-30',
      partidas: [
        { concepto: 'Análisis y planificación', horas: 8, precioHora: 45 },
        { concepto: 'Diseño de interfaz', horas: 16, precioHora: 45 },
        { concepto: 'Desarrollo y maquetación', horas: 24, precioHora: 55 }
      ],
      notas: 'IVA no incluido. Validez de la oferta: 30 días.'
    }
  },
  {
    id: 'tareas',
    name: 'Tareas',
    description: 'Lista de tareas de un proyecto con estado, prioridad, responsable y fecha.',
    format: 'json',
    category: 'datos',
    data: [
      {
        id: 1,
        titulo: 'Revisar objetivos del trimestre',
        estado: 'en_curso',
        prioridad: 'alta',
        responsable: 'Ana',
        fechaLimite: '2026-12-31'
      },
      {
        id: 2,
        titulo: 'Actualizar inventario',
        estado: 'pendiente',
        prioridad: 'media',
        responsable: 'Luis',
        fechaLimite: '2027-01-05'
      },
      {
        id: 3,
        titulo: 'Enviar presupuesto al cliente',
        estado: 'hecho',
        prioridad: 'alta',
        responsable: 'Marta',
        fechaLimite: '2026-12-28'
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
