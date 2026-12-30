/** Error de runtime de un flujo (código estable para la UI y la API). */
export class FlowRuntimeError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'FlowRuntimeError'
    this.code = code
  }
}

export const FLOW_ERROR_CODES = {
  invalidConfig: 'invalid_config',
  stepError: 'step_error',
  stepsLimit: 'steps_limit',
  loopLimit: 'loop_limit',
  httpLimit: 'http_limit',
  timeout: 'timeout',
  httpTimeout: 'http_timeout',
  httpError: 'http_error',
  responseTooLarge: 'response_too_large',
  notFound: 'not_found',
  invalidTarget: 'invalid_target',
  invalidInput: 'invalid_input',
  invalidArray: 'invalid_array',
  invalidOrder: 'invalid_order',
  disabled: 'disabled'
} as const
