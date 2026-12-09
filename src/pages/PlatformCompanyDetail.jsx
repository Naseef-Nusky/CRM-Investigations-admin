import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, apiDownload, apiUpload } from '../lib/api'
import FilePreview from '../components/FilePreview'
import { usePageCrumb } from '../context/PageMetaContext'
import {
  Badge,
  Btn,
  EmailLink,
  Loading,
  Modal,
  PasswordInput,
  PhoneLink,
  btnDanger,
  btnPrimary,
  btnSecondary,
  btnSmall,
  inputCls,
  label,
} from '../components/ui'

const STATUS_TONE = {
  TRIAL: 'amber',
  ACTIVE: 'green',
  SUSPENDED: 'red',
  CANCELLED: 'slate',
}

const CASE_STATUSES = [
  'NEW_ENQUIRY',
  'QUOTED',
  'AWAITING_PAYMENT',
  'AWAITING_DOCUMENTS',
  'UNDER_VERIFICATION',
  'READY_FOR_ALLOCATION',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_REPORT',
  'MANAGEMENT_REVIEW',
  'AMENDMENTS_REQUIRED',
  'REPORT_APPROVED',
  'REPORT_SENT',
  'COMPLETED',
  'CANCELLED',
]

const ENQUIRY_STATUSES = ['OPEN', 'QUOTED', 'ACCEPTED', 'DECLINED', 'CLOSED']
const QUOTE_STATUSES = ['ISSUED', 'ACCEPTED', 'DECLINED', 'EXPIRED']
const PAYMENT_STATUSES = [
  'AWAITING_PAYMENT',
  'PAYMENT_RECEIVED',
  'PART_PAYMENT',
  'OUTSTANDING_BALANCE',
  'REFUND',
  'CANCELLED',
]

const CALL_OUTCOMES = [
  'NEW_ENQUIRY',
  'QUOTATION_DISCUSSED',
  'SERVICE_AGREED',
  'PAYMENT_DISCUSSED',
  'PAYMENT_CONFIRMED',
  'AWAITING_CLIENT_DECISION',
  'SERVICE_DECLINED',
  'FOLLOW_UP_REQUIRED',
  'INVESTIGATION_UPDATE',
  'GENERAL_ENQUIRY',
  'NO_ANSWER',
  'VOICEMAIL_LEFT',
]

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'clients', label: 'Clients' },
  { id: 'cases', label: 'Cases' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'calls', label: 'Calls' },
  { id: 'files', label: 'Files' },
  { id: 'finance', label: 'Finance' },
  { id: 'users', label: 'Users' },
]

const emptyClient = {
  fullName: '',
  email: '',
  telephone: '',
  city: '',
  postcode: '',
  enquirySource: '',
  notes: '',
}

export default function PlatformCompanyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('clients')
  const [org, setOrg] = useState(null)
  usePageCrumb(org?.name || null)
  const [crm, setCrm] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [createModal, setCreateModal] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [showDeleteCompany, setShowDeleteCompany] = useState(false)
  const [form, setForm] = useState({
    name: '',
    plan: '',
    trialEndsAt: '',
    status: '',
    tradingName: '',
    email: '',
    phone: '',
    website: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postcode: '',
    country: '',
    companyNumber: '',
    vatNumber: '',
    language: 'en-GB',
  })
  const [extendDays, setExtendDays] = useState(30)

  const [clientForm, setClientForm] = useState(emptyClient)
  const [editClient, setEditClient] = useState(null)
  const [caseForm, setCaseForm] = useState({
    clientId: '',
    serviceId: '',
    status: 'NEW_ENQUIRY',
    quotedPrice: '',
    agreedPrice: '',
    instructions: '',
  })
  const [editCase, setEditCase] = useState(null)
  const [enquiryForm, setEnquiryForm] = useState({
    clientId: '',
    serviceId: '',
    summary: '',
    status: 'OPEN',
    notes: '',
  })
  const [editEnquiry, setEditEnquiry] = useState(null)
  const [quoteForm, setQuoteForm] = useState({
    serviceId: '',
    enquiryId: '',
    amount: '',
    status: 'ISSUED',
    details: '',
  })
  const [editQuote, setEditQuote] = useState(null)
  const [paymentForm, setPaymentForm] = useState({
    clientId: '',
    investigationId: '',
    amount: '',
    status: 'PAYMENT_RECEIVED',
    method: '',
    notes: '',
  })
  const [editPayment, setEditPayment] = useState(null)
  const [callForm, setCallForm] = useState({
    direction: 'INCOMING',
    outcome: 'GENERAL_ENQUIRY',
    clientId: '',
    investigationId: '',
    telephone: '',
    personSpokenTo: '',
    purpose: '',
    notes: '',
    followUpAt: '',
  })
  const [docForm, setDocForm] = useState({
    file: null,
    title: '',
    category: '',
    clientId: '',
    investigationId: '',
  })
  const [evidenceForm, setEvidenceForm] = useState({
    file: null,
    title: '',
    notes: '',
    investigationId: '',
  })
  const [preview, setPreview] = useState(null)
  const [docInputKey, setDocInputKey] = useState(0)
  const [evidenceInputKey, setEvidenceInputKey] = useState(0)
  const [userForm, setUserForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'OFFICE_ADMIN',
    password: '',
  })
  const emptyUserForm = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'OFFICE_ADMIN',
    password: '',
  }

  const clients = crm?.clients || []
  const cases = crm?.cases || []
  const services = crm?.services || []
  const investigators = crm?.investigators || []
  const documents = crm?.documents || []
  const calls = crm?.calls || []
  const invoices = crm?.invoices || []
  const evidence = crm?.evidence || []

  const casesForClient = useMemo(() => {
    if (!paymentForm.clientId) return cases
    return cases.filter((c) => c.client?.id === paymentForm.clientId)
  }, [cases, paymentForm.clientId])

  async function loadOrg() {
    const res = await api(`/platform/organizations/${id}`)
    const organization = res.data.organization
    setOrg(organization)
    setForm({
      name: organization.name || '',
      plan: organization.plan || '',
      status: organization.status || '',
      trialEndsAt: organization.trialEndsAt
        ? new Date(organization.trialEndsAt).toISOString().slice(0, 10)
        : '',
      tradingName: organization.tradingName || '',
      email: organization.email || '',
      phone: organization.phone || '',
      website: organization.website || '',
      addressLine1: organization.addressLine1 || '',
      addressLine2: organization.addressLine2 || '',
      city: organization.city || '',
      postcode: organization.postcode || '',
      country: organization.country || '',
      companyNumber: organization.companyNumber || '',
      vatNumber: organization.vatNumber || '',
      language: organization.language || 'en-GB',
    })
    if (organization.slug && organization.slug !== id) {
      navigate(`/companies/${organization.slug}`, { replace: true })
    }
  }

  async function loadCrm() {
    const res = await api(`/platform/organizations/${id}/crm`)
    setCrm(res.data)
  }

  useEffect(() => {
    Promise.all([loadOrg(), loadCrm()]).catch((err) => setError(err.message))
  }, [id])

  async function run(action, { reloadCrm = true, reloadOrg = true, successMessage = 'Saved' } = {}) {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await action()
      if (reloadOrg) await loadOrg()
      if (reloadCrm) await loadCrm()
      if (successMessage) setMessage(successMessage)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!org && !error) {
    return <Loading label="Loading company…" size="lg" center />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/" className="text-xs text-[var(--crm-accent-strong)] hover:underline">
            ← All companies
          </Link>
          <h2 className="text-2xl font-semibold text-slate-900 mt-1">{org?.name || 'Company'}</h2>
          <p className="text-sm text-slate-600 mt-1">
            Full company CRM actions in platform admin · {org?.slug}
          </p>
        </div>
        {org && <Badge status={org.status} tone={STATUS_TONE[org.status]} />}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-emerald-700">{message}</p>}

      <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto border-b border-[var(--crm-border)]">
        <div className="flex gap-1 min-w-max">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-sm border-b-2 -mb-px whitespace-nowrap ${
                tab === t.id
                  ? 'border-[var(--crm-accent)] text-[var(--crm-accent-strong)] font-medium'
                  : 'border-transparent text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {org && tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              ['Users', org.counts?.users],
              ['Clients', org.counts?.clients],
              ['Cases', org.counts?.cases],
              ['Quotations', org.counts?.quotations],
              ['Payments', org.counts?.payments],
              ['Invoices', org.counts?.invoices],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-[var(--crm-border)] bg-white px-3 py-3">
                <p className="text-[11px] uppercase tracking-wide text-[var(--crm-muted)]">{k}</p>
                <p className="text-xl font-semibold mt-1">{v ?? 0}</p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[var(--crm-border)] bg-white p-4 space-y-4">
            <h3 className="font-semibold">Company settings</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Name">
                <input className={inputCls} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </Field>
              <Field label="Trading name">
                <input className={inputCls} value={form.tradingName} onChange={(e) => setForm((f) => ({ ...f, tradingName: e.target.value }))} />
              </Field>
              <Field label="Plan">
                <input className={inputCls} value={form.plan} onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))} />
              </Field>
              <Field label="Status">
                <select className={inputCls} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="TRIAL">Trial</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </Field>
              <Field label="Trial end date">
                <input type="date" className={inputCls} value={form.trialEndsAt} onChange={(e) => setForm((f) => ({ ...f, trialEndsAt: e.target.value }))} />
              </Field>
              <Field label="Language">
                <select className={inputCls} value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}>
                  <option value="en-GB">English (UK)</option>
                  <option value="en-US">English (US)</option>
                </select>
              </Field>
              <Field label="Email">
                <input className={inputCls} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </Field>
              <Field label="Phone">
                <input className={inputCls} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </Field>
              <Field label="Website">
                <input className={inputCls} value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} />
              </Field>
              <Field label="Company number">
                <input className={inputCls} value={form.companyNumber} onChange={(e) => setForm((f) => ({ ...f, companyNumber: e.target.value }))} />
              </Field>
              <Field label="VAT number">
                <input className={inputCls} value={form.vatNumber} onChange={(e) => setForm((f) => ({ ...f, vatNumber: e.target.value }))} />
              </Field>
              <Field label="Address line 1">
                <input className={inputCls} value={form.addressLine1} onChange={(e) => setForm((f) => ({ ...f, addressLine1: e.target.value }))} />
              </Field>
              <Field label="Address line 2">
                <input className={inputCls} value={form.addressLine2} onChange={(e) => setForm((f) => ({ ...f, addressLine2: e.target.value }))} />
              </Field>
              <Field label="City">
                <input className={inputCls} value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
              </Field>
              <Field label="Postcode">
                <input className={inputCls} value={form.postcode} onChange={(e) => setForm((f) => ({ ...f, postcode: e.target.value }))} />
              </Field>
              <Field label="Country">
                <input className={inputCls} value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                className={btnPrimary}
                onClick={() =>
                  run(() =>
                    api(`/platform/organizations/${id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({
                        name: form.name,
                        plan: form.plan,
                        status: form.status,
                        trialEndsAt: form.trialEndsAt || null,
                        language: form.language,
                        tradingName: form.tradingName || null,
                        email: form.email || null,
                        phone: form.phone || null,
                        website: form.website || null,
                        addressLine1: form.addressLine1 || null,
                        addressLine2: form.addressLine2 || null,
                        city: form.city || null,
                        postcode: form.postcode || null,
                        country: form.country || null,
                        companyNumber: form.companyNumber || null,
                        vatNumber: form.vatNumber || null,
                      }),
                    }), { reloadCrm: false })
                }
              >
                Save company
              </button>
              <button
                type="button"
                disabled={saving}
                className={btnSecondary}
                onClick={() =>
                  run(() =>
                    api(`/platform/organizations/${id}/status`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'ACTIVE', plan: 'standard' }),
                    }), { reloadCrm: false })
                }
              >
                Activate
              </button>
              <button
                type="button"
                disabled={saving}
                className={btnSecondary}
                onClick={() =>
                  run(() =>
                    api(`/platform/organizations/${id}/status`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'SUSPENDED' }),
                    }), { reloadCrm: false })
                }
              >
                Suspend
              </button>
              <div className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-300 bg-white px-2">
                <label className="flex items-center gap-1.5 text-sm text-slate-600 whitespace-nowrap">
                  <span>Trial days</span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    className="h-7 w-16 rounded border border-slate-200 px-2 text-sm"
                    value={extendDays}
                    onChange={(e) => setExtendDays(Number(e.target.value) || 30)}
                  />
                </label>
                <button
                  type="button"
                  disabled={saving}
                  className="inline-flex h-7 items-center rounded bg-slate-100 px-2.5 text-sm text-slate-700 hover:bg-slate-200 disabled:opacity-60"
                  onClick={() =>
                    run(() =>
                      api(`/platform/organizations/${id}/extend-trial`, {
                        method: 'POST',
                        body: JSON.stringify({ days: extendDays }),
                      }), { reloadCrm: false })
                  }
                >
                  Extend
                </button>
              </div>
              <button
                type="button"
                disabled={saving}
                className={btnDanger}
                onClick={() => {
                  setDeleteConfirm('')
                  setShowDeleteCompany(true)
                }}
              >
                Delete company
              </button>
            </div>
          </div>

          <Modal
            open={showDeleteCompany}
            onClose={() => {
              if (!saving) setShowDeleteCompany(false)
            }}
            title="Delete company permanently?"
            footer={
              <>
                <Btn variant="secondary" disabled={saving} onClick={() => setShowDeleteCompany(false)}>
                  Cancel
                </Btn>
                <Btn
                  variant="danger"
                  loading={saving}
                  disabled={saving || deleteConfirm.trim() !== org.slug}
                  onClick={() =>
                    run(
                      async () => {
                        await api(`/platform/organizations/${id}`, {
                          method: 'DELETE',
                          body: JSON.stringify({ confirm: deleteConfirm.trim() }),
                        })
                        navigate('/')
                      },
                      { reloadCrm: false, reloadOrg: false, successMessage: '' }
                    )
                  }
                >
                  Delete forever
                </Btn>
              </>
            }
          >
            <p className="text-sm text-slate-700">
              This permanently removes <span className="font-medium">{org.name}</span>, all users,
              clients, cases, files and finance records. Type the slug{' '}
              <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">{org.slug}</span>{' '}
              to confirm.
            </p>
            <Field label="Company slug" className="mt-3">
              <input
                className={inputCls}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder={org.slug}
                autoComplete="off"
              />
            </Field>
          </Modal>
        </div>
      )}

      {org && tab === 'clients' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Btn icon="plus" onClick={() => setCreateModal('client')}>Add client</Btn>
          </div>
          <Modal
            open={createModal === 'client'}
            onClose={() => {
              setCreateModal(null)
              setClientForm(emptyClient)
              setError('')
            }}
            title="Add client"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => {
                  setCreateModal(null)
                  setClientForm(emptyClient)
                  setError('')
                }}>Cancel</Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/clients`, {
                        method: 'POST',
                        body: JSON.stringify(clientForm),
                      })
                      setClientForm(emptyClient)
                      setCreateModal(null)
                    })
                  }
                >
                  Create client
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              {Object.entries({
                fullName: 'Full name',
                email: 'Email',
                telephone: 'Telephone',
                city: 'City',
                postcode: 'Postcode',
                enquirySource: 'Enquiry source',
              }).map(([key, text]) => (
                <Field key={key} label={text}>
                  <input className={inputCls} value={clientForm[key]} onChange={(e) => setClientForm((f) => ({ ...f, [key]: e.target.value }))} />
                </Field>
              ))}
              <div className="md:col-span-2">
                <Field label="Notes">
                  <textarea className={inputCls} rows={2} value={clientForm.notes} onChange={(e) => setClientForm((f) => ({ ...f, notes: e.target.value }))} />
                </Field>
              </div>
            </div>
          </Modal>

          <Table
            headers={['Name', 'Email', 'Phone', 'Cases', '']}
            empty="No clients"
            rows={clients.map((c) => [
              c.fullName,
              <EmailLink key="email" value={c.email} />,
              <PhoneLink key="phone" value={c.telephone} />,
              c._count?.investigations ?? 0,
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" className={btnSecondary} onClick={() => setEditClient({ ...c })}>
                  Edit
                </button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={saving}
                  onClick={() => {
                    if (!window.confirm(`Delete client ${c.fullName}? Related cases and records will also be removed.`)) return
                    run(() => api(`/platform/organizations/${id}/crm/clients/${c.id}`, { method: 'DELETE' }))
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />

          <Modal
            open={Boolean(editClient)}
            onClose={() => {
              setEditClient(null)
              setError('')
            }}
            title={`Edit client · ${editClient?.fullName || ''}`}
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => setEditClient(null)}>Cancel</Btn>
                <Btn
                  icon="save"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/clients/${editClient.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify(editClient),
                      })
                      setEditClient(null)
                    })
                  }
                >
                  Save client
                </Btn>
              </>
            }
          >
            {editClient && (
              <>
              <div className="grid md:grid-cols-2 gap-3">
                {['fullName', 'email', 'telephone', 'city', 'postcode', 'enquirySource'].map((key) => (
                  <Field key={key} label={label(key)}>
                    <input className={inputCls} value={editClient[key] || ''} onChange={(e) => setEditClient((c) => ({ ...c, [key]: e.target.value }))} />
                  </Field>
                ))}
                <div className="md:col-span-2">
                  <Field label="Notes">
                    <textarea className={inputCls} rows={2} value={editClient.notes || ''} onChange={(e) => setEditClient((c) => ({ ...c, notes: e.target.value }))} />
                  </Field>
                </div>
              </div>
              </>
            )}
          </Modal>
        </div>
      )}

      {org && tab === 'cases' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Btn icon="plus" onClick={() => setCreateModal('case')}>Create case</Btn>
          </div>
          <Modal
            open={createModal === 'case'}
            onClose={() => {
              setCreateModal(null)
              setCaseForm({ clientId: '', serviceId: '', status: 'NEW_ENQUIRY', quotedPrice: '', agreedPrice: '', instructions: '' })
              setError('')
            }}
            title="Create case"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => {
                  setCreateModal(null)
                  setCaseForm({ clientId: '', serviceId: '', status: 'NEW_ENQUIRY', quotedPrice: '', agreedPrice: '', instructions: '' })
                  setError('')
                }}>Cancel</Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/cases`, {
                        method: 'POST',
                        body: JSON.stringify(caseForm),
                      })
                      setCaseForm({ clientId: '', serviceId: '', status: 'NEW_ENQUIRY', quotedPrice: '', agreedPrice: '', instructions: '' })
                      setCreateModal(null)
                    })
                  }
                >
                  Create case
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Client">
                <select className={inputCls} value={caseForm.clientId} onChange={(e) => setCaseForm((f) => ({ ...f, clientId: e.target.value }))}>
                  <option value="">Select client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.fullName}</option>
                  ))}
                </select>
              </Field>
              <Field label="Service">
                <select className={inputCls} value={caseForm.serviceId} onChange={(e) => setCaseForm((f) => ({ ...f, serviceId: e.target.value }))}>
                  <option value="">Optional</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Status">
                <select className={inputCls} value={caseForm.status} onChange={(e) => setCaseForm((f) => ({ ...f, status: e.target.value }))}>
                  {CASE_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </Field>
              <Field label="Quoted price">
                <input className={inputCls} type="number" value={caseForm.quotedPrice} onChange={(e) => setCaseForm((f) => ({ ...f, quotedPrice: e.target.value }))} />
              </Field>
              <div className="md:col-span-2">
                <Field label="Instructions">
                  <textarea className={inputCls} rows={2} value={caseForm.instructions} onChange={(e) => setCaseForm((f) => ({ ...f, instructions: e.target.value }))} />
                </Field>
              </div>
            </div>
          </Modal>

          <Table
            headers={['Reference', 'Client', 'Status', 'Service', '']}
            empty="No cases"
            rows={cases.map((c) => [
              c.reference,
              c.client?.fullName || '—',
              <Badge key="s" status={c.status} />,
              c.service?.name || '—',
              <div key="a" className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() =>
                    setEditCase({
                      ...c,
                      assignedInvestigatorId: c.assignedInvestigator?.id || '',
                      serviceId: c.service?.id || '',
                    })
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={saving}
                  onClick={() => {
                    if (!window.confirm(`Delete case ${c.reference}?`)) return
                    run(() => api(`/platform/organizations/${id}/crm/cases/${c.id}`, { method: 'DELETE' }))
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />

          <Modal
            open={Boolean(editCase)}
            onClose={() => {
              setEditCase(null)
              setError('')
            }}
            title={`Edit case · ${editCase?.reference || ''}`}
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => setEditCase(null)}>Cancel</Btn>
                <Btn
                  icon="save"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/cases/${editCase.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          status: editCase.status,
                          serviceId: editCase.serviceId || null,
                          assignedInvestigatorId: editCase.assignedInvestigatorId || null,
                          agreedPrice: editCase.agreedPrice,
                          instructions: editCase.instructions,
                          managementNotes: editCase.managementNotes,
                        }),
                      })
                      setEditCase(null)
                    })
                  }
                >
                  Save case
                </Btn>
              </>
            }
          >
            {editCase && (
              <>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="Status">
                  <select className={inputCls} value={editCase.status} onChange={(e) => setEditCase((c) => ({ ...c, status: e.target.value }))}>
                    {CASE_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </Field>
                <Field label="Service">
                  <select className={inputCls} value={editCase.serviceId || ''} onChange={(e) => setEditCase((c) => ({ ...c, serviceId: e.target.value }))}>
                    <option value="">None</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </Field>
                <Field label="Investigator">
                  <select className={inputCls} value={editCase.assignedInvestigatorId || ''} onChange={(e) => setEditCase((c) => ({ ...c, assignedInvestigatorId: e.target.value }))}>
                    <option value="">Unassigned</option>
                    {investigators.map((u) => (
                      <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Agreed price">
                  <input type="number" className={inputCls} value={editCase.agreedPrice ?? ''} onChange={(e) => setEditCase((c) => ({ ...c, agreedPrice: e.target.value }))} />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Instructions">
                    <textarea className={inputCls} rows={2} value={editCase.instructions || ''} onChange={(e) => setEditCase((c) => ({ ...c, instructions: e.target.value }))} />
                  </Field>
                </div>
                <div className="md:col-span-2">
                  <Field label="Management notes">
                    <textarea className={inputCls} rows={2} value={editCase.managementNotes || ''} onChange={(e) => setEditCase((c) => ({ ...c, managementNotes: e.target.value }))} />
                  </Field>
                </div>
              </div>
              </>
            )}
          </Modal>
        </div>
      )}

      {org && tab === 'enquiries' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Btn icon="plus" onClick={() => setCreateModal('enquiry')}>Create enquiry</Btn>
          </div>
          <Modal
            open={createModal === 'enquiry'}
            onClose={() => {
              setCreateModal(null)
              setEnquiryForm({ clientId: '', serviceId: '', summary: '', status: 'OPEN', notes: '' })
              setError('')
            }}
            title="Create enquiry"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => {
                  setCreateModal(null)
                  setEnquiryForm({ clientId: '', serviceId: '', summary: '', status: 'OPEN', notes: '' })
                  setError('')
                }}>Cancel</Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/enquiries`, {
                        method: 'POST',
                        body: JSON.stringify(enquiryForm),
                      })
                      setEnquiryForm({ clientId: '', serviceId: '', summary: '', status: 'OPEN', notes: '' })
                      setCreateModal(null)
                    })
                  }
                >
                  Create enquiry
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Client">
                <select className={inputCls} value={enquiryForm.clientId} onChange={(e) => setEnquiryForm((f) => ({ ...f, clientId: e.target.value }))}>
                  <option value="">Select client</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                </select>
              </Field>
              <Field label="Service">
                <select className={inputCls} value={enquiryForm.serviceId} onChange={(e) => setEnquiryForm((f) => ({ ...f, serviceId: e.target.value }))}>
                  <option value="">Optional</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Status">
                <select className={inputCls} value={enquiryForm.status} onChange={(e) => setEnquiryForm((f) => ({ ...f, status: e.target.value }))}>
                  {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </Field>
              <div className="md:col-span-2">
                <Field label="Summary">
                  <textarea className={inputCls} rows={2} value={enquiryForm.summary} onChange={(e) => setEnquiryForm((f) => ({ ...f, summary: e.target.value }))} />
                </Field>
              </div>
            </div>
          </Modal>

          <Table
            headers={['Client', 'Summary', 'Status', 'Created', '']}
            empty="No enquiries"
            rows={(crm?.enquiries || []).map((e) => [
              e.client?.fullName || '—',
              <span key="sum" className="max-w-xs truncate block">{e.summary}</span>,
              <Badge key="st" status={e.status} />,
              new Date(e.createdAt).toLocaleDateString('en-GB'),
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" className={btnSecondary} onClick={() => setEditEnquiry({ ...e })}>Edit</button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={saving}
                  onClick={() => {
                    if (!window.confirm(`Delete enquiry for ${e.client?.fullName || 'client'}? Linked quotations will also be removed.`)) return
                    run(() => api(`/platform/organizations/${id}/crm/enquiries/${e.id}`, { method: 'DELETE' }))
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />

          <Modal
            open={Boolean(editEnquiry)}
            onClose={() => {
              setEditEnquiry(null)
              setError('')
            }}
            title="Edit enquiry"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => setEditEnquiry(null)}>Cancel</Btn>
                <Btn
                  icon="save"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/enquiries/${editEnquiry.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          status: editEnquiry.status,
                          summary: editEnquiry.summary,
                          notes: editEnquiry.notes,
                        }),
                      })
                      setEditEnquiry(null)
                    })
                  }
                >
                  Save enquiry
                </Btn>
              </>
            }
          >
            {editEnquiry && (
              <>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="Status">
                  <select className={inputCls} value={editEnquiry.status} onChange={(e) => setEditEnquiry((x) => ({ ...x, status: e.target.value }))}>
                    {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </Field>
                <div className="md:col-span-2">
                  <Field label="Summary">
                    <textarea className={inputCls} rows={2} value={editEnquiry.summary || ''} onChange={(e) => setEditEnquiry((x) => ({ ...x, summary: e.target.value }))} />
                  </Field>
                </div>
                <div className="md:col-span-2">
                  <Field label="Notes">
                    <textarea className={inputCls} rows={2} value={editEnquiry.notes || ''} onChange={(e) => setEditEnquiry((x) => ({ ...x, notes: e.target.value }))} />
                  </Field>
                </div>
              </div>
              </>
            )}
          </Modal>
        </div>
      )}

      {org && tab === 'finance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2">
            <Btn icon="plus" onClick={() => setCreateModal('payment')}>Add payment</Btn>
            <Btn icon="plus" onClick={() => setCreateModal('quotation')}>Add quotation</Btn>
          </div>
          <Modal
            open={createModal === 'payment'}
            onClose={() => {
              setCreateModal(null)
              setPaymentForm({ clientId: '', investigationId: '', amount: '', status: 'PAYMENT_RECEIVED', method: '', notes: '' })
              setError('')
            }}
            title="Add payment"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => {
                  setCreateModal(null)
                  setPaymentForm({ clientId: '', investigationId: '', amount: '', status: 'PAYMENT_RECEIVED', method: '', notes: '' })
                  setError('')
                }}>Cancel</Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/payments`, {
                        method: 'POST',
                        body: JSON.stringify(paymentForm),
                      })
                      setPaymentForm({ clientId: '', investigationId: '', amount: '', status: 'PAYMENT_RECEIVED', method: '', notes: '' })
                      setCreateModal(null)
                    })
                  }
                >
                  Create payment
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Client">
                <select
                  className={inputCls}
                  value={paymentForm.clientId}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, clientId: e.target.value, investigationId: '' }))}
                >
                  <option value="">Select client</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
                </select>
              </Field>
              <Field label="Case">
                <select className={inputCls} value={paymentForm.investigationId} onChange={(e) => setPaymentForm((f) => ({ ...f, investigationId: e.target.value }))}>
                  <option value="">Optional</option>
                  {casesForClient.map((c) => <option key={c.id} value={c.id}>{c.reference}</option>)}
                </select>
              </Field>
              <Field label="Amount">
                <input type="number" className={inputCls} value={paymentForm.amount} onChange={(e) => setPaymentForm((f) => ({ ...f, amount: e.target.value }))} />
              </Field>
              <Field label="Status">
                <select className={inputCls} value={paymentForm.status} onChange={(e) => setPaymentForm((f) => ({ ...f, status: e.target.value }))}>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </Field>
              <Field label="Method">
                <input className={inputCls} value={paymentForm.method} onChange={(e) => setPaymentForm((f) => ({ ...f, method: e.target.value }))} />
              </Field>
            </div>
          </Modal>

          <Table
            headers={['Client / case', 'Amount', 'Status', 'Date', '']}
            empty="No payments"
            rows={(crm?.payments || []).map((p) => [
              `${p.client?.fullName || '—'}${p.investigation?.reference ? ` · ${p.investigation.reference}` : ''}`,
              p.amount != null ? `£${p.amount}` : '—',
              <Badge key="s" status={p.status} />,
              new Date(p.createdAt).toLocaleDateString('en-GB'),
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" className={btnSecondary} onClick={() => setEditPayment({ ...p })}>
                  Edit
                </button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={saving}
                  onClick={() => {
                    if (!window.confirm('Delete this payment?')) return
                    run(() =>
                      api(`/platform/organizations/${id}/crm/payments/${p.id}`, { method: 'DELETE' })
                    )
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />

          <Modal
            open={Boolean(editPayment)}
            onClose={() => {
              setEditPayment(null)
              setError('')
            }}
            title="Edit payment"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => setEditPayment(null)}>Cancel</Btn>
                <Btn
                  icon="save"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/payments/${editPayment.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          amount: editPayment.amount,
                          status: editPayment.status,
                          method: editPayment.method,
                          notes: editPayment.notes,
                        }),
                      })
                      setEditPayment(null)
                    })
                  }
                >
                  Save payment
                </Btn>
              </>
            }
          >
            {editPayment && (
              <>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="Amount">
                  <input type="number" className={inputCls} value={editPayment.amount ?? ''} onChange={(e) => setEditPayment((p) => ({ ...p, amount: e.target.value }))} />
                </Field>
                <Field label="Status">
                  <select className={inputCls} value={editPayment.status} onChange={(e) => setEditPayment((p) => ({ ...p, status: e.target.value }))}>
                    {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </Field>
                <Field label="Method">
                  <input className={inputCls} value={editPayment.method || ''} onChange={(e) => setEditPayment((p) => ({ ...p, method: e.target.value }))} />
                </Field>
              </div>
              </>
            )}
          </Modal>

          <Modal
            open={createModal === 'quotation'}
            onClose={() => {
              setCreateModal(null)
              setQuoteForm({ serviceId: '', enquiryId: '', amount: '', status: 'ISSUED', details: '' })
              setError('')
            }}
            title="Add quotation"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => {
                  setCreateModal(null)
                  setQuoteForm({ serviceId: '', enquiryId: '', amount: '', status: 'ISSUED', details: '' })
                  setError('')
                }}>Cancel</Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/quotations`, {
                        method: 'POST',
                        body: JSON.stringify(quoteForm),
                      })
                      setQuoteForm({ serviceId: '', enquiryId: '', amount: '', status: 'ISSUED', details: '' })
                      setCreateModal(null)
                    })
                  }
                >
                  Create quotation
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Service">
                <select className={inputCls} value={quoteForm.serviceId} onChange={(e) => setQuoteForm((f) => ({ ...f, serviceId: e.target.value }))}>
                  <option value="">Select service</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Enquiry">
                <select className={inputCls} value={quoteForm.enquiryId} onChange={(e) => setQuoteForm((f) => ({ ...f, enquiryId: e.target.value }))}>
                  <option value="">Optional</option>
                  {(crm?.enquiries || []).map((e) => (
                    <option key={e.id} value={e.id}>{e.client?.fullName || 'Enquiry'} · {label(e.status)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Amount">
                <input type="number" className={inputCls} value={quoteForm.amount} onChange={(e) => setQuoteForm((f) => ({ ...f, amount: e.target.value }))} />
              </Field>
              <Field label="Status">
                <select className={inputCls} value={quoteForm.status} onChange={(e) => setQuoteForm((f) => ({ ...f, status: e.target.value }))}>
                  {QUOTE_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                </select>
              </Field>
            </div>
          </Modal>

          <Table
            headers={['Client', 'Service', 'Amount', 'Status', '']}
            empty="No quotations"
            rows={(crm?.quotations || []).map((q) => [
              q.client?.fullName || '—',
              q.service?.name || '—',
              q.amount != null ? `£${q.amount}` : '—',
              <Badge key="s" status={q.status || 'ISSUED'} />,
              <div key="a" className="flex flex-wrap gap-2">
                <button type="button" className={btnSecondary} onClick={() => setEditQuote({ ...q })}>Edit</button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={saving}
                  onClick={() => {
                    if (!window.confirm('Delete this quotation?')) return
                    run(() => api(`/platform/organizations/${id}/crm/quotations/${q.id}`, { method: 'DELETE' }))
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />

          <Modal
            open={Boolean(editQuote)}
            onClose={() => {
              setEditQuote(null)
              setError('')
            }}
            title="Edit quotation"
            size="lg"
            footer={
              <>
                <Btn variant="secondary" onClick={() => setEditQuote(null)}>Cancel</Btn>
                <Btn
                  icon="save"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/quotations/${editQuote.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          amount: editQuote.amount,
                          status: editQuote.status,
                          details: editQuote.details,
                        }),
                      })
                      setEditQuote(null)
                    })
                  }
                >
                  Save quotation
                </Btn>
              </>
            }
          >
            {editQuote && (
              <>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="Amount">
                  <input type="number" className={inputCls} value={editQuote.amount ?? ''} onChange={(e) => setEditQuote((q) => ({ ...q, amount: e.target.value }))} />
                </Field>
                <Field label="Status">
                  <select className={inputCls} value={editQuote.status || 'ISSUED'} onChange={(e) => setEditQuote((q) => ({ ...q, status: e.target.value }))}>
                    {QUOTE_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </Field>
                <div className="md:col-span-2">
                  <Field label="Details">
                    <textarea className={inputCls} rows={2} value={editQuote.details || ''} onChange={(e) => setEditQuote((q) => ({ ...q, details: e.target.value }))} />
                  </Field>
                </div>
              </div>
              </>
            )}
          </Modal>
        </div>
      )}

      {org && tab === 'calls' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Btn icon="plus" onClick={() => setCreateModal('call')}>
              Log call
            </Btn>
          </div>

          <Modal
            open={createModal === 'call'}
            onClose={() => {
              if (saving) return
              setCreateModal(null)
              setCallForm({
                direction: 'INCOMING',
                outcome: 'GENERAL_ENQUIRY',
                clientId: '',
                investigationId: '',
                telephone: '',
                personSpokenTo: '',
                purpose: '',
                notes: '',
                followUpAt: '',
              })
              setError('')
            }}
            title="Log call"
            size="lg"
            footer={
              <>
                <Btn
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    setCreateModal(null)
                    setCallForm({
                      direction: 'INCOMING',
                      outcome: 'GENERAL_ENQUIRY',
                      clientId: '',
                      investigationId: '',
                      telephone: '',
                      personSpokenTo: '',
                      purpose: '',
                      notes: '',
                      followUpAt: '',
                    })
                  }}
                >
                  Cancel
                </Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={saving}
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/crm/calls`, {
                        method: 'POST',
                        body: JSON.stringify({
                          ...callForm,
                          clientId: callForm.clientId || null,
                          investigationId: callForm.investigationId || null,
                          followUpAt: callForm.followUpAt || null,
                        }),
                      })
                      setCallForm({
                        direction: 'INCOMING',
                        outcome: 'GENERAL_ENQUIRY',
                        clientId: '',
                        investigationId: '',
                        telephone: '',
                        personSpokenTo: '',
                        purpose: '',
                        notes: '',
                        followUpAt: '',
                      })
                      setCreateModal(null)
                    })
                  }
                >
                  Save call
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="Direction">
                <select
                  className={inputCls}
                  value={callForm.direction}
                  onChange={(e) => setCallForm((f) => ({ ...f, direction: e.target.value }))}
                >
                  <option value="INCOMING">Incoming</option>
                  <option value="OUTGOING">Outgoing</option>
                </select>
              </Field>
              <Field label="Outcome">
                <select
                  className={inputCls}
                  value={callForm.outcome}
                  onChange={(e) => setCallForm((f) => ({ ...f, outcome: e.target.value }))}
                >
                  {CALL_OUTCOMES.map((o) => (
                    <option key={o} value={o}>
                      {label(o)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Client">
                <select
                  className={inputCls}
                  value={callForm.clientId}
                  onChange={(e) => setCallForm((f) => ({ ...f, clientId: e.target.value }))}
                >
                  <option value="">Optional</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Case">
                <select
                  className={inputCls}
                  value={callForm.investigationId}
                  onChange={(e) => setCallForm((f) => ({ ...f, investigationId: e.target.value }))}
                >
                  <option value="">Optional</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.reference} · {c.client?.fullName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Telephone">
                <input
                  className={inputCls}
                  value={callForm.telephone}
                  onChange={(e) => setCallForm((f) => ({ ...f, telephone: e.target.value }))}
                  placeholder="07xxx xxxxxx"
                />
              </Field>
              <Field label="Person spoken to">
                <input
                  className={inputCls}
                  value={callForm.personSpokenTo}
                  onChange={(e) => setCallForm((f) => ({ ...f, personSpokenTo: e.target.value }))}
                  placeholder="Name"
                />
              </Field>
              <Field label="Purpose">
                <input
                  className={inputCls}
                  value={callForm.purpose}
                  onChange={(e) => setCallForm((f) => ({ ...f, purpose: e.target.value }))}
                  placeholder="Reason for call"
                />
              </Field>
              <Field label="Follow up at">
                <input
                  type="datetime-local"
                  className={inputCls}
                  value={callForm.followUpAt}
                  onChange={(e) => setCallForm((f) => ({ ...f, followUpAt: e.target.value }))}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Notes">
                  <textarea
                    className={inputCls}
                    rows={2}
                    value={callForm.notes}
                    onChange={(e) => setCallForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Call notes…"
                  />
                </Field>
              </div>
            </div>
          </Modal>

          <Table
            headers={['When', 'Dir', 'Client / case', 'Outcome', 'Handler', 'Notes', '']}
            empty="No calls"
            rows={calls.map((c) => [
              new Date(c.contactedAt).toLocaleString('en-GB'),
              label(c.direction),
              `${c.client?.fullName || '—'} / ${c.investigation?.reference || '—'}`,
              label(c.outcome),
              c.handler ? `${c.handler.firstName} ${c.handler.lastName}` : '—',
              c.notes || c.purpose || '—',
              <button
                key="del"
                type="button"
                className={btnDanger}
                disabled={saving}
                onClick={() => {
                  if (!window.confirm('Delete this call log entry?')) return
                  run(() => api(`/platform/organizations/${id}/crm/calls/${c.id}`, { method: 'DELETE' }))
                }}
              >
                Delete
              </button>,
            ])}
          />
        </div>
      )}

      {org && tab === 'files' && (
        <div className="space-y-6">
          <div className="flex flex-wrap justify-end gap-2">
            <Btn icon="plus" onClick={() => setCreateModal('document')}>
              Upload document
            </Btn>
            <Btn icon="plus" onClick={() => setCreateModal('evidence')}>
              Upload evidence
            </Btn>
          </div>

          <Modal
            open={createModal === 'document'}
            onClose={() => {
              if (saving) return
              setCreateModal(null)
              setDocForm({ file: null, title: '', category: '', clientId: '', investigationId: '' })
              setDocInputKey((k) => k + 1)
              setError('')
            }}
            title="Upload document"
            size="lg"
            footer={
              <>
                <Btn
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    setCreateModal(null)
                    setDocForm({ file: null, title: '', category: '', clientId: '', investigationId: '' })
                    setDocInputKey((k) => k + 1)
                  }}
                >
                  Cancel
                </Btn>
                <Btn
                  icon="upload"
                  loading={saving}
                  disabled={saving || !docForm.file}
                  onClick={() =>
                    run(async () => {
                      const fd = new FormData()
                      fd.append('file', docForm.file)
                      if (docForm.title) fd.append('title', docForm.title)
                      if (docForm.clientId) fd.append('clientId', docForm.clientId)
                      if (docForm.investigationId) fd.append('investigationId', docForm.investigationId)
                      await apiUpload(`/platform/organizations/${id}/crm/documents`, fd)
                      setDocForm({ file: null, title: '', category: '', clientId: '', investigationId: '' })
                      setDocInputKey((k) => k + 1)
                      setCreateModal(null)
                    })
                  }
                >
                  {saving ? 'Uploading…' : 'Upload'}
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="File *">
                <input
                  key={docInputKey}
                  type="file"
                  className={inputCls}
                  onChange={(e) => setDocForm((f) => ({ ...f, file: e.target.files?.[0] || null }))}
                />
              </Field>
              <Field label="Title">
                <input
                  className={inputCls}
                  value={docForm.title}
                  onChange={(e) => setDocForm((f) => ({ ...f, title: e.target.value }))}
                />
              </Field>
              <Field label="Client">
                <select
                  className={inputCls}
                  value={docForm.clientId}
                  onChange={(e) => setDocForm((f) => ({ ...f, clientId: e.target.value }))}
                >
                  <option value="">Optional if case selected</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Case">
                <select
                  className={inputCls}
                  value={docForm.investigationId}
                  onChange={(e) => setDocForm((f) => ({ ...f, investigationId: e.target.value }))}
                >
                  <option value="">Optional</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.reference}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Modal>

          <Modal
            open={createModal === 'evidence'}
            onClose={() => {
              if (saving) return
              setCreateModal(null)
              setEvidenceForm({ file: null, title: '', notes: '', investigationId: '' })
              setEvidenceInputKey((k) => k + 1)
              setError('')
            }}
            title="Upload evidence"
            size="lg"
            footer={
              <>
                <Btn
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    setCreateModal(null)
                    setEvidenceForm({ file: null, title: '', notes: '', investigationId: '' })
                    setEvidenceInputKey((k) => k + 1)
                  }}
                >
                  Cancel
                </Btn>
                <Btn
                  icon="upload"
                  loading={saving}
                  disabled={saving || !evidenceForm.file || !evidenceForm.investigationId}
                  onClick={() =>
                    run(async () => {
                      const fd = new FormData()
                      fd.append('file', evidenceForm.file)
                      fd.append('investigationId', evidenceForm.investigationId)
                      if (evidenceForm.title) fd.append('title', evidenceForm.title)
                      if (evidenceForm.notes) fd.append('notes', evidenceForm.notes)
                      await apiUpload(`/platform/organizations/${id}/crm/evidence`, fd)
                      setEvidenceForm({ file: null, title: '', notes: '', investigationId: '' })
                      setEvidenceInputKey((k) => k + 1)
                      setCreateModal(null)
                    })
                  }
                >
                  {saving ? 'Uploading…' : 'Upload'}
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              <Field label="File *">
                <input
                  key={evidenceInputKey}
                  type="file"
                  className={inputCls}
                  onChange={(e) => setEvidenceForm((f) => ({ ...f, file: e.target.files?.[0] || null }))}
                />
              </Field>
              <Field label="Case *">
                <select
                  className={inputCls}
                  value={evidenceForm.investigationId}
                  onChange={(e) => setEvidenceForm((f) => ({ ...f, investigationId: e.target.value }))}
                >
                  <option value="">Select case</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.reference}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Title">
                <input
                  className={inputCls}
                  value={evidenceForm.title}
                  onChange={(e) => setEvidenceForm((f) => ({ ...f, title: e.target.value }))}
                />
              </Field>
              <Field label="Notes">
                <input
                  className={inputCls}
                  value={evidenceForm.notes}
                  onChange={(e) => setEvidenceForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </Field>
            </div>
          </Modal>

          <div>
            <h3 className="font-semibold mb-2">Documents</h3>
            <Table
              headers={['Title', 'Client / case', 'Type', 'Uploaded', '']}
              empty="No documents"
              rows={documents.map((d) => [
                d.title,
                `${d.client?.fullName || '—'} / ${d.investigation?.reference || '—'}`,
                d.mimeType || '—',
                new Date(d.createdAt).toLocaleString('en-GB'),
                <div key="a" className="inline-flex gap-2 justify-end">
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() =>
                      setPreview({
                        path: `/platform/organizations/${id}/crm/documents/${d.id}/download`,
                        title: d.title,
                        filename: d.title,
                      })
                    }
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => apiDownload(`/platform/organizations/${id}/crm/documents/${d.id}/download`, d.title)}
                  >
                    Download
                  </button>
                </div>,
              ])}
            />
          </div>

          <div>
            <h3 className="font-semibold mb-2">Evidence</h3>
            <Table
              headers={['Title', 'Case', 'Type', 'Uploaded', '']}
              empty="No evidence"
              rows={evidence.map((e) => [
                e.title,
                e.investigation?.reference || '—',
                e.mimeType || '—',
                new Date(e.createdAt).toLocaleString('en-GB'),
                <div key="a" className="inline-flex gap-2 justify-end">
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() =>
                      setPreview({
                        path: `/platform/organizations/${id}/crm/evidence/${e.id}/download`,
                        title: e.title,
                        filename: e.title,
                      })
                    }
                  >
                    View
                  </button>
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => apiDownload(`/platform/organizations/${id}/crm/evidence/${e.id}/download`, e.title)}
                  >
                    Download
                  </button>
                </div>,
              ])}
            />
          </div>

          <div>
            <h3 className="font-semibold mb-2">Invoices</h3>
            <Table
              headers={['Invoice', 'Client / case', 'Amount', 'Status', '']}
              empty="No invoices"
              rows={invoices.map((i) => [
                i.invoiceNumber,
                `${i.client?.fullName || '—'} / ${i.investigation?.reference || '—'}`,
                `£${Number(i.amount || 0).toFixed(2)}`,
                label(i.paymentStatus || i.status || '—'),
                i.pdfPath ? (
                  <div key="a" className="inline-flex gap-2 justify-end">
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() =>
                        setPreview({
                          path: `/platform/organizations/${id}/crm/invoices/${i.id}/download`,
                          title: i.invoiceNumber,
                          filename: `${i.invoiceNumber}.pdf`,
                        })
                      }
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() =>
                        apiDownload(`/platform/organizations/${id}/crm/invoices/${i.id}/download`, `${i.invoiceNumber}.pdf`)
                      }
                    >
                      Download
                    </button>
                  </div>
                ) : (
                  '—'
                ),
              ])}
            />
          </div>
        </div>
      )}

      {org && tab === 'users' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Btn icon="plus" onClick={() => setCreateModal('user')}>
              Create user
            </Btn>
          </div>

          <Modal
            open={createModal === 'user'}
            onClose={() => {
              if (saving) return
              setCreateModal(null)
              setUserForm(emptyUserForm)
              setError('')
            }}
            title="Create user"
            size="lg"
            footer={
              <>
                <Btn
                  variant="secondary"
                  disabled={saving}
                  onClick={() => {
                    setCreateModal(null)
                    setUserForm(emptyUserForm)
                  }}
                >
                  Cancel
                </Btn>
                <Btn
                  icon="plus"
                  loading={saving}
                  disabled={
                    saving ||
                    !userForm.firstName ||
                    !userForm.lastName ||
                    !userForm.email ||
                    userForm.password.length < 12
                  }
                  onClick={() =>
                    run(async () => {
                      await api(`/platform/organizations/${id}/users`, {
                        method: 'POST',
                        body: JSON.stringify({
                          ...userForm,
                          phone: userForm.phone || null,
                        }),
                      })
                      setUserForm(emptyUserForm)
                      setCreateModal(null)
                    }, { reloadCrm: false })
                  }
                >
                  Create user
                </Btn>
              </>
            }
          >
            <div className="grid md:grid-cols-2 gap-3">
              {[
                ['firstName', 'First name *', 'e.g. Jane'],
                ['lastName', 'Last name *', 'e.g. Smith'],
                ['email', 'Email *', 'jane.smith@company.com'],
                ['phone', 'Phone', '07xxx xxxxxx'],
              ].map(([key, text, hint]) => (
                <Field key={key} label={text}>
                  <input
                    className={inputCls}
                    value={userForm[key]}
                    onChange={(e) => setUserForm((f) => ({ ...f, [key]: e.target.value }))}
                    placeholder={hint}
                  />
                </Field>
              ))}
              <Field label="Role *">
                <select
                  className={inputCls}
                  value={userForm.role}
                  onChange={(e) => setUserForm((f) => ({ ...f, role: e.target.value }))}
                >
                  {['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS', 'INVESTIGATOR'].map((r) => (
                    <option key={r} value={r}>
                      {label(r)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Password * (min 12 characters)">
                <PasswordInput
                  className={inputCls}
                  value={userForm.password}
                  onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="12+ chars, upper, lower, number, symbol"
                />
              </Field>
            </div>
          </Modal>

          <Table
            headers={['Name', 'Email', 'Role', 'Last login', 'Status', '']}
            empty="No users"
            rows={(org.users || []).map((u) => [
              `${u.firstName} ${u.lastName}`,
              <EmailLink key="email" value={u.email} />,
              label(u.role),
              u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-GB') : 'Never',
              <Badge key="b" status={u.isActive ? 'ACTIVE' : 'SUSPENDED'} tone={u.isActive ? 'green' : 'red'} />,
              <div key="a" className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  className={btnSecondary}
                  onClick={() =>
                    run(
                      () =>
                        api(`/platform/organizations/${id}/users/${u.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isActive: !u.isActive }),
                        }),
                      { reloadCrm: false }
                    )
                  }
                >
                  {u.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className={btnDanger}
                  onClick={() => {
                    if (!window.confirm(`Permanently delete ${u.firstName} ${u.lastName}?`)) return
                    run(
                      () =>
                        api(`/platform/organizations/${id}/users/${u.id}`, {
                          method: 'DELETE',
                        }),
                      { reloadCrm: false }
                    )
                  }}
                >
                  Delete
                </button>
              </div>,
            ])}
          />
        </div>
      )}

      <FilePreview
        open={Boolean(preview)}
        title={preview?.title}
        path={preview?.path}
        filename={preview?.filename}
        onClose={() => setPreview(null)}
      />
    </div>
  )
}

function Field({ label: text, children }) {
  return (
    <div>
      <label className="text-xs text-slate-600">{text}</label>
      {children}
    </div>
  )
}

function Table({ headers, rows, empty }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--crm-border)] bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-[var(--crm-bg)] text-left text-xs uppercase text-[var(--crm-muted)]">
          <tr>
            {headers.map((h) => (
              <th key={h || Math.random()} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cols, idx) => (
            <tr key={idx} className="border-t border-[var(--crm-border)]">
              {cols.map((col, i) => (
                <td key={i} className={`px-4 py-3 ${i === cols.length - 1 ? 'text-right' : ''}`}>
                  {col}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={headers.length} className="px-4 py-8 text-center text-[var(--crm-muted)]">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
