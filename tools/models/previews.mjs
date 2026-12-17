/** Render small transparent covers directly from the shipped GLBs in a single
 * WebGL context. No app, network access, project files or user content needed.
 */
import { chromium } from 'playwright';
import { previewMaterials } from './preview-materials.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, readdir, writeFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../../',import.meta.url));
const assets = path.join(root,'public/models');
const files = ['red-metal-dragon.glb','minion/minion.glb'];
for (const dir of ['starters','props']) {
  for (const file of (await readdir(path.join(assets,dir))).sort()) if(file.endsWith('.glb')) files.push(dir+'/'+file);
}
const url = 'http://models.localhost';
const browser=await chromium.launch({ headless:true, ...(process.env.CHROME_CHANNEL ? { channel:process.env.CHROME_CHANNEL } : {}),
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page=await browser.newPage({viewport:{width:1560,height:1000}});
  await page.route('**/*',async route=>{
    const req=new URL(route.request().url());
    if(req.origin!==url)return route.abort();
    const key=req.pathname.slice(1);
    if(!key) return route.fulfill({contentType:'text/html',body:'<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><main></main>'});
    if(key==='repair.js')return route.fulfill({contentType:'text/javascript',body:previewMaterials});
    if(key.startsWith('three/'))return route.fulfill({path:path.join(root,'node_modules',key)});
    if(key.startsWith('models/'))return route.fulfill({path:path.join(root,'public',key)});
    return route.abort();
  });
  await page.goto(url);
  const output=await page.evaluate(async(files)=>{
    const T=await import('three');
    const { GLTFLoader }=await import('/three/examples/jsm/loaders/GLTFLoader.js');
    const { MeshoptDecoder }=await import('/three/examples/jsm/libs/meshopt_decoder.module.js');
    const { finishModel }=await import('/repair.js');
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    // Supersample small features such as whiskers, crown stones and rims.
    renderer.setSize(512,512);
    const cover=document.createElement('canvas');
    cover.width=cover.height=256;
    const ctx=cover.getContext('2d');
    ctx.imageSmoothingQuality='high';
    document.body.appendChild(renderer.domElement);
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,50);
    camera.position.set(0,0,6);
    const rig=new T.Group();
    scene.add(rig,new T.HemisphereLight(0xfffaff,0xd7dbff,1.63));
    for(const [x,y,z,c,intensity] of [[-3,6,4,0xfff7ec,2.18],[4,2,3,0xe5f4ff,.97],[1,4,-4,0xfaf9ff,2.63]]) {
      const sun=new T.DirectionalLight(c,intensity);
      sun.position.set(x,y,z);scene.add(sun);
    }
    const output=[];
    for(const file of files) {
      const url='/models/'+file;
      const { scene:model }=await loader.loadAsync(url);
      const id=file.split('/').pop().split('.')[0];
      await finishModel(model,url);
      const yaw=id==='butterfly'?-1.46:['car','train','airplane','boat','house','castle','chest','block'].includes(id)?-.57:
        ['fox','dinosaur','bear','cat','puppy','dog','unicorn','rabbit','panda','tiger','dragon','red-metal-dragon','turtle','fish','shark','snail','bee'].includes(id)?-.36:.218;
      const pitch=['airplane','turtle','spider','snake','car','train','boat','rock'].includes(id)?.421:.182;
      rig.rotation.set(pitch,yaw,0);
      rig.position.set(0,0,0);rig.scale.setScalar(1);rig.add(model);
      const bounds=new T.Box3().setFromObject(rig,true);
      const size=bounds.getSize(new T.Vector3());
      const fit=1.78/Math.max(size.y,size.x);
      rig.scale.setScalar(fit);
      rig.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-fit);
      if (renderer.getContext().isContextLost()) throw Error('lost before draw '+file);
      renderer.render(scene,camera);
      ctx.clearRect(0,0,256,256);
      ctx.drawImage(renderer.domElement,0,0,256,256);
      const data=cover.toDataURL('image/webp',.94);
      if(data.length<750)throw Error('Empty thumbnail '+file+' '+JSON.stringify({bounds,fit,info:renderer.info.render,err:renderer.getContext().getError()}));
      output.push({file,data});
      rig.remove(model);
      model.traverse(obj=>{ if(obj.isMesh){obj.geometry.dispose();obj.material.dispose();} });
    }
    renderer.dispose();
    return output;
  },files);
  for(const {file,data} of output){
    const dest=path.join(assets,'previews',file.replace('.glb','.webp'));
    if (!data.startsWith('data:image/webp;')) throw new Error('WebP encoding unavailable');
    await mkdir(path.dirname(dest),{recursive:true});
    await writeFile(dest,Buffer.from(data.split(',')[1],'base64'));
  }
  console.log('Rendered '+output.length+' model previews.');
} finally { await browser.close(); }
