import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Badge, Btn, Field, Modal, SearchInput, inputCls, label } from '../components/ui'

const STATUS_TONE = {
  TRIAL: 'amber',
  ACTIVE: 'green',
  SUSPENDED: 'red',
  CANCELLED: 'slate',
}

const emptyCreate = {
  companyName: '',
  slug: '',
  status: 'TRIAL',
  plan: 'trial',
  trialEndsAt: '',
  language: 'en-GB',
  tradingName: '',
  contactEmail: '',
  phone: '',
  website: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  postcode: '',
  country: 'United Kingdom',
  companyNumber: '',
  vatNumber: '',
  adminFirstName: '',
  adminLastName: '',
  adminEmail: '',
  adminPhone: '',
  adminPassword: '',
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

export default function PlatformHome() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [overview, setOverview] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [q, setQ] = useState(searchParams.get('q') || '')
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState(emptyCreate)
  const [slugTouched, setSlugTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [createError, setCreateError] = useState('')

  async function fetchData(search, statusFilter) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('q', search.trim())
      if (statusFilter) params.set('status', statusFilter)
      const [ov, list] = await Promise.all([
        api('/platform/overview'),
        api(`/platform/organizations?${params.toString()}`),
      ])
      setOverview(ov.data)
      setOrganizations(list.data.organizations)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function applyFilters(search = q, statusFilter = status) {
    const params = new URLSearchParams()
    if (search.trim()) params.set('q', search.trim())
    if (statusFilter) params.set('status', statusFilter)
    setSearchParams(params)
  }

  useEffect(() => {
    const nextQ = searchParams.get('q') || ''
    const nextStatus = searchParams.get('status') || ''
    setQ(nextQ)
    setStatus(nextStatus)
    fetchData(nextQ, nextStatus)
  }, [searchParams])

  useEffect(() => {
    if (slugTouched) return
    setCreateForm((f) => ({ ...f, slug: slugify(f.companyName) }))
  }, [createForm.companyName, slugTouched])

  function setCreate(key, value) {
    setCreateForm((prev) => ({ ...prev, [key]: value }))
  }

  function closeCreate() {
    setShowCreate(false)
    setCreateForm(emptyCreate)
    setSlugTouched(false)
    setCreateError('')
  }

  async function createCompany(e) {
    e?.preventDefault()
    setCreateError('')
    setSaving(true)
    try {
      const res = await api('/platform/organizations', {
        method: 'POST',
        body: JSON.stringify({
          companyName: createForm.companyName.trim(),
          slug: createForm.slug.trim() || undefined,
          status: createForm.status,
          plan: createForm.plan,
          trialEndsAt: createForm.trialEndsAt || null,
          language: createForm.language,
          tradingName: createForm.tradingName || null,
          contactEmail: createForm.contactEmail || null,
          phone: createForm.phone || null,
          website: createForm.website || null,
          addressLine1: createForm.addressLine1 || null,
          addressLine2: createForm.addressLine2 || null,
          city: createForm.city || null,
          postcode: createForm.postcode || null,
          country: createForm.country || null,
          companyNumber: createForm.companyNumber || null,
          vatNumber: createForm.vatNumber || null,
          adminFirstName: createForm.adminFirstName.trim(),
          adminLastName: createForm.adminLastName.trim(),
          adminEmail: createForm.adminEmail.trim(),
          adminPhone: createForm.adminPhone || null,
          adminPassword: createForm.adminPassword,
        }),
      })
      const created = res.data.organization
      setShowCreate(false)
      setCreateForm(emptyCreate)
      setSlugTouched(false)
      navigate(`/companies/${created.slug || created.id}`)
    } catch (err) {
      setCreateError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const cards = overview
    ? [
        { label: 'Companies', value: overview.organizations.total },
        { label: 'On trial', value: overview.organizations.trial },
        { label: 'Active', value: overview.organizations.active },
        { label: 'Suspended', value: overview.organizations.suspended },
        { label: 'Trial ending ≤7d', value: overview.organizations.trialEndingSoon },
        { label: 'Users', value: overview.users },
        { label: 'Cases', value: overview.cases },
      ]
    : []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Companies</h2>
          <p className="text-sm text-slate-600 mt-1">
            Add companies and manage every investigation company on Investigators CRM
          </p>
        </div>
        <Btn
          icon="plus"
          onClick={() => {
            setShowCreate(true)
            setCreateError('')
          }}
        >
          Add company
        </Btn>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Modal
        open={showCreate}
        onClose={closeCreate}
        title="Add company"
        size="xl"
        footer={
          <>
            <Btn variant="secondary" onClick={closeCreate}>Cancel</Btn>
            <Btn type="submit" form="create-company-form" icon="plus" loading={saving} disabled={saving}>
              {saving ? 'Creating…' : 'Create company'}
            </Btn>
          </>
        }
      >
          <form id="create-company-form" onSubmit={createCompany} className="space-y-5">
            <div>
              <h4 className="text-sm font-medium text-slate-900 mb-2">Company details</h4>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="Company name *">
                  <input
                    className={inputCls}
                    required
                    value={createForm.companyName}
                    onChange={(e) => setCreate('companyName', e.target.value)}
                    placeholder="e.g. Demo Investigations"
                  />
                </Field>
                <Field label="Subdomain slug *">
                  <input
                    className={inputCls}
                    required
                    value={createForm.slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setCreate('slug', slugify(e.target.value))
                    }}
                    placeholder="demo-investigations"
                  />
                </Field>
                <Field label="Trading name">
                  <input className={inputCls} value={createForm.tradingName} onChange={(e) => setCreate('tradingName', e.target.value)} />
                </Field>
                <Field label="Language">
                  <select className={inputCls} value={createForm.language} onChange={(e) => setCreate('language', e.target.value)}>
                    <option value="en-GB">English (UK)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                </Field>
                <Field label="Status">
                  <select className={inputCls} value={createForm.status} onChange={(e) => setCreate('status', e.target.value)}>
                    <option value="TRIAL">Trial</option>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </Field>
                <Field label="Plan">
                  <input className={inputCls} value={createForm.plan} onChange={(e) => setCreate('plan', e.target.value)} />
                </Field>
                <Field label="Trial end date">
                  <input
                    type="date"
                    className={inputCls}
                    value={createForm.trialEndsAt}
                    onChange={(e) => setCreate('trialEndsAt', e.target.value)}
                  />
                </Field>
                <Field label="Company email">
                  <input
                    type="email"
                    className={inputCls}
                    value={createForm.contactEmail}
                    onChange={(e) => setCreate('contactEmail', e.target.value)}
                  />
                </Field>
                <Field label="Phone">
                  <input className={inputCls} value={createForm.phone} onChange={(e) => setCreate('phone', e.target.value)} />
                </Field>
                <Field label="Website">
                  <input className={inputCls} value={createForm.website} onChange={(e) => setCreate('website', e.target.value)} />
                </Field>
                <Field label="Company number">
                  <input className={inputCls} value={createForm.companyNumber} onChange={(e) => setCreate('companyNumber', e.target.value)} />
                </Field>
                <Field label="VAT number">
                  <input className={inputCls} value={createForm.vatNumber} onChange={(e) => setCreate('vatNumber', e.target.value)} />
                </Field>
                <Field label="Address line 1" className="md:col-span-2">
                  <input className={inputCls} value={createForm.addressLine1} onChange={(e) => setCreate('addressLine1', e.target.value)} />
                </Field>
                <Field label="Address line 2" className="md:col-span-2">
                  <input className={inputCls} value={createForm.addressLine2} onChange={(e) => setCreate('addressLine2', e.target.value)} />
                </Field>
                <Field label="City">
                  <input className={inputCls} value={createForm.city} onChange={(e) => setCreate('city', e.target.value)} />
                </Field>
                <Field label="Postcode">
                  <input className={inputCls} value={createForm.postcode} onChange={(e) => setCreate('postcode', e.target.value)} />
                </Field>
                <Field label="Country">
                  <input className={inputCls} value={createForm.country} onChange={(e) => setCreate('country', e.target.value)} />
                </Field>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-slate-900 mb-2">Company admin login</h4>
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="First name *">
                  <input
                    className={inputCls}
                    required
                    value={createForm.adminFirstName}
                    onChange={(e) => setCreate('adminFirstName', e.target.value)}
                  />
                </Field>
                <Field label="Last name *">
                  <input
                    className={inputCls}
                    required
                    value={createForm.adminLastName}
                    onChange={(e) => setCreate('adminLastName', e.target.value)}
                  />
                </Field>
                <Field label="Admin email *">
                  <input
                    type="email"
                    className={inputCls}
                    required
                    value={createForm.adminEmail}
                    onChange={(e) => setCreate('adminEmail', e.target.value)}
                    placeholder="admin@company.com"
                  />
                </Field>
                <Field label="Admin phone">
                  <input className={inputCls} value={createForm.adminPhone} onChange={(e) => setCreate('adminPhone', e.target.value)} />
                </Field>
                <Field label="Temporary password *" className="md:col-span-2">
                  <input
                    type="password"
                    className={inputCls}
                    required
                    minLength={12}
                    value={createForm.adminPassword}
                    onChange={(e) => setCreate('adminPassword', e.target.value)}
                    placeholder="12+ chars, upper, lower, number, symbol"
                  />
                </Field>
              </div>
            </div>

            {createError && <p className="text-sm text-red-600">{createError}</p>}
          </form>
      </Modal>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-[var(--crm-border)] bg-white px-3 py-3">
            <p className="text-[11px] uppercase tracking-wide text-[var(--crm-muted)]">{c.label}</p>
            <p className="text-2xl font-semibold mt-1">{loading ? '—' : c.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
        <div className="w-full sm:min-w-[16rem] sm:flex-1">
          <label className="text-xs text-slate-600">Search companies</label>
          <SearchInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name or subdomain slug"
            className="mt-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyFilters()
            }}
          />
        </div>
        <div className="w-full sm:w-auto">
          <label className="text-xs text-slate-600">Status</label>
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="TRIAL">Trial</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <Btn type="button" icon="search" variant="secondary" className="w-full sm:w-auto" onClick={() => applyFilters()}>
          Search
        </Btn>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--crm-border)] bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-[var(--crm-bg)] text-left text-xs uppercase text-[var(--crm-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Trial ends</th>
              <th className="px-4 py-3 font-medium">Users</th>
              <th className="px-4 py-3 font-medium">Cases</th>
              <th className="px-4 py-3 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {organizations.map((org) => (
              <tr key={org.id} className="border-t border-[var(--crm-border)] hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/companies/${org.slug || org.id}`} className="font-medium text-[var(--crm-accent-strong)] hover:underline">
                    {org.name}
                  </Link>
                  <p className="text-xs text-[var(--crm-muted)] mt-0.5">{org.slug}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge status={org.status} tone={STATUS_TONE[org.status]} />
                </td>
                <td className="px-4 py-3">{label(org.plan)}</td>
                <td className="px-4 py-3">
                  {org.trialEndsAt ? new Date(org.trialEndsAt).toLocaleDateString('en-GB') : '—'}
                </td>
                <td className="px-4 py-3">{org.counts?.users ?? 0}</td>
                <td className="px-4 py-3">{org.counts?.cases ?? 0}</td>
                <td className="px-4 py-3">{new Date(org.createdAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
            {!loading && organizations.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--crm-muted)]">
                  No companies found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
