import { withApiErrors } from '@/lib/api-errors';
import { rotateMobileSession } from '@/lib/mobile-sessions';
export const POST=withApiErrors(async(request:Request)=>{
 let body:unknown;try{body=await request.json();}catch{return Response.json({error:'Invalid refresh request.'},{status:400});}
 if(typeof body!=='object'||body===null||!('refreshToken'in body)||typeof body.refreshToken!=='string'||body.refreshToken.length>200)return Response.json({error:'A valid refresh token is required.'},{status:400});
 const result=await rotateMobileSession(body.refreshToken);
 if(!result)return Response.json({error:'Session expired or revoked. Sign in again.'},{status:401,headers:{'Cache-Control':'no-store'}});
 return Response.json(result,{headers:{'Cache-Control':'no-store'}});
});
