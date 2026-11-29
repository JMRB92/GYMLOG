/* Catálogo maestro local: sin peticiones de red. */
(function(root){
'use strict';
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const own=Object.freeze({"excel-9":"press-plano-maquina","excel-15":"triceps-polea-cuerda","excel-29":"jalon-bilateral","excel-54":"curl-barra-z","excel-144":"press-inclinado-maquina","excel-145":"press-declinado-maquina","excel-181":"elevaciones-laterales-maquina","excel-75":"gl-elevacion-lateral","excel-51":"gl-curl-barra","excel-69":"gl-plancha-frontal","excel-114":"gl-sentadilla-pared","excel-1":"gl-press-barra","excel-12":"gl-flexiones","excel-107":"gl-sentadilla-libre","excel-119":"gl-puente-gluteos"});
function media(row){const expected=own[row.id];const path=expected?'assets/exercises/'+expected+'.svg':'';return path&&(row.image===path||row.imageUrl===path)?path:''}
function validate(rows){if(!Array.isArray(rows)||!rows.length)throw Error('Catálogo vacío');const ids=new Set(),names=new Set();for(const r of rows){if(!r.id||!r.name||!r.group||ids.has(r.id))throw Error('Ficha inválida o ID duplicado');const key=normalize(r.name)+'|'+normalize(r.equipment);if(names.has(key))throw Error('Nombre y material duplicados: '+r.name);ids.add(r.id);names.add(key)}return rows}
function match(ex,library){for(const id of [ex.referenceExerciseId,ex.exerciseId,ex.id].filter(Boolean)){const found=library.find(r=>r.id===id&&r.isExcel);if(found)return found}
const name=normalize(ex.catalogName||ex.name||ex.exerciseNameSnapshot);if(!name)return null;const matches=library.filter(r=>r.isExcel&&!r.legacyOnly&&[r.name,...(r.aliases||[])].some(n=>normalize(n)===name));return matches.length===1?matches[0]:null}
function search(row,q){return normalize([row.name,row.english,row.group,row.equipment,row.pattern,row.variant,...(row.aliases||[]),...(row.primary||[]),...(row.secondary||[])].join(' ')).includes(normalize(q))}
function toApp(row){return {...row,subgroup:row.group,imageUrl:media(row),imageFinalUrl:'',referenceVideoUrl:'',pageUrl:'',imageReview:row.status,sourceWarning:row.mediaStatus,variant:'',isExcel:true,isCustom:false}}
function canonicalId(id,library){const r=library.find(x=>x.id===id);return r?.canonicalId||id}
root.GymCatalog=Object.freeze({normalize,validate,media,match,search,toApp,canonicalId});
})(typeof window==='undefined'?globalThis:window);
