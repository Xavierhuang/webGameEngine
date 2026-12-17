import * as T from 'three';
import { occlusion } from './occlusion.mjs';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const V = (...p) => new T.Vector3(...p);
const byte = v => Math.round(Math.min(1,v)*255);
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
    // UV seams and per-triangle cylinder cap centers can be shared once
    // UVs are removed. Keep hard normal and painted color boundaries.
    geometry = mergeVertices(geometry, 1e-6);
    const q = rotation.isQuaternion ? rotation :
      new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    geometry.applyQuaternion(q).translate(x, y, z);
    joint.pieces.push({ geometry, color: new T.Color(c) });
  }
  // Ellipsoids take radii. Boxes and tubes take full lengths.
  function ball(c,x,y,z,w,h=w,d=w,r=[],n=w<.042?7:w<.096?9:w<.18?12:w<.32?16:22) {
    put(new T.SphereGeometry(1,n,Math.max(4, n*0.625|0)).scale(w,h,d), c,x,y,z,r);
  }
  function box(c,x,y,z,w,h,d,bevel=0.05,r=[]) {
    const g = bevel ? new RoundedBoxGeometry(w,h,d,bevel>.065?2:1,Math.min(bevel,w*.49,h*.49,d*.49)) : new T.BoxGeometry(w,h,d);
    put(g,c,x,y,z,r);
  }
  function cyl(c,x,y,z,top,bottom,h,r=[],n=Math.max(top,bottom)<.08?12:Math.max(top,bottom)<.18?18:24) {
    put(new T.CylinderGeometry(top,bottom,h,n),c,x,y,z,r);
  }
  function ring(c,x,y,z,r,t,rot=[],n=r<.14?18:r<.24?24:32) {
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
    const start=joint.pieces.length;
    // A dark limbal ring, blue lower iris and two catches stay legible
    // when the player is only a few dozen pixels tall.
    ball('#241633',x,y,z,r*1.09,r*1.28,r*.69,[],16);
    ball('#5263ad',x,y-r*.24,z+r*.34,r*.88,r*.94,r*.44);
    ball('#19142d',x,y+r*.11,z+r*.47,r*.86,r*1.01,r*.44);
    ball('#ffffff',x-r*.34,y+r*.47,z+r*.81,r*.35,r*.36,r*.16);
    ball('#c4faff',x+r*.36,y-r*.52,z+r*.768,r*.19,r*.18,r*.113);
    for (const piece of joint.pieces.slice(start)) piece.blinkY=y;
  }
  function smile(x,y,z,w) {
    line(ink,w*.165,[x-w,y,z],[x,y-w*.43,z+.008],[x+w,y,z]);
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
    const polished = ['car','rocket','robot','train','airplane','astronaut','diver','knight',
      'gem','ruby','orb','coin','ring','star','sparkle-ball','capsule','capsule-bumper'].includes(id);
    const materials=(metal ? ['Dragon Red Metal','Dark Horn','Dark Wing'] : ['Satin']).map((name,i)=>
      doc.createMaterial(name).setMetallicFactor(metal ? [.22,.18,.09][i] : polished ? .085 : .01)
        .setRoughnessFactor(metal ? [.34,.42,.51][i] : polished ? .31 : .49));
    const aabb=new T.Box3();
    for(const {pieces} of groups.values()) for(const {geometry} of pieces)
      { geometry.computeBoundingBox(); aabb.union(geometry.boundingBox); }
    const target=new T.Box3(V(...bounds.min),V(...bounds.max));
    const scale=target.getSize(V()).divide(aabb.getSize(V()));
    const project = v=>v.sub(aabb.min).multiply(scale).add(target.min);
    const attr = (type,data,norm=false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);
    // Bake in fitted space so even non-uniformly scaled models get round
    // highlights and soft contact shadows between the separate parts.
    const points=[], normals=[], triangles=[];
    for (const {pieces} of groups.values()) for (const {geometry:g} of pieces) {
      const offset=points.length/3;
      for (let i=0;i<g.attributes.position.count;i++) {
        points.push(...project(V().fromBufferAttribute(g.attributes.position,i)).toArray());
        normals.push(...V().fromBufferAttribute(g.attributes.normal,i).divide(scale).normalize().toArray());
      }
      for (const i of g.index.array) triangles.push(i+offset);
    }
    const ao=occlusion(points,normals,triangles);
    let vertex=0;
    const joints=new Map();
    for(const [name,{pivot,pieces}] of groups) {
      if(!pieces.length) continue;
      const pos=[], norm=[], rgb=[], index=[];
      const blink=pieces.some(piece=>piece.blinkY!==undefined) ? [] : null;
      // The standalone dragon has a pre-existing raw accessor bounds contract.
      const center=metal ? V() : project(pivot.clone());
      for(const {geometry:g,color,blinkY} of pieces) {
        const offset=pos.length/3;
        for(let i=0;i<g.attributes.position.count;i++) {
          const p=V().fromArray(points,vertex*3);
          // Collapse only the eye pieces around their own center line.
          // Relative deltas preserve the character's bounds and joint origins.
          if (blink) blink.push(0,blinkY===undefined ? 0 : (blinkY-g.attributes.position.getY(i))*scale.y*.92,0);
          const n=V().fromArray(normals,vertex*3);
          const height=(p.y-target.min.y)/(target.max.y-target.min.y);
          // Warm light on top, violet bounce underneath.
          const cavity=Math.min(1,ao[vertex++]*1.42);
          const shade=(.84+.16*height+.18*n.y)*(1-.65*cavity);
          const bounce=Math.max(0,-n.y)*.042;
          pos.push(...p.sub(center).toArray());
          norm.push(...n.toArray());
          const paint=g.attributes.color;
          const tint=paint ? new T.Color().fromBufferAttribute(paint,i) : color;
          rgb.push(byte(tint.r*shade+bounce*.25),byte(tint.g*shade*(1-.15*cavity)+bounce*.24),
            byte(tint.b*(shade+.1*cavity)+bounce),255);
        }
        for(const i of g.index.array) index.push(i+offset);
      }
      const material=materials[metal ? name.startsWith('Horn')?1:name.startsWith('Wing')?2:0 : 0];
      if(pos.length/3>65535 || !pos.every(Number.isFinite) || !norm.every(Number.isFinite)) throw Error(id+' invalid geometry');
      // Snap to a fine binary grid before lossless compression. Keep the
      // dragon's raw accessor bounds and every joint's transform unchanged.
      if (!metal) for (let i=0;i<pos.length;i++) pos[i]=Math.round(pos[i]*32768)/32768;
      const mesh=doc.createMesh(name).addPrimitive(doc.createPrimitive()
        .setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
        .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm)))
        .setAttribute('COLOR_0',attr('VEC4',new Uint8Array(rgb),true))
        .setIndices(attr('SCALAR',new Uint16Array(index))).setMaterial(material));
      if (blink) {
        mesh.listPrimitives()[0].addTarget(doc.createPrimitiveTarget('LingplayBlink')
          .setAttribute('POSITION',attr('VEC3',new Float32Array(blink))));
        mesh.setWeights([0]);
      }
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
