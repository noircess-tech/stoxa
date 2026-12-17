import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'

const textFile = (name, text) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })
test('sample attachment selection, preview, upload, replacement, download and deletion stay in memory', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const api = []
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) api.push(request.url()) })
  await page.goto('/demo/apps/inventory')
  await page.getByRole('link', { name: /Open Stock receipt/ }).click()
  const uploader = page.getByRole('region', { name: 'Attachments' })
  const input = uploader.getByLabel('Select attachments', { exact: true })
  await input.setInputFiles({ name: 'invalid.html', mimeType: 'text/html', buffer: Buffer.from('<h1>Not allowed</h1>') })
  await expect(uploader.getByRole('alert')).toContainText('supported file type')
  await uploader.getByLabel('Document category').selectOption('invoice')
  await input.setInputFiles([textFile('invoice.txt', 'Sample invoice'), textFile('notes.txt', 'Temporary notes')])
  const queue = uploader.getByRole('list', { name: 'Upload queue' })
  await expect(queue.getByRole('listitem')).toHaveCount(2)
  await queue.getByRole('listitem').filter({ hasText: 'notes.txt' }).getByRole('button', { name: 'Remove from queue' }).click()
  await queue.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByRole('dialog', { name: 'invoice.txt' })).toContainText('Sample invoice')
  await page.getByRole('dialog', { name: 'invoice.txt' }).getByRole('button', { name: 'Close dialog' }).click()
  await queue.getByRole('button', { name: 'Upload', exact: true }).click()
  const attached = uploader.getByRole('list', { name: 'Uploaded attachments' })
  await expect(attached).toContainText('invoice.txt')
  await expect(attached).toContainText('Invoice')
  await expect(queue).toHaveCount(0)
  // Use the replacement control, then supply the browser-selected file.
  await attached.getByRole('button', { name: 'Replace' }).click()
  await uploader.getByLabel('Select replacement attachment').setInputFiles(textFile('revised.txt', 'Revised sample invoice'))
  await expect(queue).toContainText('Replacement')
  await queue.getByRole('button', { name: 'Upload', exact: true }).click()
  await expect(attached).toContainText('revised.txt')
  await expect(attached).not.toContainText('invoice.txt')
  await attached.getByRole('button', { name: 'View', exact: true }).click()
  const preview = page.getByRole('dialog', { name: 'revised.txt' })
  await expect(preview).toContainText('Revised sample invoice')
  await preview.getByRole('button', { name: 'Close dialog' }).click()
  const downloading = page.waitForEvent('download')
  await attached.getByRole('button', { name: 'Download', exact: true }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('revised.txt')
  expect(await readFile(await download.path(), 'utf8')).toBe('Revised sample invoice')
  await attached.getByRole('button', { name: 'Delete', exact: true }).click()
  const confirmation = page.getByRole('dialog', { name: 'Delete attachment?' })
  await confirmation.getByRole('button', { name: 'Keep attachment' }).click()
  await expect(attached).toContainText('revised.txt')
  await attached.getByRole('button', { name: 'Delete', exact: true }).click()
  await confirmation.getByRole('button', { name: 'Delete attachment', exact: true }).click()
  await expect(uploader.getByText('No attachments yet.')).toBeVisible()
  expect(await page.locator('html').evaluate(root => root.scrollWidth)).toBeLessThanOrEqual(390)
  expect(api).toEqual([])
})

test('drag and drop validates file count and queues accepted files', async ({ page }) => {
  await page.goto('/demo/apps/inventory')
  await page.getByRole('link', { name: /Open Stock receipt/ }).click()
  const uploader = page.getByRole('region', { name: 'Attachments' })
  const dropzone = uploader.getByText('Drag files here or choose files from your device.').locator('..')
  const six = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    for (let i = 0; i < 6; i++) data.items.add(new File(['sample'], 'file-' + i + '.txt', { type: 'text/plain' }))
    return data
  })
  await dropzone.dispatchEvent('drop', { dataTransfer: six })
  await expect(uploader.getByRole('alert')).toContainText('at most 5')
  const one = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    data.items.add(new File(['sample'], 'dropped.txt', { type: 'text/plain' }))
    return data
  })
  await dropzone.dispatchEvent('drop', { dataTransfer: one })
  await expect(uploader.getByRole('list', { name: 'Upload queue' })).toContainText('dropped.txt')
})

test('failed upload can be retried and cancelled without silently replaying writes', async ({ page, context }) => {
  await page.goto('/tests/fixtures/uploader.html')
  const uploader = page.getByRole('region', { name: 'Attachments' })
  await uploader.getByLabel('Select attachments').setInputFiles(textFile('retry.txt', 'Sample'))
  const queue = uploader.getByRole('list', { name: 'Upload queue' })
  await queue.getByRole('button', { name: 'Upload', exact: true }).click()
  await expect(queue.getByRole('alert')).toContainText('Test transport failed')
  await queue.getByRole('button', { name: 'Retry upload' }).click()
  await expect(queue.getByRole('progressbar')).toHaveAttribute('value', '25')
  await queue.getByRole('button', { name: 'Cancel upload' }).click()
  await expect(queue.getByRole('alert')).toContainText('Cancelled')
  await context.setOffline(true)
  await expect(queue.getByRole('button', { name: 'Retry upload' })).toBeDisabled()
  await context.setOffline(false)
  await expect(queue.getByRole('button', { name: 'Retry upload' })).toBeEnabled()
  await expect(queue.getByRole('alert')).toContainText('Cancelled')
  await queue.getByRole('button', { name: 'Retry upload' }).click()
  await expect(uploader.getByRole('list', { name: 'Uploaded attachments' })).toContainText('retry.txt')
  await expect(queue).toHaveCount(0)
})

test('enabled live application library uses scoped authenticated document APIs', async ({ page }) => {
  const { mockCheckout, organisationId } = await import('./fixtures/checkout.js')
  const subscription = { planName:'Starter',status:'ACTIVE',billingCycle:'MONTHLY',includedUsers:5,moduleCodes:['INVENTORY'] }
  await mockCheckout(page,{step:'COMPLETE',subscription})
  const base='/api/organisations/'+organisationId+'/documents/INVENTORY'
  const routePath='/organisations/'+organisationId+'/dashboard/apps/inventory'
  let items=[]
  await page.route('**/api/organisations/'+organisationId+'/workspace',route=>route.fulfill({json:{organisation:{id:organisationId,name:'Test organisation'},subscription,documentStorageAvailable:true}}))
  await page.route('**'+base+'**',async route=>{
    const req=route.request(),url=new URL(req.url())
    if(req.method()==='GET'&&url.pathname===base)return route.fulfill({json:{attachments:items}})
    if(req.method()==='POST'&&url.pathname===base){
      expect(req.headers()['x-csrf-token']).toBe('test-csrf')
      expect(req.headers()['content-type']).toContain('multipart/form-data')
      expect(req.postData()).toContain('name="operationId"')
      expect(req.postData()).toContain('name="category"')
      expect(req.postData()).toContain('filename="live.txt"')
      const item={id:'scoped-test-document',name:'live.txt',type:'text/plain',size:9,category:'general'}
      items=[item]
      return route.fulfill({status:201,json:{attachment:item}})
    }
    if(req.method()==='GET'&&url.pathname===base+'/scoped-test-document/content')return route.fulfill({body:'Test file',contentType:'text/plain; charset=utf-8'})
    if(req.method()==='POST'&&url.pathname===base+'/scoped-test-document/remove'){
      expect(req.headers()['x-csrf-token']).toBe('test-csrf')
      items=[]
      return route.fulfill({status:204})
    }
    return route.fulfill({status:404,json:{code:'NOT_FOUND'}})
  })
  await page.goto(routePath)
  const library=page.getByRole('region',{name:'Application documents'})
  await expect(library).toBeVisible()
  await library.getByLabel('Select attachments',{exact:true}).setInputFiles(textFile('live.txt','Test file'))
  await library.getByRole('button',{name:'Upload',exact:true}).click()
  const uploaded=library.getByRole('list',{name:'Uploaded attachments'})
  await expect(uploaded).toContainText('live.txt')
  await uploaded.getByRole('button',{name:'View',exact:true}).click()
  const preview=page.getByRole('dialog',{name:'live.txt'})
  await expect(preview).toContainText('Test file')
  await preview.getByRole('button',{name:'Close dialog'}).click()
  await uploaded.getByRole('button',{name:'Delete',exact:true}).click()
  await page.getByRole('dialog',{name:'Delete attachment?'}).getByRole('button',{name:'Delete attachment',exact:true}).click()
  await expect(library.getByText('No attachments yet.')).toBeVisible()
})
