import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parse,cohort,find,fiscal,format,median,sameInventory} from '../web/model.mjs';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
const data=JSON.parse(gunzipSync(readFileSync(new URL('../web/ads.json.gz',import.meta.url))));
const rows=data.rows.map(parse);
const example=find(rows,'RCM25J-180517-000004')[0];
test('both public identifiers resolve to the same real ad',()=>{
 assert.equal(example.total,412);assert.equal(example.passed,169);
 assert.equal(find(rows,'25-RCM-EA-K-EDM-INFORMATIC-138856')[0].key,example.key);
 assert.equal(find(rows,'IT-02',{year:2025,type:'Regular',level:'one',audience:'External'}).length,12);
 assert.ok(find(rows,'IT 02').includes(example));
 assert.equal(find(rows,'IT02',{audience:'Internal'}).includes(example),false);
 assert.ok(find(rows,example.fr.slice(0,20)).includes(example));
});
test('pool holds level, file, type, audience and suppression boundaries',()=>{
 const c=cohort(rows,example);
 assert.equal(c.known.length,12);assert.equal(c.mid,154.5);
 const next={...example,key:'next',total:0};
 const after=cohort([...rows,next,{...example,total:'*'},{...example,total:1500,levels:2}],example);
 assert.equal(after.pool.length,14);assert.equal(after.known.length,13);
 assert.equal(cohort([example],example).mid,null);
 assert.equal(cohort(rows,{...example,type:'Alternate'}),null);
 assert.equal(median(['*','']),null);
 assert.equal(median(['*',6,7]),6.5);
 assert.equal(format('*'),'Withheld');assert.equal(format(''),'Unavailable');
});
test('inventory years are separate and withheld totals never become numeric',()=>{
 const inv=find(rows,'TSB23J-011170-000266');
 assert.ok(inv.length>=3);assert.ok(inv.every(x=>x.total==='*'&&x.passed==='*'));
 assert.equal(cohort(rows,inv[0]),null);
 assert.equal(sameInventory(rows,inv[0]).length,inv.length);
 assert.equal(fiscal(2025),'2025–26');
});
test('new file entries participate and missing cells sort last',()=>{
 const other={...example,ref:'ABC9731',text:example.text+'abc9731',key:'extra',total:'*'};
 const row={...other,key:'extra2',total:18};
 assert.equal(find([other,row],'abc9731',{order:'fewest'})[0],row);
 assert.equal(find([other,row],'abc9731',{order:'most'})[0],row);
 assert.ok(data.archives.find(x=>x.year===2026).partial);
});
