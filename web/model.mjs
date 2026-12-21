export const fields='year id ref process classes levels en fr org code city province open close state audience type total passed'.split(' ');
export const format=n=>typeof n==='number'?n.toLocaleString('en-CA'):n==='*'?'Withheld':'Unavailable';
export const pretty=s=>s.replace(/([A-Z]+)(\d{2})\b/g,'$1-$2');
export const fiscal=y=>y+'–'+String(Number(y)+1).slice(-2);
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
export const slug=s=>pretty(s).toLowerCase();
export function parse(row){
 const x=Object.fromEntries(fields.map((k,i)=>[k,row[i]]));
 x.key=x.year+'-'+x.id;
 x.tags=x.classes.split(',').filter(Boolean);
 x.text=norm([x.ref,x.process,x.id,x.classes,x.en,x.fr,x.org,x.code,x.city,x.province].join(' '));
 return x;
}
export function find(rows,q,{year='',audience='',type='',level='',order='latest'}={}){
 const words=q.trim().replace(/\b([a-z]{2,6})\s*[-– ]\s*(\d{2})\b/gi,'$1$2').split(/\s+/).map(norm).filter(Boolean);
 const token=norm(q), isCode=/^[a-z]{2,6}\d{2}$/.test(token);
 const possible=rows.filter(r=>(!year||String(r.year)===String(year))&&(!audience||audience===r.audience)&&(!type||type===r.type)&&
  (!level|| (level==='one'?r.levels===1:r.levels>1)) && (!token || (isCode?r.tags.includes(token.toUpperCase()):words.every(w=>r.text.includes(w)))));
 const exact=token?possible.filter(x=>[x.id,norm(x.ref),norm(x.process)].includes(token)):[];
 return (exact.length?exact:possible).sort((a,b)=>{
  if(order==='most'||order==='fewest'){
   const av=typeof a.total==='number',bv=typeof b.total==='number';
   if(av!==bv)return av?-1:1;
   if(av&&a.total!==b.total)return (a.total-b.total)*(order==='fewest'?1:-1);
  }
  return b.year-a.year||b.close.localeCompare(a.close)||b.id.localeCompare(a.id);
 });
}
export function median(values){
 const a=values.filter(Number.isFinite).sort((a,b)=>a-b),i=Math.floor(a.length/2);
 return !a.length?null:a.length%2?a[i]:(a[i-1]+a[i])/2;
}
export const regular=r=>r.type==='Regular'&&r.levels===1&&r.classes&&['Closed','Archived'].includes(r.state);
export function cohort(rows,r,min=3){
 if(!regular(r))return null;
 const pool=rows.filter(a=>regular(a)&&a.audience===r.audience&&a.year===r.year&&a.classes===r.classes);
 const known=pool.filter(x=>Number.isFinite(x.total)).sort((a,b)=>a.total-b.total);
 return {pool,known,mid:known.length>=min?median(known.map(x=>x.total)):null};
}
export const sameInventory=(rows,r)=>r.type!=='Inventory'?[]:rows.filter(x=>x.type===r.type&&x.id===r.id&&x.ref===r.ref).sort((a,b)=>a.year-b.year);
