import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import type { NodeSummary } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace

export function useNodeActions() {
  const duplicateNode = useWorkspaceStore((state) => state.duplicateNode)
  const requestDelete = useWorkspaceStore((state) => state.requestDelete)
  const { toast } = useToast()

  const handleDuplicate = async (node: NodeSummary) => {
    const result = await duplicateNode(node.id)
    if (result.ok) {
      toast(copy.toasts.duplicated, { tone: 'success' })
    } else if (result.code === 'quota_exceeded') {
      toast(copy.create.quotaError, { tone: 'error' })
    } else {
      toast(copy.create.genericError, { tone: 'error' })
    }
  }

  return { duplicate: handleDuplicate, requestDelete }
}
