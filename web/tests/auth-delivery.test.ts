import test from 'node:test';
import assert from 'node:assert/strict';
import {deliveryFailure} from '../src/lib/auth-delivery.ts';
test('rate-limit and provider failures are generic and never reported as a sent code',()=>{
 assert.equal(deliveryFailure(null),null);
 const rate=deliveryFailure({status:429,code:'over_email_send_rate_limit'});
 assert.equal(rate?.status,429);assert.equal(rate?.code,'EMAIL_RATE_LIMIT');
 assert.match(rate!.message,/wait/i);
 assert.equal(deliveryFailure({status:500,code:'unexpected_failure'})?.status,503);
 assert.equal(deliveryFailure({status:400,code:'email_address_not_authorized'})?.code,'EMAIL_UNAVAILABLE');
});
