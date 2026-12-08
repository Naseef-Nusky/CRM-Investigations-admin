import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Badge, btnPrimary, btnSecondary, inputCls, label } from '../components/ui'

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

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'clients', label: 'Clients' },
  { id: 'cases', label: 'Cases' },
  { id: 'enquiries', label: 'Enquiries' },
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
  const [tab, setTab] = useState('clients')
  const [org, setOrg] = useState(null)
  const [crm, setCrm] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', plan: '', trialEndsAt: '', status: '' })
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

  const clients = crm?.clients || []
  const cases = crm?.cases || []
  const services = crm?.services || []
  const investigators = crm?.investigators || []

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
    })
  }

  async function loadCrm() {
    const res = await api(`/platform/organizations/${id}/crm`)
    setCrm(res.data)
  }

  useEffect(() => {
    Promise.all([loadOrg(), loadCrm()]).catch((err) => setError(err.message))
  }, [id])

  async function run(action, { reloadCrm = true } = {}) {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await action()
      await loadOrg()
      if (reloadCrm) await loadCrm()
      setMessage('Saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (!org && !error) {
    return <p className="text-sm text-slate-600">Loading company…</p>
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

      <div className="flex flex-wrap gap-1 border-b border-[var(--crm-border)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm border-b-2 -mb-px ${
              tab === t.id
                ? 'border-[var(--crm-accent)] text-[var(--crm-accent-strong)] font-medium'
                : 'border-transparent text-[var(--crm-muted)] hover:text-[var(--crm-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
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
            </div>
            <div className="flex flex-wrap gap-2">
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
              <div className="flex items-end gap-2">
                <Field label="Extend trial (days)">
                  <input type="number" min={1} max={365} className={inputCls} value={extendDays} onChange={(e) => setExtendDays(Number(e.target.value) || 30)} />
                </Field>
                <button
                  type="button"
                  disabled={saving}
                  className={btnSecondary}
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
            </div>
          </div>
        </div>
      )}

      {org && tab === 'clients' && (
        <div className="space-y-4">
          <Panel title="Add client">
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
            <button
              type="button"
              disabled={saving}
              className={`${btnPrimary} mt-3`}
              onClick={() =>
                run(async () => {
                  await api(`/platform/organizations/${id}/crm/clients`, {
                    method: 'POST',
                    body: JSON.stringify(clientForm),
                  })
                  setClientForm(emptyClient)
                })
              }
            >
              Create client
            </button>
          </Panel>

          <Table
            headers={['Name', 'Email', 'Phone', 'Cases', '']}
            empty="No clients"
            rows={clients.map((c) => [
              c.fullName,
              c.email || '—',
              c.telephone || '—',
              c._count?.investigations ?? 0,
              <button key="e" type="button" className={btnSecondary} onClick={() => setEditClient({ ...c })}>
                Edit
              </button>,
            ])}
          />

          {editClient && (
            <Panel title={`Edit client · ${editClient.fullName}`}>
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
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={saving}
                  className={btnPrimary}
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
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditClient(null)}>
                  Cancel
                </button>
              </div>
            </Panel>
          )}
        </div>
      )}

      {org && tab === 'cases' && (
        <div className="space-y-4">
          <Panel title="Create case">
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
            <button
              type="button"
              disabled={saving}
              className={`${btnPrimary} mt-3`}
              onClick={() =>
                run(async () => {
                  await api(`/platform/organizations/${id}/crm/cases`, {
                    method: 'POST',
                    body: JSON.stringify(caseForm),
                  })
                  setCaseForm({ clientId: '', serviceId: '', status: 'NEW_ENQUIRY', quotedPrice: '', agreedPrice: '', instructions: '' })
                })
              }
            >
              Create case
            </button>
          </Panel>

          <Table
            headers={['Reference', 'Client', 'Status', 'Service', '']}
            empty="No cases"
            rows={cases.map((c) => [
              c.reference,
              c.client?.fullName || '—',
              <Badge key="s" status={c.status} />,
              c.service?.name || '—',
              <button key="e" type="button" className={btnSecondary} onClick={() => setEditCase({ ...c, assignedInvestigatorId: c.assignedInvestigator?.id || '', serviceId: c.service?.id || '' })}>
                Edit
              </button>,
            ])}
          />

          {editCase && (
            <Panel title={`Edit case · ${editCase.reference}`}>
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
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={saving}
                  className={btnPrimary}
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
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditCase(null)}>Cancel</button>
              </div>
            </Panel>
          )}
        </div>
      )}

      {org && tab === 'enquiries' && (
        <div className="space-y-4">
          <Panel title="Create enquiry">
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
            <button
              type="button"
              disabled={saving}
              className={`${btnPrimary} mt-3`}
              onClick={() =>
                run(async () => {
                  await api(`/platform/organizations/${id}/crm/enquiries`, {
                    method: 'POST',
                    body: JSON.stringify(enquiryForm),
                  })
                  setEnquiryForm({ clientId: '', serviceId: '', summary: '', status: 'OPEN', notes: '' })
                })
              }
            >
              Create enquiry
            </button>
          </Panel>

          <Table
            headers={['Client', 'Summary', 'Status', 'Created', '']}
            empty="No enquiries"
            rows={(crm?.enquiries || []).map((e) => [
              e.client?.fullName || '—',
              <span key="sum" className="max-w-xs truncate block">{e.summary}</span>,
              <Badge key="st" status={e.status} />,
              new Date(e.createdAt).toLocaleDateString('en-GB'),
              <button key="ed" type="button" className={btnSecondary} onClick={() => setEditEnquiry({ ...e })}>Edit</button>,
            ])}
          />

          {editEnquiry && (
            <Panel title="Edit enquiry">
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
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={saving}
                  className={btnPrimary}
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
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditEnquiry(null)}>Cancel</button>
              </div>
            </Panel>
          )}
        </div>
      )}

      {org && tab === 'finance' && (
        <div className="space-y-4">
          <Panel title="Add payment">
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
            <button
              type="button"
              disabled={saving}
              className={`${btnPrimary} mt-3`}
              onClick={() =>
                run(async () => {
                  await api(`/platform/organizations/${id}/crm/payments`, {
                    method: 'POST',
                    body: JSON.stringify(paymentForm),
                  })
                  setPaymentForm({ clientId: '', investigationId: '', amount: '', status: 'PAYMENT_RECEIVED', method: '', notes: '' })
                })
              }
            >
              Create payment
            </button>
          </Panel>

          <Table
            headers={['Client / case', 'Amount', 'Status', 'Date', '']}
            empty="No payments"
            rows={(crm?.payments || []).map((p) => [
              `${p.client?.fullName || '—'}${p.investigation?.reference ? ` · ${p.investigation.reference}` : ''}`,
              p.amount != null ? `£${p.amount}` : '—',
              <Badge key="s" status={p.status} />,
              new Date(p.createdAt).toLocaleDateString('en-GB'),
              <button key="e" type="button" className={btnSecondary} onClick={() => setEditPayment({ ...p })}>Edit</button>,
            ])}
          />

          {editPayment && (
            <Panel title="Edit payment">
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
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={saving}
                  className={btnPrimary}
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
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditPayment(null)}>Cancel</button>
              </div>
            </Panel>
          )}

          <Panel title="Add quotation">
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
            <button
              type="button"
              disabled={saving}
              className={`${btnPrimary} mt-3`}
              onClick={() =>
                run(async () => {
                  await api(`/platform/organizations/${id}/crm/quotations`, {
                    method: 'POST',
                    body: JSON.stringify(quoteForm),
                  })
                  setQuoteForm({ serviceId: '', enquiryId: '', amount: '', status: 'ISSUED', details: '' })
                })
              }
            >
              Create quotation
            </button>
          </Panel>

          <Table
            headers={['Client', 'Service', 'Amount', 'Status', '']}
            empty="No quotations"
            rows={(crm?.quotations || []).map((q) => [
              q.client?.fullName || '—',
              q.service?.name || '—',
              q.amount != null ? `£${q.amount}` : '—',
              <Badge key="s" status={q.status || 'ISSUED'} />,
              <button key="e" type="button" className={btnSecondary} onClick={() => setEditQuote({ ...q })}>Edit</button>,
            ])}
          />

          {editQuote && (
            <Panel title="Edit quotation">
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
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  disabled={saving}
                  className={btnPrimary}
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
                </button>
                <button type="button" className={btnSecondary} onClick={() => setEditQuote(null)}>Cancel</button>
              </div>
            </Panel>
          )}
        </div>
      )}

      {org && tab === 'users' && (
        <Table
          headers={['Name', 'Email', 'Role', 'Last login', 'Status', '']}
          empty="No users"
          rows={(org.users || []).map((u) => [
            `${u.firstName} ${u.lastName}`,
            u.email,
            label(u.role),
            u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-GB') : 'Never',
            <Badge key="b" status={u.isActive ? 'ACTIVE' : 'SUSPENDED'} tone={u.isActive ? 'green' : 'red'} />,
            <button
              key="a"
              type="button"
              disabled={saving}
              className={btnSecondary}
              onClick={() =>
                run(() =>
                  api(`/platform/organizations/${id}/users/${u.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isActive: !u.isActive }),
                  }), { reloadCrm: false })
              }
            >
              {u.isActive ? 'Deactivate' : 'Activate'}
            </button>,
          ])}
        />
      )}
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

function Panel({ title, children }) {
  return (
    <div className="rounded-lg border border-[var(--crm-border)] bg-white p-4 space-y-1">
      <h3 className="font-semibold mb-2">{title}</h3>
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
