import test from 'node:test';
import assert from 'node:assert/strict';
import {collegeEmail,otp,password,OTP_SECONDS} from '../src/lib/auth-validation.ts';
test('only the exact college domain is accepted, normalized without suffix bypasses',()=>{
 assert.equal(collegeEmail(' Student.123@RGMCET.EDU.IN '),'student.123@rgmcet.edu.in');
 for(const email of ['student@gmail.com','student@rgmcet.edu.in.evil.com','student@sub.rgmcet.edu.in','student@rgmcet.edu.in@evil.com','student name@rgmcet.edu.in','@rgmcet.edu.in','x\n@rgmcet.edu.in',null,{},'x'.repeat(65)+'@rgmcet.edu.in'])assert.throws(()=>collegeEmail(email));
});
test('OTP is six digits and expires after five minutes; passwords preserve spaces',()=>{
 assert.equal(OTP_SECONDS,300);assert.equal(otp(' 012345 '),'012345');
 for(const code of ['12345','1234567','12345a',123456,null])assert.throws(()=>otp(code));
 assert.equal(password(' a long password '),' a long password ');
 for(const value of ['short','x'.repeat(129),null])assert.throws(()=>password(value));
});
