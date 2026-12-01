import { withApiErrors } from '@/lib/api-errors';
import { handleMobileLogin } from '@/lib/mobile-login';

export const POST=withApiErrors((request:Request)=>handleMobileLogin(request));
