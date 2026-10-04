#!/usr/bin/env node
/** Read-only replay of the preserved native-32 AIPaint jobs.
 * Usage: node scripts/verify_aipaint_jobs.mjs --aipaint-root /path/to/AIPaint
 * Requires Node.js 22+ and the upstream AIPaint checkout pinned in provenance.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL, fileURLToPath} from 'node:url';
const batch=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const at=args.indexOf('--aipaint-root');
const aipaint=at>=0?args[at+1]:process.env.AIPAINT_ROOT;
if(!aipaint)throw new Error('Pass --aipaint-root /path/to/AIPaint at commit 489da171e1eff45092831c32ad9e4740cb84d029');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
const upstream=read(path.join(batch,'source/aipaint/upstream-files.json'));
for(const f of upstream.files){const p=path.join(aipaint,f.path);check(sha(fs.readFileSync(p))===f.sha256,`Unexpected upstream file: ${f.path}`);}
const {executeJob}=await import(pathToFileURL(path.join(aipaint,'src/agent.js')).href);
const names=read(path.join(batch,'aipaint-32/manifest.json')).tiles.map(t=>t.name).concat('atlas');
const records=[];
for(const name of names){
 const native=path.join(batch,'aipaint-32/originals',name);
 const jobpath=path.join(batch,'aipaint-32/jobs',name+'.job.json');
 const job=read(jobpath), project=read(path.join(native,'project.paint.json')), manifest=read(path.join(native,'manifest.json'));
 const {core,checks}=executeJob(job);
 const replayProject=core.exportProject(), rgba=core.composite().data;
 check(JSON.stringify(replayProject)===JSON.stringify(project),`Project differs from job: ${name}`);
 check(sha(rgba)===manifest.rgbaSHA256,`Rendered RGBA differs: ${name}`);
 check(sha(fs.readFileSync(jobpath))===manifest.jobSHA256,`Job hash differs: ${name}`);
 for(const [relative,entry] of Object.entries(manifest.files))check(sha(fs.readFileSync(path.join(native,relative)))===entry.sha256,`Original export hash differs: ${name}/${relative}`);
 const master=path.join(batch,'aipaint-16/master32');
 for(const [actual,original] of [[path.join(master,'projects',name+'.paint.json'),path.join(native,'project.paint.json')],[path.join(master,'source',name+'.png'),path.join(native,'image.png')],[path.join(master,'jobs',name+'.job.json'),jobpath]])check(fs.readFileSync(actual).equals(fs.readFileSync(original)),`16px master copy differs: ${name}`);
 records.push({name,width:checks.width,height:checks.height,project_identical:true,rgba_sha256:sha(rgba),png_exports_hashes_match:true,derived_collection_master_is_native_32:true});
}
console.log(JSON.stringify({format:'dq1editor-native-job-replay-check',version:1,passed:true,upstream_commit:upstream.commit,native_jobs_replayed:records.length,read_only:true,records},null,2));
