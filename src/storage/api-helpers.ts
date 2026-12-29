export {
  apiEndpointSchema,
  storedApiProjectSchema,
  type StoredApiProject
} from '@/domain/api/schema'
import { normalizeEndpointPath } from '@/domain/api/path'

export function normalizedApiPath(path: string): string {
  return normalizeEndpointPath(path)
}
