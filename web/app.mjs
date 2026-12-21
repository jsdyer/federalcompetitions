import {parse,find,cohort,sameInventory,fiscal,pretty,format,slug} from './model.mjs';
const $=id=>document.getElementById(id);
function add(parent,tag,txt='',cls=''){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 el.textContent=txt;parent.append(el);return el;
}
function link(parent,url,txt,cls=''){
 const a=add(parent,'a',txt,cls);a.href=url;return a;
}
const file=y=>data.archives.find(e=>e.year===y);
const period=y=>fiscal(y)+(file(y).partial?' · partial':'');
const fullDate=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-CA',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'Not provided';
const rank=x=>x.levels===0?'Level unavailable':x.levels>1?x.levels+' levels':pretty(x.classes);
const searchable=['year','audience','type','level','order'];
let rows=[],data,active,shown=[],amount,matched,pin;
function permalink(r){
 const u=new URL('./',location.href);u.searchParams.set('ad',r.key);return u;
}
function pick(r,focus=false){
 active=r;render();list();
 if(focus)$('record').focus();
}
function compare(panel,r){
 const peers=cohort(rows,r,data.minPeers);
 if(!peers){
   if(r.type==='Inventory'){
    add(panel,'h3','The inventory across files');
    add(panel,'p','A pool can span years. These entries describe the same inventory and are kept separate from regular postings.');
    const group=add(panel,'div','','history');
    for(const x of sameInventory(rows,r)){
     const btn=add(group,'button',period(x.year)+' · '+format(x.total));
     btn.setAttribute('aria-pressed',String(r===x));btn.onclick=()=>pick(x,true);
    }
   }else add(panel,'p',r.type==='Alternate'?'Applications can be handled outside GC Jobs for alternate recruitment.':'Only closed or archived regular advertisements for a single job level enter a median.','note');
   return;
 }
 const {known,pool,mid}=peers;
 add(panel,'h3','How does this posting compare?');
 const caption=r.audience.toLowerCase()+' regular '+rank(r)+' postings · '+period(r.year);
 add(panel,'p',caption[0].toUpperCase()+caption.slice(1),'meta');
 if(mid===null){
  add(panel,'p','Too few published totals for a median. We require at least '+data.minPeers+'.','note');
 }else{
  const val=add(panel,'p','','benchmark');
  add(val,'strong',format(mid));
  add(val,'span','median applications');
  if(Number.isFinite(r.total)){
   const gap=r.total-mid;
   add(val,'b',gap===0?'At median':format(Math.abs(gap))+(gap>0?' above':' below'));
  }
  const bars=add(panel,'div','','bars');
  const limit=Math.max(...known.map(x=>x.total));
  const step=Math.max(1,Math.ceil(known.length/50));
  for(let i=0;i<known.length;i+=step){
   const block=known.slice(i,i+step);
   const cell=add(bars,'span','','bar');
   cell.style.setProperty('--height',100*block.at(-1).total/limit+'%');
   if(block.includes(r))cell.classList.add('focus');
   cell.title=block.length>1?format(block[0].total)+' – '+format(block.at(-1).total):format(block[0].total);
  }
  bars.setAttribute('aria-hidden','true');
  const legend=add(panel,'div','','legend');
  add(legend,'span',format(known[0].total)+' low');
  if(Number.isFinite(r.total))add(legend,'span','◆ Selected ad','spot');
  add(legend,'span',format(limit)+' high');
  if(step>1)add(panel,'p','Sorted by count. Each bar shows the maximum in a group of up to '+step+' postings.','micro');
 }
 add(panel,'p',format(known.length)+' of '+format(pool.length)+' ads have published totals. '+(known.includes(r)?'The selected posting is included. ':'')+'Changing the search does not change the peer group.','micro');
}
function render(){
 const r=active,p=$('record');p.replaceChildren();p.hidden=!r;
 if(!r)return;
 const line=add(p,'div','','headline');
 add(line,'span',rank(r),'badge');add(line,'span',[r.audience,r.type,period(r.year)].join(' · '),'meta');
 add(p,'h2',r.en);add(p,'p',r.org,'org');
 const detail=add(p,'details');add(detail,'summary','French title and classification');
 add(detail,'p',r.fr).lang='fr';add(detail,'p',r.tags.length?r.tags.map(pretty).join(', '):'No classification in the file');
 const info=add(p,'dl');
 const location=[r.city,r.province].filter(s=>s&&!['NA','MULTIPLE'].includes(s)).join(', ');
 for(const [label,value] of [['Reference',r.ref],['Process',r.process],['Location',location||(r.city==='MULTIPLE'?'Multiple locations':'')],['Closing date',fullDate(r.close)],['Status in file',r.state]]){
  add(info,'dt',label);add(info,'dd',value||'Not provided');
 }
 const totals=add(p,'div','','totals');
 for(const [v,txt] of [[r.total,'Applications'],[r.passed,'Filtered in']]){
  const box=add(totals,'div');add(box,'div',format(v),Number.isFinite(v)?'num':'supp');add(box,'div',txt);
 }
 add(p,'p','The second count is the automated screen. Interviews and hiring results are unknown.','micro');
 if([r.total,r.passed].includes('*'))add(p,'p','The publisher withheld one or more counts. No missing figure is inferred.','note');
 compare(p,r);
 const acts=add(p,'div','','tools');
 const hold=add(acts,'button',pin===r?'Unpin this ad':pin?'Pin instead':'Pin for comparison');
 hold.onclick=()=>{pin=pin===r?null:r;render();$('pinned').focus()};
 link(acts,permalink(r),'Link to record');
 const print=add(acts,'button','Print');print.onclick=()=>window.print();
 const comp=add(p,'div');comp.id='pinned';comp.tabIndex=-1;
 if(pin){
  comp.className='note';add(comp,'b','Pinned · '+pin.en);
  add(comp,'p',[rank(pin),pin.audience,pin.type,period(pin.year)].join(' · '));
  add(comp,'p',format(pin.total)+' submitted · '+format(pin.passed)+' filtered in');
  if(pin===r)add(comp,'p','Select a second ad from the results.');
  else {link(comp,permalink(pin),'Open pinned ad');const remove=add(comp,'button','Unpin');remove.onclick=()=>{pin=null;render()}}
 }
 const refs=add(p,'div','','source');
 add(refs,'p','PSC record '+r.id+' · File updated '+file(r.year).modified);
 link(refs,file(r.year).url,'Original CSV');
 if(r.levels===1&&data.pay.includes(slug(r.classes)))link(refs,'/paygrid/'+slug(r.classes)+'/','Pay Grid · '+rank(r));
 if(r.levels===1&&data.guides.includes(r.classes))link(refs,'./classifications/'+slug(r.classes)+'/','Explore '+rank(r));
 if(r.classes==='AS02')link(refs,'/jobadcompare/?noc=13110&region=ON&other=BC&unit=Hour','Example · administrative assistant ads');
 if(r.classes==='IT02')link(refs,'/jobadcompare/?noc=21232&region=CA&other=ON&unit=Year','Example · software developer ads');
}
function list(){
 const dest=$('results');dest.replaceChildren();
 $('status').textContent=shown.length?format(shown.length)+' matching file '+(shown.length===1?'entry':'entries')+(matched?' · record link':''):'No matches. Check the number, remove filters or try fewer words.';
 $('list').hidden=!shown.length;
 for(const r of shown.slice(0,amount)){
  const b=add(dest,'button','','ticket');
  b.setAttribute('aria-pressed',String(r===active));b.onclick=()=>pick(r,true);
  const head=add(b,'div','','headline');add(head,'span',rank(r)+' · '+period(r.year));add(head,'b',format(r.total)+' submitted');
  add(b,'strong',r.en);add(b,'span',r.org,'agency');add(b,'small',[r.audience,r.type,r.ref||r.id].join(' · '));
 }
 $('more').hidden=shown.length<=amount;
}
function search(focus=false){
 matched=false;
 shown=find(rows,$('query').value,Object.fromEntries(searchable.map(id=>[id,$(id).value])));
 amount=8;pick(shown[0],focus&&!!shown.length);
}
function preset(code){
 $('form').reset();pin=null;
 if(code==='it'){
  $('query').value='IT-02';$('year').value='2025';$('audience').value='External';$('type').value='Regular';$('level').value='one';
  search();const r=shown.find(x=>x.key===data.opening);if(r){amount=Math.max(amount,shown.indexOf(r)+1);pick(r)}
 }else{
  if(code==='inv')$('query').value='TSB23J-011170-000266';
  if(code==='hidden')$('query').value='RSN20D-020805-000005';
  search();
 }
}
async function init(){
 const response=await fetch('./ads.json.gz');
 if(!response.ok)throw Error('data');
 let buf=new Uint8Array(await response.arrayBuffer());
 if(buf[0]===31&&buf[1]===139){
  const decoded=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  buf=new Uint8Array(await new Response(decoded).arrayBuffer());
 }
 data=JSON.parse(new TextDecoder().decode(buf));rows=data.rows.map(parse);data.rows=null;
 for(const f of data.archives.slice().reverse())$('year').add(new Option(period(f.year),f.year));
 $('coverage').textContent=format(rows.length)+' dated entries · '+data.archives.filter(e=>e.partial).map(x=>fiscal(x.year)+' partial to the '+x.modified+' file').join(', ')+' · Search stays on this device.';
 $('form').onsubmit=e=>{e.preventDefault();search(true)};
 for(const id of searchable)$(id).onchange=()=>search();
 $('query').oninput=()=>search();
 for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>preset(b.dataset.preset);
 $('clear-filters').onclick=()=>{preset('all');$('query').focus()};
 $('more').onclick=()=>{const first=amount;amount+=12;list();$('results').children[first]?.focus()};
 const params=new URLSearchParams(location.search),ad=params.get('ad'),level=params.get('class');
 if(ad){
   const r=rows.find(x=>x.key===ad);
   if(r){$('query').value=r.ref||r.id; search();matched=true;pick(r)}
   else $('status').textContent='The linked record is unavailable. Use a different search. The example shown is separate.';
 }else if(level&&/^[a-z]{2,7}-?\d{2}$/i.test(level)){$('query').value=level;search()}
 else preset('it');
}
init().catch(()=>{$('status').textContent='The full search could not load. Browse the job levels or use the original files below.'});
