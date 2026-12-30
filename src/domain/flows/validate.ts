import { extractTemplateExpressions, parseExpressionPath } from './expressions'
import { DEFAULT_RUN_LIMITS } from './limits'
import { flowStepSchema, stepConfigSchemas } from './schema'
import type { FlowStep } from './types'

export interface FlowValidationIssue {
  code: string
  message: string
  stepId?: string
}

export interface FlowValidationResult {
  ok: boolean
  issues: FlowValidationIssue[]
}

const ALLOWED_SCOPES = new Set(['request', 'steps', 'secrets', 'loop'])

function collectExpressionStrings(
  value: unknown,
  sink: string[],
  skipKeys: ReadonlySet<string> = new Set()
): void {
  if (typeof value === 'string') {
    sink.push(...extractTemplateExpressions(value))
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectExpressionStrings(item, sink, skipKeys)
    return
  }
  if (typeof value === 'object' && value !== null) {
    for (const key of Object.keys(value)) {
      if (skipKeys.has(key)) continue
      collectExpressionStrings((value as Record<string, unknown>)[key], sink, skipKeys)
    }
  }
}

/** Valida estructura, configuración por paso, referencias y presencia de response. */
export function validateFlow(steps: FlowStep[], limits = DEFAULT_RUN_LIMITS): FlowValidationResult {
  const issues: FlowValidationIssue[] = []
  const ids = new Set<string>()
  const allSteps: FlowStep[] = []
  const loopScopes = new Map<string, Set<string>>()

  const collect = (list: FlowStep[], loopNames: Set<string> = new Set()): void => {
    for (const step of list) {
      if (typeof step !== 'object' || step === null) continue
      allSteps.push(step)
      loopScopes.set(step.id, loopNames)

      if (typeof step.id !== 'string' || step.id.length === 0) {
        issues.push({ code: 'invalid_step', message: 'Hay un paso sin id.' })
      } else if (ids.has(step.id)) {
        issues.push({
          code: 'duplicate_step_id',
          stepId: step.id,
          message: `El id de paso «${step.id}» está repetido.`
        })
      } else {
        ids.add(step.id)
      }

      const parsedStep = flowStepSchema.safeParse(step)
      if (!parsedStep.success) {
        issues.push({
          code: 'invalid_step',
          stepId: typeof step.id === 'string' ? step.id : undefined,
          message: `Paso no válido: ${parsedStep.error.issues[0]?.message ?? 'estructura incorrecta'}.`
        })
        continue
      }

      const schema = stepConfigSchemas[step.type]
      if (!schema) {
        issues.push({
          code: 'invalid_type',
          stepId: step.id,
          message: `Tipo de paso desconocido: ${String(step.type)}.`
        })
      } else {
        const parsedConfig = schema.safeParse(step.config)
        if (!parsedConfig.success) {
          const first = parsedConfig.error.issues[0]
          const where = first?.path.map(String).join('.')
          issues.push({
            code: 'invalid_config',
            stepId: step.id,
            message: `Configuración no válida en «${step.name || step.id}»${where ? ` (${where})` : ''}: ${first?.message ?? 'valores incorrectos'}.`
          })
        }
      }

      if (step.type === 'condition' && typeof step.config === 'object' && step.config !== null) {
        const config = step.config as Record<string, unknown>
        if (Array.isArray(config.then)) collect(config.then as FlowStep[], loopNames)
        if (Array.isArray(config.else)) collect(config.else as FlowStep[], loopNames)
      }
      if (step.type === 'loop' && typeof step.config === 'object' && step.config !== null) {
        const config = step.config as Record<string, unknown>
        const innerNames = new Set(loopNames)
        innerNames.add(
          typeof config.itemName === 'string' && config.itemName ? config.itemName : 'item'
        )
        innerNames.add(
          typeof config.indexName === 'string' && config.indexName ? config.indexName : 'index'
        )
        if (Array.isArray(config.steps)) collect(config.steps as FlowStep[], innerNames)
      }
    }
  }

  collect(steps)

  if (allSteps.length === 0) {
    issues.push({ code: 'empty_flow', message: 'El flujo aún no tiene pasos.' })
  }
  if (allSteps.length > limits.maxSteps) {
    issues.push({
      code: 'steps_limit',
      message: `El flujo supera el máximo de ${limits.maxSteps} pasos.`
    })
  }
  if (!allSteps.some((step) => step.type === 'response')) {
    issues.push({
      code: 'missing_response',
      message: 'El flujo necesita al menos un paso response.'
    })
  }

  for (const step of allSteps) {
    const expressions: string[] = []
    if (step.type === 'condition' && typeof step.config === 'object' && step.config !== null) {
      const config = step.config as Record<string, unknown>
      collectExpressionStrings({ left: config.left, right: config.right }, expressions)
    } else if (step.type === 'loop' && typeof step.config === 'object' && step.config !== null) {
      const config = step.config as Record<string, unknown>
      collectExpressionStrings({ items: config.items }, expressions)
    } else {
      collectExpressionStrings(step.config, expressions)
    }

    for (const expression of expressions) {
      const parsed = parseExpressionPath(expression)
      if (parsed.error) {
        issues.push({
          code: 'invalid_expression',
          stepId: step.id,
          message: `Expresión no válida «${expression.trim()}»: ${parsed.error}`
        })
        continue
      }
      const scope = parsed.path[0]
      if (typeof scope !== 'string' || !ALLOWED_SCOPES.has(scope)) {
        issues.push({
          code: 'unknown_scope',
          stepId: step.id,
          message: `Ámbito desconocido en «{{${expression.trim()}}}»; usa request, steps, secrets o loop.`
        })
        continue
      }
      if (scope === 'loop') {
        const variable = parsed.path[1]
        const names = loopScopes.get(step.id)
        const implicitMap =
          step.type === 'transform.map' &&
          typeof variable === 'string' &&
          (variable === 'item' || variable === 'index')
        if (implicitMap) continue
        if (typeof variable !== 'string' || !names?.has(variable)) {
          issues.push({
            code: 'unknown_loop_var',
            stepId: step.id,
            message: `La variable «{{loop.${String(variable ?? '')}}}» no está definida en este bucle.`
          })
        }
        continue
      }
      if (scope === 'steps') {
        const referenced = parsed.path[1]
        if (typeof referenced !== 'string' || !ids.has(referenced)) {
          issues.push({
            code: 'unknown_step_reference',
            stepId: step.id,
            message: `El paso «${step.name || step.id}» referencia un paso inexistente: «${String(referenced ?? '')}».`
          })
        }
      }
    }
  }

  return { ok: issues.length === 0, issues }
}

/** Lista todos los pasos del flujo, incluidas las ramas de condiciones. */
export function flattenFlowSteps(steps: FlowStep[]): FlowStep[] {
  const result: FlowStep[] = []
  const walk = (list: FlowStep[]): void => {
    for (const step of list) {
      result.push(step)
      if (step.type === 'condition' && typeof step.config === 'object' && step.config !== null) {
        const config = step.config as Record<string, unknown>
        if (Array.isArray(config.then)) walk(config.then as FlowStep[])
        if (Array.isArray(config.else)) walk(config.else as FlowStep[])
      }
      if (step.type === 'loop' && typeof step.config === 'object' && step.config !== null) {
        const config = step.config as Record<string, unknown>
        if (Array.isArray(config.steps)) walk(config.steps as FlowStep[])
      }
    }
  }
  walk(steps)
  return result
}

export function countFlowSteps(steps: FlowStep[]): number {
  return flattenFlowSteps(steps).length
}
