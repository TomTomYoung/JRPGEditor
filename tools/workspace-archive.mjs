// Pack the same editors and catalogue used by the web shell. Only the fixed
// directories and the project's own catalogue are read; user maps never add code.
import {readFile,readdir} from 'node:fs/promises';
import {posix} from 'node:path';
const root=new URL('../',import.meta.url);
const read=async(path,mode='utf8')=>{
  const url=new URL(path,root);
  if(!url.href.startsWith(root.href))throw Error('Invalid archive entry '+path);
  return readFile(url,mode);
};
export async function workspaceArchive(){
  const files={},media={},pages=['map','editor','tileset','assets','unified-preview','minimum-maps','start'];
  const text=async path=>(files[path]??=await read(path));
  const json=async path=>JSON.parse(await text(path));
  for(const name of pages)await text(name+'.html');
  for(const path of await readdir(new URL('src/',root)))if(!path.startsWith('studio')&&/\.(css|mjs)$/.test(path))await text('src/'+path);
  for(const path of ['vendor/ajv-8.17.1/ajv2020.min.js','vendor/js-yaml-4.1.1/js-yaml.min.js','vendor/js-yaml-4.1.1/LICENSE',
    'assets/maps/default-overworld.json','assets/maps/minimum-regions-r001/viewer.mjs'])await text(path);
  const catalog=await json('assets/catalog.json');
  for(const row of catalog.collections){
    const manifest=await json(row.manifest);
    for(const path of [row.production,row.sample])if(path)await text(path);
    for(const tile of manifest.tiles||[]){
      for(const source of [tile.source?.project,tile.source?.job])if(source)await text(posix.join(posix.dirname(row.manifest),source));
    }
    for(const monster of manifest.monsters||[])media[monster.path]=await read(monster.path,'base64');
  }
  for(const name of ['minimum-regions-r001','terrain-state-r001']){
    const dir='assets/maps/'+name+'/';
    const {scenes}=await json(dir+'index.json');
    for(const s of scenes){
      await text(dir+s.scene);
      for(const path of new Set([s.native_export,...Object.values(s.native_exports||{})]))await text(dir+path);
    }
  }
  return JSON.stringify({files,media}).replaceAll('&','\\u0026').replaceAll('<','\\u003c');
}
