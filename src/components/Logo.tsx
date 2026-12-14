export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
        <path d="M16 2 4 6.5V15c0 7.2 5 12.6 12 15 7-2.4 12-7.8 12-15V6.5L16 2Z" fill="#2563EB" />
        <path d="M8.5 13h9v6h-9zM17.5 15h3.2l2.3 2.3V19h-5.5z" fill="#fff" />
        <circle cx="11.5" cy="20.5" r="1.4" fill="#fff" />
        <circle cx="20" cy="20.5" r="1.4" fill="#fff" />
      </svg>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-navy'}`}>FleetCare</span>
    </div>
  )
}
