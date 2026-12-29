import test from 'node:test';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import {testDatabase} from './helpers/d1.mjs';
import {cropHashes,hamming,maintainX} from '../src/x-maintenance.mjs';

// One scene sampled at absolute coordinates, so a window of it is a true crop.
const scene=(width,height,left=0,top=0)=>{const data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=128+60*Math.sin((x+left)/37)+60*Math.cos((y+top)/53+(x+left)/91),i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}
 return {width,height,data};};
const whole=picture=>cropHashes({...picture});

test('a 2:3 photo is hashed as its centred 3:4 and 4:5 crops',()=>{
 const full=whole(scene(400,600));
 // 400x533 and 400x500 windows of the same scene already have the target ratio, so their crop is the whole window.
 const threeFour=cropHashes(scene(400,533,0,33)),fourFive=cropHashes(scene(400,500,0,50));
 assert.ok(hamming(threeFour.crop_3_4,full.crop_3_4)<=2);assert.ok(hamming(fourFive.crop_4_5,full.crop_4_5)<=2);
 assert.match(full.crop_3_4,/^[0-9a-f]{16}$/);assert.match(full.crop_4_5,/^[0-9a-f]{16}$/);
 // Cropping the 3:4 window again to 4:5 is the same centred region as cropping the full photo to 4:5.
 assert.ok(hamming(threeFour.crop_4_5,full.crop_4_5)<=2);
});
test('a wide photo is cropped at its sides',()=>{
 const wide=cropHashes(scene(600,400)),centre=cropHashes(scene(320,400,140,0));
 assert.ok(hamming(wide.crop_4_5,centre.crop_4_5)<=2);assert.ok(hamming(wide.crop_3_4,centre.crop_3_4)<=2);
});
test('a trim too small to change the ratio noticeably is still cropped exactly',()=>{
 assert.equal(cropHashes(scene(520,680)).crop_3_4,cropHashes(scene(510,680,5,0)).crop_3_4);
});
test('maintenance stores crop hashes with a new X photo without another request',async()=>{
 const d=testDatabase();d.enable();const url='https://pbs.twimg.com/media/x.jpg',original=globalThis.fetch,calls=[];
 d.sqlite.prepare('INSERT INTO posts VALUES (?,?)').run('x:1',JSON.stringify({id:'x:1',platformPostId:'1',authorHandle:'first',canonicalUrl:'https://x.com/first/status/1',publishedAt:'2026-09-10T00:00:00.000Z',media:[{kind:'image',previewUrl:url}]}));
 const s=scene(400,600),body=jpeg.encode({...s,data:Buffer.from(s.data)},90).data;
 globalThis.fetch=async address=>{const u=new URL(address);calls.push(u);return u.hostname==='pbs.twimg.com'?new Response(body):new Response(null,{status:500});};
 try{
  await maintainX({DB:d.DB,COLLECTION_ENABLED:'true'});
  const row=d.sqlite.prepare('SELECT * FROM x_fingerprints WHERE url=?').get(url),expected=cropHashes(jpeg.decode(body,{useTArray:true}));
  assert.equal(row.crop_3_4,expected.crop_3_4);assert.equal(row.crop_4_5,expected.crop_4_5);
  assert.equal(calls.filter(u=>u.hostname==='pbs.twimg.com').length,2); // original for the file hash, small for the dHash
 }finally{globalThis.fetch=original;d.sqlite.close();}
});
