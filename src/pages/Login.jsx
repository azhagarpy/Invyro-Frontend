import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('root');
  const [password, setPassword] = useState('root');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await login(username, password);
      navigate(from, { replace: true });
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : 'Unable to sign in');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(31,41,55,0.18),_transparent_34%),linear-gradient(180deg,#f8f7f2_0%,#f3efe6_100%)] px-4 py-10 text-primary">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-slate-950 p-8 text-white shadow-2xl shadow-slate-900/20 lg:p-12">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),transparent_45%)]" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-white/80">
              <span className="material-symbols-outlined text-[18px]">lock</span>
              Secure Access
            </div>
            <h1 className="mt-6 max-w-xl text-4xl font-black tracking-tight lg:text-6xl">Sign in to run invoices, buyers, and supervisors.</h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/70 lg:text-base">
              Use the default root account to get started, then create supervisors and buyer records from one controlled workspace.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ['Root user', 'root / root'],
                ['Supervisor access', 'Create invoice-only users'],
                ['Admin reports', 'See activities and audit logs'],
              ].map(([title, value]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">{title}</div>
                  <div className="mt-2 text-sm font-bold text-white">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-border bg-white p-6 shadow-2xl shadow-black/5 lg:p-10">
          <div className="mb-8">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-gray-500">Welcome back</div>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-primary">Login</h2>
            <p className="mt-2 text-sm text-gray-500">Authenticate to continue into the ledger app.</p>
          </div>

          {error ? <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div> : null}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Username</span>
              <input value={username} onChange={(event) => setUsername(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-primary/30 focus:bg-white focus:ring-4 focus:ring-primary/10" />
            </label>
            <label className="block space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">Password</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-2xl border border-border bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-primary/30 focus:bg-white focus:ring-4 focus:ring-primary/10" />
            </label>
            <button type="submit" disabled={saving} className="mt-2 w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/10 transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface-container-low px-4 py-4 text-sm text-gray-600">
            Default credentials are <span className="font-bold text-primary">root</span> and <span className="font-bold text-primary">root</span>.
          </div>
        </section>
      </div>
    </div>
  );
}
