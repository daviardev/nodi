import type { ReactNode } from 'react'

interface ScreenPlaceholderProps {
  whisper: string
  title: string
  text: string
  children?: ReactNode
}

export function ScreenPlaceholder({ whisper, title, text, children }: ScreenPlaceholderProps) {
  return (
    <section className="app-screen">
      <div className="app-screen-card">
        <span className="app-screen-whisper">{whisper}</span>
        <h1>{title}</h1>
        <p>{text}</p>
        {children ? <div className="app-screen-extra">{children}</div> : null}
      </div>
    </section>
  )
}
