/* Package the verified design without external fonts, scripts, or services. */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html'),css=read('style.css'),js=read('app.js');
fs.writeFileSync(path.join(root,'glimmerkeep-uiux.html'),html.replace('<link rel="stylesheet" href="style.css">',`<style>${css}</style>`).replace('<script src="app.js"></script>',`<script>${js}</script>`));
const catalog=JSON.parse(read('catalog.json'));
const base=process.env.ATLAS_BASE_URL||'http://127.0.0.1:4173/design/uiux/index.html';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(base+'?capture=1#today');await page.evaluate(()=>Atlas.reset());
 fs.mkdirSync(path.join(root,'exports'),{recursive:true});
 for(const item of catalog.screens){await page.evaluate(id=>location.hash=id,item.id);await page.waitForFunction(id=>document.querySelector('#screen-select').value===id,item.id);const frameHeight = await page.evaluate(() => document.documentElement.scrollHeight);
 const app=await page.locator('#app').innerHTML();const staticApp=app.replace(/href="#([a-z-]+)"/g,'href="$1.html"');fs.writeFileSync(path.join(root,`exports/${item.id}.html`),`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="color-scheme" content="dark"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${item.title} · 靜態設計稿</title><style>${css}
@media (width:390px){body.capture{min-height:${frameHeight}px}}</style><body class="capture"><div class="studio"><div class="workspace"><section class="device"><div id="app">${staticApp}</div></section></div></div></body></html>`);}
 await page.evaluate(()=>location.hash='today');await page.waitForFunction(()=>document.querySelector('.harbor'));
 fs.writeFileSync(path.join(root,'assets/harbor.svg'),(await page.locator('.harbor').first().evaluate(el=>el.outerHTML)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
 let doc='# UI/UX v1 逐頁交接\n\n38 頁均為本次依 SDD 製作的新提案；不是 Stitch 原始匯出。共同狀態見 [完整規格](uiux-specification.md)，專屬情境列於各頁。靜態 HTML 供畫面交接；可操作版本請開 [單檔原型](../design/uiux/glimmerkeep-uiux.html)。\n\n';
 let group='';for(const [index,item] of catalog.screens.entries()){if(item.group!==group){group=item.group;doc+=`## ${group}\n\n`;}doc+=`### ${String(index+1).padStart(2,'0')} · ${item.title} — ${item.id}\n\n${item.purpose}\n\nSDD：第 ${item.sdd} 節。入口：原型目錄或 \`#${item.id}\`。\n\n[圖稿](../design/uiux/screenshots/${item.id}.png) · [靜態 HTML](../design/uiux/exports/${item.id}.html)\n\n`;if(catalog.specialStates[item.id])doc+=`專屬狀態：${catalog.specialStates[item.id].map(([id,title])=>`[${title}](../design/uiux/screenshots/${item.id}--${id}.png)`).join('、')}。\n\n`;}
 fs.writeFileSync(path.resolve(root,'../../docs/uiux-screens.md'),doc.trimEnd()+'\n');
 await page.goto(base.replace(/index\.html$/, 'glimmerkeep-uiux.html')+'#today');await page.context().setOffline(true);await page.waitForSelector('#screen-content h1');if(!(await page.title()).includes('今天'))throw new Error('standalone did not load');await page.getByRole('link',{name:'繼續專注',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#screen-select').value==='timer');
 await browser.close();
 const luminance=hex=>{const c=hex.replace('#','').match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const pairs=[['primary text','#f3eee4','#0b1c24'],['secondary text','#acbfc5','#132a34'],['primary button','#17272d','#edc77d'],['success label','#a9d4bb','#132a34'],['danger label','#f4b0a8','#132a34'],['info label','#accfe4','#132a34'],['gold link','#edc77d','#0b1c24'],['muted text on raised','#acbfc5','#1b3540']];
 const contrasts=pairs.map(([name,foreground,background])=>{const a=luminance(foreground),b=luminance(background),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(ratio<4.5)throw new Error(`Contrast failed: ${name}`);return{name,foreground,background,ratio:Number(ratio.toFixed(2)),passesNormalText:true};});
 fs.writeFileSync(path.join(root,'tests/contrast.json'),JSON.stringify({scope:'Named token pairs; not an automated audit of every rendered state',pairs:contrasts},null,2)+'\n');
 const files=[];function walk(dir){for(const name of fs.readdirSync(dir)){if(name==='manifest.json'||name.endsWith('.zip')||name==='.gitignore')continue;const full=path.join(dir,name);if(fs.statSync(full).isDirectory())walk(full);else files.push({path:path.relative(root,full),bytes:fs.statSync(full).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex')});}}walk(root);
 const sdd=fs.readFileSync(path.resolve(root,'../../docs/99微光成塔_SDD_v0.4.md'));
 fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({version:'uiux-v1',date:'2026-12-07',sourceSDD:{path:'docs/99微光成塔_SDD_v0.4.md',sha256:crypto.createHash('sha256').update(sdd).digest('hex')},stitchProject:'15959356213688768490',stitchSynced:false,provenance:'New original design proposal; prior Stitch screens not exported or overwritten',screens:catalog.screens.length,iconCount:fs.readdirSync(path.join(root,'assets/icons')).length,standaloneVerified:true,standaloneVerification:'Loaded over localhost HTTP, then navigated with browser offline; file:// blocked by Cloud browser policy',files:files.sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
 console.log(JSON.stringify({screens:catalog.screens.length,standaloneVerified:true,contrastPairs:contrasts.length,manifestFiles:files.length}));
})().catch(error=>{console.error(error);process.exit(1);});
