import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

test('Chromium descarga el PDF real generado por el módulo de progreso',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function download('),end=html.indexOf(String.fromCharCode(10),start);
 assert.ok(start>=0&&end>start,'helper de descarga encontrado en index.html');
 const downloadSource=html.slice(start,end);
 const stats=await readFile(new URL('../js/stats.js',import.meta.url));
 const report=await readFile(new URL('../js/progress-report.js',import.meta.url));
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const asset=path==='/js/stats.js'?stats:path==='/js/progress-report.js'?report:null;
  if(!asset){res.writeHead(404);res.end();return}
  res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});res.end(asset);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const address=server.address(),origin='http://127.0.0.1:'+address.port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({acceptDownloads:true});
  await page.goto(origin);
  await page.addScriptTag({url:origin+'/js/stats.js'});
  await page.addScriptTag({url:origin+'/js/progress-report.js'});
  await page.addScriptTag({content:downloadSource});
  await page.evaluate(()=>{
   document.body.innerHTML='<main><button id="download-progress">Descargar progreso completo</button></main>';
   document.querySelector('#download-progress').addEventListener('click',()=>{
    const session={id:'browser-test',status:'completed',startedAt:'2026-12-10T17:00:00.000Z',completedAt:'2026-12-10T18:00:00.000Z',routineNameSnapshot:'Torso',dayNameSnapshot:'Día A',weightUnit:'kg',exercises:[{id:'e1',name:'Press de pecho',sets:[{id:'s1',completed:true,weight:40,reps:12,type:'normal'}]}]};
    const range=GymProgressReport.fullHistoryRange([session],new Date('2026-12-10T20:00:00.000Z'));
    const pdf=GymProgressReport.pdf(GymProgressReport.build([session],range.from,range.to,new Date('2026-12-10T20:00:00.000Z')));
    download(pdf,'gymlog-progreso-completo-browser-test.pdf','application/pdf');
   });
  });
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#download-progress')]);
  assert.equal(file.suggestedFilename(),'gymlog-progreso-completo-browser-test.pdf');
  const path=await file.path();assert.ok(path,'Chromium ha materializado la descarga');
  const bytes=await readFile(path);
  assert.ok(bytes.length>500,'PDF no vacío');
  assert.equal(bytes.subarray(0,8).toString('ascii'),'%PDF-1.4');
  assert.ok(bytes.toString('latin1').includes('%%EOF'),'PDF cerrado correctamente');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
});
