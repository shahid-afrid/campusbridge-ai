import {TicketDetail} from '@/components/tickets';
export default async function Page({params}:{params:Promise<{id:string}>}){return <TicketDetail id={(await params).id}/>;}
