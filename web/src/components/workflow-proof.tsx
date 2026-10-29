'use client';
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {api} from './workspace';
import type {GoalContext,RunSummary} from '@/lib/opportunities';
export function WorkflowProof({id}:{id:string}){
 const [data,setData]=useState<{ticket:{goal_context?:GoalContext|null;created_at:string};run:RunSummary|null}|null>(null);
 const load=useCallback(()=>api<typeof data>(`/api/tickets/${id}`).then(setData).catch(()=>setData(null)),[id]);
 useEffect(()=>{void load();const timer=setInterval(()=>{if(document.visibilityState==='visible')void load();},10000);return()=>clearInterval(timer);},[load]);
 if(!data?.run)return null;
 const goal=data.ticket.goal_context,run=data.run;
 const format=(s:string)=>new Date(s).toLocaleString('en-IN');
 return <section className="panel opportunity-card" aria-label="Workflow evidence"><h2>Saved workflow evidence</h2>{goal&&<p><strong>{goal.opportunity_title} → {goal.step_title}</strong><br/>Source version {goal.source_version} · {goal.sample_data?'Demonstration case':'Reviewed opportunity'} · <Link href="/opportunities" className="text-link">My action plans</Link></p>}<ol className="next-steps"><li>Request saved · {format(data.ticket.created_at)}</li><li>{run.dispatched_at?`Sent to UiPath · ${format(run.dispatched_at)}`:'Awaiting dispatch'}</li><li>{run.completed_at?`Result verified and saved · ${format(run.completed_at)}`:`Run ${run.state} · attempt ${run.attempt}`}</li></ol>{run.error_code&&<p className="notice">Dispatch or processing requires attention. Your request remains saved; review its status above.</p>}<p className="data-note">These are recorded application events, not individual AI-node timings. A completed run does not mean a document was issued or an application submitted.</p></section>;
}
