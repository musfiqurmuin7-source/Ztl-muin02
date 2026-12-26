// Each claim opens in a separate signed-out browser context and follows the actual registry link.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'

const base=process.env.BASE_URL||'http://127.0.0.1:5173'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
const errors=[]
async function claim(number){
 const page=await browser.newPage({viewport:{width:number%2?375:1440,height:900}})
 page.setDefaultTimeout(15000)
 page.on('pageerror',err=>errors.push(err.message))
 try{
  await page.goto(base+'/features')
  const card=page.locator('article').filter({hasText:'#'+String(number).padStart(2,'0')}).first()
  await card.getByRole('link',{name:'Try Feature'}).click()
  const dialog=page.locator('dialog[open]').first()
  const see=text=>page.locator('.cg').getByText(text,{exact:typeof text==='string'}).first().waitFor()
  const click=(button)=>dialog.getByRole('button',{name:button,exact:typeof button==='string'}).first().click()
  const unmodal=name=>page.getByRole('button',{name,exact:true}).first().click()
  const fill=(name,value)=>dialog.getByLabel(name).first().fill(value)
  await page.locator('.cg h1').waitFor()
  const caseId=new URL(page.url()).searchParams.get('id')
  assert.ok(caseId.startsWith('CG-'))
  switch(number){
   case 1:
    await page.getByLabel('Switch role').selectOption('Resident')
    await see('Read & acknowledge')
    assert.equal(new URL(page.url()).searchParams.get('id'),caseId)
    await see('22 Willow Lane')
    break
   case 7:
    await click('Confirm violation')
    await see('Confirmed')
    await see(/Correction deadline/)
    break
   case 9:{
    const editor=dialog.getByLabel('Notice text')
    await editor.fill((await editor.inputValue())+'\nPlease reply promptly.')
    await click('Preview notice')
    await click('Issue notice')
    await see('Notice Issued')
    await unmodal('View as resident')
    await unmodal('Read & acknowledge')
    await see(/Please reply promptly/)
    break
   }
   case 10:{
    const pdf=await page.pdf({format:'A4'})
    assert(pdf.length>5000)
    await page.emulateMedia({media:'print'})
    assert((await page.locator('.cg-print').innerText()).includes(caseId))
    await page.emulateMedia({media:'screen'})
    await click('Acknowledge notice')
    await see('Awaiting Correction')
    await see('Acknowledged')
    break
   }
   case 11:
    await click(/Cleared area/)
    await click('Submit correction')
    await see('Correction Submitted')
    await page.reload()
    await see('Correction Submitted')
    assert.equal(await page.locator('img[alt="After evidence 1"]').getAttribute('src'),'/after.webp')
    break
   case 12:
    assert.equal(await dialog.locator('img').count(),2)
    await click('Approve & resolve')
    await see('Resolved')
    await see('Compliant')
    break
   case 13:
    await fill('Explanation','Request review of the original evidence.')
    await click('Submit appeal')
    await see('Pending')
    await see('On hold')
    break
   case 14:
    await dialog.getByLabel('Decision').selectOption('Partially upheld')
    await fill('Explanation','Deadline extended for collection.')
    await click('Record decision')
    await see('Partially upheld')
    await unmodal('View as resident')
    await see('Deadline extended for collection.')
    break
   case 15:
    await fill('Amount','100')
    await click('Approve assessment')
    await see('$100.00')
    await see('Fine assessed')
    break
   case 16:
    await fill('Amount','20')
    await click('Confirm simulated payment')
    await see('Payment · $20.00')
    await unmodal('Receipt')
    await see(/Remaining at transaction \$40\.00/)
    break
   default:throw Error('Unknown feature number')
  }
  console.log('PASS case feature',number,caseId)
 }catch(e){
  console.log('FAIL',number,await page.locator('body').innerText())
  throw e
 }finally{await page.close()}
}
try{
 for(const group of [[1,7],[9,10],[11,12],[13,14],[15,16]])await Promise.all(group.map(claim))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
