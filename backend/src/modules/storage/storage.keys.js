import { randomUUID } from 'node:crypto'
function segment(value) {
 if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw new Error('Invalid storage scope')
 return value
}
export function accountObjectKey(accountId, category) {
 return ['accounts',segment(accountId),segment(category),randomUUID()].join('/')
}
export function tenantObjectKey(tenantId, category) {
 return ['tenants',segment(tenantId),segment(category),randomUUID()].join('/')
}

export function assertPhotoKey(key, accountId, category) {
 const prefix = 'accounts/' + segment(accountId) + '/' + segment(category) + '/'
 if (!['profile','admin-profile'].includes(category) || typeof key !== 'string' || !key.startsWith(prefix) || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(key.slice(prefix.length))) throw new Error('Invalid profile photo scope')
}
