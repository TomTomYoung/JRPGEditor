import test from 'node:test';
import assert from 'node:assert/strict';
import { valley } from '../src/studio-demo.mjs';
import { postmark } from '../src/studio-post.mjs';
import { studioTileImage,newMap,writeProject,readProject } from '../src/studio-world.mjs';
import { applyWorkspaceMap } from '../src/studio-workspace.mjs';

test('Map and layer edits are independent and leave source, history and other maps intact',()=>{
  const p=valley(),m=p.maps[0],saved=writeProject(p);
  const draft=structuredClone(m);
  draft.metadata.name='北の谷';
  draft.cells[0].tile_id=421;
  const first='data:image/png;base64,iVBORw0KGgo=',second='data:image/png;base64,AAAA';
  draft.studioTiles={cells:{0:421},images:{421:first,422:second},
    animations:{421:{id:'river',frames:[421,422],durations_ms:[150,250],loop:true}}};
  draft.visual.cell_resolution=16;
  const a=applyWorkspaceMap(p,m,'map',draft);
  assert.equal(studioTileImage(a.map,0,149),first);
  assert.equal(studioTileImage(a.map,0,150),second);
  assert.equal(studioTileImage(a.map,0,400),first);
  assert.equal(a.map.metadata.name,'北の谷');
  assert.deepEqual(a.map.visual,m.visual);
  draft.metadata.name='古い名前';
  draft.cells[0].tile_id=0;
  const b=applyWorkspaceMap(a.project,a.map,'image',draft);
  assert.equal(b.map.visual.cell_resolution,16);
  assert.equal(b.map.metadata.name,'北の谷');
  assert.equal(b.map.cells[0].tile_id,421);
  assert.deepEqual(b.project.maps.slice(1),p.maps.slice(1));
  assert.deepEqual(b.project.notes,p.notes);
  assert.deepEqual(readProject(JSON.parse(writeProject(b.project))).maps[0].studioTiles,draft.studioTiles);
  assert.equal(writeProject(p),saved);
});
test('Import is atomic, checks dimensions, IDs and tile data, and supports adding an independent map',()=>{
  const p=valley(),m=p.maps[0],saved=writeProject(p);
  const draft=newMap('east','東の町','town',10,8);
  assert.throws(()=>applyWorkspaceMap(p,m,'image',draft),/大きさ/);
  assert.throws(()=>applyWorkspaceMap(p,m,'map',structuredClone(m),true),/地図ID/);
  assert.throws(()=>applyWorkspaceMap(p,m,'map',{...m,studioTiles:{0:{png:'file:image.png'}}}),/部品/);
  assert.throws(()=>applyWorkspaceMap(p,m,'map',{...m,metadata:{...m.metadata,map_id:'another'}}),/地図ID/);
  const result=applyWorkspaceMap(p,m,'preview',draft,true);
  assert.equal(result.project.maps.length,4);
  assert.equal(result.map.metadata.map_id,'east');
  assert.equal(result.project.entry,p.entry);
  assert.equal(writeProject(p),saved);
});

test('Visiting both editors preserves the exact data of maps without overlays',()=>{
  const p=postmark(),original=writeProject(p),m=p.maps[0];
  const draft=structuredClone(m);
  draft.studioTiles={cells:{},images:{},animations:{}};
  const a=applyWorkspaceMap(p,m,'map',draft);
  for(const cell of draft.visual.cells){
    cell.current_layer_id=null;
    cell.baked={encoding:'png-data-url',data:'data:image/png;base64,iVBORw0KGgo='};
  }
  const b=applyWorkspaceMap(a.project,a.map,'image',draft);
  assert.deepEqual(b.project,JSON.parse(original));
});
