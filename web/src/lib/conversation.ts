import type {Message} from './contracts';
export type MessagePage={direction:'older'|'newer';hasMore:boolean;time:string|null;id:string|null};
export function mergeMessages(previous:Message[],incoming:Message[]){return [...new Map([...previous,...incoming].map(m=>[m.id,m])).values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));}
export function messageCursor(page:MessagePage,newer=false){return page.time&&page.id?`?${newer?'after':'before'}=${encodeURIComponent(page.time)}&${newer?'afterId':'beforeId'}=${page.id}`:'';}
