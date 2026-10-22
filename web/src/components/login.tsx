'use client';
import Link from 'next/link';
import {useEffect,useState, type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,GraduationCap,ShieldCheck} from 'lucide-react';
import {api,ErrorNotice} from './workspace';
import {OTP_SECONDS} from '@/lib/auth-validation';
type Mode='login'|'signup'|'verify'|'forgot'|'reset';
export default function Login(){
  const [mode,setMode]=useState<Mode>('login'),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const [expiresAt,setExpiresAt]=useState(0),[resendAt,setResendAt]=useState(0),[now,setNow]=useState(0);const router=useRouter();
  const [showPassword,setShowPassword]=useState(false);
  const verifying=mode==='verify'||mode==='reset',needsPassword=['login','signup','reset'].includes(mode);
  useEffect(()=>{if(!verifying)return;const tick=()=>setNow(Date.now());tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer);},[verifying]);
  function changeMode(next:Mode){setMode(next);setError('');setMessage('');setShowPassword(false);}
  function codeSent(){const time=Date.now();setNow(time);setExpiresAt(time+OTP_SECONDS*1000);setResendAt(time+60000);}
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('');setMessage('');const form=new FormData(event.currentTarget);
    try {
      if((mode==='signup'||mode==='reset')&&form.get('password')!==form.get('confirmPassword'))throw new Error('The passwords do not match.');
      const action=mode==='verify'?'verify-signup':mode;
      const result=await api<{message?:string;signedIn?:boolean}>('/api/auth',{method:'POST',body:JSON.stringify({action,email,password:form.get('password'),code:form.get('code')})});
      if(mode==='signup'||mode==='forgot'){codeSent();setMode(mode==='signup'?'verify':'reset');setMessage(result.message||'Check your college inbox.');}
      else if(mode==='reset'){if(!result.signedIn)throw new Error('Your password changed. Please sign in with the new password.');router.replace('/dashboard');router.refresh();}
      else {router.push('/dashboard');router.refresh();}
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  async function resend(){
    setBusy(true);setError('');try {
      const result=await api<{message:string}>('/api/auth',{method:'POST',body:JSON.stringify({action:mode==='verify'?'resend-signup':'forgot',email})});
      codeSent();setMessage(result.message);
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  const seconds=Math.max(0,Math.ceil((expiresAt-now)/1000)),cooldown=Math.max(0,Math.ceil((resendAt-now)/1000));
  const title={login:'Good to see you again.',signup:'Create your student account',verify:'Verify your college email',forgot:'Forgot your password?',reset:'Choose a new password'}[mode];
  const description={login:'Sign in to pick up where you left off.',signup:'Use your @rgmcet.edu.in email. We’ll send a verification code.',verify:'Enter the six-digit code from your college inbox.',forgot:'Enter your registered college email to request a reset code.',reset:'Enter the code from your email and choose a new password.'}[mode];
  const button={login:'Sign in',signup:'Send verification code',verify:'Verify email',forgot:'Send reset code',reset:'Reset password'}[mode];
  return <main id="main" className="login-page">
    <section className="login-story"><Link href="/" className="brand"><span className="brand-mark"><GraduationCap/></span>CampusBridge AI</Link><div><span className="eyebrow">ONE CAMPUS. ONE PLATFORM.</span><h1>A little guidance.<br/>A lot less guesswork.</h1><p>Find your next step, reach the right people, and keep your campus requests moving.</p><div className="login-principles"><span><ShieldCheck/>Private by design</span><span><ArrowRight/>Clear next steps</span></div></div><small>Sample policies · invited staff testers · no official college affiliation</small></section>
    <section className="login-form-panel"><Link href="/" className="back-link">← Back to CampusBridge</Link><div className="login-form"><span className="eyebrow">YOUR COLLEGE SUPPORT SPACE</span><h2>{title}</h2><p>{description}</p><ErrorNotice message={error}/>
      <form key={mode} onSubmit={submit}>
        <label htmlFor="email">College email address</label><input id="email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="yourid@rgmcet.edu.in" value={email} onChange={e=>setEmail(e.target.value)} readOnly={verifying} aria-describedby="email-help"/><small id="email-help">Only @rgmcet.edu.in addresses are accepted.</small>
        {verifying&&<><label htmlFor="code">Six-digit email code</label><input id="code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required aria-describedby="code-help"/><small id="code-help">{seconds>0?`Code expires in ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}.`:'This code has expired. Request a new code.'}</small></>}
        {needsPassword&&<><label htmlFor="password">{mode==='reset'?'New password':'Password'}</label><input id="password" name="password" type={showPassword?'text':'password'} minLength={12} maxLength={128} required autoComplete={mode==='login'?'current-password':'new-password'} aria-describedby="password-help"/><small id="password-help">Use at least 12 characters.{mode==='login'?' After a reset, use your new password instead of an old saved password.':''}</small></>}
        {(mode==='signup'||mode==='reset')&&<><label htmlFor="confirm-password">Confirm {mode==='reset'?'new ':''}password</label><input id="confirm-password" name="confirmPassword" type={showPassword?'text':'password'} minLength={12} maxLength={128} required autoComplete="new-password"/></>}
        {needsPassword&&<label className="password-visibility" htmlFor="show-password"><input id="show-password" type="checkbox" checked={showPassword} onChange={event=>setShowPassword(event.target.checked)}/>Show {mode==='login'?'password':'passwords'}</label>}
        <button className="button" disabled={busy||(verifying&&seconds===0)}>{busy?'Please wait…':button}<ArrowRight size={17}/></button>
      </form>
      <p className="form-feedback" role="status">{message}</p>
      {verifying&&<p className="login-switch"><button className="text-link" disabled={busy||cooldown>0} onClick={resend}>{cooldown>0?`Resend code in ${cooldown}s`:'Resend code'}</button> · <button className="text-link" disabled={busy} onClick={()=>changeMode(mode==='verify'?'signup':'forgot')}>Change email</button></p>}
      {mode==='login'&&<p className="login-switch"><button className="text-link" disabled={busy} onClick={()=>changeMode('forgot')}>Forgot password?</button></p>}
      <p className="login-switch">{mode==='login'?'New to CampusBridge?':'Already have an account?'} <button className="text-link" disabled={busy} onClick={()=>changeMode(mode==='login'?'signup':'login')}>{mode==='login'?'Create an account':'Back to sign in'}</button></p>
      <p className="fine-print">This pilot is not an emergency service. Avoid sharing sensitive records, payment credentials or identity documents.</p>
    </div></section>
  </main>;
}
