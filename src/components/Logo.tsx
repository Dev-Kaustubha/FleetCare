export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M3 7C3 5.9 3.9 5 5 5H14V15H3V7Z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 9H18.5L21 12V15H14V9Z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="7" cy="17.5" r="2" fill="#fff" />
          <circle cx="17.5" cy="17.5" r="2" fill="#fff" />
          <path d="M7.5 10L9.2 11.7L12 8.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`text-base font-semibold ${light ? 'text-white' : 'text-navy'}`}>FleetCare</span>
        {light && <span className="text-xs text-neutral-80">Fleet Operations</span>}
      </div>
    </div>
  )
}
