'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {GraduationCap,LayoutDashboard,MessageSquare,Ticket,Users,Settings,LogOut,ShieldCheck,Menu,X} from 'lucide-react';
import type {Profile} from '@/lib/contracts';
import {Brand} from './brand';

export type Session={user:{id:string;email:string}|null;profile:Profile|null;configured:boolean};
export async function api<T>(path:string,options?:RequestInit):Promise<T> {
  const response=await fetch(path,{...options,cache:'no-store',headers:{...(options?.body?{'Content-Type':'application/json'}:{}),...options?.headers}});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error?.message||'This request could not be completed.');
  return result;
}
export function Workspace({children}:{children:(session:Session)=>ReactNode}) {
  const [session,setSession]=useState<Session|null>(null),[error,setError]=useState(''),[open,setOpen]=useState(false);
  const menuButton=useRef<HTMLButtonElement>(null);
  const path=usePathname(),router=useRouter();
  const load=useCallback(()=>{setError('');api<Session>('/api/session').then(setSession).catch(e=>setError(e.message));},[]);
  useEffect(load,[load]);
  useEffect(()=>{
    if(!open)return;
    function closeOnEscape(event:KeyboardEvent){if(event.key==='Escape'){setOpen(false);menuButton.current?.focus();}}
    document.addEventListener('keydown',closeOnEscape);
    return ()=>document.removeEventListener('keydown',closeOnEscape);
  },[open]);
  const links=[{href:'/dashboard',title:'Overview',icon:LayoutDashboard},{href:'/ask',title:'Ask a question',icon:MessageSquare},{href:'/tickets',title:'My requests',icon:Ticket},...(session?.profile?.role!=='student'&&session?.profile?[{href:'/staff',title:'Staff workspace',icon:Users}]:[]),...(session?.profile?.role==='admin'?[{href:'/admin',title:'Administration',icon:Settings}]:[])];
  links.splice(1,0,{href:'/opportunities',title:'Action plans',icon:GraduationCap});
  const isActive=(href:string)=>path===href||(['tickets','opportunities'].some(s=>href===`/${s}`&&path.startsWith(`/${s}/`)));
  async function logout(){try{await api('/api/auth',{method:'POST',body:JSON.stringify({action:'logout'})});router.push('/login');router.refresh();}catch(e){setError((e as Error).message);}}
  return <div className="workspace">
    <header className="mobile-header"><Brand compact/><button ref={menuButton} className="icon-button" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="campus-sidebar" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></header>
    {open&&<button className="nav-scrim" aria-label="Close navigation" onClick={()=>setOpen(false)}/>}
    <aside id="campus-sidebar" className={`sidebar ${open?'is-open':''}`}>
      <Brand compact/>
      <nav aria-label="Workspace navigation">{links.map(l=><Link onClick={()=>setOpen(false)} aria-current={isActive(l.href)?'page':undefined} className={isActive(l.href)?'active':''} key={l.href} href={l.href}><l.icon size={19}/>{l.title}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><ShieldCheck size={19}/><strong>Your private support space</strong><p>Sample guidance and invited staff testers. An independent pilot.</p></div><div className="account"><span className="avatar">{(session?.profile?.display_name||session?.user?.email||'S')[0].toUpperCase()}</span><div><strong>{session?.profile?.display_name||'CampusBridge member'}</strong><small>{session?.profile?.role||'Guest'}</small></div>{session?.user&&<button className="icon-button" onClick={logout} aria-label="Sign out"><LogOut size={18}/></button>}</div></div>
    </aside>
    <div className="workspace-body"><header className="workspace-header"><span>CampusBridge <span aria-hidden="true">/</span> <strong>{links.find(l=>isActive(l.href))?.title||'Request detail'}</strong></span><span className="pilot-chip">Independent pilot</span></header>
      <main id="main" className="workspace-main">{error?<div className="error-box" role="alert">{error}<button onClick={load} className="text-link">Try again</button></div>:!session?<div className="skeleton-panel" role="status" aria-label="Loading your workspace"/>:!session.configured?<div className="empty-state"><ShieldCheck/><h1>Your workspace is almost ready</h1><p>The application connection is being configured. Account and ticket access will be available once setup is complete.</p><Link href="/" className="button button-outline">Back to CampusBridge</Link></div>:!session.user?<div className="empty-state"><GraduationCap/><h1>Your campus support starts here</h1><p>Sign in to ask a question and keep your requests private.</p><Link href="/login" className="button">Sign in to continue</Link></div>:children(session)}</main>
    </div>
  </div>;
}
export function PageHeading({eyebrow,title,description,action}:{eyebrow:string;title:string;description:string;action?:ReactNode}) {
  return <div className="page-heading"><div>{eyebrow.startsWith('REQUEST CB-')&&<span className="request-reference">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
export function ErrorNotice({message}:{message:string}){return message?<div className="error-box" role="alert">{message}</div>:null;}
