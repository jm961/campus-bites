import { useEffect, useRef, useState } from 'react'
import Select from '../../components/Select.jsx'
import AdminError from './AdminError.jsx'
import PhotoPicker from './PhotoPicker.jsx'

const field = 'grid min-w-0 gap-1.5 font-bold'
const input = 'min-h-11 w-full min-w-0 rounded-[0.38rem] border border-rule bg-[#fffdf7] px-3 py-2 font-normal text-ink'

function readMenuItem(form, editing) {
  const fields = new FormData(form)
  const featured = fields.get('featuredOrder')
  return {
    ...(editing ? {} : { id: fields.get('id') }),
    name: fields.get('name').trim(),
    description: fields.get('description').trim(),
    category: fields.get('category'),
    priceCents: Math.round(Number(fields.get('price')) * 100),
    imageKey: fields.get('imageKey') || null,
    featuredOrder: featured ? Number(featured) : null,
  }
}

export default function MenuItemForm({ item, categories, photos, onSave, onCancel, labelledBy, children }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const headingRef = useRef(null)
  const editing = Boolean(item)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const payload = readMenuItem(event.currentTarget, editing)
    setError(null)
    setSaving(true)
    try {
      await onSave(payload)
    } catch (saveError) {
      setError(saveError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid min-w-0 gap-4 rounded-xl border border-rule bg-[#fffdf7] p-4 sm:p-5"
      aria-labelledby={labelledBy ?? 'menu-form-title'}
      aria-busy={saving}
      onSubmit={submit}
    >
      {!labelledBy && <h3 id="menu-form-title" className="font-heading text-2xl font-bold" tabIndex={-1} ref={headingRef}>
        New menu item
      </h3>}
      <label className={field}>
        Name
        <input className={input} name="name" defaultValue={item?.name ?? ''} maxLength={100} required />
      </label>
      {!editing && (
        <div className="grid gap-1.5">
          <label className="font-bold" htmlFor="menu-slug">Slug</label>
          <input
            id="menu-slug"
            className={input}
            name="id"
            placeholder="lemon-cake"
            aria-describedby="menu-slug-hint"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            maxLength={64}
            required
          />
          <p id="menu-slug-hint" className="text-sm text-muted">Use lowercase letters or numbers separated by hyphens.</p>
        </div>
      )}
      <label className={field}>
        Description
        <textarea className={input} name="description" rows={3} defaultValue={item?.description ?? ''} maxLength={500} required />
      </label>
      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-4">
        <label className={field}>
          Category
          <Select className="bg-[#fffdf7] font-normal" name="category" defaultValue={item?.category ?? categories[0]} required>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </Select>
        </label>
        <label className={field}>
          Price (USD)
          <input
            className={input}
            name="price"
            type="number"
            inputMode="decimal"
            min="0.01"
            max="10000.00"
            step="0.01"
            defaultValue={item ? (item.priceCents / 100).toFixed(2) : ''}
            required
          />
        </label>
        <label className={field}>
          Featured position
          <input className={input} name="featuredOrder" type="number" min="1" max="100" step="1" defaultValue={item?.featuredOrder ?? ''} />
        </label>
      </div>
      <PhotoPicker photos={photos} initialKey={item?.imageKey} disabled={saving} />
      {children && <fieldset className="grid min-w-0 gap-4" disabled={saving}>{children}</fieldset>}
      <AdminError error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button className="button" type="submit" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create menu item'}
        </button>
        <button className="min-h-11 cursor-pointer px-2 font-bold text-muted disabled:cursor-default disabled:opacity-60" type="button" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
