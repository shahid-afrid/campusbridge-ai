type DeliveryError={status?:number;code?:string};
export function deliveryFailure(error:DeliveryError|null){
 if(!error)return null;
 if(error.status===429)return {status:429,code:'EMAIL_RATE_LIMIT',message:'Email requests are temporarily limited. Please wait before requesting another code.'};
 return {status:503,code:'EMAIL_UNAVAILABLE',message:'The email request could not be completed. Please try again later.'};
}
