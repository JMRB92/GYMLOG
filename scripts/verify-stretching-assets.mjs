import {createHash} from 'node:crypto';
import {readFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import '../js/stretching.js';

const directory='assets/stretching';
const expected=globalThis.GymStretching.catalog.map(item=>item.image).sort();
const neck=globalThis.GymStretching.catalog.filter(item=>item.id==='cuello-lateral');
if(neck.length!==1||neck[0].image!=='01_cuello_lateral.webp')throw new Error('Cuello lateral debe usar una única ilustración oficial: 01_cuello_lateral.webp');
const actual=(await readdir(directory)).filter(name=>name.toLowerCase().endsWith('.webp')).sort();
const missing=expected.filter(name=>!actual.includes(name));
const extra=actual.filter(name=>!expected.includes(name));
if(missing.length||extra.length||actual.length!==40){
 throw new Error('Inventario de imágenes inválido. Faltan: '+missing.join(', ')+'; sobrantes: '+extra.join(', ')+'; total: '+actual.length);
}
const manifest=[];
for(const name of expected){
 const path=join(directory,name),info=await stat(path),bytes=await readFile(path);
 if(!info.isFile()||bytes.length<1024)throw new Error('Imagen vacía o inválida: '+name);
 if(bytes[0]!==0xff||bytes[1]!==0xd8||bytes[2]!==0xff)throw new Error('El archivo no es JPEG: '+name);
 manifest.push({file:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
console.log(JSON.stringify({count:manifest.length,totalBytes:manifest.reduce((sum,item)=>sum+item.bytes,0),images:manifest},null,2));
