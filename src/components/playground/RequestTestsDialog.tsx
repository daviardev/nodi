import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import {
  ASSERTION_KINDS,
  type AssertionKind,
  type RequestAssertion,
  type RequestExtract
} from '@/domain/runner/types'
import { es } from '@/i18n/app-es'

const copy = es.app.runner

interface RequestTestsDialogProps {
  open: boolean
  onClose: () => void
  tests: RequestAssertion[]
  extracts: RequestExtract[]
  onApply: (tests: RequestAssertion[], extracts: RequestExtract[]) => void
}

let rowCounter = 0
function nextId(prefix: string): string {
  rowCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${rowCounter}`
}

export function RequestTestsDialog({
  open,
  onClose,
  tests,
  extracts,
  onApply
}: RequestTestsDialogProps) {
  const [draftTests, setDraftTests] = useState<RequestAssertion[]>(tests)
  const [draftExtracts, setDraftExtracts] = useState<RequestExtract[]>(extracts)

  useEffect(() => {
    if (!open) return
    setDraftTests(tests.map((item) => ({ ...item })))
    setDraftExtracts(extracts.map((item) => ({ ...item })))
  }, [open, tests, extracts])

  const updateTest = (id: string, patch: Partial<RequestAssertion>) => {
    setDraftTests((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }
  const updateExtract = (id: string, patch: Partial<RequestExtract>) => {
    setDraftExtracts((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }
  const addTest = () => {
    setDraftTests((items) => [
      ...items,
      { id: nextId('assert'), kind: 'status', value: '200', enabled: true }
    ])
  }
  const addExtract = () => {
    setDraftExtracts((items) => [
      ...items,
      { id: nextId('extract'), name: '', path: '', enabled: true }
    ])
  }
  const apply = () => {
    onApply(
      draftTests.filter(
        (item) =>
          item.kind === 'status' ||
          item.kind === 'contains' ||
          (item.target?.trim() ?? '').length > 0 ||
          (item.value?.trim() ?? '').length > 0
      ),
      draftExtracts.filter((item) => item.name.trim().length > 0 && item.path.trim().length > 0)
    )
    onClose()
  }
  const kindOptions = ASSERTION_KINDS.map((kind) => ({
    value: kind,
    label: copy.kinds[kind]
  }))

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.testsTitle}
      description={copy.testsDescription}
      size="lg"
      footer={
        <>
          <span className="pg-runner-hint">{copy.savedHint}</span>
          <Button variant="ghost" onClick={onClose}>
            {es.common.cancel}
          </Button>
          <Button variant="primary" onClick={apply}>
            {copy.apply}
          </Button>
        </>
      }
    >
      <div className="pg-tests">
        <section aria-labelledby="pg-tests-assertions-title">
          <div className="pg-tests-head">
            <h3 id="pg-tests-assertions-title">{copy.assertionsTitle}</h3>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} aria-hidden="true" />}
              onClick={addTest}
            >
              {copy.addAssertion}
            </Button>
          </div>
          {draftTests.length === 0 ? (
            <p className="pg-tab-hint">{copy.assertionsEmpty}</p>
          ) : (
            <ul className="pg-tests-list">
              {draftTests.map((test, index) => (
                <li key={test.id} className="pg-test-row">
                  <Select
                    label={`${copy.kindLabel} ${index + 1}`}
                    value={test.kind}
                    options={kindOptions}
                    onChange={(event) => {
                      const kind = event.target.value as AssertionKind
                      updateTest(test.id, {
                        kind,
                        value: kind === 'status' ? '200' : (test.value ?? '')
                      })
                    }}
                    fieldClassName="pg-test-kind"
                  />
                  {test.kind === 'jsonPath' || test.kind === 'header' ? (
                    <Input
                      label={`${copy.targetLabel} ${index + 1}`}
                      placeholder={copy.targetPlaceholder}
                      value={test.target ?? ''}
                      onChange={(event) => updateTest(test.id, { target: event.target.value })}
                    />
                  ) : null}
                  <Input
                    label={`${copy.valueLabel} ${index + 1}`}
                    placeholder={copy.valuePlaceholder}
                    value={test.value ?? ''}
                    onChange={(event) => updateTest(test.id, { value: event.target.value })}
                  />
                  <label className="pg-test-enabled">
                    <input
                      type="checkbox"
                      checked={test.enabled}
                      onChange={(event) => updateTest(test.id, { enabled: event.target.checked })}
                    />
                    <span>{copy.enabled}</span>
                  </label>
                  <IconButton
                    label={`${copy.removeAssertion} ${index + 1}`}
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      setDraftTests((items) => items.filter((item) => item.id !== test.id))
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="pg-tests-extracts-title">
          <div className="pg-tests-head">
            <h3 id="pg-tests-extracts-title">{copy.extractsTitle}</h3>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus size={14} aria-hidden="true" />}
              onClick={addExtract}
            >
              {copy.addExtract}
            </Button>
          </div>
          {draftExtracts.length === 0 ? (
            <p className="pg-tab-hint">{copy.extractsEmpty}</p>
          ) : (
            <ul className="pg-tests-list">
              {draftExtracts.map((extract, index) => (
                <li key={extract.id} className="pg-test-row pg-test-row--extract">
                  <Input
                    label={`${copy.extractName} ${index + 1}`}
                    placeholder={copy.extractNamePlaceholder}
                    value={extract.name}
                    onChange={(event) => updateExtract(extract.id, { name: event.target.value })}
                  />
                  <Input
                    label={`${copy.extractPath} ${index + 1}`}
                    placeholder={copy.extractPathPlaceholder}
                    value={extract.path}
                    onChange={(event) => updateExtract(extract.id, { path: event.target.value })}
                  />
                  <label className="pg-test-enabled">
                    <input
                      type="checkbox"
                      checked={extract.enabled}
                      onChange={(event) =>
                        updateExtract(extract.id, { enabled: event.target.checked })
                      }
                    />
                    <span>{copy.enabled}</span>
                  </label>
                  <IconButton
                    label={`${copy.removeExtract} ${index + 1}`}
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      setDraftExtracts((items) => items.filter((item) => item.id !== extract.id))
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Dialog>
  )
}
