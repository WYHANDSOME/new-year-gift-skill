import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const tool=fileURLToPath(new URL('../skills/new-year-gift/scripts/gift.mjs',import.meta.url))
test('standalone build, private media and invalid data',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gift-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const run=cmd=>execFileSync(process.execPath,[tool,cmd,dir],{encoding:'utf8',stdio:'pipe'}).trim()
 const file=run('init')
 assert.throws(()=>run('init'))
 const gift=JSON.parse(fs.readFileSync(file,'utf8'))
 const save=()=>fs.writeFileSync(file,JSON.stringify(gift))
 fs.writeFileSync(path.join(dir,'media/private.jpg'),'not selected')
 gift.claw[0].photos=[{src:'assets/view0.svg'},{src:'assets/view1.svg'}]
 save()
 const out=run('build')
 assert.deepEqual(fs.readdirSync(path.join(out,'media')),[])
 for(const chapter of ['opening','claw','globe','scratch','fireworks','letter']){
  for(const view of ['mobile','pc'])assert.ok(fs.existsSync(path.join(out,'chapters',chapter,view,'index.html')))
 }
 assert.doesNotMatch(fs.readFileSync(path.join(out,'index.html'),'utf8'),/\/api\/|creaitor/i)
 gift.opening.photo='../private.jpg';save()
 assert.throws(()=>run('validate'))
 gift.opening.photo='media/missing.jpg';save()
 assert.throws(()=>run('validate'))
 gift.opening.photo='assets/view0.svg';gift.globe[0].lat=100;save()
 assert.throws(()=>run('validate'))
})
