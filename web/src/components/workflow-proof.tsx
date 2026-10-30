'use client';
import Link from 'next/link';
import type {GoalContext,RunSummary} from '@/lib/opportunities';
export function WorkflowProof({ticket,run}:{ticket:{goal_context?:GoalContext|null;created_at:string};run:RunSummary|null}){
 if(!run)return null;
 const goal=ticket.goal_context;
 const format=(s:string)=>new Date(s).toLocaleString('en-IN');
 return <section className="panel opportunity-card" aria-label="Workflow evidence"><h2>Saved workflow evidence</h2>{goal&&<p><strong>{goal.opportunity_title} → {goal.step_title}</strong><br/>Source version {goal.source_version} · {goal.sample_data?'Demonstration case':'Reviewed opportunity'} · <Link href="/opportunities" className="text-link">My action plans</Link></p>}<ol className="next-steps"><li>Request saved · {format(ticket.created_at)}</li><li>{run.dispatched_at?`Sent to UiPath · ${format(run.dispatched_at)}`:'Awaiting dispatch'}</li><li>{run.completed_at?`Result verified and saved · ${format(run.completed_at)}`:`Run ${run.state} · attempt ${run.attempt}`}</li></ol>{run.error_code&&<p className="notice">Dispatch or processing requires attention. Your request remains saved; review its status above.</p>}<p className="data-note">These are recorded application events, not individual AI-node timings. A completed run does not mean a document was issued or an application submitted.</p></section>;
}
