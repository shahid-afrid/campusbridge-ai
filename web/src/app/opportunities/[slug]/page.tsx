import {OpportunityPlan} from '@/components/opportunities';
export default async function Page({params}:{params:Promise<{slug:string}>}){return <OpportunityPlan slug={(await params).slug}/>;}
