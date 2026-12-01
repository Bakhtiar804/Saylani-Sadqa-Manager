import { withApiErrors } from '@/lib/api-errors';
import { revokeMobileSession } from '@/lib/mobile-sessions';
export const POST=withApiErrors(async(request:Request)=>{
 let body:unknown;try{body=await request.json();}catch{return Response.json({error:'Invalid logout request.'},{status:400});}
 if(typeof body!=='object'||body===null||!('refreshToken'in body)||typeof body.refreshToken!=='string')return Response.json({error:'A refresh token is required.'},{status:400});
 await revokeMobileSession(body.refreshToken);return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
});
