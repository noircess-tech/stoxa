import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveMobileLink} from '../src/mobile/links.js'
const origin='https://app.example.com'
test('mobile links accept only approved same-origin application routes',()=>{
 assert.equal(resolveMobileLink(origin+'/workspace',origin),'/workspace')
 for(const url of ['https://evil.example/workspace','http://app.example.com/workspace',origin+'/pricing',origin+'/workspace-other','https://user@app.example.com/workspace']) assert.equal(resolveMobileLink(url,origin),null)
 assert.equal(resolveMobileLink(origin+'/workspace','/'),null)
})
