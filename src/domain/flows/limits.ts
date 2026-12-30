/** Límites técnicos v1 de los flujos (AGENTS.md §5.4.8). */
export const FLOW_LIMITS = {
  maxSteps: 50,
  maxLoopIterations: 100,
  maxHttpCalls: 10,
  httpTimeoutMs: 10_000,
  totalTimeoutMs: 10_000,
  maxRequestBodyBytes: 256 * 1024,
  maxResponseBytes: 1024 * 1024
} as const

export interface RunLimits {
  maxSteps: number
  maxLoopIterations: number
  maxHttpCalls: number
  httpTimeoutMs: number
  totalTimeoutMs: number
  maxResponseBytes: number
}

export const DEFAULT_RUN_LIMITS: RunLimits = { ...FLOW_LIMITS }
