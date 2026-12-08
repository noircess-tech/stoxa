import { it } from 'node:test'
import assert from 'node:assert/strict'
import { codeTemplate } from '../../src/integrations/email/resend.client.js'
it('builds published Resend template variables without losing leading zeroes', () => {
 const t=codeTemplate('stoxa-email-verification','VERIFICATION_CODE','012345',10,' Jane ')
 assert.equal(t.id,'stoxa-email-verification')
 assert.equal(t.variables.VERIFICATION_CODE,'012345')
 assert.equal(t.variables.FIRST_NAME,'Jane')
 assert.equal(t.variables.EXPIRY_MINUTES,'10')
 assert.equal(t.variables.YEAR,String(new Date().getUTCFullYear()))
})
it('falls back safely without a configured template or a first name',()=>{
 assert.equal(codeTemplate(undefined,'RESET_CODE','123456',10),undefined)
 assert.equal(codeTemplate('reset','RESET_CODE','123456',10).variables.FIRST_NAME,'there')
})
