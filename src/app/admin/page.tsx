"use client";

import { ArrowLeft, Code2, LoaderCircle, LogOut, MailPlus, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type AdminUser = { id: string; email: string; display_name: string; profile_complete: boolean; password_set: boolean; created_at: string };

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Could not load invited users.");
    setUsers(result.users ?? []);
  }, []);

  useEffect(() => {
    void fetch("/api/admin/session").then(async (response) => {
      if (!response.ok) return;
      setAuthenticated(true);
      await loadUsers();
    }).catch((cause: Error) => setError(cause.message)).finally(() => setChecking(false));
  }, [loadUsers]);

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not sign in.");
      setAuthenticated(true); setPassword(""); await loadUsers();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not sign in."); }
    finally { setBusy(false); }
  };

  const addUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not add this user.");
      setEmail(""); setNotice(`${result.user.email} is on the invite list. Share this email and the sign-in page with them.`);
      await loadUsers();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add this user."); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setUsers([]);
  };

  return <main className="admin-layout"><header className="admin-topbar"><Link className="brand admin-brand" href="/"><span className="brand-mark"><Code2 size={18} strokeWidth={2.5} /></span><span>track<span className="brand-accent">dsa</span></span></Link><Link className="link-button" href="/"><ArrowLeft size={14} />Back to tracker</Link></header><section className="admin-content"><div className="eyebrow"><span className="live-dot" />ADMINISTRATION</div><h1>Invite members</h1><p className="heading-subtitle">Add an email to the community. Members choose their password the first time they sign in.</p>
    {checking ? <div className="panel admin-panel admin-loading"><LoaderCircle className="spin" size={20} />Checking admin session…</div> : !authenticated ? <form className="panel admin-panel admin-login" onSubmit={signIn}><span className="modal-icon"><ShieldCheck size={20} /></span><h2>Admin sign in</h2><p>Use the admin credentials configured for this deployment.</p><label className="form-label">Username<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required /></label><label className="form-label">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>{error && <p className="auth-error" role="alert">{error}</p>}<button className="button button-primary modal-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <ShieldCheck size={16} />}Sign in as admin</button></form> : <>
      <form className="panel invite-panel" onSubmit={addUser}><div className="invite-icon"><MailPlus size={18} /></div><div className="invite-copy"><h2>Add a user</h2><p>The user signs in with this email, sets a password, and completes their profile.</p></div><label className="form-label invite-email">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="person@example.com" autoComplete="email" required /></label><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={15} /> : <UserPlus size={15} />}Add user</button></form>
      <div className="admin-note"><ShieldCheck size={15} /><span>This version does not send invitation emails. Share the app URL and invited email with each person. Their account is created when they set a password.</span></div>
      {notice && <p className="admin-notice" role="status">{notice}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
      <section className="panel admin-users"><div className="panel-header"><div><h3>Invited users</h3><p>{users.length} email{users.length === 1 ? "" : "s"} on the list</p></div><div className="admin-user-actions"><button className="icon-button" onClick={() => void loadUsers().catch((cause: Error) => setError(cause.message))} aria-label="Refresh users"><RefreshCw size={15} /></button><button className="button button-secondary" onClick={() => void signOut()}><LogOut size={14} />Sign out</button></div></div><div className="table-scroll"><table className="admin-table"><thead><tr><th>EMAIL</th><th>NAME</th><th>ACCOUNT</th><th>PROFILE</th><th>ADDED</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td>{user.email}</td><td>{user.display_name || <span className="muted">Not set</span>}</td><td><span className={`admin-status ${user.password_set ? "complete" : "pending"}`}>{user.password_set ? "Password set" : "Invited"}</span></td><td><span className={`admin-status ${user.profile_complete ? "complete" : "pending"}`}>{user.profile_complete ? "Complete" : "Pending"}</span></td><td>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(user.created_at))}</td></tr>)}</tbody></table>{users.length === 0 && <div className="empty-state">No members invited yet. Add the first email above.</div>}</div></section>
    </>}
    </section></main>;
}
