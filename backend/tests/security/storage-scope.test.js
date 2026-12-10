import test from 'node:test'
import assert from 'node:assert/strict'
import { accountObjectKey, tenantObjectKey } from '../../src/modules/storage/storage.keys.js'
import { assertPhotoKey } from '../../src/modules/storage/profile-objects.js'
test('profile keys cannot cross account or category boundaries',()=>{
 const key=accountObjectKey('account-a','profile')
 assert.doesNotThrow(()=>assertPhotoKey(key,'account-a','profile'))
 assert.throws(()=>assertPhotoKey(key,'account-b','profile'))
 assert.throws(()=>assertPhotoKey(key,'account-a','admin-profile'))
 assert.throws(()=>assertPhotoKey(tenantObjectKey('account-a','profile'),'account-a','profile'))
 assert.throws(()=>accountObjectKey('../escape','profile'))
})
