"use client";

import Link from "next/link";
import { ArrowRight, Check, Eye, EyeOff, GitBranch, Sparkles, Target } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Brand } from "./brand";
import { API } from "../lib/api-client";

export function AuthScreen({ mode }: { mode: "sign-in" | "sign-up" }) {
  const signup = mode === "sign-up";
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [google,setGoogle]=useState<{enabled:boolean;message?:string}>({enabled:false});
  useEffect(()=>{fetch(`${API}/auth/providers`).then(r=>r.json()).then(p=>setGoogle(p.google)).catch(()=>undefined)},[]);
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((value) => ({ ...value, [key]: event.target.value }));

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const response = await fetch(`${API}/auth/${signup?"register":"login"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signup ? form : { identifier: form.username, password: form.password }),
      });
      const payload = await response.json() as { message?: string;access_token?:string;refresh_token?:string };
      if (!response.ok) throw new Error(payload.message || "Unable to continue.");
      localStorage.setItem("learnspace_access",payload.access_token||"");
      localStorage.setItem("learnspace_refresh",payload.refresh_token||"");
      window.location.href = "/app";
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to continue."); setLoading(false); }
  }

  return <main className="auth-page">
    <section className="auth-brand-panel"><Link href="/"><Brand/></Link><div><span className="eyebrow">A clearer way to learn</span><h1>Build the path.<br/>Then walk it.</h1><p>Turn an ambitious goal into connected topics, focused practice, and proof of progress.</p><div className="auth-path"><span className="done"><Check/></span><i/><span className="done"><GitBranch/></span><i/><span className="current"><Target/></span><i/><span><Sparkles/></span></div><blockquote>“LearnSpace keeps the roadmap visible without making the next step feel overwhelming.”</blockquote></div><small>Choose a skill. Build your path. Learn it your way.</small></section>
    <section className="auth-form-panel"><div className="auth-form"><span className="auth-mobile-brand"><Brand/></span><span className="eyebrow">{signup?"Start your learning space":"Welcome back"}</span><h2>{signup?"Create your account":"Continue your roadmap"}</h2><p>{signup?"Your first editable roadmap is a few steps away.":"Sign in to return to your roadmaps, notes, and projects."}</p>
      {!signup && <button className="demo-callout" type="button" onClick={() => { setForm((value) => ({ ...value, username: "demo", password: "demo" })); setError(""); }}><span><Sparkles size={15}/></span><div><strong>Explore the demo account</strong><small>Username: demo · Password: demo</small></div><ArrowRight size={15}/></button>}
      <form onSubmit={submit}>
        {signup && <label>Username<input type="text" value={form.username} onChange={update("username")} placeholder="mohit" autoComplete="username" required/></label>}
        {!signup && <label>Username or email<input type="text" value={form.username} onChange={update("username")} placeholder="demo" autoComplete="username" required/></label>}
        {signup && <label>Email address<input type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" autoComplete="email" required/></label>}
        <label>Password<div className="password-input"><input type={show?"text":"password"} value={form.password} onChange={update("password")} placeholder={signup?"At least 8 characters":"Enter your password"} autoComplete={signup?"new-password":"current-password"} required/><button type="button" onClick={()=>setShow(!show)} aria-label="Show password">{show?<EyeOff/>:<Eye/>}</button></div></label>
        {!signup&&<div className="form-options"><label><input type="checkbox"/> Keep me signed in</label><button type="button" onClick={async()=>{if(!form.username.includes("@")){setError("Enter your email above to request a recovery link.");return}await fetch(`${API}/auth/recover`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:form.username})});setError("If that account exists, a recovery link is now in Mailpit.")}}>Forgot password?</button></div>}
        <button className="button wide" type="button" disabled={!google.enabled} title={google.message} onClick={()=>{if(google.enabled)location.href=`${API}/auth/google/start`;else setError("Google sign-in needs a Google OAuth Client ID and Client Secret. Password sign-in remains available.")}}>Continue with Google{!google.enabled&&" · Setup required"}</button>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button type="submit" disabled={loading} className="button primary wide">{loading?"Please wait…":signup?"Create my learning space":"Sign in"}{!loading&&<ArrowRight/>}</button>
      </form><div className="auth-switch">{signup?"Already have an account?":"New to LearnSpace?"} <Link href={signup?"/sign-in":"/sign-up"}>{signup?"Sign in":"Create an account"}</Link></div><p className="terms">By continuing, you agree to the Terms of Service and Privacy Policy.</p>
    </div></section>
  </main>;
}
