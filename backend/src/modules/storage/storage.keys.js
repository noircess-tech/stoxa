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
