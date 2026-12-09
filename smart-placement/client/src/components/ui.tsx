import type { ButtonHTMLAttributes, ReactNode } from 'react'

const tones = {
  primary: 'bg-pine text-white hover:bg-pine-dark',
  ghost: 'border border-line bg-white text-ink hover:bg-paper',
  danger: 'bg-clay text-white hover:opacity-90',
}

export function Button({
  tone = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof tones }) {
  return (
    <button
      {...props}
      className={`rounded-md px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
    />
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-semibold text-ink">{label}</span>
      {children}
    </label>
  )
}

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-card p-5 shadow-sm">
      {title ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="font-display text-xl text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function Banner({ tone = 'error', children }: { tone?: 'error' | 'ok'; children: ReactNode }) {
  const color = tone === 'error' ? 'border-clay/40 bg-clay/10 text-clay' : 'border-pine/30 bg-pine/10 text-pine-dark'
  return <p className={`rounded-md border px-3 py-2 text-sm ${color}`}>{children}</p>
}
