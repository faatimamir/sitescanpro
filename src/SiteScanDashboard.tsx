import React from 'react';
import { Activity, Bot, KeyRound, LogOut, UserRound, X, Globe, Clock3, Plus, ArrowUpRight, LayoutDashboard, MessageSquare, Search, ChevronRight, CheckCircle2 } from 'lucide-react';
import { boot } from '../runtime/index.js';
import { replaceByokStore, setByokUserScope } from '../runtime/byok.js';
import { supabase, supabaseConfigured } from './lib/supabase';

type Props = { siteData: unknown; scanId: string; auditUrl: string; auditScore: number };
type Section = 'overview' | 'assistant' | 'profile' | 'keys';
type Scan = { id: string; scan_id: string; site_url: string; hostname: string; score: number | null; report: any; created_at: string };
type Conversation = { id: string; title: string; scan_record_id: string; updated_at: string; scan?: Scan };

export default function SiteScanDashboard({ siteData, scanId, auditUrl, auditScore }: Props) {
  const [user, setUser] = React.useState<any>(null);
  const [authReady, setAuthReady] = React.useState(false);
  const [mode, setMode] = React.useState<'login' | 'signup'>('login');
  const [section, setSection] = React.useState<Section>('overview');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [accountCreated, setAccountCreated] = React.useState(false);
  const [opened, setOpened] = React.useState(false);
  const [scans, setScans] = React.useState<Scan[]>([]);
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [selectedScan, setSelectedScan] = React.useState<Scan | null>(null);
  const [selectedConversation, setSelectedConversation] = React.useState<Conversation | null>(null);
  const [profileName, setProfileName] = React.useState('');
  const [passwordNext, setPasswordNext] = React.useState('');
  const [passwordConfirm, setPasswordConfirm] = React.useState('');
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [booted, setBooted] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => { (window as any).__SITESCAN_AUDIT__ = siteData; }, [siteData]);

  const loadAccountData = React.useCallback(async (account: any) => {
    if (!supabase || !account) return;
    setLoadingHistory(true);
    // If the visitor ran the current public audit before signing in, attach that
    // report to their account as soon as they authenticate.
    if (siteData && scanId && auditUrl) {
      try {
        const normalizedUrl = /^https?:\/\//i.test(auditUrl) ? auditUrl : `https://${auditUrl}`;
        const parsedUrl = new URL(normalizedUrl);
        await supabase.from('sitescan_scans').upsert({
          user_id: account.id,
          scan_id: scanId,
          site_url: parsedUrl.toString(),
          hostname: parsedUrl.hostname,
          score: auditScore,
          status: 'completed',
          report: siteData,
        }, { onConflict: 'user_id,scan_id' });
      } catch (error) {
        console.warn('Could not attach the current audit to this account:', error);
      }
    }
    const [scanResult, conversationResult, profileResult] = await Promise.all([
      supabase.from('sitescan_scans').select('id,scan_id,site_url,hostname,score,report,created_at').eq('user_id', account.id).order('created_at', { ascending: false }).limit(100),
      supabase.from('sitescan_conversations').select('id,title,scan_record_id,updated_at').eq('user_id', account.id).order('updated_at', { ascending: false }).limit(100),
      supabase.from('sitescan_profiles').select('display_name').eq('user_id', account.id).maybeSingle(),
    ]);
    if (scanResult.error) setMessage('Could not load audit history: ' + scanResult.error.message);
    const loadedScans = (scanResult.data || []) as Scan[];
    setScans(loadedScans);
    setConversations((conversationResult.data || []) as Conversation[]);
    setProfileName(profileResult.data?.display_name || account.user_metadata?.display_name || '');

    // Restore the user's encrypted provider profiles after authentication.
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (token) {
        const vaultResponse = await fetch('/api/provider-keys', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        if (vaultResponse.ok) replaceByokStore(await vaultResponse.json());
        else console.warn('Could not restore saved provider profiles:', await vaultResponse.text());
      }
    } catch (vaultError) {
      console.warn('Could not restore saved provider profiles:', vaultError);
    }
    (window as any).__SITESCAN_PERSIST_BYOK__ = async (store: unknown) => {
      const { data: currentSession } = await supabase.auth.getSession();
      const accessToken = currentSession.session?.access_token;
      if (!accessToken) throw new Error('Sign in again to save provider settings.');
      const response = await fetch('/api/provider-keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(store),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save provider settings.');
    };
    setLoadingHistory(false);
  }, []);

  React.useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      const account = data.session?.user ?? null;
      setUser(account);
      setByokUserScope(account?.id ?? 'guest');
      if (account) await loadAccountData(account);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const account = session?.user ?? null;
      setUser(account);
      setByokUserScope(account?.id ?? 'guest');
      if (!account) {
        setScans([]); setConversations([]); setSelectedScan(null); setSelectedConversation(null);
        setBooted(false); setSection('overview');
      } else {
        window.setTimeout(() => { void loadAccountData(account); }, 0);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [loadAccountData]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim() } } });
        if (error) throw error;
        if (!data.session || !data.user) {
          setMessage('Account creation is waiting for email confirmation. Disable email confirmations in Supabase Auth settings to enable instant sign-up.');
        } else {
          await supabase.from('sitescan_profiles').upsert({ user_id: data.user.id, display_name: displayName.trim() || null });
          setUser(data.user); setSection('overview'); setAccountCreated(true);
          window.setTimeout(() => setAccountCreated(false), 2600);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setUser(data.user); setSection('overview');
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Authentication failed.'); }
    finally { setBusy(false); }
  }

  async function updatePassword(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (passwordNext.length < 8 || passwordNext !== passwordConfirm) { setMessage('Use at least 8 characters and make sure both passwords match.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: passwordNext });
    setMessage(error ? error.message : 'Password updated.');
    setPasswordNext(''); setPasswordConfirm(''); setBusy(false);
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    const { error } = await supabase.from('sitescan_profiles').upsert({ user_id: user.id, display_name: profileName.trim() || null });
    if (!error) await supabase.auth.updateUser({ data: { display_name: profileName.trim() } });
    setMessage(error ? error.message : 'Profile updated.');
    setBusy(false);
  }

  async function createConversation(scan: Scan) {
    if (!supabase || !user) return;
    const { data, error } = await supabase.from('sitescan_conversations').insert({ user_id: user.id, scan_record_id: scan.id, title: 'New conversation' }).select('id,title,scan_record_id,updated_at').single();
    if (error || !data) { setMessage(error?.message || 'Could not create conversation.'); return; }
    setSelectedScan(scan); setSelectedConversation(data as Conversation);
    setConversations(prev => [data as Conversation, ...prev]);
    setSection('assistant'); setBooted(false);
  }

  async function openConversation(conversation: Conversation) {
    const scan = scans.find(item => item.id === conversation.scan_record_id);
    if (!scan) { setMessage('The audit linked to this conversation is no longer available.'); return; }
    setSelectedScan(scan); setSelectedConversation(conversation);
    setSection('assistant'); setBooted(false);
  }

  React.useEffect(() => {
    if (!supabase || !user || !['assistant', 'keys'].includes(section) || booted || !rootRef.current) return;
    if (section === 'assistant' && (!selectedScan || !selectedConversation)) return;
    let cancelled = false;
    const mount = async () => {
      const root = rootRef.current;
      if (!root) return;
      const isAssistant = section === 'assistant';
      let initialHistory: any[] = [];
      if (isAssistant && selectedScan && selectedConversation) {
        const { data: messageRows } = await supabase.from('sitescan_conversation_messages').select('role,content').eq('conversation_id', selectedConversation.id).eq('user_id', user.id).order('created_at', { ascending: true });
        const reportContext = JSON.stringify({
          website: selectedScan.site_url,
          scannedAt: selectedScan.created_at,
          auditReport: selectedScan.report,
        });
        initialHistory = [
          { role: 'user', content: 'The following is the selected SiteScan Pro website audit. Use it as the source of truth when answering questions about this website. Do not invent audit findings.\n' + reportContext, internal: true },
          { role: 'assistant', content: 'I have loaded this website audit and will base my answers on its findings.', internal: true },
          ...((messageRows || []) as any[]),
        ];
        (window as any).__SITESCAN_SAVE_CHAT__ = async (history: Array<{role:string;content:string}>) => {
          const visible = history.filter(item => !item.internal && (item.role === 'user' || item.role === 'assistant'));
          await supabase.from('sitescan_conversation_messages').delete().eq('conversation_id', selectedConversation.id).eq('user_id', user.id);
          if (visible.length) {
            await supabase.from('sitescan_conversation_messages').insert(visible.map(item => ({ user_id: user.id, conversation_id: selectedConversation.id, role: item.role, content: item.content })));
            const firstUser = visible.find(item => item.role === 'user')?.content || 'New conversation';
            const nextTitle = firstUser.slice(0, 64);
            await supabase.from('sitescan_conversations').update({ title: nextTitle, updated_at: new Date().toISOString() }).eq('id', selectedConversation.id).eq('user_id', user.id);
            setConversations(current => current.map(item => item.id === selectedConversation.id ? { ...item, title: nextTitle, updated_at: new Date().toISOString() } : item));
          }
        };
      }
      try {
        await boot(root, {
          originUrl: window.location.origin,
          initialHistory,
        });
        if (isAssistant) root.querySelector<HTMLButtonElement>('#ns-newchat')?.setAttribute('hidden', 'true');
        if (!cancelled) setBooted(true);
      } catch (error) {
        const status = root.querySelector<HTMLElement>('[data-sitescan-status]');
        if (status) status.textContent = error instanceof Error ? error.message : 'Assistant could not start.';
      }
    };
    void mount();
    return () => { cancelled = true; };
  }, [user, section, selectedScan, selectedConversation, booted]);

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setOpened(false); setMessage('');
  }

  React.useEffect(() => {
    if (section !== 'assistant') setBooted(false);
  }, [section]);

  React.useEffect(() => {
    if (section !== 'keys') return;
    (window as any).__SITESCAN_APPLY_BYOK__ = async () => {
      setMessage('Provider settings saved and applied.');
      setBooted(false);
    };
    return () => { delete (window as any).__SITESCAN_APPLY_BYOK__; };
  }, [section]);

  const displayNameValue = profileName || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'there';
  const uniqueSites = new Set(scans.map(scan => scan.hostname)).size;
  const latestComparableScan = scans.find(scan => scans.some(other => other.hostname === scan.hostname && other.id !== scan.id));
  const previousComparableScan = latestComparableScan
    ? scans.find(scan => scan.hostname === latestComparableScan.hostname && scan.id !== latestComparableScan.id)
    : null;
  const scoreChange = latestComparableScan && previousComparableScan
    && latestComparableScan.score !== null && previousComparableScan.score !== null
    ? latestComparableScan.score - previousComparableScan.score
    : null;

  function sendAssistantPrompt(prompt: string) {
    const root = rootRef.current;
    const input = root?.querySelector<HTMLInputElement>('#ns-input');
    const sendButton = root?.querySelector<HTMLButtonElement>('#ns-send');
    if (!input || !sendButton) {
      setMessage('The assistant is still loading. Try again in a moment.');
      return;
    }
    input.value = prompt;
    sendButton.click();
  }

  return (
    <>
      <button type="button" onClick={() => { setOpened(true); setMessage(''); }} className="sitescan-chat-launcher" aria-label="Open SiteScan Pro account">
        <LayoutDashboard size={18}/> {user ? "My dashboard" : "Sign in / Create account"}
      </button>
      {opened && (
        <div className="fixed inset-0 z-[120] bg-slate-950/50 p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="SiteScan Pro account dashboard">
          {accountCreated && <div className="fixed left-1/2 top-6 z-[150] -translate-x-1/2 rounded-xl border border-emerald-200 bg-white px-5 py-4 shadow-xl" role="status"><div className="flex items-center gap-3"><CheckCircle2 className="text-emerald-600" size={22}/><div><p className="font-semibold text-slate-900">Account created</p><p className="text-sm text-slate-500">Your SiteScan Pro workspace is ready.</p></div></div></div>}
          <div className="mx-auto flex h-full max-w-[1500px] overflow-hidden bg-[#f6f8f7] shadow-2xl sm:rounded-2xl">
            {!authReady ? <div className="m-auto text-sm text-slate-500">Loading account…</div> : !user ? (
              <div className="relative flex w-full items-center justify-center bg-slate-50 px-5 py-12">
                <button type="button" onClick={() => setOpened(false)} className="absolute right-5 top-5 rounded-lg p-2 text-slate-500 hover:bg-slate-200" aria-label="Close"><X size={20}/></button>
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
                  <div className="mb-7 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-600 text-white"><Activity size={22}/></div><div><p className="text-lg font-bold text-slate-900">SiteScan Pro</p><p className="text-sm text-slate-500">Your website audit workspace</p></div></div>
                  {!supabaseConfigured ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Account sign-in is not configured. Please check the deployment environment.</div> : <>
                    <h2 className="text-2xl font-bold text-slate-900">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
                    <p className="mt-2 text-sm text-slate-500">Run website audits publicly. Sign in to save reports and use your personal AI workspace.</p>
                    <form onSubmit={submitAuth} className="mt-6 space-y-4">
                      {mode === 'signup' && <label className="block text-sm font-medium text-slate-700">Name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name" className={fieldClass} placeholder="Your name"/></label>}
                      <label className="block text-sm font-medium text-slate-700">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" className={fieldClass} placeholder="you@example.com"/></label>
                      <label className="block text-sm font-medium text-slate-700">Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} className={fieldClass} placeholder="At least 8 characters"/></label>
                      {message && <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
                      <button disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</button>
                    </form>
                    <p className="mt-5 text-center text-sm text-slate-500">{mode==='login'?"Don't have an account?":'Already have an account?'} <button type="button" className="font-semibold text-emerald-700 hover:underline" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('');}}>{mode==='login'?'Sign up':'Sign in'}</button></p>
                  </>}
                </div>
              </div>
            ) : (
              <>
                <aside className="flex w-64 shrink-0 flex-col bg-[#101c19] px-4 py-5 text-white max-md:w-[76px] max-md:px-2">
                  <div className="mb-9 flex items-center gap-3 px-2"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500"><Activity size={20}/></div><span className="font-bold tracking-tight max-md:hidden">SiteScan Pro</span></div>
                  <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500 max-md:hidden">Workspace</p>
                  <nav className="space-y-1">
                    <NavButton active={section==='overview'} onClick={()=>setSection('overview')} icon={<LayoutDashboard size={18}/>} label="Overview"/>
                    <NavButton active={section==='assistant'} onClick={()=>setSection('assistant')} icon={<Bot size={18}/>} label="AI assistant"/>
                    <NavButton active={section==='profile'} onClick={()=>setSection('profile')} icon={<UserRound size={18}/>} label="Profile"/>
                    <NavButton active={section==='keys'} onClick={()=>setSection('keys')} icon={<KeyRound size={18}/>} label="Key settings"/>
                  </nav>
                  <div className="mt-auto border-t border-slate-800 pt-4"><p className="truncate px-3 pb-3 text-xs text-slate-400 max-md:hidden">{user.email}</p><button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800"><LogOut size={18}/><span className="max-md:hidden">Sign out</span></button></div>
                </aside>
                <main className="min-w-0 flex-1 overflow-hidden">
                  <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
                    <div><p className="text-xs font-medium text-slate-400">Your workspace</p><h2 className="font-semibold text-slate-900">{section==='overview'?'Overview':section==='assistant'?'AI assistant':section==='profile'?'Profile':'Key settings'}</h2></div>
                    <div className="flex items-center gap-3"><span className="hidden text-sm text-slate-500 sm:inline">{user.email}</span><button type="button" onClick={()=>setOpened(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close dashboard"><X size={20}/></button></div>
                  </header>
                  <div className="h-[calc(100%-72px)] overflow-auto p-4 sm:p-8">
                    {section==='overview' && <div className="mx-auto max-w-6xl space-y-7">
                      <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#102b24] to-[#176b50] p-7 text-white sm:p-9"><p className="text-sm text-emerald-100">Your website health workspace</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Welcome back, {displayNameValue}</h1><p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50">Your audits and AI conversations are kept together here. Pick up where you left off or run a new website scan.</p><button onClick={()=>setOpened(false)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50">Run a new audit <ArrowUpRight size={16}/></button></div>
                      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Total audits" value={scans.length} icon={<Activity size={19}/>} hint="Completed scans saved to your account"/><StatCard label="Websites scanned" value={uniqueSites} icon={<Globe size={19}/>} hint="Unique domains in your history"/><StatCard label="AI conversations" value={conversations.length} icon={<MessageSquare size={19}/>} hint="Saved audit discussions"/></div>
                      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Audit progress</p>
                            <h3 className="mt-1 font-semibold text-slate-900">{latestComparableScan ? latestComparableScan.hostname : 'Track changes across scans'}</h3>
                            <p className="mt-1 text-sm text-slate-500">Compare the latest saved score with the previous scan for the same website.</p>
                          </div>
                          {scoreChange !== null && <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${scoreChange > 0 ? 'bg-emerald-50 text-emerald-700' : scoreChange < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>{scoreChange > 0 ? '+' : ''}{scoreChange} points</span>}
                        </div>
                        {latestComparableScan && previousComparableScan ? (
                          <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Previous scan</p><p className="mt-1 text-2xl font-bold text-slate-800">{previousComparableScan.score ?? '—'}<span className="ml-1 text-sm font-medium text-slate-400">/100</span></p><p className="mt-1 text-xs text-slate-400">{formatDate(previousComparableScan.created_at)}</p></div>
                            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Latest scan</p><p className="mt-1 text-2xl font-bold text-slate-800">{latestComparableScan.score ?? '—'}<span className="ml-1 text-sm font-medium text-slate-400">/100</span></p><p className="mt-1 text-xs text-slate-400">{formatDate(latestComparableScan.created_at)}</p></div>
                          </div>
                        ) : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Run another scan for a website already in your history to see whether its overall score has improved or dropped.</p>}
                        <p className="mt-3 text-xs text-slate-400">This comparison uses the overall score saved with each scan.</p>
                      </section>
                      <div className="grid gap-6 xl:grid-cols-[1.4fr_.9fr]">
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h3 className="font-semibold text-slate-900">Recent audits</h3><p className="mt-1 text-sm text-slate-500">Your latest website reports</p></div><button onClick={()=>setSection('assistant')} className="text-sm font-semibold text-emerald-700 hover:underline">Open AI assistant</button></div>
                          {loadingHistory ? <p className="py-8 text-center text-sm text-slate-400">Loading your history…</p> : scans.length===0 ? <div className="rounded-xl bg-slate-50 px-5 py-10 text-center"><Search className="mx-auto text-slate-300" size={28}/><p className="mt-3 font-medium text-slate-700">No saved audits yet</p><p className="mt-1 text-sm text-slate-500">Run a website audit while signed in and it will appear here.</p></div> : <div className="divide-y divide-slate-100">{scans.slice(0,6).map(scan=><div key={scan.id} className="flex items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="truncate font-semibold text-slate-800">{scan.hostname}</p><p className="mt-1 truncate text-xs text-slate-500">{scan.site_url}</p><p className="mt-1 text-xs text-slate-400">{formatDate(scan.created_at)}</p></div><button onClick={()=>void createConversation(scan)} className="shrink-0 rounded-lg border border-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Ask AI</button></div>)}</div>}
                        </section>
                        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h3 className="font-semibold text-slate-900">Recent conversations</h3><p className="mt-1 text-sm text-slate-500">Continue a discussion about an audit</p>{conversations.length===0?<p className="py-8 text-sm text-slate-400">Your AI conversations will appear here.</p>:<div className="mt-4 space-y-2">{conversations.slice(0,6).map(conv=><button key={conv.id} onClick={()=>void openConversation(conv)} className="flex w-full items-center justify-between rounded-xl bg-slate-50 p-3 text-left hover:bg-emerald-50"><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{conv.title}</span><span className="mt-1 block text-xs text-slate-400">{formatDate(conv.updated_at)}</span></span><ChevronRight size={16} className="shrink-0 text-slate-400"/></button>)}</div>}</section>
                      </div>
                    </div>}
                    {section==='assistant' && <div className="mx-auto grid h-full max-w-6xl gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
                      <aside className="flex min-h-[240px] flex-col rounded-2xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-900">Conversations</h3><p className="mt-1 text-xs leading-5 text-slate-500">Continue a saved discussion or start a new one for the selected audit.</p>
                        <button disabled={!selectedScan} onClick={()=>selectedScan&&void createConversation(selectedScan)} className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-40"><Plus size={16}/> New conversation</button>
                        <div className="mt-6 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">History</p><div className="space-y-1">{conversations.filter(conv=>!selectedScan||conv.scan_record_id===selectedScan.id).map(conv=><button key={conv.id} onClick={()=>void openConversation(conv)} className={`w-full rounded-lg p-3 text-left text-sm ${selectedConversation?.id===conv.id?'bg-emerald-50 text-emerald-800':'text-slate-600 hover:bg-slate-50'}`}><span className="block truncate font-medium">{conv.title}</span><span className="mt-1 block text-xs text-slate-400">{formatDate(conv.updated_at)}</span></button>)}</div></div>
                      </aside>
                      <section className="flex min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">AI assistant</p><h3 className="mt-1 truncate font-semibold text-slate-900">{selectedScan?.hostname || 'Select a website audit'}</h3><p className="mt-1 truncate text-xs text-slate-500">{selectedScan ? selectedScan.site_url+' · '+formatDate(selectedScan.created_at) : 'Choose an audit to load its report into the assistant.'}</p></div><div className="w-full max-w-sm"><label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Choose audit</label><select className={fieldClass} value={selectedScan?.id||''} onChange={e=>{const scan=scans.find(s=>s.id===e.target.value);setSelectedScan(scan||null);setSelectedConversation(null);setBooted(false);}}><option value="">Choose an audit…</option>{scans.map(scan=><option key={scan.id} value={scan.id}>{scan.hostname} · {formatDate(scan.created_at)}</option>)}</select></div></div>
                        {selectedConversation&&selectedScan?<div className="min-h-0 flex-1 overflow-auto p-4">
                          <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Suggested questions</p><p className="text-xs text-slate-500">Based on the selected audit</p></div>
                            <div className="flex flex-wrap gap-2">
                              {[
                                'What are the three most important issues I should fix first?',
                                'Give me a step-by-step SEO improvement plan for this website.',
                                'Explain the performance problems and how to fix them.',
                                'Summarize this audit for a non-technical website owner.',
                              ].map(prompt => <button key={prompt} type="button" disabled={!booted} onClick={()=>sendAssistantPrompt(prompt)} className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-left text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-50">{prompt}</button>)}
                            </div>
                          </div>
                          <div ref={rootRef} className="flex min-h-[420px] flex-col gap-3"><p data-sitescan-status className="text-xs text-slate-500">{booted?'Assistant ready.':'Loading audit context and conversation…'}</p><div className="min-h-0 flex-1" data-ns-slot="chat"></div><div className="hidden" data-ns-slot="settings"></div><div className="hidden" data-ns-slot="header"></div><div className="hidden" data-ns-slot="agents"></div></div></div>:<div className="m-auto max-w-md px-6 py-16 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Bot size={26}/></div><h3 className="mt-4 text-lg font-semibold text-slate-900">Choose an audit to get started</h3><p className="mt-2 text-sm leading-6 text-slate-500">Select an audit from the control above. The assistant will use that report as context, and conversations will be saved separately.</p></div>}
                      </section>
                    </div>}
                    {section==='profile' && <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6"><h3 className="font-semibold text-slate-900">Profile</h3><form onSubmit={saveProfile} className="mt-5 space-y-4"><label className="block text-sm font-medium text-slate-600">Display name<input value={profileName} onChange={e=>setProfileName(e.target.value)} className={fieldClass}/></label><label className="block text-sm font-medium text-slate-600">Email address<input disabled value={user.email||''} className={fieldClass+' bg-slate-50 text-slate-500'}/></label><button disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">Save profile</button></form><form onSubmit={updatePassword} className="mt-8 space-y-4 border-t border-slate-100 pt-6"><h4 className="font-semibold text-slate-900">Change password</h4><label className="block text-sm font-medium text-slate-600">New password<input type="password" minLength={8} required value={passwordNext} onChange={e=>setPasswordNext(e.target.value)} className={fieldClass}/></label><label className="block text-sm font-medium text-slate-600">Confirm password<input type="password" minLength={8} required value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} className={fieldClass}/></label><button disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">Update password</button></form></div>}
                    {section==='keys' && <div className="mx-auto max-w-3xl"><div className="mb-4"><h3 className="font-semibold text-slate-900">Provider key settings</h3><p className="mt-1 text-sm text-slate-500">Manage the AI provider and API key used by your assistant. Saved setups are encrypted and sync with your account.</p></div><div ref={rootRef} className="rounded-2xl border border-slate-200 bg-white p-5"><p data-sitescan-status className="text-xs text-slate-500">Loading provider settings…</p><div className="hidden" data-ns-slot="chat"></div><div className="min-h-[180px]" data-ns-slot="settings"></div><div className="hidden" data-ns-slot="header"></div><div className="hidden" data-ns-slot="agents"></div></div></div>}
                    {message && <p role="status" className="mt-4 text-sm text-slate-600">{message}</p>}
                  </div>
                </main>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";
function NavButton({active,onClick,icon,label}:{active:boolean;onClick:()=>void;icon:React.ReactNode;label:string}) {
  return <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active?'bg-emerald-600 text-white':'text-slate-300 hover:bg-slate-800'}`}>{icon}<span className="max-md:hidden">{label}</span></button>;
}
function StatCard({label,value,icon,hint}:{label:string;value:number;icon:React.ReactNode;hint:string}) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className="rounded-xl bg-emerald-50 p-2 text-emerald-700">{icon}</span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value.toLocaleString()}</p><p className="mt-1 text-xs text-slate-400">{hint}</p></div>;
}
function formatDate(value:string) { return new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}); }
