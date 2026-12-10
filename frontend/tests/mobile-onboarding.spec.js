import { expect, test } from '@playwright/test'
import { mockCheckout, organisationId } from './fixtures/checkout.js'

async function installedApp(page) {
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    const match=window.matchMedia.bind(window)
    window.matchMedia=query=>query==='(display-mode: standalone)'?{
      matches:true,media:query,onchange:null,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){},
    }:match(query)
  })
}
const subscription={planName:'Starter',status:'ACTIVE',billingCycle:'MONTHLY',includedUsers:5,moduleCodes:['INVENTORY']}
test('signed-out mobile introduction keeps the existing icon and permits skipping',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{signedOut:true})
  await page.goto('/welcome')
  await expect(page.getByRole('heading',{name:'Run your business on STOXA.'})).toBeVisible()
  const icon=page.locator('.stoxa-mobile-brand img')
  await expect(icon).toHaveAttribute('src','/images/branding/stoxa-app-icon.svg')
  await expect.poll(()=>icon.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true)
  await page.getByRole('button',{name:'Next',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Powerful business modules, all in one.'})).toBeVisible()
  await page.getByRole('button',{name:'Previous page'}).click()
  await expect(page.getByRole('heading',{name:'Run your business on STOXA.'})).toBeVisible()
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Turn data into smarter decisions.'})).toBeVisible()
  await expect(page.getByRole('link',{name:'Create account',exact:true})).toHaveCount(0)
  await expect(page.locator('.stoxa-welcome-main-action svg')).toHaveCount(0)
  await page.setViewportSize({width:320,height:568})
  expect(await page.locator('html').evaluate(root=>root.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link',{name:'Get Started',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Create your account'})).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Registration progress'})).toBeVisible()
  await expect(page.locator('.stoxa-mobile-stepper-heading')).toContainText('Step 1 of')
})
test('mobile sign in uses the existing form without public navigation',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{signedOut:true})
  await page.goto('/welcome')
  await page.getByRole('button',{name:'Skip',exact:true}).click()
  await page.getByRole('link',{name:'Sign In',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Sign in to STOXA'})).toBeVisible()
  await expect(page.getByLabel('Username or email')).toBeVisible()
  await expect(page.getByLabel('Password',{exact:true})).toBeVisible()
  await expect(page.locator('.stoxa-mobile-auth')).toBeVisible()
  await expect(page.getByRole('link',{name:'Back to welcome'})).toBeVisible()
})
test('an authenticated active session opens the workspace without displaying introduction',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{step:'COMPLETE',subscription})
  let resume
  const gate=new Promise(resolve=>{resume=resolve})
  await page.route('**/api/organisations/'+organisationId+'/onboarding',async route=>{
    await gate
    await route.fallback()
  })
  try {
    await page.goto('/welcome')
    await expect(page.getByRole('heading',{name:'Welcome back',exact:true})).toBeVisible()
    await expect(page.getByText('Restoring your workspace…',{exact:true})).toBeVisible()
    await expect(page.getByRole('button',{name:'Next',exact:true})).toHaveCount(0)
  } finally { resume() }
  await expect(page).toHaveURL('/organisations/'+organisationId+'/dashboard')
  await expect(page.locator('.workspace-shell')).toBeVisible()
  await expect(page.locator('.stoxa-welcome')).toHaveCount(0)
})
test('a verified session with incomplete registration resumes the saved step',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{step:'CHOOSE_PLAN'})
  await page.goto('/welcome')
  await expect(page).toHaveURL('/choose-plan')
  await expect(page.getByRole('navigation',{name:'Registration progress'})).toBeVisible()
  await expect(page.locator('.stoxa-mobile-stepper-heading')).toContainText('Step')
  await expect(page.locator('.stoxa-welcome')).toHaveCount(0)
})
test('a session service outage displays a retry state rather than treating the user as signed out',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{step:'COMPLETE',subscription})
  await page.route('**/api/auth/organisation/session',route=>route.fulfill({status:503,json:{code:'UNAVAILABLE'}}))
  await page.goto('/welcome')
  await expect(page.getByRole('heading',{name:'Connection interrupted'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Try again',exact:true})).toBeVisible()
  await expect(page.locator('.stoxa-welcome')).toHaveCount(0)
  await page.unroute('**/api/auth/organisation/session')
  await page.getByRole('button',{name:'Try again',exact:true}).click()
  await expect(page).toHaveURL('/organisations/'+organisationId+'/dashboard')
})

test('installed mobile shows branded HTML launch before React loads',async({page})=>{
  await installedApp(page)
  await mockCheckout(page,{signedOut:true})
  let release
  const gate=new Promise(resolve=>{release=resolve})
  await page.route('**/src/main.jsx',async route=>{await gate;await route.continue()})
  try {
    await page.goto('/welcome',{waitUntil:'commit'})
    const launch=page.locator('#stoxa-first-launch')
    await expect(launch).toBeVisible()
    await expect(launch.getByText('Powered by NOIRCESS',{exact:true})).toBeVisible()
  } finally { release() }
  await expect(page.locator('#stoxa-first-launch')).toHaveCount(0)
  await expect(page.locator('.stoxa-welcome')).toBeVisible()
})
test('public browser does not show installed launch artwork before React loads',async({page})=>{
  let release
  const gate=new Promise(resolve=>{release=resolve})
  await page.route('**/src/main.jsx',async route=>{await gate;await route.continue()})
  try {
    await page.goto('/',{waitUntil:'commit'})
    await expect(page.locator('#stoxa-first-launch')).toBeHidden()
  } finally { release() }
  await expect(page.locator('#stoxa-first-launch')).toHaveCount(0)
})
