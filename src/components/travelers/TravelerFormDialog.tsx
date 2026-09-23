import { useState, useEffect, useCallback } from 'react'
import { X, UserPlus, Pencil } from 'lucide-react'
import type { Traveler } from '@/lib/traveler-data'
import { generateTravelerId } from '@/lib/traveler-data'

// ─── Form data type ───────────────────────────────────────────────

interface TravelerFormData {
  name: string
  email: string
  phone: string
  dob: string
  nationality: string
  preferredLanguage: string
  docRef: string
}

type FormErrors = Partial<Record<keyof TravelerFormData, string>>

const EMPTY_FORM: TravelerFormData = {
  name: '',
  email: '',
  phone: '',
  dob: '',
  nationality: '',
  preferredLanguage: '',
  docRef: '',
}

const LANGUAGE_OPTIONS = [
  'English', 'Hindi', 'Tamil', 'Telugu', 'Kannada',
  'Malayalam', 'Marathi', 'Gujarati', 'Punjabi', 'Urdu', 'Bengali',
]

const NATIONALITY_OPTIONS = [
  'Indian', 'American', 'British', 'Canadian', 'Australian',
  'Singaporean', 'Japanese', 'German', 'French', 'UAE',
]

// ─── Validation ───────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[+0-9\s\-()]{7,20}$/

function validate(data: TravelerFormData): FormErrors {
  const errs: FormErrors = {}
  if (!data.name.trim() || data.name.trim().length < 2)
    errs.name = 'Full name must be at least 2 characters.'
  if (!data.email.trim() || !EMAIL_RE.test(data.email))
    errs.email = 'Enter a valid email address.'
  if (!data.phone.trim() || !PHONE_RE.test(data.phone))
    errs.phone = 'Enter a valid phone number.'
  if (!data.dob.trim())
    errs.dob = 'Date of birth is required.'
  if (!data.nationality)
    errs.nationality = 'Nationality is required.'
  if (!data.preferredLanguage)
    errs.preferredLanguage = 'Preferred language is required.'
  return errs
}

// ─── Field component ─────────────────────────────────────────────

interface FieldProps {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}

function Field({ label, required, error, children }: FieldProps) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  )
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm border rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400'

function inputClass(hasError: boolean): string {
  return `${INPUT_CLASS} ${hasError ? 'border-rose-300' : 'border-slate-200'}`
}

// ─── Props ────────────────────────────────────────────────────────

interface TravelerFormDialogProps {
  open: boolean
  mode: 'add' | 'edit'
  traveler?: Traveler | null
  onClose: () => void
  onSubmit: (data: TravelerFormData, id: string, isEdit: boolean) => void
}

// ─── Component ───────────────────────────────────────────────────

export default function TravelerFormDialog({
  open,
  mode,
  traveler,
  onClose,
  onSubmit,
}: TravelerFormDialogProps) {
  const [form, setForm] = useState<TravelerFormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  // Populate form when editing
  useEffect(() => {
    if (mode === 'edit' && traveler) {
      setForm({
        name:              traveler.name,
        email:             traveler.email,
        phone:             traveler.phone,
        dob:               traveler.dob,
        nationality:       traveler.nationality,
        preferredLanguage: traveler.preferredLanguage,
        docRef:            traveler.docRef ?? '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
    setErrors({})
  }, [mode, traveler, open])

  // Close on Escape
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => { if (e.key === 'Escape' && open) onClose() },
    [open, onClose],
  )
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  function handleChange(
    field: keyof TravelerFormData,
    value: string,
  ) {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setSubmitting(true)
    const id = mode === 'edit' && traveler ? traveler.id : generateTravelerId()
    onSubmit(form, id, mode === 'edit')
    setSubmitting(false)
    onClose()
  }

  if (!open) return null

  const isEdit = mode === 'edit'

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? 'Edit Traveler' : 'Add Traveler'}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">

          {/* Dialog header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              {isEdit
                ? <Pencil size={18} className="text-brand-600" />
                : <UserPlus size={18} className="text-brand-600" />
              }
              <h2 className="text-base font-bold text-slate-900">
                {isEdit ? 'Edit Traveler' : 'Add Traveler'}
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Scrollable form body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4" noValidate>

            {/* Demo banner */}
            <div className="px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs text-amber-700">
                <span className="font-semibold">Demo Environment</span> · This traveler will be
                added to local in-memory state only. No data is persisted or transmitted.
              </p>
            </div>

            {/* Name */}
            <Field label="Full Name" required error={errors.name}>
              <input
                type="text"
                value={form.name}
                onChange={e => handleChange('name', e.target.value)}
                placeholder="e.g. Aarav Mehta"
                autoComplete="name"
                className={inputClass(!!errors.name)}
              />
            </Field>

            {/* Email */}
            <Field label="Email Address" required error={errors.email}>
              <input
                type="email"
                value={form.email}
                onChange={e => handleChange('email', e.target.value)}
                placeholder="e.g. name@example.com"
                autoComplete="email"
                className={inputClass(!!errors.email)}
              />
            </Field>

            {/* Phone */}
            <Field label="Phone Number" required error={errors.phone}>
              <input
                type="tel"
                value={form.phone}
                onChange={e => handleChange('phone', e.target.value)}
                placeholder="e.g. +91 98100 00000"
                autoComplete="tel"
                className={inputClass(!!errors.phone)}
              />
            </Field>

            {/* DOB */}
            <Field label="Date of Birth" required error={errors.dob}>
              <input
                type="text"
                value={form.dob}
                onChange={e => handleChange('dob', e.target.value)}
                placeholder="e.g. 15 Mar 1992"
                className={inputClass(!!errors.dob)}
              />
            </Field>

            {/* Nationality + Language row */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nationality" required error={errors.nationality}>
                <select
                  value={form.nationality}
                  onChange={e => handleChange('nationality', e.target.value)}
                  className={inputClass(!!errors.nationality)}
                >
                  <option value="">Select…</option>
                  {NATIONALITY_OPTIONS.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </Field>

              <Field label="Preferred Language" required error={errors.preferredLanguage}>
                <select
                  value={form.preferredLanguage}
                  onChange={e => handleChange('preferredLanguage', e.target.value)}
                  className={inputClass(!!errors.preferredLanguage)}
                >
                  <option value="">Select…</option>
                  {LANGUAGE_OPTIONS.map(l => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Document reference (optional, demo only) */}
            <Field label="Document Reference (Demo only — optional)">
              <input
                type="text"
                value={form.docRef}
                onChange={e => handleChange('docRef', e.target.value)}
                placeholder="DOC-DEMO-0000"
                className={inputClass(false)}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Do not enter real passport numbers or identity documents. Demo reference only.
              </p>
            </Field>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200
                         rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form=""
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white
                         bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors
                         disabled:opacity-60 disabled:pointer-events-none"
            >
              {isEdit ? <Pencil size={14} /> : <UserPlus size={14} />}
              {isEdit ? 'Save Changes' : 'Add Traveler'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export type { TravelerFormData }
