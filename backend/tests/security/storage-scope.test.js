import test from 'node:test'
import assert from 'node:assert/strict'
import { accountObjectKey, tenantObjectKey, assertPhotoKey } from '../../src/modules/storage/storage.keys.js'
test('profile keys cannot cross account or category boundaries',()=>{
 const key=accountObjectKey('account-a','profile')
 assert.doesNotThrow(()=>assertPhotoKey(key,'account-a','profile'))
 assert.throws(()=>assertPhotoKey(key,'account-b','profile'))
 assert.throws(()=>assertPhotoKey(key,'account-a','admin-profile'))
 assert.throws(()=>assertPhotoKey(tenantObjectKey('account-a','profile'),'account-a','profile'))
 assert.throws(()=>accountObjectKey('../escape','profile'))
})

test('profile keys reject malformed UUIDs and unapproved categories',()=>{
 assert.throws(()=>assertPhotoKey('accounts/account-a/profile/'+'-'.repeat(36),'account-a','profile'))
 assert.throws(()=>assertPhotoKey(accountObjectKey('account-a','documents'),'account-a','documents'))
 assert.throws(()=>assertPhotoKey('accounts/../profile/x','..','profile'))
})
