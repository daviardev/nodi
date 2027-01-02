import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Tabs } from '@/components/ui/Tabs'
import { AUTH_TYPES, BODY_TYPES, type AuthConfig, type BodyType } from '@/domain/request'
import { es } from '@/i18n/app-es'
import { usePlaygroundStore } from '@/stores/playground'
import { KeyValueEditor } from './KeyValueEditor'

type RequestTab = 'params' | 'headers' | 'body' | 'auth'

const copy = es.app.playground

const TAB_IDS = ['params', 'headers', 'body', 'auth'] as const

export function RequestConfig() {
  const tabs = TAB_IDS.map((id) => ({ id, label: copy.requestTabs[id] }))
  const bodyOptions = BODY_TYPES.map((type) => ({ value: type, label: copy.body[type] }))
  const authOptions = AUTH_TYPES.map((type) => ({ value: type, label: copy.auth[type] }))
  const current = usePlaygroundStore((state) => state.current)
  const updateCurrent = usePlaygroundStore((state) => state.updateCurrent)
  const [tab, setTab] = useState<RequestTab>('params')

  const auth = current.auth
  const body = current.body

  const changeAuthType = (type: AuthConfig['type']) => {
    if (type === 'none') updateCurrent({ auth: { type: 'none' } })
    else if (type === 'bearer') updateCurrent({ auth: { type: 'bearer', token: '' } })
    else if (type === 'basic') {
      updateCurrent({ auth: { type: 'basic', username: '', password: '' } })
    } else updateCurrent({ auth: { type: 'apiKey', key: '', value: '', in: 'header' } })
  }

  return (
    <div className="pg-request-config">
      <Tabs
        label={copy.tabsLabel}
        items={tabs}
        value={tab}
        onChange={(id) => setTab(id as RequestTab)}
      />

      {tab === 'params' ? (
        <div className="pg-tab-panel" role="tabpanel" aria-label={copy.requestTabs.params}>
          <p className="pg-tab-hint">{copy.paramsHint}</p>
          <KeyValueEditor
            entries={current.params}
            onChange={(params) => updateCurrent({ params })}
            sectionLabel={copy.requestTabs.params}
            addLabel={copy.addRow}
          />
        </div>
      ) : null}

      {tab === 'headers' ? (
        <div className="pg-tab-panel" role="tabpanel" aria-label={copy.requestTabs.headers}>
          <p className="pg-tab-hint">{copy.headersHint}</p>
          <KeyValueEditor
            entries={current.headers}
            onChange={(headers) => updateCurrent({ headers })}
            sectionLabel={copy.requestTabs.headers}
            addLabel={copy.addRow}
          />
        </div>
      ) : null}

      {tab === 'body' ? (
        <div className="pg-tab-panel" role="tabpanel" aria-label={copy.requestTabs.body}>
          <Select
            label={copy.body.typeLabel}
            value={body.type}
            options={bodyOptions}
            onChange={(event) =>
              updateCurrent({
                body: { ...body, type: event.target.value as BodyType }
              })
            }
          />
          {body.type !== 'none' ? (
            <>
              <textarea
                className="ui-input pg-body-textarea"
                aria-label={copy.body.placeholder}
                placeholder={copy.body.placeholder}
                value={body.content}
                onChange={(event) =>
                  updateCurrent({ body: { ...body, content: event.target.value } })
                }
                spellCheck={false}
                rows={8}
              />
              {body.type === 'form' ? <p className="pg-tab-hint">{copy.body.formHint}</p> : null}
            </>
          ) : null}
        </div>
      ) : null}

      {tab === 'auth' ? (
        <div className="pg-tab-panel" role="tabpanel" aria-label={copy.requestTabs.auth}>
          <Select
            label={copy.auth.typeLabel}
            value={auth.type}
            options={authOptions}
            onChange={(event) => changeAuthType(event.target.value as AuthConfig['type'])}
          />
          {auth.type === 'bearer' ? (
            <Input
              label={copy.auth.token}
              value={auth.token}
              onChange={(event) =>
                updateCurrent({ auth: { type: 'bearer', token: event.target.value } })
              }
              placeholder="{{token}}"
              list="pg-variable-options"
              spellCheck={false}
            />
          ) : null}
          {auth.type === 'basic' ? (
            <div className="pg-auth-grid">
              <Input
                label={copy.auth.username}
                value={auth.username}
                onChange={(event) =>
                  updateCurrent({
                    auth: {
                      type: 'basic',
                      username: event.target.value,
                      password: auth.password
                    }
                  })
                }
                spellCheck={false}
              />
              <Input
                label={copy.auth.password}
                type="password"
                value={auth.password}
                onChange={(event) =>
                  updateCurrent({
                    auth: {
                      type: 'basic',
                      username: auth.username,
                      password: event.target.value
                    }
                  })
                }
                spellCheck={false}
              />
            </div>
          ) : null}
          {auth.type === 'apiKey' ? (
            <div className="pg-auth-grid">
              <Input
                label={copy.auth.key}
                value={auth.key}
                onChange={(event) =>
                  updateCurrent({
                    auth: { ...auth, key: event.target.value }
                  })
                }
                placeholder="x-api-key"
                spellCheck={false}
              />
              <Input
                label={copy.auth.value}
                value={auth.value}
                onChange={(event) =>
                  updateCurrent({
                    auth: { ...auth, value: event.target.value }
                  })
                }
                placeholder="{{apiKey}}"
                list="pg-variable-options"
                spellCheck={false}
              />
              <Select
                label={copy.auth.inLabel}
                value={auth.in}
                options={[
                  { value: 'header', label: copy.auth.inHeader },
                  { value: 'query', label: copy.auth.inQuery }
                ]}
                onChange={(event) =>
                  updateCurrent({
                    auth: { ...auth, in: event.target.value as 'header' | 'query' }
                  })
                }
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
