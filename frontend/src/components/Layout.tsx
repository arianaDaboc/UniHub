import { BookOpen, RefreshCw } from 'lucide-react'

export function Page({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>
}
export function Header({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <header className="page-header">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{text}</p>
    </header>
  )
}
export function Loading() {
  return (
    <div className="loading">
      <RefreshCw className="spin" size={20} />
      Loading
    </div>
  )
}
export function ErrorBanner({ text, retry }: { text: string; retry: () => void }) {
  return (
    <div className="error-banner" role="alert">
      <span>{text}</span>
      <button onClick={retry}>Try again</button>
    </div>
  )
}
export function Empty({
  title,
  text,
  action,
  onAction,
}: {
  title: string
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="empty">
      <BookOpen size={25} />
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="secondary-button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  )
}
