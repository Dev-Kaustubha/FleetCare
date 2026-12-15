export default function Switch({
  checked, onChange, label, disabled = false,
}: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-[120ms] disabled:opacity-60 ${checked ? 'bg-brand' : 'bg-neutral-80'}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-card transition-transform duration-[120ms] ${checked ? 'translate-x-5' : ''}`} />
    </button>
  )
}
