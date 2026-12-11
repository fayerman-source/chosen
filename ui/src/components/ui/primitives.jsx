// Shared building blocks. Keep every card to 3 visual elements: metric, short label, status pill.
import { AnimatePresence, motion } from 'motion/react'
import { X, Info } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as Icons from 'lucide-react'

const TONES = {
  accent: 'text-accent bg-accent/10 border-accent/30',
  win: 'text-win bg-win/10 border-win/30',
  block: 'text-block bg-block/10 border-block/35',
  rival: 'text-ink-2 bg-rival/10 border-rival/25',
  warn: 'text-warn bg-warn/10 border-warn/30',
  plain: 'text-ink-2 bg-elevated border-line',
}

export function Pill({ tone = 'plain', icon, children, className = '', mono = false }) {
  const Icon = typeof icon === 'string' ? Icons[icon] : icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-5 ${
        mono ? 'font-mono tabular' : ''
      } ${TONES[tone]} ${className}`}
    >
      {Icon ? <Icon size={12} strokeWidth={2.2} aria-hidden /> : null}
      {children}
    </span>
  )
}

export function Dot({ tone = 'win', pulse = false, className = '' }) {
  const c = { win: 'bg-win', accent: 'bg-accent', block: 'bg-block', rival: 'bg-rival', warn: 'bg-warn' }[tone]
  return <span aria-hidden className={`inline-block h-2 w-2 rounded-full ${c} ${pulse ? 'live-dot' : ''} ${className}`} />
}

export function Card({ className = '', children, as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`rounded-2xl border border-line bg-white/[0.03] backdrop-blur-md ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

export function Label({ children, className = '' }) {
  return <div className={`text-[11px] font-medium uppercase tracking-[0.14em] text-ink-3 ${className}`}>{children}</div>
}

export function LucideIcon({ name, ...props }) {
  const Icon = Icons[name] || Icons.Circle
  return <Icon aria-hidden {...props} />
}

// Hover/focus tooltip for formulas and fine print, clamped inside the viewport.
export function Tip({ content, children, side = 'top' }) {
  const [open, setOpen] = useState(false)
  const [layout, setLayout] = useState({ shiftX: 0, placement: side })
  const wrapRef = useRef(null)
  const tipRef = useRef(null)

  useLayoutEffect(() => {
    if (!open || !tipRef.current || !wrapRef.current) return
    const wr = wrapRef.current.getBoundingClientRect()
    const tr = tipRef.current.getBoundingClientRect()
    const pad = 12
    const vw = window.innerWidth
    const center = wr.left + wr.width / 2
    const half = tr.width / 2
    let shiftX = 0
    if (center + half > vw - pad) shiftX = vw - pad - (center + half)
    else if (center - half < pad) shiftX = pad - (center - half)
    const placement = side === 'top' && wr.top - tr.height - 12 < 60 ? 'bottom' : side
    setLayout((prev) => (prev.shiftX === shiftX && prev.placement === placement ? prev : { shiftX, placement }))
  }, [open, side, content])

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children || (
        <button type="button" aria-label="More info" className="text-ink-3 hover:text-ink">
          <Info size={14} />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <span
            ref={tipRef}
            style={{ transform: `translateX(calc(-50% + ${Math.round(layout.shiftX)}px))` }}
            className={`pointer-events-none absolute left-1/2 z-50 w-max max-w-72 ${
              layout.placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            <motion.span
              role="tooltip"
              initial={{ opacity: 0, y: layout.placement === 'top' ? 4 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="block rounded-lg border border-line-strong bg-elevated px-3 py-2 text-xs text-ink-2 shadow-2xl"
            >
              {content}
            </motion.span>
          </span>
        )}
      </AnimatePresence>
    </span>
  )
}

// 380px right slide-over drawer.
export function Drawer({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : 'Details'}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[380px] flex-col border-l border-line bg-surface shadow-2xl"
            initial={{ x: 400 }}
            animate={{ x: 0 }}
            exit={{ x: 400 }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
          >
            <div className="flex h-14 items-center justify-between border-b border-line px-5">
              <div className="text-sm font-semibold">{title}</div>
              <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-3 hover:bg-elevated hover:text-ink">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

// Brand monogram chip (no third-party logos).
const BRAND_HUES = { Brooks: 215, ASICS: 200, Saucony: 0, Adidas: 0, 'New Balance': 350, HOKA: 195, Nike: 25, Reebok: 5, Puma: 0, Altra: 160, On: 0 }
export function Monogram({ name = '?', size = 28, tone }) {
  const hue = BRAND_HUES[name] ?? (name.charCodeAt(0) * 37) % 360
  const bg = tone === 'win' ? 'var(--color-win)' : tone === 'rival' ? 'var(--color-rival)' : `oklch(0.62 0.12 ${hue})`
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold text-white"
      style={{ width: size, height: size, background: `color-mix(in oklab, ${bg} 85%, black)` }}
    >
      {name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
    </span>
  )
}

export function Button({ tone = 'plain', className = '', children, ...rest }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-[background,box-shadow,transform,opacity] duration-200 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none'
  const tones = {
    plain: 'border border-line bg-elevated text-ink hover:border-line-strong',
    accent: 'bg-accent text-white hover:brightness-110 glow-accent',
    win: 'bg-win text-canvas hover:brightness-110 glow-win',
    block: 'border border-block/40 bg-block/10 text-block hover:bg-block/15',
    ghost: 'text-ink-2 hover:text-ink hover:bg-elevated',
  }
  return (
    <button type="button" className={`${base} ${tones[tone]} ${className}`} {...rest}>
      {children}
    </button>
  )
}
