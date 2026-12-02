import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { customerLinks } from '../features/auth/customerLinks.js';
import { apiRequest } from '../lib/api.js';
import { useApiResource } from '../lib/useApiResource.js';

const field = 'min-h-11 w-full rounded-md border border-rule bg-white px-3 font-normal';

function ProfileForm({ profile }) {
  const [name, setName] = useState(profile.name);
  const [receiveOrderUpdates, setReceiveOrderUpdates] = useState(profile.receiveOrderUpdates);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const { profile: saved } = await apiRequest('/api/account', { method: 'PATCH', body: { name, receiveOrderUpdates } });
      setName(saved.name);
      setReceiveOrderUpdates(saved.receiveOrderUpdates);
      setMessage({ text: 'Account saved.' });
    } catch (error) {
      setMessage({ text: error.message, error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-4 rounded-xl border border-rule bg-[#fffdf7] p-[clamp(1rem,3vw,2rem)]" onSubmit={save} aria-labelledby="profile-title">
      <h2 id="profile-title" className="font-heading text-3xl font-bold">Profile and preferences</h2>
      <label className="grid gap-1.5 text-sm font-bold">
        Display name
        <input className={field} value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required disabled={saving} />
      </label>
      <div>
        <p className="text-sm font-bold">Sign-in email</p>
        <p className="mt-1 break-all text-muted">{profile.email}</p>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 border-t border-rule pt-3 font-bold">
        <input className="size-4 accent-brand" type="checkbox" checked={receiveOrderUpdates} disabled={saving}
          onChange={(event) => setReceiveOrderUpdates(event.target.checked)} /> In-app order notifications
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className="button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save account'}</button>
        {message && <p className={message.error ? 'text-sm text-brand' : 'text-sm text-muted'} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
      </div>
    </form>
  );
}

export default function StudentAccount() {
  const profile = useApiResource('/api/account');

  return (
    <section className="site-container content-page">
      <h1 className="page-title">Student account</h1>
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          {profile.loading && <p role="status" className="text-muted">Loading your account…</p>}
          {profile.error && <div role="alert"><p className="text-brand">{profile.error.message}</p><button className="text-link" type="button" onClick={profile.refresh}>Retry account</button></div>}
          {profile.data && <ProfileForm profile={profile.data.profile} />}
        </div>
        <nav aria-label="Student pages" className="divide-y divide-rule border-y border-rule">
          {customerLinks.map(({ label, path, detail }) => (
            <Link key={path} to={path} className="flex min-h-14 items-center justify-between gap-3 px-3 py-3 no-underline hover:bg-[#fffdf7]">
              <span><strong className="block">{label}</strong><span className="text-sm text-muted">{detail}</span></span>
              <ArrowRight className="shrink-0 text-brand" size={18} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
