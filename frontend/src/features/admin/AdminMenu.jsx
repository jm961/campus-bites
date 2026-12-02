import { useEffect, useRef, useState } from 'react'
import { apiRequest } from '../../lib/api.js'
import { formatPrice } from '../../lib/format.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { useMenu } from '../ordering/useMenu.js'
import AdminError from './AdminError.jsx'
import MenuItemForm from './MenuItemForm.jsx'

const itemAction = 'min-h-11 cursor-pointer rounded-[0.38rem] px-3 font-bold disabled:cursor-default disabled:opacity-50'

export default function AdminMenu() {
  const { items, status, error, refresh } = useMenu()
  const { retrySession } = useAuth()
  const [editor, setEditor] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [changingAvailability, setChangingAvailability] = useState(null)
  const [availabilityError, setAvailabilityError] = useState(null)
  const [notice, setNotice] = useState('')
  const headingRef = useRef(null)
  const confirmRef = useRef(null)
  const allowChanges = status === 'ready' && !editor && !deleteId && !changingAvailability

  useEffect(() => {
    if (deleteId) confirmRef.current?.focus()
  }, [deleteId])

  async function saveItem(input) {
    const id = editor?.item?.id
    try {
      const { item } = await apiRequest(id ? `/api/admin/menu/${encodeURIComponent(id)}` : '/api/admin/menu', {
        method: id ? 'PATCH' : 'POST',
        body: input,
      })
      setNotice(`${item.name} ${id ? 'saved' : 'added'}.`)
      closeEditor()
      refresh()
    } catch (saveError) {
      if (saveError.status === 401) void retrySession()
      throw saveError
    }
  }

  function openEditor(item = null) {
    setNotice('')
    setEditor({ item })
  }

  function closeEditor() {
    setEditor(null)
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
      {editor && (
        <MenuItemForm key={editor.item?.id ?? 'new'} item={editor.item} onSave={saveItem} onCancel={closeEditor} />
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
        <ul className="list-none divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]" role="list">
          {items.map((item) => (
            <li key={item.id} className="grid gap-2 p-3 sm:p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <h3 className="font-heading text-xl font-bold">{item.name}</h3>
                <span className="font-bold tabular-nums">{formatPrice(item.priceCents)}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-muted">{item.category}</p>
                  {item.isAvailable === false && <span className="rounded-full bg-paper px-2 py-1 text-xs font-bold text-brand">Sold out</span>}
                </div>
                <div className="flex flex-wrap gap-1">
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
                    onClick={() => openEditor(item)}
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
                  <p>Delete <strong>{item.name}</strong> from the menu?</p>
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
