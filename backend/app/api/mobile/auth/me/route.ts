import { withApiErrors } from '@/lib/api-errors';
import { getOperationsSession } from '@/lib/operations-auth';
import { getRiderDashboard } from '@/lib/rider-dashboard';
export const GET=withApiErrors(async(request:Request)=>{
 const session=await getOperationsSession(request);
 if(!session)return Response.json({error:'Authentication required.'},{status:401});
 if(session.role!=='rider')return Response.json({error:'Rider account required.'},{status:403});
 const data=await getRiderDashboard(session.userId);
 if(!data)return Response.json({error:'Rider profile is not linked to this account.'},{status:404});
 return Response.json(data,{headers:{'Cache-Control':'no-store'}});
});
