import { Search, X } from 'lucide-react'
import { useRef } from 'react'

export default function MenuSearch({ label, clearLabel, query, onChange, disabled = false }) {
  const input = useRef(null)

  function clear() {
    onChange('')
    input.current?.focus()
  }

  return (
    <div className="relative min-w-0">
      <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" size={17} aria-hidden="true" />
      <input ref={input} type="search" aria-label={label} placeholder={label}
        className="min-h-11 w-full min-w-0 rounded-lg border border-rule bg-white py-2 pr-11 pl-10 text-ink disabled:opacity-60 [&::-webkit-search-cancel-button]:hidden"
        value={query} maxLength={80} disabled={disabled} onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // The photo search lives inside the create/edit form. Enter must not save it.
          if (event.key === 'Enter') event.preventDefault()
        }}
      />
      {query && <button type="button" aria-label={clearLabel}
        className="absolute top-0 right-0 grid size-11 cursor-pointer place-items-center rounded-lg text-muted hover:text-brand disabled:cursor-default"
        disabled={disabled} onClick={clear}>
        <X size={18} aria-hidden="true" />
      </button>}
    </div>
  )
}
