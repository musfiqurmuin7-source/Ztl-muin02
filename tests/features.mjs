import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const base=process.env.BASE_URL||'http://127.0.0.1:5173'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
const errors=[]
async function check(n){
 const page=await browser.newPage({viewport:{width:375,height:880}})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(13000)
 const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'}).first().click()
 const see=text=>page.getByText(text).first().waitFor()
 const field=name=>page.getByLabel(name).first()
 try{
 await page.goto(base+'/features')
 await see('Feature registry')
 assert.equal(await page.locator('article').count(),20)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await page.locator('article').nth(n-1).getByRole('link',{name:'Try Feature'}).click()
 switch(n){
 case 2:
 await field('Street address').fill('19 Test Court')
 await field('Resident *').fill('Test Person')
 await btn('Register property')
 await page.getByText('Edit property').click()
 await field('Owner').fill('Example Holdings')
 await btn('Save changes')
 await see('Example Holdings')
 await page.reload()
 await see('Example Holdings')
 break
 case 3:
 await btn('Next')
 await page.getByLabel('Waste',{exact:true}).selectOption('Potential Violation')
 await btn('Save draft')
 await see('Resume')
 await page.reload()
 await btn('Resume')
 assert.equal(await page.getByLabel('Waste',{exact:true}).inputValue(),'Potential Violation')
 break
 case 4:
 await btn(/Blocked access/)
 await btn(/Enlarge/)
 await btn('Close preview')
 await btn('Review')
 await btn('Submit for review')
 await see('Pending Review')
 break
 case 5:
 await btn('Next')
 await btn('Pass remaining')
 await btn('Next')
 await btn('Review')
 await btn('Complete inspection')
 await see('Completed without a case')
 break
 case 6:
 await btn(/Blocked access/)
 await btn('Analyze Evidence')
 await see('Possible waste blocking pedestrian access')
 await page.reload()
 await btn(/Cleared area/)
 await btn('Analyze Evidence')
 await see('No apparent issue')
 break
 case 8:
 await field('Correction window').fill('12')
 await btn('Save changes')
 await see(/12 days/)
 break
 case 17:{
 await see(/Correction overdue/)
 const count=await page.locator('.entry').count()
 await btn('Run Compliance Checks')
 await btn('Run Compliance Checks')
 assert.equal(await page.locator('.entry').count(),count)
 await btn('Mark all read')
 await page.getByLabel('Notifications 0',{exact:true}).waitFor()
 await page.reload()
 await page.getByLabel('Notifications 0',{exact:true}).waitFor()
 break}
 case 18:
 await field('Search workspace').fill('P002')
 await page.locator('.results a').first().click()
 await see('Property timeline')
 await see(/Finding submitted/)
 break
 case 19:
 await see(/29 of 40 non-archived/)
 await page.getByText('Compliance',{exact:true}).last().click()
 await see(/29 matching properties/)
 break
 case 20:{
 await page.getByLabel('Period',{exact:true}).selectOption('7')
 await page.getByLabel('Property',{exact:true}).selectOption('P002')
 const download=page.waitForEvent('download')
 await btn('Export CSV')
 const csv=await readFile(await (await download).path(),'utf8')
 assert(csv.includes('IN-101')&&csv.includes('20 Willow Lane')&&!csv.includes('18 Willow Lane'))
 break}
 }
 console.log('PASS',n)
 }catch(e){console.error('FAIL',n,e.message.slice(0,340),(await page.locator('body').innerText()).slice(0,580));errors.push(n)}
 finally{await page.close()}
}
try{
 for(const group of [[2,3,4],[5,6,8],[17,18,19,20]])await Promise.all(group.map(check))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
