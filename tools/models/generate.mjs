/** Deterministic GLBs. Keep existing URLs and fit the original measured envelopes. */
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kit } from './toy-kit.mjs';
import { buildCast } from './cast.mjs';
import { buildAnimal } from './animals.mjs';
import { buildCreature } from './creatures.mjs';
import { buildObject, pickups, obstacles } from './objects.mjs';

const root = fileURLToPath(new URL('../../',import.meta.url));
const source=await readFile(path.join(root,'lib/prefabs/generatedStarterModels.ts'),'utf8');
const roster=JSON.parse(source.slice(source.indexOf('{'),source.lastIndexOf('}')+1));
const vector = ({x,y,z}) => [x,y,z];
const output=[];
const flags=process.argv.slice(2);
if(flags.some(f=>!['--dragon','--starters','--props','--check'].includes(f))) throw Error('Unknown option');
const selected=flag=>flags.includes(flag)||flags.every(f=>f==='--check');

if(selected('--starters')) for(const [id,{model_bounds:b,model_url:url}] of Object.entries(roster)) {
  const k=kit();
  if(![buildCast,buildAnimal,buildCreature,buildObject].some(build=>build(id,k)))throw Error('Missing starter: '+id);
  const bounds={min:vector(b.min),max:vector(b.max)};
  output.push([url,await k.encode(id,bounds)]);
}
if(selected('--dragon')) {
  const k=kit();
  buildAnimal('dragon',k,true);
  output.push(['/models/red-metal-dragon.glb',await k.encode('Red Metal Dragon',
    {min:[-2.982,-1.836,-1.983],max:[2.82,2.362,1.983]},true)]);
}
if(selected('--props')) for(const id of [...pickups,...obstacles]){
  const k=kit();
  if(!buildObject(id,k)) throw Error('Missing prop: '+id);
  // Tokens are shallow and centered. Obstacles sit on their origin.
  const depth=['ring','coin','star','ring-spike','treat'].includes(id)?.24:id==='finish-flag'?.34:id==='cloud'?.55:1;
  const height=id==='cloud'?.59:1;
  const y=obstacles.includes(id)?0:-.5;
  output.push(['/models/props/'+id+'.glb',await k.encode(id,{min:[-.5,y,-depth/2],max:[.5,y+height,depth/2]})]);
}
for(const [url,bytes] of output){
  const file=path.join(root,'public',url);
  if(flags.includes('--check')){
    if(!(await readFile(file)).equals(bytes)) throw Error('Out of date: '+url);
    continue;
  }
  await mkdir(path.dirname(file),{ recursive:true });
  await writeFile(file+'.'+process.pid+'.tmp',bytes);
  await rename(file+'.'+process.pid+'.tmp',file);
}
console.log(output.length+' models, '+(output.reduce((sum,[,b])=>sum+b.length,0)/1024/1024).toFixed(2)+' MiB');
