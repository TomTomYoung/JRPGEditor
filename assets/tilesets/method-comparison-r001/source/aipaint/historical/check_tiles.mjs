import fs from 'node:fs';
import path from 'node:path';
import {executeJob} from './AIPaint/src/agent.js';
const OUT=path.resolve('output/dq1-comparison/aipaint');
const meta=JSON.parse(fs.readFileSync(path.join(OUT,'tileset.json')));
const rasters={};
for(const t of meta.tiles)rasters[t.id]=executeJob(JSON.parse(fs.readFileSync(path.join(OUT,'jobs',t.id+'.job.json')))).core.composite();
const atlas=executeJob(JSON.parse(fs.readFileSync(path.join(OUT,'jobs','atlas.job.json')))).core.composite();
function eq(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
function edge(id,side){const r=rasters[id],p=[];for(let i=0;i<32;i++){const x=side==='west'?0:side==='east'?31:i,y=side==='north'?0:side==='south'?31:i;p.push(...r.data.slice((y*32+x)*4,(y*32+x)*4+4));}return p;}
const checks=[];
function test(name,ok){if(!ok)throw Error(name);checks.push({name,passed:ok});}
for(const t of meta.tiles){const r=rasters[t.id];test(t.id+' entirely opaque',r.data.filter((_,i)=>i%4===3).every(a=>a===255));test(t.id+' equals atlas region',Array.from(r.data).every((v,i)=>{const p=Math.floor(i/4),c=i%4;return v===atlas.data[(((Math.floor(p/32)+t.y)*128+(p%32+t.x))*4)+c];}));}
for(const t of ['grass_a','grass_b','dirt','water'])for(const [a,b]of [['north','south'],['east','west']])test(t+' '+a+'/'+b+' repeat seam',eq(edge(t,a),edge(t,b)));
for(const t of ['path_vertical','path_corner_ne','path_cross'])test(t+' north = vertical south',eq(edge(t,'north'),edge('path_vertical','south')));
for(const t of ['path_horizontal','path_corner_ne','path_cross'])test(t+' east = horizontal west',eq(edge(t,'east'),edge('path_horizontal','west')));
test('path_cross south = vertical north',eq(edge('path_cross','south'),edge('path_vertical','north')));
test('path_cross west = horizontal east',eq(edge('path_cross','west'),edge('path_horizontal','east')));
const palette=new Set();for(let i=0;i<atlas.data.length;i+=4)palette.add('#'+Array.from(atlas.data.slice(i,i+3),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase());
test('atlas contains exactly agreed 16 colors',palette.size===16&&[...palette].every(c=>meta.palette.includes(c)));
const result={passed:true,checkCount:checks.length,checks,palette:[...palette],note:'This validates tile dimensions, AIPaint composition, colors, opacity, and specified repeat/path edges. Shorelines and all autotile variants are outside this comparison sample.'};
fs.writeFileSync(path.join(OUT,'validation.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:true,checkCount:checks.length,paletteSize:palette.size}));
