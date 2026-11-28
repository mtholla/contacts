import { useDeferredValue, useEffect, useState, type FormEvent } from 'react'
import {
  emailError,
  formatEmail,
  formatPhone,
  formatZip,
  phoneError,
  zipError
} from '../../shared/format'
import type { Contact, ContactInput } from '../../shared/types'
import { applyTheme, readTheme, type Theme } from './theme'

const emptyContact = (): ContactInput => ({
  firstName: '',
  lastName: '',
  nickname: '',
  streetAddress: '',
  city: '',
  state: '',
  zip: '',
  phone: '',
  email: '',
  comment: ''
})

function toDraft(contact: Contact): ContactInput {
  return {
    firstName: contact.firstName,
    lastName: contact.lastName,
    nickname: contact.nickname,
    streetAddress: contact.streetAddress,
    city: contact.city,
    state: contact.state,
    zip: formatZip(contact.zip),
    phone: formatPhone(contact.phone),
    email: contact.email,
    comment: contact.comment
  }
}

function displayName(contact: Pick<ContactInput, 'firstName' | 'lastName'>): string {
  const name = `${contact.firstName} ${contact.lastName}`.trim()
  return name || 'Untitled contact'
}

function locationLine(contact: Contact): string {
  const cityState = [contact.city, contact.state].filter(Boolean).join(', ')
  return (
    [cityState, contact.zip].filter(Boolean).join(' ') ||
    contact.email ||
    contact.phone ||
    'No details yet'
  )
}

export default function App(): React.JSX.Element {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draft, setDraft] = useState<ContactInput>(emptyContact())
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [touched, setTouched] = useState({ phone: false, zip: false, email: false })
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [settingsOpen, setSettingsOpen] = useState(false)

  function chooseTheme(next: Theme): void {
    setTheme(next)
    applyTheme(next)
  }

  async function refresh(query = deferredSearch, preferId?: number | null): Promise<void> {
    setLoading(true)
    try {
      const rows = await window.contacts.list(query)
      setContacts(rows)

      const nextId =
        preferId !== undefined
          ? preferId
          : selectedId !== null && rows.some((row) => row.id === selectedId)
            ? selectedId
            : rows[0]?.id ?? null

      setSelectedId(nextId)

      if (nextId === null) {
        setDraft(emptyContact())
      } else {
        const selected = rows.find((row) => row.id === nextId)
        if (selected) setDraft(toDraft(selected))
      }
    } catch (error) {
      setStatus({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Failed to load contacts'
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh(deferredSearch)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when search changes
  }, [deferredSearch])

  function startNew(): void {
    setSelectedId(null)
    setDraft(emptyContact())
    setStatus(null)
    setTouched({ phone: false, zip: false, email: false })
    setSubmitAttempted(false)
  }

  function selectContact(contact: Contact): void {
    setSelectedId(contact.id)
    setDraft(toDraft(contact))
    setStatus(null)
    setTouched({ phone: false, zip: false, email: false })
    setSubmitAttempted(false)
  }

  function updateField<K extends keyof ContactInput>(key: K, value: ContactInput[K]): void {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updatePhone(value: string): void {
    updateField('phone', formatPhone(value))
  }

  function updateZip(value: string): void {
    updateField('zip', formatZip(value))
  }

  function updateEmail(value: string): void {
    updateField('email', value)
  }

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault()
    setSubmitAttempted(true)

    const normalizedEmail = formatEmail(draft.email)
    const phoneIssue = phoneError(draft.phone)
    const zipIssue = zipError(draft.zip)
    const emailIssue = emailError(normalizedEmail)
    if (phoneIssue || zipIssue || emailIssue) {
      setStatus({ kind: 'error', text: phoneIssue ?? zipIssue ?? emailIssue! })
      return
    }

    const payload = { ...draft, email: normalizedEmail }

    setSaving(true)
    setStatus(null)

    try {
      if (selectedId === null) {
        const created = await window.contacts.create(payload)
        setStatus({ kind: 'ok', text: 'Contact created.' })
        setSubmitAttempted(false)
        setTouched({ phone: false, zip: false, email: false })
        await refresh(deferredSearch, created.id)
      } else {
        await window.contacts.update(selectedId, payload)
        setStatus({ kind: 'ok', text: 'Contact saved.' })
        setSubmitAttempted(false)
        setTouched({ phone: false, zip: false, email: false })
        await refresh(deferredSearch, selectedId)
      }
    } catch (error) {
      setStatus({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Save failed'
      })
    } finally {
      setSaving(false)
    }
  }

  const phoneIssue = phoneError(draft.phone)
  const zipIssue = zipError(draft.zip)
  const emailIssue = emailError(draft.email)
  const showPhoneError = Boolean(phoneIssue && (touched.phone || submitAttempted))
  const showZipError = Boolean(zipIssue && (touched.zip || submitAttempted))
  const showEmailError = Boolean(emailIssue && (touched.email || submitAttempted))
  const formInvalid = Boolean(phoneIssue || zipIssue || emailIssue)

  async function onDelete(): Promise<void> {
    if (selectedId === null) return
    const label = displayName(draft)
    if (!window.confirm(`Delete ${label}?`)) return

    setSaving(true)
    setStatus(null)
    try {
      await window.contacts.delete(selectedId)
      setStatus({ kind: 'ok', text: 'Contact deleted.' })
      await refresh(deferredSearch, null)
    } catch (error) {
      setStatus({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Delete failed'
      })
    } finally {
      setSaving(false)
    }
  }

  const editingExisting = selectedId !== null

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>Contacts</h1>
          <p>Local address book stored in PostgreSQL</p>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            aria-expanded={settingsOpen}
            aria-controls="settings-panel"
            onClick={() => setSettingsOpen((open) => !open)}
          >
            Settings
          </button>
          <button type="button" className="btn btn-primary" onClick={startNew}>
            New contact
          </button>
        </div>
      </header>

      {settingsOpen && (
        <section className="settings panel" id="settings-panel" aria-label="Settings">
          <div className="settings-copy">
            <h2>Settings</h2>
            <p>Choose how the address book looks. The choice stays after you quit.</p>
          </div>
          <fieldset className="theme-choice">
            <legend>Theme</legend>
            <div className="theme-options">
              <label>
                <input
                  type="radio"
                  name="theme"
                  value="light"
                  checked={theme === 'light'}
                  onChange={() => chooseTheme('light')}
                />
                Light
              </label>
              <label>
                <input
                  type="radio"
                  name="theme"
                  value="dark"
                  checked={theme === 'dark'}
                  onChange={() => chooseTheme('dark')}
                />
                Dark
              </label>
            </div>
          </fieldset>
        </section>
      )}

      <div className="workspace">
        <section className="panel" aria-label="Browse contacts">
          <div className="panel-header">
            <h2>Browse</h2>
            <span>{loading ? 'Loading…' : `${contacts.length}`}</span>
          </div>
          <div className="search">
            <input
              type="search"
              placeholder="Search any field…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search contacts"
            />
          </div>
          {contacts.length === 0 ? (
            <div className="empty-list">
              {deferredSearch
                ? 'No contacts match that search.'
                : 'No contacts yet. Create one to get started.'}
            </div>
          ) : (
            <ul className="contact-list">
              {contacts.map((contact) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    className={`contact-item${selectedId === contact.id ? ' active' : ''}`}
                    onClick={() => selectContact(contact)}
                  >
                    <span className="name">{displayName(contact)}</span>
                    {contact.nickname.trim() && (
                      <span className="nickname">{contact.nickname}</span>
                    )}
                    <span className="meta">{locationLine(contact)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-label="Contact details">
          <div className="panel-header">
            <h2>{editingExisting ? 'Edit contact' : 'New contact'}</h2>
          </div>
          <form className="form-wrap" onSubmit={onSubmit}>
            <div className="form-grid">
              <div className="name-row">
                <div className="field">
                  <label htmlFor="firstName">First name</label>
                  <input
                    id="firstName"
                    value={draft.firstName}
                    onChange={(event) => updateField('firstName', event.target.value)}
                    autoComplete="given-name"
                  />
                </div>
                <div className="field">
                  <label htmlFor="lastName">Last name</label>
                  <input
                    id="lastName"
                    value={draft.lastName}
                    onChange={(event) => updateField('lastName', event.target.value)}
                    autoComplete="family-name"
                  />
                </div>
                <div className="field">
                  <label htmlFor="nickname">Nickname</label>
                  <input
                    id="nickname"
                    value={draft.nickname}
                    onChange={(event) => updateField('nickname', event.target.value)}
                    autoComplete="nickname"
                  />
                </div>
              </div>
              <div className="field full">
                <label htmlFor="streetAddress">Street address</label>
                <input
                  id="streetAddress"
                  value={draft.streetAddress}
                  onChange={(event) => updateField('streetAddress', event.target.value)}
                  autoComplete="street-address"
                />
              </div>
              <div className="field">
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  value={draft.city}
                  onChange={(event) => updateField('city', event.target.value)}
                  autoComplete="address-level2"
                />
              </div>
              <div className="field">
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  value={draft.state}
                  onChange={(event) => updateField('state', event.target.value)}
                  autoComplete="address-level1"
                />
              </div>
              <div className={`field${showZipError ? ' invalid' : ''}`}>
                <label htmlFor="zip">Zip</label>
                <input
                  id="zip"
                  value={draft.zip}
                  onChange={(event) => updateZip(event.target.value)}
                  onBlur={() => setTouched((current) => ({ ...current, zip: true }))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="12345 or 12345-6789"
                  aria-invalid={showZipError}
                  aria-describedby={showZipError ? 'zip-error' : undefined}
                />
                {showZipError && (
                  <span id="zip-error" className="field-error">
                    {zipIssue}
                  </span>
                )}
              </div>
              <div className={`field${showPhoneError ? ' invalid' : ''}`}>
                <label htmlFor="phone">Phone</label>
                <input
                  id="phone"
                  value={draft.phone}
                  onChange={(event) => updatePhone(event.target.value)}
                  onBlur={() => setTouched((current) => ({ ...current, phone: true }))}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="(555) 123-4567"
                  aria-invalid={showPhoneError}
                  aria-describedby={showPhoneError ? 'phone-error' : undefined}
                />
                {showPhoneError && (
                  <span id="phone-error" className="field-error">
                    {phoneIssue}
                  </span>
                )}
              </div>
              <div className={`field${showEmailError ? ' invalid' : ''}`}>
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={draft.email}
                  onChange={(event) => updateEmail(event.target.value)}
                  onBlur={(event) => {
                    updateField('email', formatEmail(event.target.value))
                    setTouched((current) => ({ ...current, email: true }))
                  }}
                  autoComplete="email"
                  placeholder="name@example.com"
                  aria-invalid={showEmailError}
                  aria-describedby={showEmailError ? 'email-error' : undefined}
                />
                {showEmailError && (
                  <span id="email-error" className="field-error">
                    {emailIssue}
                  </span>
                )}
              </div>
              <div className="field full">
                <label htmlFor="comment">Comment</label>
                <textarea
                  id="comment"
                  value={draft.comment}
                  onChange={(event) => updateField('comment', event.target.value)}
                />
              </div>
            </div>

            <div className="actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || formInvalid}
              >
                {saving ? 'Saving…' : editingExisting ? 'Save changes' : 'Create contact'}
              </button>
              {editingExisting && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={startNew}
                  disabled={saving}
                >
                  Clear form
                </button>
              )}
              {editingExisting && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={onDelete}
                  disabled={saving}
                >
                  Delete
                </button>
              )}
            </div>

            {status && <p className={`status ${status.kind}`}>{status.text}</p>}
          </form>
        </section>
      </div>
    </div>
  )
}
