import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { createSearchMatcher } from '../../lib/menu.js'
import MenuImage from '../ordering/MenuImage.jsx'
import MenuSearch from './MenuSearch.jsx'

const noPhoto = { key: '', label: 'No photo' }

function Photo({ imageKey, className }) {
  return imageKey
    ? <MenuImage item={{ imageKey }} className={`${className} bg-paper object-cover`} />
    : <span className={`${className} grid place-items-center bg-paper text-muted`} aria-hidden="true"><ImageOff size={23} /></span>
}

export default function PhotoPicker({ photos, initialKey, disabled }) {
  const [selectedKey, setSelectedKey] = useState(initialKey ?? '')
  const [query, setQuery] = useState('')
  const options = [noPhoto, ...photos]
  const selected = options.find(({ key }) => key === selectedKey)
  const matches = createSearchMatcher(query)
  const visible = options.filter(({ label }) => matches(label))

  return (
    <fieldset className="@container min-w-0 border-t border-rule pt-3" disabled={disabled}>
      <legend className="pr-2 font-bold">Photo</legend>
      {/* Filtering can hide the checked radio. Keep the saved value independent of the results. */}
      <input type="hidden" name="imageKey" value={selectedKey} />
      <div className="mb-2 grid min-w-0 items-center gap-3 @[28rem]:grid-cols-2">
        <figure aria-label="Selected photo" className="flex min-w-0 items-center gap-3">
          <Photo imageKey={selectedKey} className="h-18 w-24 shrink-0 rounded-lg" />
          <figcaption className="min-w-0 text-sm text-muted">
            Selected photo
            <strong className="block text-base text-ink [overflow-wrap:anywhere]">{selected?.label ?? selectedKey}</strong>
          </figcaption>
        </figure>
        <MenuSearch label="Search photos" clearLabel="Clear photo search" query={query} onChange={setQuery} />
      </div>
      {!visible.length && <p role="status" className="py-3 text-sm text-muted">No matching photos.</p>}
      <div className="grid max-h-84 grid-cols-[repeat(auto-fill,minmax(min(100%,6.5rem),1fr))] gap-3 overflow-y-auto p-1.5">
        {visible.map(({ key, label }) => (
          <label key={key} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest' })}
            className="relative flex min-w-0 cursor-pointer scroll-my-1.5 flex-col rounded-lg border border-rule bg-white
            hover:border-brand has-checked:border-brand has-checked:bg-paper has-checked:ring-2 has-checked:ring-brand
            has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
            <Photo imageKey={key} className="aspect-[4/3] h-auto w-full rounded-t-lg" />
            <input type="radio" name="photoChoice" value={key} checked={selectedKey === key}
              onChange={() => setSelectedKey(key)}
              className="absolute top-2 right-2 size-5 cursor-pointer rounded-full bg-white accent-brand ring-2 ring-white focus-visible:outline-none" />
            <span className="px-2 py-1.5 text-sm leading-tight font-bold [overflow-wrap:anywhere]">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
