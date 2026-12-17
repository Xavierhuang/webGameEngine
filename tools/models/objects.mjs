import * as T from 'three';
import { sides, side, around, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, leather, cream } from './toy-kit.mjs';

export const pickups=['coin','orb','gem','ring','star','ruby','capsule','treat','sparkle-ball','finish-flag'];
export const obstacles=['block','pillar','boulder','pyramid','cone-spike','ring-spike','capsule-bumper','road-cone','cloud'];

export function buildObject(id,k) {
  const { group, put, ball, box, cyl, rod, ring, flat, line, star, face, eye, smile }=k;
  const glass='#17619a',steel='#64749e',leaf='#23ae73',cherry='#eb354f';
  const vertical=[pi/2,0,0];
  function pane(x,y,z,r,edge=gold) {
    cyl(edge,x,y,z,r,r,.073,vertical);
    ball(glass,x,y,z+.039,r*.8,r*.8,r*.18);
    ball('#a6f5ff',x-r*.176,y+r*.32,z+.037+r*.141,r*.34,r*.131,.013,[0,0,.43]);
  }
  function wheel(x,y,z,r) {
    const s=Math.sign(z);
    cyl(ink,x,y,z,r,r,.18,vertical);
    cyl(steel,x,y,z+s*.096,r*.712,r*.712,.033,vertical);
    cyl(white,x,y,z+s*.122,r*.59,r*.59,.047,vertical);
    cyl(gold,x,y,z+s*.156,r*.326,r*.326,.031,vertical,8);
    for(let i=0;i<3;i++)box(steel,x,y,z+s*.148,r,.027,.02,.009,[0,0,i*pi/3]);
  }
  if(id==='car') {
    box(cherry,0,.338,0,1.81,.317,.791,.117);
    box(coral,0,.456,0,1.752,.276,.807,.135);
    box(white,-.089,.652,0,1.042,.494,.733,.183);
    box(glass,-.089,.68,0,1.027,.403,.756,.149);
    box(cherry,-.09,.868,0,.869,.145,.735,.071);
    for(const s of sides) {
      box(coral,-.177,.712,s*.375,.061,.291,.026,.012);
      box(sky,.145,.746,s*.372,.152,.047,.018,.009,[0,0,.33]);
      box(white,.602,.583,s*.128,.412,.026,.104,.01);
      box(ink,.925,.278,0,.053,.114,.751,.026);
      ball(honey,.852,.453,s*.247,.091,.095,.123);
      box(cherry,.029,.416,s*.408,.596,.226,.049,.024);
      cyl(white,.016,.416,s*.442,.116,.116,.027,vertical);
      star(gold,.016,.414,s*.464,.087);
      box(ink,-.767,.608,s*.272,.069,.194,.041);
    }
    box(cherry,-.785,.714,0,.264,.073,.968,.027);
    for(const x of [-.595,.581])for(const z of sides) {
      group('Tire'+x+side(z),x,.246,z*.41);
      wheel(x,.246,z*.41,.246);
    }
  } else if(id==='train'){
    box(ink,0,.326,0,1.82,.212,.733,.067);
    box(coral,0,.449,0,1.887,.091,.75,.04);
    cyl(blue,.327,.734,0,.292,.292,1.004,[0,0,pi/2]);
    for(const x of [-.052,.271,.758])cyl(gold,x,.734,0,.302,.302,.049,[0,0,pi/2]);
    box(coral,-.483,.829,0,.69,.858,.652,.064);
    for(const s of sides){
      pane(-.484,.924,s*.327,.208);
      for(let j=-1;j<=1;j++) {
        group('Tire'+j+side(s),.593*j,.227,.344*s);
        wheel(.593*j,.227,.344*s,.226);
      }
      group('Base');
    }
    box(blue,-.487,1.28,0,.913,.116,.856,.051);
    cyl(ink,.535,1.125,0,.176,.104,.327);
    cyl(cherry,.535,1.293,0,.184,.184,.084);
    ball(honey,.845,.731,0,.073,.138,.138);
    cyl(gold,.047,1.042,0,.104,.126,.077);
  } else if(id==='rocket'){
    ball(white,0,.827,0,.358,.635,.354);
    cyl(cherry,0,1.548,0,.037,.299,.393);
    ball(cherry,0,1.726,0,.058,.069,.058);
    cyl(gold,0,1.365,0,.291,.305,.054);
    cyl(steel,0,.25,0,.194,.276,.287);
    cyl(ink,0,.094,0,.282,.291,.068);
    ball('#ffad29',0,.006,0,.163,.244,.156);
    ball(honey,0,-.01,.071,.094,.158,.098);
    for(const s of sides) {
      pane(0,1,s*.337,.173);
      flat(coral,0,0,0,[[s*.171,.172],[s*.525,.013],[s*.48,.35],[s*.242,.715]],.113,.037);
    }
    cyl(blue,0,.574,0,.339,.298,.111);
    star(gold,0,.575,.344,.068);
  } else if(id==='airplane'){
    ball(gold,0,.426,0,.876,.222,.209);
    ball(glass,.083,.612,0,.34,.176,.187);
    ball('#96f4ff',.153,.708,.124,.087,.034,.034,[0,0,-.238]);
    cyl(coral,.708,.433,0,.199,.187,.163,[0,0,pi/2]);
    box(gold,.088,.355,0,.44,.111,2.091,.054);
    box(coral,-.693,.477,0,.266,.062,.766,.031);
    flat(coral,0,0,0,[[-.824,.474],[-.85,.89],[-.728,.87],[-.444,.48]],.087,.02);
    for(const s of sides){
      box(coral,.088,.355,s*.911,.443,.118,.199,.057);
      box(white,.09,.411,s*.767,.403,.018,.066,.008);
      rod(ink,[-.14,.334,s*.164],[.006,.109,s*.263],.032);
      wheel(.022,.109,s*.27,.107);
    }
    group('Propeller',.837,.435,0);
    for(const s of sides)ball(ink,.861,.433+s*.203,s*.129,.033,.264,.057,[.559,0,0]);
    ball(coral,.911,.436,0,.112,.09,.091);
  } else if(id==='boat'){
    flat(blue,0,0,0,[[-.691,.179],[.713,.179],[.51,-.138],[-.528,-.138]],.524,.045);
    box(white,0,.215,0,1.539,.099,.646,.046);
    cyl(leather,-.117,.799,0,.022,.037,1.204);
    flat(white,0,0,0,[[-.055,.346],[-.055,1.29],[.559,.346]],.042,.023);
    flat(coral,0,0,0,[[-.554,.349],[-.174,1.17],[-.174,.349]],.042,.016);
    flat(cherry,0,0,0,[[-.117,1.39],[-.476,1.313],[-.117,1.221]],.026);
    star(gold,.139,.603,.054,.121);
    for(let i=-1;i<=1;i++) pane(.305*i,.046,.305,.089);
  } else if(id==='castle'||id==='house'){
    const castle=id==='castle';
    const roof=castle?violet:cherry;
    box(cream,0,.463,0,1.184,.873,.844,.053);
    box(leather,0,.073,0,1.276,.146,.925,.045);
    if(castle) {
      for(const s of sides)for(const f of sides){
        const x=s*.61,z=f*.354,h=f<0?1.42:1.142;
        cyl('#ffe4bd',x,h/2,z,.211,.228,h);
        cyl(gold,x,h,z,.236,.237,.12);
        cyl(roof,x,h+.31,z,.016,.284,.512);
        ball(honey,x,h+.586,z,.056);
        box(glass,x,h-.269,z+.207,.096,.219,.028,.015);
        for(let j=1;j<=2;j++)cyl('#e79965',x,.132*j,z,.233,.231,.035);
      }
      box('#fff4cf',0,1.077,-.163,.623,.663,.636,.042);
      cyl(roof,0,1.67,-.163,.009,.553,.594,[0,pi/4,0],4);
      cyl(leather,0,2.07,-.163,.016,.016,.435);
      flat(coral,0,2.174,-.163,[[0,-.1],[.354,0],[0,.1]],.021);
      for(let j=-2;j<=2;j++)box(cream,j*.197,.942,.36,.112,.159,.137,.015);
      star(gold,0,1.205,.17,.132);
    }else{
      flat('#ffedbb',0,0,0,[[-.577,.839],[.577,.839],[0,1.421]],.856,.022);
      for(const s of sides) {
        box(roof,s*.337,1.119,0,1.077,.128,1.161,.054,[0,0,-s*.724]);
        for(let j=0;j<3;j++)box('#ff6538',s*(.139+j*.195),1.384-j*.171,0,.105,.051,1.17,.024,[0,0,-s*.724]);
        pane(s*.383,.571,.43,.135,white);
      }
      box(leather,-.377,1.37,-.176,.175,.515,.187,.025);
      box(coral,-.377,1.639,-.176,.221,.108,.232,.024);
      pane(0,1.042,.437,.123);
    }
    box('#8d4836',0,.31,.434,.355,.491,.064,.03);
    ball('#8d4836',0,.535,.426,.177,.166,.036);
    ball(gold,.105,.369,.477,.032);
    box('#c77b47',0,.065,.529,.522,.12,.257,.035);
    for(const s of sides)ball(leaf,s*.529,.192,.483,.213,.164,.147);
  } else if(id==='flower'||id==='mushroom'||id==='tree'){
    const flower=id==='flower',tree=id==='tree';
    const stem=tree?'#91502c':flower?leaf:cream;
    cyl(stem,0,.438,0,flower?.063:.09,tree?.197:flower?.067:.259,.854);
    for(const s of sides){
      ball(leaf,s*.209,.266,0,.279,.088,.114,[0,0,s*.58]);
      if(tree)rod(stem,[0,.298,0],[s*.392,.765,0],.087,.04);
    }
    if(tree){
      for(const s of sides)ball(s>0?leaf:'#55cb6b',s*.259,.881,0,.366,.348,.389);
      ball('#85dc46',0,1.267,0,.475,.479,.459);
      for(let i=-1;i<=1;i++){
        const x=i*.314,y=1.231-i*i*.359;
        ball(coral,x,y,.386,.099);
        rod(leather,[x,y+.075,.386],[x+.039,y+.143,.38],.014);
      }
    }else if(flower){
      around(10,a=>ball(pink,.329*Math.sin(a),.863+.324*Math.cos(a),0,.125,.215,.096,[0,0,-a]));
      ball(gold,0,.863,.022,.273,.271,.111);
      face(0,.872,.128,.094,.039,false);
    }else{
      ball(cherry,0,.761,0,.589,.424,.589);
      ball(white,0,.598,0,.581,.143,.581);
      around(8,a=>ball(white,.54*Math.sin(a),.826,.54*Math.cos(a),.094,.113,.093));
      ball(white,0,1.14,0,.202,.063,.205);
      face(0,.29,.18,.089,.038,false);
    }
  } else if(id==='star'){
    star(gold,0,0,0,.579,.148);
    star(honey,0,.01,.092,.499,.052);
    face(0,.021,.153,.123,.059);
  } else if(id==='chest'){
    box('#773a30',0,.344,0,1.219,.698,.783,.082);
    box('#ac5130',0,.732,0,1.18,.496,.754,.22);
    for(let i=0;i<3;i++)box('#b96031',0,.154+i*.127,.389,1.083,.093,.044,.012);
    for(const s of sides)box(gold,s*.45,.496,0,.137,1.033,.857,.063);
    for(const y of [.07,.564])box(gold,0,y,0,1.29,.117,.843,.037);
    box(honey,0,.505,.452,.259,.251,.067,.032);
    ball(ink,0,.544,.486,.045,.044,.015);
    box(ink,0,.491,.491,.047,.085,.012,.006);
  } else if(id==='rock'||id==='boulder'){
    for(let i=-1;i<=1;i++){
      const r=i?.266:.441;
      put(new T.DodecahedronGeometry(r,0).scale(1,1.106,1),i?'#707b9d':'#97a4bd',i*.337,r*.651,i*.097,[.356,.434,i*.23]);
    }
    if(id==='rock')for(let i=-1;i<=1;i++) ball(leaf,i*.185,.712-Math.abs(i)*.083,0,.163,.104,.209);
    else for(const s of sides)line(ink,.018,[.222*s,.649,.087],[.121*s,.539,.354],[.167*s,.378,.398]);
  } else if(id==='coin'||id==='orb'||id==='ring'){
    if (id==='coin'){
      cyl(gold,0,0,0,.501,.501,.143,vertical,32);
      around(28,a=>box('#db7315',.497*Math.sin(a),.497*Math.cos(a),0,.042,.012,.12,0,[0,0,-a]));
      for(const s of sides){
        ring(honey,0,0,s*.069,.423,.047);
        star(honey,0,0,s*.087,.316,.05);
      }
    } else if(id==='orb'){
      ball(blue,0,0,0,.381,.381,.381,[],24);
      ring(sky,0,0,0,.427,.031,[.408,.51,.32]);
      ring(honey,0,0,0,.441,.032,[1.276,.321,.14]);
      star(white,0,-.033,.391,.14);
      ball('#92eeff',-.141,.193,.287,.091,.061,.046);
    } else {
      ring(gold,0,0,0,.422,.091);
      ring(honey,0,0,.073,.42,.028);
      around(4,a=>star(white,.418*Math.sin(a),.418*Math.cos(a),.096,.067));
    }
  } else if(id==='gem'||id==='ruby'){
    const ruby=id==='ruby',color=ruby?'#fc3256':'#9656ff';
    const n=ruby?8:6;
    const center=ruby?.115:.047;
    for (const [top,bottom,y,h] of [[.29,.498,center+.114,.228],[.498,.015,center-.288,.576]]){
      const g=new T.CylinderGeometry(top,bottom,h,n,1,false,.18).toNonIndexed();
      g.computeVertexNormals();
      put(g,color,0,y,0);
    }
    star(white,-.119,.157,.461,.079);
  } else if(id==='capsule'){
    ball('#1abe92',0,-.074,0,.398,.38,.398);
    cyl('#8fffea',0,.215,0,.189,.321,.252);
    cyl('#96532e',0,.405,0,.151,.128,.167);
    cyl(gold,0,.33,0,.235,.235,.09);
    ball(white,-.174,.083,.328,.061,.083,.034);
    for(const a of [0,pi/2])box(white,0,-.119,.392,.253,.091,.035,.014,[0,0,a]);
  } else if(id==='treat'){
    // A paw-print biscuit with a ridged, toasted edge.
    cyl('#b8572d',0,0,0,.428,.428,.18,vertical,24);
    around(14,a=>ball('#e68a37',.4*Math.sin(a),.4*Math.cos(a),0,.106,.106,.104));
    for (const s of sides) {
      cyl('#ffbb59',0,0,s*.093,.397,.397,.067,vertical,28);
      ball('#9c442a',0,-.115,s*.135,.187,.139,.034);
      for (const q of sides) {
        ball('#9c442a',q*.231,.057,s*.135,.066,.083,.032,[0,0,-q*.445]);
        ball('#9c442a',q*.09,.184,s*.135,.068,.091,.032);
      }
    }
  } else if(id==='sparkle-ball'){
    ball(coral,0,0,0,.482,.482,.482,[],28);
    for(const s of sides) {
      ring(honey,0,s*.162,0,.456,.024,vertical,32);
      star(white,0,0,s*.481,.126);
    }
    cyl('#6351f5',0,0,0,.476,.476,.286,[],32);
    ball('#ffa3a4',-.145,.275,.365,.083,.062,.035,[-.532,-.418,0]);
  } else if(id==='finish-flag'){
    cyl(ink,-.317,-.43,0,.117,.157,.09);
    cyl(gold,-.317,0,0,.034,.034,.921);
    ball(gold,-.317,.461,0,.068);
    for(let x=0;x<5;x++)for(let y=0;y<3;y++){
      const wave=Math.sin(x*1.215);
      box((x+y)%2 ? ink : white,-.222+x*.148,.317-y*.148+.037*wave,.045*wave,
        .153,.167,.067,.008,[0,0,.22*Math.cos(x*1.215)]);
    }
  } else if(id==='road-cone'){
    box(ink,0,.065,0,.889,.13,.889,.052);
    box('#ff6b23',0,.137,0,.782,.071,.782,.033);
    const bands=[.17,.343,.5,.622,.768,.95];
    const radius=h=>.387-.316*h;
    for(let i=1;i<bands.length;i++){
      const low=bands[i-1], high=bands[i];
      cyl(i%2 ? '#ff631f' : white,0,(low+high)/2,0,radius(high),radius(low),high-low);
    }
    cyl(ink,0,.956,0,.049,.049,.013);
  } else if(id==='cloud'){
    for(const s of sides){
      ball('#d1eaff',s*.323,.216,0,.241,.214,.229);
      ball(white,s*.186,.282,0,.23,.239,.245);
    }
    ball(white,0,.341,0,.325,.309,.263);
    ball('#d1eaff',0,.162,0,.434,.173,.233);
    face(0,.278,.261,.102,.047);
  } else if(id==='block'){
    box(cherry,0,0,0,1,1,1,.123);
    for(const s of sides){
      for(const a of [-.78,.78])box(honey,0,0,s*.505,.833,.125,.081,.036,[0,0,a]);
      for(const x of sides)for(const y of sides)ball(ink,x*.383,y*.383,s*.487,.046);
    }
  } else if(id==='pillar'){
    cyl(steel,0,0,0,.307,.307,1.049,[],12);
    around(12,a=>cyl('#a4b1d1',.291*Math.sin(a),0,.291*Math.cos(a),.065,.065,.893));
    for(const s of sides){
      cyl(gold,0,s*.458,0,.366,.366,.08);
      box('#b4c3e1',0,s*.584,0,.845,.194,.845,.049);
    }
  } else if(id==='pyramid'||id==='cone-spike'){
    const spike=id==='cone-spike',r=spike?.365:.641;
    const n=spike?16:4;
    const point=(c,y,t,b,h)=>cyl(c,0,y,0,t,b,h,[0,pi/4,0],n);
    point(ink,-.459,r,r,.117);
    point(spike?steel:gold,.016,.018,r*.945,.895);
    point(spike?coral:leather,-.25,r*.754,r*.883,.119);
    point(spike?white:honey,.32,r*.045,r*.34,.271);
  } else if(id==='ring-spike'){
    ring('#ff761a',0,0,0,.401,.079);
    ring(gold,0,0,.065,.395,.035);
    around(10,a=>cyl(ink,.504*Math.sin(a),.504*Math.cos(a),0,.004,.098,.266,[0,0,-a],8));
  } else if(id==='capsule-bumper'){
    cyl(ink,0,0,0,.309,.309,.837);
    for(const s of sides){
      cyl(mint,0,s*.352,0,.409,.409,.219);
      ball(mint,0,s*.443,0,.404,.209,.404);
      ring(honey,0,s*.227,0,.303,.026,vertical);
    }
    star(white,0,0,.318,.146);
  } else return false;
  return true;
}
