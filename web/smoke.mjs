import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4198,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:640}})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
await page.goto('http://127.0.0.1:4198')
const shot=async name=>page.screenshot({path:name+'.jpg'})
const press=async k=>page.keyboard.press(k)
await page.locator('button').first().waitFor({timeout:20000}).catch(async()=>{console.log(await page.locator('main').innerText());await shot('error');throw Error('loading')})
await shot('intro')
await press('5')
await press('r')
assert.match(await page.locator('header').innerText(),/8\/8/)
await shot('walk')
await page.keyboard.down('w')
await page.waitForFunction(()=>document.querySelector('button').textContent.includes('Debate'),null,{timeout:12000})
await page.keyboard.up('w')
await press('e')
await shot('fight')
await press('u')
assert.match(await page.locator('header').innerText(),/9\/8/)
console.log('movement and debate passed',errors)
assert.deepEqual(errors,[])
}finally{await browser.close();server.httpServer.close()}
