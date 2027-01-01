import React from 'react';
import { Activity, Bot, KeyRound, LogOut, UserRound, X } from 'lucide-react';
import { boot } from '../runtime/index.js';
import { setByokUserScope } from '../runtime/byok.js';
import { supabase, supabaseConfigured } from './lib/supabase';

type Props = { siteData: unknown };

type Section = 'assistant' | 'profile' | 'keys';

export default function SiteScanDashboard({ siteData }: Props) {
  const [user, setUser] = React.useState<any>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [mode, setMode] = React.useState<'login' | 'signup'>('login');
  const [section, setSection] = React.useState<Section>('assistant');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [opened, setOpened] = React.useState(false);
  const [booted, setBooted] = React.useState(false);
  const [passwordNext, setPasswordNext] = React.useState('');
  const [passwordConfirm, setPasswordConfirm] = React.useState('');
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    (window as any).__SITESCAN_AUDIT__ = siteData;
  }, [siteData]);

  React.useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setByokUserScope(data.session?.user?.id ?? 'guest');
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setByokUserScope(nextUser?.id ?? 'guest');
      if (!nextUser) { setBooted(false); setSection('assistant'); }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!user || !opened || booted || !rootRef.current) return;
    let cancelled = false;
    const mount = async () => {
      const root = rootRef.current;
      if (!root) return;
      try {
        await boot(root, { originUrl: window.location.origin });
        if (!cancelled) setBooted(true);
      } catch (error) {
        const status = root.querySelector<HTMLElement>('[data-sitescan-status]');
        if (status) status.textContent = error instanceof Error ? error.message : 'Assistant could not start.';
      }
    };
    void mount();
    return () => { cancelled = true; };
  }, [user, opened, booted]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage('Check your email to confirm your account, then sign in.');
        } else {
          setUser(data.user);
          if (data.user) {
            await supabase.from('sitescan_profiles').upsert({
              user_id: data.user.id,
              display_name: displayName.trim() || null,
            });
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setUser(data.user);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed.');
    } finally { setBusy(false); }
  }

  async function updatePassword(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (passwordNext.length < 8) { setMessage('Use a password with at least 8 characters.'); return; }
    if (passwordNext !== passwordConfirm) { setMessage('The passwords do not match.'); return; }
    setBusy(true); setMessage('');
    const { error } = await supabase.auth.updateUser({ password: passwordNext });
    setMessage(error ? error.message : 'Password updated.');
    setPasswordNext(''); setPasswordConfirm(''); setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setOpened(false);
    setMessage('');
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setOpened(true); setMessage(''); }}
        className="sitescan-chat-launcher"
        aria-label="Open SiteScan Pro AI assistant"
      >
        <Bot size={19} /> Ask AI
      </button>

      {opened && (
        <div className="fixed inset-0 z-[120] bg-slate-950/50 p-0 sm:p-5" role="dialog" aria-modal="true" aria-label="SiteScan Pro account">
          <div className="mx-auto flex h-full max-w-[1440px] overflow-hidden bg-white shadow-2xl sm:rounded-2xl">
            {!authReady ? (
              <div className="m-auto text-sm text-slate-500">Loading account…</div>
            ) : !user ? (
              <div className="relative flex w-full items-center justify-center bg-slate-50 px-5 py-12">
                <button type="button" onClick={() => setOpened(false)} className="absolute right-5 top-5 rounded-lg p-2 text-slate-500 hover:bg-slate-200" aria-label="Close"><X size={20}/></button>
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                  <div className="mb-7 flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-600 text-white"><Activity size={22}/></div>
                    <div><p className="text-lg font-bold text-slate-900">SiteScan Pro</p><p className="text-sm text-slate-500">Your AI audit workspace</p></div>
                  </div>
                  {!supabaseConfigured ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                      Account sign-in is not configured yet. Add the SiteScan Pro Supabase URL and publishable key to the deployment environment.
                    </div>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold text-slate-900">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
                      <p className="mt-2 text-sm text-slate-500">Website audits stay public. Sign in only when you want to use the AI assistant.</p>
                      <form onSubmit={submitAuth} className="mt-6 space-y-4">
                        {mode === 'signup' && <label className="block text-sm font-medium text-slate-700">Name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600" placeholder="Your name"/></label>}
                        <label className="block text-sm font-medium text-slate-700">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600" placeholder="you@example.com"/></label>
                        <label className="block text-sm font-medium text-slate-700">Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-600" placeholder="At least 8 characters"/></label>
                        {message && <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
                        <button disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
                      </form>
                      <p className="mt-5 text-center text-sm text-slate-500">{mode === 'login' ? "Don't have an account?" : 'Already have an account?'} <button type="button" className="font-semibold text-emerald-700 hover:underline" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('');}}> {mode === 'login' ? 'Sign up' : 'Sign in'}</button></p>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <>
                <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-950 px-4 py-5 text-white max-sm:w-[72px] max-sm:px-2">
                  <div className="mb-9 flex items-center gap-3 px-2">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-600"><Activity size={19}/></div>
                    <span className="font-bold max-sm:hidden">SiteScan Pro</span>
                  </div>
                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500 max-sm:hidden">Workspace</p>
                  <nav className="space-y-1">
                    <button onClick={()=>setSection('assistant')} className={navClass(section==='assistant')}><Bot size={18}/><span className="max-sm:hidden">AI assistant</span></button>
                    <button onClick={()=>setSection('profile')} className={navClass(section==='profile')}><UserRound size={18}/><span className="max-sm:hidden">Profile</span></button>
                    <button onClick={()=>setSection('keys')} className={navClass(section==='keys')}><KeyRound size={18}/><span className="max-sm:hidden">Key settings</span></button>
                  </nav>
                  <div className="mt-auto border-t border-slate-800 pt-4">
                    <p className="truncate px-3 pb-3 text-xs text-slate-400 max-sm:hidden">{user.email}</p>
                    <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800"><LogOut size={18}/><span className="max-sm:hidden">Sign out</span></button>
                  </div>
                </aside>
                <main className="min-w-0 flex-1 overflow-hidden bg-slate-50">
                  <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
                    <div><p className="text-xs font-medium text-slate-400">Account workspace</p><h2 className="font-semibold text-slate-900">{section === 'assistant' ? 'AI assistant' : section === 'profile' ? 'Profile' : 'Key settings'}</h2></div>
                    <button type="button" onClick={()=>setOpened(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close dashboard"><X size={20}/></button>
                  </header>
                  {section === 'profile' ? (
                    <div className="h-[calc(100%-4rem)] overflow-auto p-5 sm:p-8">
                      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6">
                        <h3 className="font-semibold text-slate-900">Account details</h3>
                        <label className="mt-5 block text-sm font-medium text-slate-600">Email address<input disabled value={user.email || ''} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-500"/></label>
                        <form onSubmit={updatePassword} className="mt-8 space-y-4">
                          <h3 className="font-semibold text-slate-900">Change password</h3>
                          <label className="block text-sm font-medium text-slate-600">New password<input type="password" minLength={8} required value={passwordNext} onChange={e=>setPasswordNext(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5"/></label>
                          <label className="block text-sm font-medium text-slate-600">Confirm new password<input type="password" minLength={8} required value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5"/></label>
                          {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
                          <button disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy?'Updating…':'Update password'}</button>
                        </form>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[calc(100%-4rem)] overflow-hidden p-3 sm:p-5">
                      <div ref={rootRef} className="flex h-full min-h-0 flex-col gap-3">
                        <p data-sitescan-status className="text-xs text-slate-500">Loading your AI workspace…</p>
                        <div className={section==='assistant'?'min-h-0 flex-1':'hidden'} data-ns-slot="chat"></div>
                        <div className={section==='keys'?'min-h-0 flex-1 overflow-auto':'hidden'} data-ns-slot="settings"></div>
                        <div className="hidden" data-ns-slot="header"></div>
                        <div className="hidden" data-ns-slot="agents"></div>
                      </div>
                      {section==='keys' && <p className="mt-3 text-xs text-slate-500">Provider keys are kept in this browser and scoped to your signed-in account. They are not uploaded to SiteScan Pro.</p>}
                    </div>
                  )}
                </main>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function navClass(active: boolean) {
  return `flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${active ? 'bg-emerald-700 text-white' : 'text-slate-300 hover:bg-slate-800'}`;
}
