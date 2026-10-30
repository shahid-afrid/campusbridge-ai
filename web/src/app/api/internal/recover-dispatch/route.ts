import {recoverDispatches} from '@/lib/dispatch';
import {validRecoveryToken} from '@/lib/recovery-auth';
import {json,failure,ApiError} from '@/lib/http';
export const maxDuration=60;
export async function POST(request:Request){try{if(!validRecoveryToken(request.headers.get('x-campusbridge-recovery'),request.headers.get('x-campusbridge-recovery-at'),process.env.CAMPUSBRIDGE_CALLBACK_SECRET||''))throw new ApiError(401,'UNAUTHORIZED','Unauthorized.');return json({checked:await recoverDispatches()});}catch(error){return failure(error);}}
