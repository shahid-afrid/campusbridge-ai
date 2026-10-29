import test from 'node:test';
import assert from 'node:assert/strict';
import {availability,parseProgress,type Opportunity} from '../src/lib/opportunities.ts';
const now=Date.parse('2026-10-29T12:00:00Z');
const opportunity={publish_status:'published',deadline_at:'2026-11-15T18:29:59Z',review_expires_at:'2026-11-16T00:00:00Z'} as Opportunity;
test('expired, unpublished, stale and invalid source dates cannot appear actionable',()=>{
 assert.equal(availability(opportunity,now).active,true);
 for(const patch of [{publish_status:'withdrawn'},{deadline_at:new Date(now).toISOString()},{review_expires_at:new Date(now).toISOString()},{deadline_at:'not a date'}])assert.equal(availability({...opportunity,...patch} as Opportunity,now).active,false);
});
test('progress cannot impersonate an official approval or external verification',()=>{
 assert.equal(parseProgress('self_reported_complete'),'self_reported_complete');
 for(const state of ['approved','verified','submitted_to_portal','',null,{}])assert.throws(()=>parseProgress(state),/INVALID_INPUT/);
});
