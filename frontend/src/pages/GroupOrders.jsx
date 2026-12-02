import { useEffect, useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';

const field = 'min-h-11 w-full rounded-md border border-rule bg-paper px-3 py-2 text-ink';
const panel = 'grid content-start gap-3 rounded-xl border border-rule bg-[#fffdf7] p-5';
const statusLabel = { open: 'Open', placed: 'Order placed', expired: 'Invite expired' };

function readInvite(input) {
  return input.trim().match(/(?:^|#\/group-orders\/)([A-Za-z0-9_-]{22})\/?$/)?.[1] ?? '';
}

export default function GroupOrders() {
  const navigate = useNavigate();
  const [list, setList] = useState({ groups: [], loading: true, error: null });
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/group-orders', { signal: controller.signal }).then(({ groups }) => {
      if (!controller.signal.aborted) setList({ groups, loading: false, error: null });
    }).catch((failure) => {
      if (!controller.signal.aborted) setList({ groups: [], loading: false, error: failure.message });
    });
    return () => controller.abort();
  }, [version]);

  async function enter(actionName, path, body) {
    if (action) return;
    setAction(actionName);
    setError(null);
    try {
      const { group } = await apiRequest(path, { method: 'POST', body });
      navigate(`/group-orders/${group.inviteCode}`);
    } catch (failure) {
      setError({ actionName, message: failure.message });
    } finally {
      setAction(null);
    }
  }

  function createGroup(event) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name')).trim();
    void enter('create', '/api/group-orders', { name });
  }

  function joinGroup(event) {
    event.preventDefault();
    const input = String(new FormData(event.currentTarget).get('invite'));
    const inviteCode = readInvite(input);
    if (!inviteCode) {
      setError({ actionName: 'join', message: 'Enter a Campus Bites invite link or its 22-character code.' });
      return;
    }
    void enter('join', '/api/group-orders/join', { inviteCode });
  }

  return (
    <section className="site-container content-page">
      <h1 className="page-title mb-3">Group orders</h1>
      <p className="page-copy">Build lunch together. A group holds up to four people, and the host places one order for pickup.</p>
      <div className="mt-6 grid max-w-4xl gap-4 md:grid-cols-2">
        <form className={panel} onSubmit={createGroup} aria-labelledby="create-group-title">
          <h2 id="create-group-title" className="font-heading text-3xl font-bold">Start a group</h2>
          <label className="grid gap-1.5 font-bold">Group name
            <input className={field} name="name" maxLength={80} placeholder="Lunch after class" required />
          </label>
          {error?.actionName === 'create' && <p role="alert" className="text-brand">{error.message}</p>}
          <button type="submit" className="button justify-self-start" disabled={Boolean(action)}>
            {action === 'create' ? 'Creating group…' : 'Create group'} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
        <form className={panel} onSubmit={joinGroup} aria-labelledby="join-group-title">
          <h2 id="join-group-title" className="font-heading text-3xl font-bold">Join a group</h2>
          <label className="grid gap-1.5 font-bold">Invite link or code
            <input className={field} name="invite" maxLength={400} autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
          </label>
          {error?.actionName === 'join' && <p role="alert" className="text-brand">{error.message}</p>}
          <button type="submit" className="button justify-self-start" disabled={Boolean(action)}>
            {action === 'join' ? 'Joining group…' : 'Join group'} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      </div>
      <section className="mt-9 max-w-4xl" aria-labelledby="my-groups-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-groups-title" className="font-heading text-3xl font-bold">My groups</h2>
          <button type="button" className="text-link min-h-11 cursor-pointer" onClick={() => setVersion((current) => current + 1)}>Refresh groups</button>
        </div>
        {list.loading && <p role="status" className="text-muted">Loading groups…</p>}
        {list.error && <p role="alert" className="text-brand">{list.error}</p>}
        {!list.loading && !list.error && !list.groups.length && <p className="page-copy mt-2">Your groups will appear here.</p>}
        {list.groups.length > 0 && (
          <ul className="list-none divide-y divide-rule rounded-xl border border-rule bg-[#fffdf7]" role="list">
            {list.groups.map((group) => (
              <li key={group.inviteCode}>
                <Link to={`/group-orders/${group.inviteCode}`} className="flex min-h-14 items-center gap-3 rounded-lg px-4 py-3 no-underline hover:bg-paper">
                  <Users size={20} aria-hidden="true" className="shrink-0 text-brand" />
                  <span className="min-w-0 grow">
                    <strong className="block [overflow-wrap:anywhere]">{group.name}</strong>
                    <span className="text-sm text-muted">{group.isHost ? 'Host' : 'Member'} · {group.memberCount} of 4 people</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-brand">{statusLabel[group.status]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
