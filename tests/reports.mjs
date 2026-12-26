import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const base=process.env.BASE_URL||'http://127.0.0.1:5173'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(12000)
const open=async path=>{
 await page.goto(new URL(path,base).href)
 await page.locator('h1').first().waitFor()
}
const click=name=>page.getByRole('button',{name,exact:true}).click()
const fit=async()=>{
 for(const width of [375,820,1440]){
  await page.setViewportSize({width,height:840})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url()+' overflow at '+width)
 }
}
try {
 await open('/')
 await fit()
 await click('After')
 assert.match(await page.locator('figcaption').innerText(),/Access cleared/)
 await click('Before')
 for(const [i,expected] of ['30 Cedar Way','Waste Disposal','Formal violation notice','Resolved'].entries()){
  await page.locator('.cg-steps button').nth(i).click()
  assert.equal(await page.locator('.cg-preview h3').innerText(),expected)
 }
 console.log('Home evidence comparison and four preview stages passed')
 for(const [path,label] of [
  ['/presentation','Property compliance'],['/architecture','Inside the browser'],['/data','One local workspace'],
  ['/security','Inside the public demo'],['/pitchdeck','CivicGuard AI pitch deck']
 ]){
  await open(path)
  assert.ok((await page.locator('h1').innerText()).includes(label),path)
  await fit()
 }
 for(let i=0;i<5;i++)await click('Next')
 assert.match(await page.locator('.ex-slide:visible h2').innerText(),/community pilot/)
 await click('Back')
 await page.emulateMedia({media:'print'})
 assert.equal(await page.locator('.ex-slide:visible').count(),6)
 await page.emulateMedia({media:'screen'})
 console.log('Presentation, architecture, data, security and pitch navigation + print passed')
 await open('/dashboard')
 await fit()
 const stats=await page.locator('.dash-stats strong').allInnerTexts()
 assert.deepEqual(stats,['72.5%','40','11','3','3','$360.00','5','6'])
 await page.locator('.dash-stats button').first().click()
 await page.getByText('29 matching properties').waitFor()
 console.log('Compliance rate and filtered registry agree')
 await open('/properties?id=P002&edit=1')
 await page.getByLabel(/Street address/).fill('=TEST("A","B")')
 await click('Save changes')
 await page.getByRole('heading',{name:'=TEST("A","B")'}).waitFor()
 for(const path of ['/reports','/compliance']){
  await open(path)
  await fit()
  const summary=()=>page.locator('.dash-summary strong').allInnerTexts()
  assert.deepEqual(await summary(),['20','3','1','26 / 26','6.0 days'])
  await page.getByLabel('Period',{exact:true}).selectOption('7')
  await page.getByLabel('Property',{exact:true}).selectOption('P002')
  await page.getByLabel('Community',{exact:true}).selectOption('Greenhaven Estates')
  await page.getByLabel('Category',{exact:true}).selectOption('CG-102')
  assert.deepEqual(await summary(),['1','0','0','1 / 1','—'])
  const event=page.waitForEvent('download')
  await click('Export CSV')
  const csv=await readFile(await (await event).path(),'utf8')
  const lines=csv.split('\r\n')
  assert.equal(lines.length,3)
  assert.match(lines[1],/^"Case","CG-\d+-0001","P002"/)
  assert.match(lines[2],/^"Inspection","IN-101","P002"/)
  assert.ok(lines[1].includes(`"'=TEST(""A"",""B"")"`))
  console.log(path+' all-time counts, filters and escaped CSV passed')
 }
 assert.deepEqual(errors,[])
 console.log('No uncaught page errors or overflow at 375 / 820 / 1440 px')
} finally { await browser.close() }
