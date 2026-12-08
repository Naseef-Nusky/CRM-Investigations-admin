import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Badge, btnPrimary, btnSecondary, inputCls, label } from '../components/ui'

const STATUS_TONE = {
  TRIAL: 'amber',
  ACTIVE: 'green',
  SUSPENDED: 'red',
  CANCELLED: 'slate',
}

export default function PlatformCompanyDetail() {
  const { id } = useParams()
  const [org, setOrg] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', plan: '', trialEndsAt: '', status: '' })
  const [extendDays, setExtendDays] = useState(30)

  async function load() {
    setError('')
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

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [id])

  async function run(action) {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await action()
      await load()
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
            {org?.slug} · created {org ? new Date(org.createdAt).toLocaleDateString('en-GB') : '—'}
          </p>
        </div>
        {org && <Badge status={org.status} tone={STATUS_TONE[org.status]} />}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-emerald-700">{message}</p>}

      {org && (
        <>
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
              <div>
                <label className="text-xs text-slate-600">Name</label>
                <input
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Plan</label>
                <input
                  className={inputCls}
                  value={form.plan}
                  onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}
                  placeholder="trial / standard / demo"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Status</label>
                <select
                  className={inputCls}
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="TRIAL">Trial</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-600">Trial end date</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.trialEndsAt}
                  onChange={(e) => setForm((f) => ({ ...f, trialEndsAt: e.target.value }))}
                />
              </div>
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
                    })
                  )
                }
              >
                Save changes
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--crm-border)] bg-white p-4 space-y-3">
            <h3 className="font-semibold">Quick actions</h3>
            <div className="flex flex-wrap gap-2 items-end">
              <button
                type="button"
                disabled={saving}
                className={btnSecondary}
                onClick={() =>
                  run(() =>
                    api(`/platform/organizations/${id}/status`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'ACTIVE', plan: 'standard' }),
                    })
                  )
                }
              >
                Activate (paid)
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
                    })
                  )
                }
              >
                Suspend
              </button>
              <button
                type="button"
                disabled={saving}
                className={btnSecondary}
                onClick={() =>
                  run(() =>
                    api(`/platform/organizations/${id}/status`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'CANCELLED' }),
                    })
                  )
                }
              >
                Cancel
              </button>
              <div className="flex items-end gap-2">
                <div>
                  <label className="text-xs text-slate-600">Extend trial (days)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    className={inputCls}
                    value={extendDays}
                    onChange={(e) => setExtendDays(Number(e.target.value) || 30)}
                  />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  className={btnSecondary}
                  onClick={() =>
                    run(() =>
                      api(`/platform/organizations/${id}/extend-trial`, {
                        method: 'POST',
                        body: JSON.stringify({ days: extendDays }),
                      })
                    )
                  }
                >
                  Extend trial
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--crm-border)] bg-white overflow-x-auto">
            <div className="px-4 py-3 border-b border-[var(--crm-border)]">
              <h3 className="font-semibold">Users</h3>
            </div>
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--crm-bg)] text-left text-xs uppercase text-[var(--crm-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Last login</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {(org.users || []).map((u) => (
                  <tr key={u.id} className="border-t border-[var(--crm-border)]">
                    <td className="px-4 py-3">
                      {u.firstName} {u.lastName}
                    </td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">{label(u.role)}</td>
                    <td className="px-4 py-3">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-GB') : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={u.isActive ? 'ACTIVE' : 'SUSPENDED'} tone={u.isActive ? 'green' : 'red'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={saving}
                        className={btnSecondary}
                        onClick={() =>
                          run(() =>
                            api(`/platform/organizations/${id}/users/${u.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isActive: !u.isActive }),
                            })
                          )
                        }
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
