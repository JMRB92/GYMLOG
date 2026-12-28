(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 root.GymLogConcurrentMerge=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 function stable(value){
  if(value===undefined)return "undefined";
  if(Array.isArray(value))return "["+value.map(stable).join(",")+"]";
  if(value&&typeof value==="object")return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+stable(value[key])).join(",")+"}";
  return JSON.stringify(value);
 }
 function same(a,b){return stable(a)===stable(b)}
 function copy(value){return value===undefined?undefined:JSON.parse(JSON.stringify(value))}
 function isObject(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)}
 function keyOf(item){
  if(!item||typeof item!=="object")return null;
  if(item.id!==undefined&&item.id!==null&&item.id!=="")return "id:"+String(item.id);
  if(item.kind&&item.item&&item.item.id!==undefined)return "trash:"+String(item.kind)+":"+String(item.item.id);
  return null;
 }
 function mergeConcurrentGymData(baseRaw,localRaw,remoteRaw){
  try{
   if(typeof baseRaw!=="string"||typeof localRaw!=="string"||typeof remoteRaw!=="string")
    return {ok:false,conflicts:[{path:"$",reason:"Falta una versión base verificable."}]};
   const base=JSON.parse(baseRaw),local=JSON.parse(localRaw),remote=JSON.parse(remoteRaw),conflicts=[];
   function merge(b,l,r,path){
    if(same(l,b))return copy(r);
    if(same(r,b))return copy(l);
    if(same(l,r))return copy(l);
    if(isObject(b)&&isObject(l)&&isObject(r)){
     const out={};
     for(const key of new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)])){
      const value=merge(b[key],l[key],r[key],path+"."+key);
      if(value!==undefined)out[key]=value;
     }
     return out;
    }
    if(Array.isArray(b)&&Array.isArray(l)&&Array.isArray(r)){
     const keyed=[...b,...l,...r].every(item=>keyOf(item)!==null);
     if(!keyed){
      conflicts.push({path,reason:"La misma lista se modificó en ambas pestañas y no tiene identificadores estables.",base:copy(b),local:copy(l),remote:copy(r)});
      return copy(l);
     }
     const bm=new Map(b.map(item=>[keyOf(item),item]));
     const lm=new Map(l.map(item=>[keyOf(item),item]));
     const rm=new Map(r.map(item=>[keyOf(item),item]));
     const merged=new Map();
     for(const id of new Set([...bm.keys(),...lm.keys(),...rm.keys()])){
      const bv=bm.get(id),lv=lm.get(id),rv=rm.get(id);
      if(bm.has(id)){
       if(!lm.has(id)&&!rm.has(id))continue;
       if(!lm.has(id)){
        if(same(rv,bv))continue;
        conflicts.push({path:path+"["+id+"]",reason:"Una pestaña eliminó el registro y la otra lo modificó.",base:copy(bv),local:null,remote:copy(rv)});
        merged.set(id,copy(rv));continue;
       }
       if(!rm.has(id)){
        if(same(lv,bv))continue;
        conflicts.push({path:path+"["+id+"]",reason:"Una pestaña modificó el registro y la otra lo eliminó.",base:copy(bv),local:copy(lv),remote:null});
        merged.set(id,copy(lv));continue;
       }
       merged.set(id,merge(bv,lv,rv,path+"["+id+"]"));
      }else if(lm.has(id)&&rm.has(id)){
       if(same(lm.get(id),rm.get(id)))merged.set(id,copy(lm.get(id)));
       else{
        conflicts.push({path:path+"["+id+"]",reason:"Ambas pestañas crearon registros diferentes con el mismo identificador.",base:null,local:copy(lm.get(id)),remote:copy(rm.get(id))});
        merged.set(id,copy(lm.get(id)));
       }
      }else merged.set(id,copy(lm.get(id)||rm.get(id)));
     }
     const baseOrder=b.map(keyOf).filter(id=>lm.has(id)&&rm.has(id));
     const localOrder=l.map(keyOf).filter(id=>baseOrder.includes(id));
     const remoteOrder=r.map(keyOf).filter(id=>baseOrder.includes(id));
     const localMoved=!same(localOrder,baseOrder),remoteMoved=!same(remoteOrder,baseOrder);
     if(localMoved&&remoteMoved&&!same(localOrder,remoteOrder)){
      conflicts.push({path:path+"[order]",reason:"Ambas pestañas reordenaron los mismos elementos de forma diferente.",base:baseOrder,local:localOrder,remote:remoteOrder});
     }
     const preferred=localMoved?localOrder:(remoteMoved?remoteOrder:baseOrder);
     const order=[...preferred,...l.map(keyOf).filter(id=>merged.has(id)&&!preferred.includes(id)),...r.map(keyOf).filter(id=>merged.has(id)&&!preferred.includes(id))];
     for(const id of merged.keys())if(!order.includes(id))order.push(id);
     return order.map(id=>merged.get(id));
    }
    conflicts.push({path,reason:"El mismo campo se modificó de forma incompatible en ambas pestañas.",base:copy(b),local:copy(l),remote:copy(r)});
    return copy(l);
   }
   const data=merge(base,local,remote,"$");
   return conflicts.length?{ok:false,conflicts,preview:data}:{ok:true,data,conflicts:[]};
  }catch(error){
   return {ok:false,conflicts:[{path:"$",reason:"No se pudo comparar el estado concurrente: "+(error&&error.message?error.message:String(error))}]};
  }
 }
 return {mergeConcurrentGymData:mergeConcurrentGymData};
});
