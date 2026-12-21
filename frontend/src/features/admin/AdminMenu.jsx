import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { apiRequest } from '../../lib/api.js'
import { formatPrice } from '../../lib/format.js'
import { selectMenuItems } from '../../lib/menu.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import MenuImage from '../ordering/MenuImage.jsx'
import { useMenu } from '../ordering/useMenu.js'
import AdminError from './AdminError.jsx'
import MenuItemForm from './MenuItemForm.jsx'
import MenuSearch from './MenuSearch.jsx'

const itemAction = 'min-h-11 min-w-11 cursor-pointer rounded-[0.38rem] px-2 text-sm font-bold disabled:cursor-default disabled:opacity-50'

export default function AdminMenu() {
  const { items, categories, photos, status, error, refresh } = useMenu()
  const { retrySession } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [deleteId, setDeleteId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [changingAvailability, setChangingAvailability] = useState(null)
  const [availabilityError, setAvailabilityError] = useState(null)
  const [notice, setNotice] = useState(state?.menuNotice ?? '')
  const headingRef = useRef(null)
  const confirmRef = useRef(null)
  const allowChanges = status === 'ready' && !creating && !deleteId && !changingAvailability
  const visibleItems = selectMenuItems(items, { category: 'All', query })

  useEffect(() => {
    if (deleteId) confirmRef.current?.focus()
  }, [deleteId])

  async function saveItem(input) {
    try {
      const { item } = await apiRequest('/api/admin/menu', { method: 'POST', body: input })
      setNotice(`${item.name} added.`)
      setQuery('')
      closeEditor()
      refresh()
    } catch (saveError) {
      if (saveError.status === 401) void retrySession()
      throw saveError
    }
  }

  function openEditor() {
    setNotice('')
    setCreating(true)
  }

  function closeEditor() {
    setCreating(false)
    headingRef.current?.focus()
  }

  function stopDeletion() {
    setDeleteId(null)
    setDeleteError(null)
    headingRef.current?.focus()
  }

  async function changeAvailability(item) {
    const isAvailable = item.isAvailable === false
    setChangingAvailability(item.id)
    setAvailabilityError(null)
    setNotice('')
    try {
      await apiRequest(`/api/admin/menu/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: { isAvailable } })
      setNotice(`${item.name} ${isAvailable ? 'restored' : 'marked sold out'}.`)
      refresh()
    } catch (problem) {
      if (problem.status === 401) void retrySession()
      setAvailabilityError({ itemId: item.id, problem })
    } finally {
      setChangingAvailability(null)
    }
  }

  async function removeItem(item) {
    setDeleteError(null)
    setIsDeleting(true)
    try {
      await apiRequest(`/api/admin/menu/${encodeURIComponent(item.id)}`, { method: 'DELETE' })
    } catch (removeError) {
      if (removeError.status === 401) void retrySession()
      if (removeError.code !== 'MENU_ITEM_NOT_FOUND') {
        setDeleteError(removeError)
        return
      }
    } finally {
      setIsDeleting(false)
    }
    setNotice(`${item.name} deleted.`)
    stopDeletion()
    refresh()
  }

  return (
    <section className="grid min-w-0 content-start gap-4" aria-labelledby="staff-menu-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
        <h2 id="staff-menu-title" className="font-heading text-3xl font-bold" tabIndex={-1} ref={headingRef}>Menu management</h2>
        <div className="flex flex-wrap items-center gap-3">
          {status === 'ready' && (
            <button className="text-link min-h-11 cursor-pointer disabled:cursor-default disabled:opacity-50" type="button" disabled={!allowChanges} onClick={refresh}>Refresh menu</button>
          )}
          <button className="button" type="button" disabled={!allowChanges} onClick={() => openEditor()}>Add menu item</button>
        </div>
      </div>
      {creating && (
        <MenuItemForm categories={categories} photos={photos} onSave={saveItem} onCancel={closeEditor} />
      )}
      {notice && <p className="text-muted" role="status">{notice}</p>}
      {status === 'loading' && <p className="text-muted" role="status">Loading menu…</p>}
      {status === 'error' && (
        <div className="grid gap-2">
          <AdminError error={error} />
          <button className="button justify-self-start" type="button" onClick={refresh}>Retry menu</button>
        </div>
      )}
      {status === 'ready' && !items.length && <p className="text-muted">The menu is empty.</p>}
      {items.length > 0 && (
        <div className="grid min-w-0 gap-2">
          <MenuSearch label="Search menu items" clearLabel="Clear menu search" query={query} onChange={setQuery} disabled={!allowChanges} />
          {query && <p className="text-sm text-muted" role="status">
            {visibleItems.length ? `${visibleItems.length} of ${items.length} menu items` : 'No matching menu items.'}
          </p>}
        </div>
      )}
      {visibleItems.length > 0 && (
        <ul className="list-none divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]" role="list">
          {visibleItems.map((item) => (
            <li key={item.id} className="@container grid min-w-0 gap-2 p-3 sm:p-4">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 @[29rem]:grid-cols-[auto_minmax(0,1fr)_auto]">
                <MenuImage item={item} className="row-span-2 size-16 rounded-lg bg-paper object-cover @[29rem]:size-20" />
                <div className="col-start-2 col-end-[-1] flex min-w-0 flex-wrap items-baseline justify-between gap-x-2">
                  <h3 className="min-w-0 font-heading text-xl leading-tight font-bold [overflow-wrap:anywhere]">{item.name}</h3>
                  <span className="font-bold tabular-nums">{formatPrice(item.priceCents)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-muted">{item.category}</p>
                  {item.isAvailable === false && <span className="rounded-full bg-paper px-2 py-1 text-xs font-bold text-brand">Sold out</span>}
                </div>
                <div className="col-span-full flex flex-wrap justify-between gap-1 @[29rem]:col-start-3">
                  <button
                    className={`${itemAction} text-muted hover:text-brand`}
                    type="button"
                    aria-label={item.isAvailable === false ? `Restore ${item.name}` : `Mark ${item.name} sold out`}
                    disabled={!allowChanges}
                    onClick={() => void changeAvailability(item)}
                  >{changingAvailability === item.id ? 'Saving…' : item.isAvailable === false ? 'Restore' : 'Mark sold out'}</button>
                  <button
                    className={`${itemAction} text-muted hover:text-brand`}
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    disabled={!allowChanges}
                    onClick={() => navigate(`/admin/menu/${item.id}`)}
                  >Edit</button>
                  <button
                    className={`${itemAction} text-brand hover:bg-paper`}
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    disabled={!allowChanges}
                    onClick={() => { setNotice(''); setDeleteId(item.id) }}
                  >Delete</button>
                </div>
              </div>
              {availabilityError?.itemId === item.id && <AdminError error={availabilityError.problem} />}
              {deleteId === item.id && (
                <div className="grid gap-2 rounded-[0.38rem] border border-rule bg-paper p-3">
                  <p className="[overflow-wrap:anywhere]">Delete <strong>{item.name}</strong> from the menu?</p>
                  <AdminError error={deleteError} />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      className="button"
                      type="button"
                      aria-label={`Confirm delete ${item.name}`}
                      ref={confirmRef}
                      disabled={isDeleting}
                      onClick={() => void removeItem(item)}
                    >{isDeleting ? 'Deleting…' : 'Confirm delete'}</button>
                    <button className={`${itemAction} text-muted`} type="button" disabled={isDeleting} onClick={stopDeletion}>Cancel deletion</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
