import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const V = (...p) => new T.Vector3(...p);
const Y = [0, 1, 0];
export const pi = Math.PI;
export const sides = [-1, 1];
export const side = sign => sign < 0 ? 'Left' : 'Right';
export const ink = '#19203f', white = '#fff9ea', gold = '#ffb321', honey = '#ffe575';
export const coral = '#ff515c', sky = '#46c9ff', mint = '#24dbad', violet = '#7657ed';
export const pink = '#ff839c', blue = '#3562e8', leather = '#853f36', cream = '#ffdfa3';
export const around = (n, fn) => { for (let i = 0; i < n; i++) fn(i * 2 * pi / n, i); };

// Art is authored in Y-up space. Combine painted parts into one indexed
// mesh per joint, keeping the eyes, hair, hat etc. attached during motion.
export function kit() {
  const groups = new Map();
  let joint;
  function group(name, x = 0, y = 0, z = 0) {
    if (!groups.has(name)) groups.set(name, { pivot: V(x,y,z), pieces: [] });
    joint = groups.get(name);
  }
  group('Base');
  function put(geometry, c, x, y, z, rotation = []) {
    geometry.deleteAttribute('uv');
    if (!geometry.index) geometry = mergeVertices(geometry);
    const q = rotation.isQuaternion ? rotation :
      new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    geometry.applyQuaternion(q).translate(x, y, z);
    joint.pieces.push({ geometry, color: new T.Color(c) });
  }
  // Ellipsoids take radii. Boxes and tubes take full lengths.
  function ball(c,x,y,z,w,h=w,d=w,r=[],n=w<.09?10:w<.19?12:16) {
    put(new T.SphereGeometry(1,n,Math.max(6, n*0.625|0)).scale(w,h,d), c,x,y,z,r);
  }
  function box(c,x,y,z,w,h,d,bevel=0.05,r=[]) {
    const g = bevel ? new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w*.49,h*.49,d*.49)) : new T.BoxGeometry(w,h,d);
    put(g,c,x,y,z,r);
  }
  function cyl(c,x,y,z,top,bottom,h,r=[],n=20) {
    put(new T.CylinderGeometry(top,bottom,h,n),c,x,y,z,r);
  }
  function ring(c,x,y,z,r,t,rot=[],n=24) {
    put(new T.TorusGeometry(r,t,8,n),c,x,y,z,rot);
  }
  function rod(c,a,b,r,end=r,n=12) {
    const v=V(...b).sub(V(...a)), mid=V(...a).lerp(V(...b),.5);
    cyl(c,...mid.toArray(),end,r,v.length(),new T.Quaternion().setFromUnitVectors(V(...Y),v.normalize()),n);
  }
  function line(c,r,...pts) {
    const spline=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
    put(new T.TubeGeometry(spline,pts.length*3,r,8,false),c,0,0,0);
    for (const p of [pts[0],pts.at(-1)]) ball(c,...p,r,r,r,[],8);
  }
  function flat(c,x,y,z,points,d=.04,b=.012,rot=[]) {
    const shape=new T.Shape(points.map(p=>new T.Vector2(...p)));
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelSegments:2,bevelThickness:b,bevelSize:b});
    put(g.translate(0,0,-d/2),c,x,y,z,rot);
  }
  function star(c,x,y,z,r,d=r*.22,rot=[]) {
    const path=[];
    around(10,(a,i)=>path.push([Math.sin(a)*r*(i%2?.51:1), Math.cos(a)*r*(i%2?.51:1)]));
    flat(c,x,y,z,path,d,r*.072,rot);
  }
  function eye(x,y,z,r) {
    ball(ink,x,y,z,r,r*1.21,r*.67,[],14);
    ball('#ffffff',x-r*.3,y+r*.42,z+r*.55,r*.32,r*.32,r*.2,[],10);
    ball('#86bafe',x+r*.27,y-r*.56,z+r*.5,r*.14,r*.14,r*.14,[],8);
  }
  function smile(x,y,z,w) {
    line(ink,w*.16,[x-w,y,z],[x,y-w*.43,z+.008],[x+w,y,z]);
  }
  function face(x,y,z,span,r,blush=true) {
    for (const s of sides) {
      eye(x+s*span,y,z,r);
      if (blush) ball(pink,x+s*span*1.4,y-r*1.44,z-r*.32,r*.87,r*.41,r*.35,[],10);
    }
    smile(x,y-r*.82,z+r*.46,r*.87);
  }

  async function encode(id, bounds, metal=false) {
    const doc=new Document();
    const scene=doc.createScene(id);
    const buffer=doc.createBuffer();
    const materials=(metal ? ['Dragon Red Metal','Dark Horn','Dark Wing'] : ['Satin']).map((name,i)=>
      doc.createMaterial(name).setMetallicFactor(metal ? [.22,.18,.09][i] : .025)
        .setRoughnessFactor(metal ? [.34,.42,.51][i] : .55));
    const aabb=new T.Box3();
    for(const {pieces} of groups.values()) for(const {geometry} of pieces)
      { geometry.computeBoundingBox(); aabb.union(geometry.boundingBox); }
    const target=new T.Box3(V(...bounds.min),V(...bounds.max));
    const scale=target.getSize(V()).divide(aabb.getSize(V()));
    const project = v=>v.sub(aabb.min).multiply(scale).add(target.min);
    const attr = (type,data,norm=false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);
    const joints=new Map();
    for(const [name,{pivot,pieces}] of groups) {
      if(!pieces.length) continue;
      const pos=[], norm=[], rgb=[], index=[];
      // The standalone dragon has a pre-existing raw accessor bounds contract.
      const center=metal ? V() : project(pivot.clone());
      for(const {geometry:g,color} of pieces) {
        const offset=pos.length/3;
        for(let i=0;i<g.attributes.position.count;i++) {
          const p=project(V().fromBufferAttribute(g.attributes.position,i));
          const n=V().fromBufferAttribute(g.attributes.normal,i).divide(scale).normalize();
          const height=(p.y-target.min.y)/(target.max.y-target.min.y);
          const shade=.87+.09*height+.095*n.y;
          pos.push(...p.sub(center).toArray());
          norm.push(...n.toArray());
          for(const v of color.toArray()) rgb.push(Math.round(Math.min(1, v*shade)*255));
          rgb.push(255);
        }
        for(const i of g.index.array) index.push(i+offset);
      }
      const material=materials[metal ? name.startsWith('Horn')?1:name.startsWith('Wing')?2:0 : 0];
      if(pos.length/3>65535 || !pos.every(Number.isFinite) || !norm.every(Number.isFinite)) throw Error(id+' invalid geometry');
      const mesh=doc.createMesh(name).addPrimitive(doc.createPrimitive()
        .setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
        .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm)))
        .setAttribute('COLOR_0',attr('VEC4',new Uint8Array(rgb),true))
        .setIndices(attr('SCALAR',new Uint16Array(index))).setMaterial(material));
      if (!metal) {
        scene.addChild(doc.createNode(name).setExtras({lingplayJoint:true}).setTranslation(center.toArray()).setMesh(mesh));
        continue;
      }
      // Preserve the raw coordinates of the metal dragon while rotating each
      // surface about its actual joint. The face and horns follow the head.
      const host=name.startsWith('Horn') || name==='Snout' ? 'Head' : name;
      if(!joints.has(host)){
        const origin=project(groups.get(host).pivot.clone());
        const joint=doc.createNode(host).setExtras({lingplayJoint:true}).setTranslation(origin.toArray());
        scene.addChild(joint);
        joints.set(host,joint);
      }
      const parent=joints.get(host);
      parent.addChild(doc.createNode(host===name?'Surface'+joints.size:name)
        .setTranslation(parent.getTranslation().map(v=>-v)).setMesh(mesh));
    }
    if (!metal) doc.createExtension(EXTMeshoptCompression).setRequired(true)
      .setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.FILTER});
    return io.writeBinary(doc);
  }
  return { group, put, ball, box, cyl, ring, rod, line, flat, star, eye, smile, face, encode };
}
