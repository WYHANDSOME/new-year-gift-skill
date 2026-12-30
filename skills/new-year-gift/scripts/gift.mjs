import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'

const template=fileURLToPath(new URL('../assets/template/',import.meta.url))
const [cmd,dir,...files]=process.argv.slice(2)
function check(ok,msg){if(!ok)throw Error(msg)}
check(dir,'gift.mjs init|import|validate|build|preview|package PROJECT')
const root=path.resolve(dir), data=path.join(root,'gift.json'), media=path.join(root,'media')
const sample=fs.readFileSync(template+'content.js','utf8')
const defaults=JSON.parse(sample.slice(sample.indexOf('{'),sample.lastIndexOf('}')+1))
if(cmd==='init'){
 fs.mkdirSync(root,{recursive:true})
 check(!fs.readdirSync(root).length,'请选择空目录')
 fs.mkdirSync(media)
 fs.writeFileSync(data,JSON.stringify(defaults,null,2))
 fs.writeFileSync(path.join(root,'.gitignore'),'*\n')
 console.log(data)
 process.exit()
}
const gift=JSON.parse(fs.readFileSync(data,'utf8').replace(/^\uFEFF/,''))
const inside=(base,file)=>fs.realpathSync(file).startsWith(fs.realpathSync(base)+path.sep)
if(cmd==='import'){
 check(files.length&&inside(root,media),'请指定本地照片或 MP3')
 for(const file of files){
  const song=/\.mp3$/i.test(file)
  check(song||/\.(jpe?g|png|webp|heic|avif)$/i.test(file),'图片或 MP3 格式不支持')
  const name=randomUUID()+(song?'.mp3':'.webp')
  const target=path.join(media,name)
  if(song)fs.copyFileSync(file,target)
  else execFileSync('ffmpeg',['-v','error','-nostdin','-n','-i',path.resolve(file),'-map_metadata','-1','-frames:v','1','-vf','scale=min(1920\\,iw):min(1920\\,ih):force_original_aspect_ratio=decrease','-quality','88',target])
  console.log(path.basename(file),'→','media/'+name)
 }
 process.exit()
}
const built=structuredClone(gift), used=new Set()
function asset(file,key,music=false){
 check(typeof file==='string'&&/^(assets|media)\/[\w.-]+$/.test(file),'非法素材路径 '+file)
 if(file.startsWith('assets/')){
  check(!music&&/^assets\/view\d+\.svg$/.test(file)&&fs.existsSync(template+'chapters/'+key+'/'+file),'未知示例图 '+file)
  return file
 }
 const src=path.join(root,file)
 check((music?/\.mp3$/i:/\.(webp|png|jpe?g)$/i).test(file)&&inside(root,src)&&inside(media,src)&&fs.statSync(src).isFile()&&fs.statSync(src).size>0,'无效文件 '+file)
 used.add(file)
 return '../../'+file
}
const {opening:o,letter:l}=built
check(o.name?.trim()&&o.occasion==='newyear-2027'&&l.paragraphs?.length&&l.paragraphs.every(t=>t.trim())&&built.fireworks.blessing?.trim()&&built.ticket.destination?.trim(),'请补齐开场、信件、祝福和目的地')
o.photo=asset(o.photo,'opening')
if(o.bgm)o.bgm=asset(o.bgm,'opening',true)
check(built.scratch.length===3&&built.scratch.every(v=>v.title&&v.message),'需要三张奖励卡')
for(const key of ['claw','globe']){
 const list=built[key]
 check(Array.isArray(list)&&list.length>0,'缺少章节 '+key)
 for(const item of list){
  if(key==='globe')check(item.city&&Number.isFinite(item.lat)&&Math.abs(item.lat)<=90&&Number.isFinite(item.lon)&&Math.abs(item.lon)<=180,'地点或坐标有误')
  else check(item.id&&item.x>0&&item.x<1&&item.y>0&&item.y<1,'请检查抓球位置')
  if(item.photos?.length){
   check(item.photos.length<=9&&item.photos[item.cover??0],'请检查照片数和封面序号')
   item.photos.forEach(p=>p.src=asset(p.src,key))
   item.photo=item.photos[item.cover??0].src
  }else item.photo=asset(item.photo,key)
 }
}
if(cmd==='validate'){console.log('OK',used.size);process.exit()}
check(['build','preview','package'].includes(cmd),'未知命令')
const out=fs.mkdtempSync(path.join(root,'site-'))
fs.cpSync(template,out,{recursive:true})
fs.mkdirSync(path.join(out,'media'))
for(const f of used)fs.copyFileSync(path.join(root,f),path.join(out,f))
fs.writeFileSync(path.join(out,'content.js'),'window.GIFT_JOURNEY_CONTENT = '+JSON.stringify(built,null,2)+';')
console.log(out)
if(cmd==='package'){
 execFileSync(process.platform==='win32'?'tar':'zip',process.platform==='win32'?['-a','-cf',out+'.zip','.']:['-qr',out+'.zip','.'],{cwd:out})
 console.log(out+'.zip')
}
if(cmd==='preview'){
 const server=http.createServer((req,res)=>{
  try{
   const f=path.resolve(out,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
   const file=f===out?path.join(out,'index.html'):f
   check(inside(out,file)&&fs.statSync(file).isFile(),'404')
   const mime={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',mp3:'audio/mpeg',wav:'audio/wav'}
   const size=fs.statSync(file).size
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
   const start=range?+range[1]:0,end=range?.[2]?Math.min(+range[2],size-1):size-1
   if(start>end){res.writeHead(416);return res.end()}
   if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
   res.writeHead(range?206:200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream','Accept-Ranges':'bytes','Content-Length':end-start+1})
   fs.createReadStream(file,{start,end}).pipe(res)
  }catch{res.writeHead(404);res.end()}
 })
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
}
