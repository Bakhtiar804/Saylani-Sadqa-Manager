import { verifyPassword } from '@/lib/auth';
import { findLoginAccountByEmail } from '@/lib/admin-accounts';
import { issueMobileSession } from '@/lib/mobile-sessions';

type MobileLoginDependencies = {
  findAccount: typeof findLoginAccountByEmail;
  verifyPassword: typeof verifyPassword;
  issueSession: typeof issueMobileSession;
};

export async function handleMobileLogin(request:Request, dependencies:MobileLoginDependencies={findAccount:findLoginAccountByEmail,verifyPassword,issueSession:issueMobileSession}) {
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return Response.json({error:'Expected JSON.'},{status:415});
  let body:unknown;try{body=await request.json();}catch{return Response.json({error:'Invalid sign-in request.'},{status:400});}
  if(typeof body!=='object'||body===null||!('email'in body)||!('password'in body)||typeof body.email!=='string'||typeof body.password!=='string'||body.email.length>254||body.password.length>1024)return Response.json({error:'Enter a valid email and password.'},{status:400});
  const account=await dependencies.findAccount(body.email.trim().toLowerCase());
  const valid=await dependencies.verifyPassword(body.password,account?.passwordHash??'c2FkcWEtZHVtbXktc2FsdA.cccwb47eD-Jfib7iVv2GQLJ72fpTk3TXpI_ciOydLV_3_7IEyybJPMU_cXwGF9-vS6EM-vyYdIomCLzNOOJf0g');
  if(!account||!valid)return Response.json({error:'The email or password is incorrect.'},{status:401});
  if(account.role!=='rider')return Response.json({error:'Only Rider accounts can use the mobile app.'},{status:403});
  const result=await dependencies.issueSession({userId:account.id,email:account.email,name:account.name,role:account.role,cityId:account.cityId,expiresAt:Math.floor(Date.now()/1000)+15*60});
  return Response.json(result,{headers:{'Cache-Control':'no-store'}});
}
