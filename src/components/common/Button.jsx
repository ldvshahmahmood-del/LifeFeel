import { forwardRef } from 'react'

// Shared button. Every variant keeps a >=56px touch target and a text label.
const VARIANTS = {
  primary: 'bg-sky-500 text-white hover:bg-sky-700',
  success: 'bg-mint-500 text-white hover:bg-mint-700',
  soft: 'bg-sky-100 text-sky-700 hover:bg-sky-50 border-2 border-sky-500',
  teacher: 'bg-indigo-teacher text-white hover:bg-slate-teacher',
  ghost: 'bg-transparent text-ink border-2 border-ink-soft hover:bg-sky-50',
}

const Button = forwardRef(function Button(
  { variant = 'primary', icon: Icon, children, className = '', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`inline-flex min-h-[var(--min-touch)] min-w-[var(--min-touch)] items-center justify-center gap-3 rounded-pill px-7 text-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon aria-hidden="true" size={24} />}
      {children}
    </button>
  )
})

export default Button
