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
    const s=z<0?-1:1;
    ball(glass,x,y,z+s*.039,r*.8,r*.8,r*.18);
    ball('#a6f5ff',x-r*.176,y+r*.32,z+s*(.037+r*.141),r*.34,r*.131,.013,[0,0,.43]);
    ball(white,x+r*.28,y+r*.41,z+s*(.036+r*.147),r*.107);
  }
  function wheel(x,y,z,r) {
    const s=Math.sign(z);
    cyl('#191a37',x,y,z,r,r,.18,vertical,32);
    ring('#32355a',x,y,z+s*.074,r*.888,r*.111,[],28);
    cyl(steel,x,y,z+s*.096,r*.712,r*.712,.033,vertical);
    cyl(white,x,y,z+s*.122,r*.59,r*.59,.047,vertical);
    for(let i=0;i<3;i++)box(steel,x,y,z+s*.148,r*1.14,r*.136,.02,.008,[0,0,i*pi/3]);
    cyl(gold,x,y,z+s*.159,r*.332,r*.332,.031,vertical,8);
    cyl(honey,x,y,z+s*.179,r*.19,r*.19,.014,vertical,8);
  }
  if(id==='car') {
    box(cherry,0,.338,0,1.81,.317,.791,.117);
    box(coral,0,.456,0,1.752,.276,.807,.135);
    box(white,-.089,.636,0,.976,.374,.706,.153);
    box(glass,-.089,.68,0,1.027,.403,.756,.149);
    box('#204779',-.585,.708,0,.057,.162,.496,.028);
    box(cherry,-.09,.868,0,.869,.145,.735,.071);
    // The nose is +X. The radiator and lights should read from the side as
    // well as from behind the car at the height of the chase camera.
    box(ink,.908,.289,0,.084,.137,.741,.042);
    box('#303150',.914,.396,0,.058,.132,.323,.028);
    for(const y of [.367,.409])box(steel,.947,y,0,.017,.013,.256,.006);
    box(ink,-.892,.303,0,.082,.127,.733,.041);
    box('#8a1b48',-.89,.421,0,.081,.138,.714,.039);
    box(honey,-.939,.354,0,.022,.106,.214,.011);
    for(const s of sides) {
      box(coral,-.177,.712,s*.375,.061,.291,.026,.012);
      box(sky,.145,.746,s*.372,.152,.047,.018,.009,[0,0,.33]);
      box(white,.581,.589,s*.102,.397,.026,.106,.01);
      box(white,-.09,.936,s*.102,.764,.022,.106,.011);
      box('#87ebff',.417,.748,s*.16,.023,.037,.11,.011,[0,0,.22]);
      box(coral,.29,.626,s*.42,.126,.092,.135,.042);
      box(glass,.241,.63,s*.438,.026,.057,.085,.013);
      ball('#982345',.837,.457,s*.261,.127,.118,.141);
      ball(gold,.866,.462,s*.266,.121,.098,.119);
      ball('#fffccf',.907,.465,s*.274,.088,.081,.103);
      box(coral,-.936,.428,s*.233,.043,.082,.151,.021);
      box('#ff9874',-.962,.438,s*.23,.011,.029,.104,.005);
      cyl(steel,-.92,.187,s*.213,.054,.054,.114,[0,0,pi/2]);
      cyl(ink,-.982,.187,s*.213,.036,.036,.016,[0,0,pi/2]);
      box(cherry,.029,.416,s*.408,.596,.226,.049,.024);
      box(white,-.004,.399,s*.441,.773,.064,.017,.008,[0,0,.083]);
      box(gold,-.015,.329,s*.441,.771,.024,.019,.008,[0,0,.083]);
      cyl(ink,.016,.416,s*.457,.133,.133,.02,vertical);
      cyl(white,.016,.416,s*.476,.115,.115,.023,vertical);
      star(gold,.016,.414,s*.496,.093);
      box('#ac2543',-.781,.72,s*.465,.278,.126,.033,.016,[0,0,-.152]);
      box(ink,-.767,.608,s*.272,.069,.194,.041);
    }
    box(cherry,-.785,.714,0,.264,.073,.948,.027,[0,0,-.152]);
    box(white,-.857,.763,0,.048,.026,.886,.013,[0,0,-.152]);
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
    cyl(steel,.842,.732,0,.268,.268,.064,[0,0,pi/2]);
    ball(honey,.863,.731,0,.077,.154,.154);
    cyl(ink,.535,1.334,0,.124,.124,.009);
    for(const s of sides){
      box(gold,-.482,.605,s*.347,.514,.037,.035,.017);
      box('#d5233b',-.484,.918,s*.328,.53,.552,.027,.013);
      box(gold,.304,.567,s*.332,.884,.027,.027,.013);
      for(let j=-1;j<=1;j++)ball(honey,.251+.256*j,.567,s*.338,.033);
      box(cherry,.949,.307,s*.244,.186,.119,.113,.032);
      ball(ink,1.041,.307,s*.244,.044,.094,.093);
    }
    cyl(gold,.047,1.042,0,.104,.126,.077);
  } else if(id==='rocket'){
    ball(white,0,.827,0,.358,.635,.354);
    cyl(cherry,0,1.548,0,.037,.299,.393);
    ball(cherry,0,1.726,0,.058,.069,.058);
    cyl(gold,0,1.365,0,.291,.305,.054);
    cyl(steel,0,.25,0,.194,.276,.287);
    cyl(ink,0,.094,0,.282,.291,.068);
    cyl('#ff6b1f',0,-.108,0,.218,.005,.445);
    ball('#ffa528',0,.006,0,.201,.182,.189);
    for(const s of sides)ball(honey,0,-.029,s*.129,.119,.159,.072);
    ring(gold,0,.123,0,.273,.022,vertical);
    ring('#ff7253',0,1.41,0,.281,.022,vertical);
    for(const s of sides) {
      pane(0,1,s*.337,.173);
      for(const x of sides) ball(steel,x*.138,.801,s*.316,.022);
      box(coral,.012,.683,s*.344,.221,.026,.031,.013);
      flat(coral,0,0,0,[[s*.171,.172],[s*.525,.013],[s*.48,.35],[s*.242,.715]],.113,.037);
    }
    cyl(blue,0,.574,0,.346,.326,.124);
    cyl(white,0,.857,0,.355,.342,.467);
    ring(sky,0,1.082,0,.35,.013,vertical);
    star(gold,0,.575,.344,.068);
  } else if(id==='airplane'){
    ball(gold,0,.426,0,.876,.222,.209);
    ball(glass,.083,.612,0,.34,.176,.187);
    ball('#96f4ff',.153,.708,.124,.087,.034,.034,[0,0,-.238]);
    cyl(coral,.708,.433,0,.199,.187,.163,[0,0,pi/2]);
    box(gold,.088,.355,0,.44,.111,2.091,.054);
    box(coral,-.693,.477,0,.266,.062,.766,.031);
    cyl(white,.596,.43,0,.195,.171,.059,[0,0,pi/2]);
    cyl('#9f354b',.798,.43,0,.194,.145,.025,[0,0,pi/2]);
    flat(coral,0,0,0,[[-.824,.474],[-.85,.89],[-.728,.87],[-.444,.48]],.087,.02);
    for(const s of sides){
      box(coral,.088,.355,s*.911,.443,.118,.199,.057);
      box(white,.09,.411,s*.767,.403,.018,.066,.008);
      cyl(white,.066,.41,s*.493,.142,.142,.016);
      star(blue,.066,.427,s*.493,.106,.014,[-pi/2,0,0]);
      star(white,-.729,.643,s*.066,.087,.014);
      ball(cherry,-.357,.508,s*.156,.169,.027,.021,[0,0,.136]);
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
    ball(gold,-.117,1.413,0,.053);
    for(const s of sides) {
      for(let i=-1;i<=1;i++)pane(.305*i,.046,s*.284,.091);
      box('#17bfdf',0,-.078,s*.266,1.161,.063,.039,.019);
      rod(leather,[-.117,1.244,s*.022],[s*.688,.277,s*.049],.012);
      ring(coral,-.529,.273,s*.344,.109,.041);
      around(4,a=>box(white,-.529+Math.sin(a)*.108,.273+Math.cos(a)*.108,s*.344,.05,.085,.085,.023,[0,0,-a]));
      star(gold,.139,.603,s*.056,.124);
    }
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
        ball(glass,x,h-.165,z+.207,.048,.068,.016);
        box(sky,x-.014,h-.218,z+.224,.021,.073,.016,.008);
        cyl(honey,x,h+.066,z,.274,.276,.046);
        for(let j=0;j<2;j++)box('#d8905c',x+(j?-.061:.058),h-.487-j*.089,z+.206,.134,.052,.019,.009);
        for(let j=1;j<=2;j++)cyl('#e79965',x,.132*j,z,.233,.231,.035);
      }
      box('#fff4cf',0,1.077,-.163,.623,.663,.636,.042);
      cyl(roof,0,1.67,-.163,.009,.553,.594,[0,pi/4,0],4);
      cyl(leather,0,2.07,-.163,.016,.016,.435);
      flat(coral,0,2.174,-.163,[[0,-.1],[.354,0],[0,.1]],.021);
      for(let j=-2;j<=2;j++)box(cream,j*.197,.942,.36,.112,.159,.137,.015);
      star(gold,0,1.205,.17,.132);
      for(const s of sides) {
        flat(violet,s*.289,.721,.449,[[-.087,.17],[.087,.17],[.087,-.11],[0,-.205],[-.087,-.11]],.02,.009);
        star(gold,s*.289,.726,.471,.066);
        box(leather,s*.289,.881,.468,.214,.039,.044,.019);
      }
    }else{
      flat('#ffedbb',0,0,0,[[-.577,.839],[.577,.839],[0,1.421]],.856,.022);
      for(const s of sides) {
        box(roof,s*.337,1.119,0,1.077,.128,1.161,.054,[0,0,-s*.724]);
        for(let j=0;j<3;j++)box('#ff6538',s*(.139+j*.195),1.384-j*.171,0,.105,.051,1.17,.024,[0,0,-s*.724]);
        pane(s*.383,.571,.43,.135,white);
        box(cream,s*.381,.571,.503,.015,.205,.014,.007);
        box(cream,s*.381,.571,.503,.205,.018,.014,.007);
        box('#bf6036',s*.383,.409,.478,.281,.075,.116,.035);
        for(let j=-1;j<=1;j++)ball(j?gold:coral,s*.383+j*.076,.452,.509,.041);
      }
      box(leather,-.377,1.37,-.176,.175,.515,.187,.025);
      box(coral,-.377,1.639,-.176,.221,.108,.232,.024);
      pane(0,1.042,.437,.123);
      for (const s of sides) {
        box('#cc774c',s*.591,.501,0,.093,.429,.438,.044);
        box(white,s*.633,.509,0,.06,.34,.372,.03);
        box(glass,s*.655,.512,0,.047,.276,.307,.022);
        box(cream,s*.679,.512,0,.016,.284,.02,.008);
        box(cream,s*.679,.512,0,.016,.02,.312,.008);
      }
    }
    box('#61283a',0,.31,.43,.424,.552,.049,.024);
    ball('#61283a',0,.547,.427,.207,.191,.031);
    box('#8d4836',0,.31,.434,.355,.491,.064,.03);
    ball('#8d4836',0,.535,.426,.177,.166,.036);
    for(const s of sides) {
      box('#74312e',.058*s,.345,.466,.014,.421,.013,.006);
      box('#a86f48',s*.121,.224,.473,.093,.035,.025,.012);
    }
    pane(0,.538,.446,.078);
    ball(gold,.105,.369,.488,.032);
    box('#c77b47',0,.065,.529,.522,.12,.257,.035);
    for(const s of sides) {
      ball(leaf,s*.529,.192,.483,.213,.164,.147);
      ball('#68cd42',s*.402,.15,.569,.145,.131,.112);
      ball('#95e34c',s*.672,.157,.516,.119,.14,.108);
    }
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
      for(const s of sides){
        ball('#69c941',s*.303,1.244,-.163,.266,.299,.307);
        ball('#44a64a',s*.371,.834,.168,.191,.199,.21);
        ball('#b0ee5a',s*.169,1.601,.123,.19,.16,.186);
        ball('#62c444',s*.151,.116,.046,.144,.115,.149);
        rod(stem,[0,.209,0],[s*.211,.036,.119],.126,.05);
      }
      for(let i=-1;i<=1;i++){
        const x=i*.314,y=1.231-i*i*.359;
        ball(cherry,x,y,.414,.114);
        ball('#ffb8a4',x-.034,y+.039,.508,.029);
        ball('#137650',x+.067,y+.129,.418,.068,.031,.031,[0,0,.447]);
        rod(leather,[x,y+.075,.386],[x+.039,y+.143,.38],.014);
      }
    }else if(flower){
      around(10,(a,i)=>{
        ball(i%2?pink:'#ff5592',.329*Math.sin(a),.863+.324*Math.cos(a),0,.125,.215,.096,[0,0,-a]);
        ball('#ffb7b5',.374*Math.sin(a),.863+.374*Math.cos(a),.089,.047,.112,.02,[0,0,-a]);
      });
      around(15,a=>ball(honey,.244*Math.sin(a),.863+.244*Math.cos(a),.081,.039));
      ball(gold,0,.863,.022,.273,.271,.111);
      face(0,.872,.128,.094,.043);
    }else{
      ball(cherry,0,.761,0,.589,.424,.589);
      ball(white,0,.598,0,.581,.143,.581);
      around(8,a=>ball(white,.54*Math.sin(a),.826,.54*Math.cos(a),.094,.113,.093));
      ball(white,0,1.14,0,.202,.063,.205);
      ring('#ff9663',0,.621,0,.576,.029,vertical);
      face(0,.291,.196,.089,.041);
      for(const s of sides) {
        ball(leaf,s*.237,.06,.101,.138,.061,.124);
        ball('#60d468',s*.177,.127,.142,.061,.135,.047,[0,0,-s*.614]);
      }
    }
  } else if(id==='star'){
    star('#ed8527',0,0,0,.579,.148);
    for(const s of sides) {
      star(gold,0,.001,.084*s,.54,.052);
      star(honey,0,.01,.118*s,.473,.041);
      around(5,a=>ball(white,.427*Math.sin(a),.427*Math.cos(a),s*.134,.023));
    }
    face(0,.021,.171,.123,.064);
  } else if(id==='chest'){
    box('#773a30',0,.344,0,1.219,.698,.783,.082);
    box('#ac5130',0,.732,0,1.18,.496,.754,.22);
    for(let i=0;i<3;i++)box('#b96031',0,.154+i*.127,.389,1.083,.093,.044,.012);
    for(const s of sides)box(gold,s*.45,.496,0,.137,1.033,.857,.063);
    for(const y of [.07,.564])box(gold,0,y,0,1.29,.117,.843,.037);
    for(const s of sides) {
      for(const y of [.078,.302,.561,.796])ball(honey,s*.449,y,.43,.038,.038,.018);
      box('#ee9426',s*.632,.178,0,.095,.148,.811,.043);
      ring(gold,s*.646,.456,0,.122,.031,[0,pi/2,0]);
      for(let i=-1;i<=1;i++)box('#7e352c',s*.198,.795+i*.094,.361,.34,.023,.037,.011);
    }
    box('#a95025',0,.505,.442,.332,.323,.058,.029);
    box(honey,0,.505,.473,.259,.251,.067,.032);
    ball(ink,0,.544,.513,.051,.05,.015);
    box(ink,0,.491,.513,.047,.085,.012,.006);
  } else if(id==='rock'||id==='boulder'){
    for(let i=-1;i<=1;i++){
      const r=i?.266:.441;
      put(new T.DodecahedronGeometry(r,0).scale(1,1.106,1),i?'#707b9d':'#97a4bd',i*.337,r*.651,i*.097,[.356,.434,i*.23]);
    }
    if(id==='rock') {
      for(let i=-1;i<=1;i++) {
        ball(i?'#79cc46':leaf,i*.185,.712-Math.abs(i)*.083,0,.163,.104,.209);
        ball('#68bc62',i*.136,.617-Math.abs(i)*.046,.217,.119,.091,.091);
      }
      for(const s of sides) {
        ball('#86ce39',s*.098,.834,-.032,.067,.158,.046,[0,0,-s*.649]);
        ball(leaf,s*.256,.033,.373,.154,.091,.133);
        ball(honey,s*.31,.117,.409,.043);
      }
    } else {
      for(const s of sides) {
        line(ink,.022,[.222*s,.649,.087],[.121*s,.539,.354],[.167*s,.378,.398]);
        line('#fc6423',.012,[.224*s,.653,.094],[.125*s,.54,.372],[.169*s,.381,.418]);
        put(new T.DodecahedronGeometry(.145),steel,s*.219,.041,.343);
      }
      line('#ff9842',.013,[.166,.385,.417],[.053,.281,.45],[.117,.215,.443],[.071,.157,.435]);
    }
  } else if(id==='coin'||id==='orb'||id==='ring'){
    if (id==='coin'){
      cyl(gold,0,0,0,.501,.501,.143,vertical,32);
      around(28,a=>box('#db7315',.497*Math.sin(a),.497*Math.cos(a),0,.042,.012,.12,0,[0,0,-a]));
      for(const s of sides){
        ring(honey,0,0,s*.069,.423,.047,[],40);
        ring('#f7941d',0,0,s*.073,.361,.014,[],32);
        around(10,a=>ball(white,.434*Math.sin(a),.434*Math.cos(a),s*.113,.017));
        star('#db6c22',0,0,s*.082,.316,.049);
        star(honey,0,0,s*.106,.276,.045);
        star('#fff5af',0,0,s*.128,.171,.023);
      }
    } else if(id==='orb'){
      ball(blue,0,0,0,.381,.381,.381,[],24);
      ring(sky,0,0,0,.427,.031,[.408,.51,.32]);
      ring(honey,0,0,0,.441,.032,[1.276,.321,.14]);
      star(white,0,-.033,.391,.14);
      for(const s of sides) {
        ball(gold,s*.41,s*.153,.035,.066);
        ball(honey,s*.421,s*.17,.076,.026);
        star('#c9faff',s*.203,-.149,.301,.054,.014,[.38,s*.597,0]);
      }
      ball('#92eeff',-.141,.193,.287,.091,.061,.046);
    } else {
      ring(gold,0,0,0,.422,.091);
      ring(honey,0,0,.073,.42,.028);
      ring('#ec8113',0,0,-.03,.355,.021);
      around(4,a=>star(white,.418*Math.sin(a),.418*Math.cos(a),.096,.067));
      around(4,a=>{
        const x=Math.sin(a+.785)*.42,y=Math.cos(a+.785)*.42;
        ball('#c3620e',x,y,.092,.044,.044,.017);
        ball(sky,x,y,.108,.032,.032,.016);
      });
    }
  } else if(id==='gem'||id==='ruby'){
    // Offset the table, girdle and pavilion to form real triangular facets.
    const ruby=id==='ruby', n=ruby?8:7;
    const palette=ruby?['#ffb7ae','#ff6272','#f51f56','#9e114c','#d6194f','#ff405a','#ff9596']:
      ['#e7baff','#bb84ff','#9850f7','#4f24b5','#7234d5','#9279ff','#f09aff'];
    const xyz=[], colors=[];
    function facet(i,...corners) {
      for(const p of corners) {
        xyz.push(...p);
        colors.push(...new T.Color(palette[i]).toArray());
      }
    }
    const table=a=>[.275*Math.sin(a),.307,.275*Math.cos(a)];
    const edge=a=>[.491*Math.sin(a),.076,.491*Math.cos(a)];
    const lower=a=>[.276*Math.sin(a),-.183,.276*Math.cos(a)];
    around(n,(a,i)=>{
      const b=a+2*pi/n, mid=(a+b)/2, prev=a-pi/n;
      facet(0,[0,.307,0],table(a),table(b));
      facet(i%2?1:6,table(a),edge(mid),table(b));
      facet(i%2?2:5,table(a),edge(prev),edge(mid));
      facet(i%2?4:2,edge(prev),lower(a),edge(mid));
      facet(i%2?3:5,lower(a),lower(b),edge(mid));
      facet(i%2?2:4,lower(a),[0,-.475,0],lower(b));
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    put(g,white,0,0,0);
    star(white,-.108,.157,.416,.077,.018,[-.664,0,0]);
    ball(white,.02,.19,.371,.027);
  } else if(id==='capsule'){
    ball('#1abe92',0,-.074,0,.398,.38,.398);
    cyl('#8fffea',0,.215,0,.189,.321,.252);
    cyl('#96532e',0,.405,0,.151,.128,.167);
    cyl(gold,0,.33,0,.235,.235,.09);
    ring(honey,0,.375,0,.209,.018,vertical);
    ring('#75ffcf',0,.101,0,.363,.024,vertical);
    ball(white,-.174,.083,.328,.061,.083,.034);
    for(const s of sides) {
      ball('#62fce9',s*.24,-.194,.29,.039);
      ball('#9dffdd',s*.196,-.252,.285,.019);
    }
    for(const a of [0,pi/2])box(white,0,-.119,.392,.253,.091,.035,.014,[0,0,a]);
  } else if(id==='treat'){
    // A paw-print biscuit with a ridged, toasted edge.
    cyl('#b8572d',0,0,0,.428,.428,.18,vertical,24);
    around(14,a=>ball('#e68a37',.4*Math.sin(a),.4*Math.cos(a),0,.106,.106,.104));
    for (const s of sides) {
      cyl('#ffbb59',0,0,s*.093,.397,.397,.067,vertical,28);
      ring('#ffd98a',0,0,s*.128,.358,.018);
      around(12,a=>ball('#d07535',.319*Math.sin(a),.319*Math.cos(a),s*.127,.014));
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
      star(white,0,0,s*.504,.122);
      star(honey,0,0,s*.527,.061);
    }
    cyl('#6351f5',0,0,0,.492,.492,.296,[],36);
    around(10,(a,i)=>{
      if(i%5!==0)ball('#ccacff',.491*Math.sin(a),0,.491*Math.cos(a),.044);
    });
    ball('#ffa3a4',-.145,.275,.365,.083,.062,.035,[-.532,-.418,0]);
  } else if(id==='finish-flag'){
    cyl(ink,-.317,-.43,0,.117,.157,.09);
    cyl(gold,-.317,0,0,.034,.034,.921);
    ball(gold,-.317,.461,0,.068);
    cyl(gold,-.317,-.39,0,.103,.118,.028);
    cyl(steel,-.317,-.332,0,.046,.08,.094);
    for(const y of [-.024,.372])cyl(cherry,-.317,y,0,.05,.05,.055);
    // Continuous cloth with shared panel edges. Both faces carry the pattern.
    const cloth=(x,y,d)=>[-.303+x*.151,.388-y*.144+.043*Math.sin(x*1.36),d+.067*Math.sin(x*1.473)];
    for(let x=0;x<5;x++)for(let y=0;y<3;y++){
      const g=new T.BoxGeometry(1,1,1,4,1,1);
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++)p.setXYZ(i,...cloth(x+.5+p.getX(i),y+.5-p.getY(i),p.getZ(i)*.024));
      g.computeVertexNormals();
      put(g,(x+y)%2 ? '#22224c' : white,0,0,0);
    }
    for(const y of [0,3])line(gold,.012,...Array.from({length:11},(_,i)=>cloth(i/2,y,0)));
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
    ring('#ff9d45',0,.943,0,.079,.021,vertical);
    ring('#e6481b',0,.203,0,.327,.032,vertical);
    for(const s of sides)for(const t of sides)cyl(steel,.355*s,.168,.355*t,.032,.037,.019,[],8);
  } else if(id==='cloud'){
    for(const s of sides){
      ball('#d1eaff',s*.323,.216,0,.241,.214,.229);
      ball(white,s*.186,.282,0,.23,.239,.245);
    }
    ball(white,0,.341,0,.325,.309,.263);
    ball('#d1eaff',0,.162,0,.434,.173,.233);
    face(0,.278,.261,.102,.05);
    for(const s of sides) {
      ball('#c2e5ff',s*.261,.187,.184,.166,.125,.095);
      ball('#fff6fb',s*.369,.244,.189,.096,.092,.058);
    }
    star(gold,.283,.476,.184,.089);
    star(white,.283,.476,.209,.051);
  } else if(id==='block'){
    box(cherry,0,0,0,1,1,1,.123);
    for(const s of sides){
      for(const a of [-.78,.78])box(honey,0,0,s*.505,.833,.125,.081,.036,[0,0,a]);
      box('#b42444',0,0,s*.478,.843,.842,.063,.031);
      for(const x of sides)for(const y of sides) {
        ball(ink,x*.383,y*.383,s*.487,.049);
        ball(steel,x*.383,y*.383,s*.525,.024);
      }
      for(let i=-1;i<=1;i++)box('#ff8861',s*.499,i*.17,0,.028,.086,.625,.014);
      box('#ff6360',0,s*.49,0,.714,.044,.729,.022);
    }
  } else if(id==='pillar'){
    cyl(steel,0,0,0,.307,.307,1.049,[],12);
    around(12,a=>cyl('#a4b1d1',.291*Math.sin(a),0,.291*Math.cos(a),.065,.065,.893));
    for(const s of sides){
      cyl(gold,0,s*.458,0,.366,.366,.08);
      box('#b4c3e1',0,s*.584,0,.845,.194,.845,.049);
      box(white,0,s*.646,0,.872,.089,.872,.044);
      ring(honey,0,s*.407,0,.345,.025,vertical);
    }
  } else if(id==='pyramid'||id==='cone-spike'){
    const spike=id==='cone-spike',r=spike?.365:.641;
    const n=spike?16:4;
    const point=(c,y,t,b,h)=>cyl(c,0,y,0,t,b,h,[0,pi/4,0],n);
    point(ink,-.459,r,r,.117);
    point(spike?steel:gold,.016,.018,r*.945,.895);
    point(spike?coral:leather,-.25,r*.754,r*.883,.119);
    point(spike?white:honey,.32,r*.045,r*.34,.271);
    point(spike?'#f95d2d':'#ff8827',-.391,r*.879,r*.957,.083);
    point(spike?ink:cream,-.146,r*.601,r*.703,.078);
    if(spike)ring(steel,0,-.405,0,.353,.021,vertical);
    else for(const s of sides) {
      box(ink,0,-.079,s*.268,.154,.146,.047,.023,[-s*.425,0,.785]);
      ball(sky,0,-.076,s*.288,.054,.048,.035);
    }
  } else if(id==='ring-spike'){
    ring('#ff761a',0,0,0,.401,.079);
    ring(gold,0,0,.065,.395,.035);
    around(10,a=>{
      cyl(ink,.504*Math.sin(a),.504*Math.cos(a),0,.004,.098,.266,[0,0,-a],8);
      ball(cherry,.397*Math.sin(a),.397*Math.cos(a),.093,.038,.038,.024);
    });
  } else if(id==='capsule-bumper'){
    cyl(ink,0,0,0,.309,.309,.837);
    for(const s of sides){
      cyl(mint,0,s*.352,0,.409,.409,.219);
      ball(mint,0,s*.443,0,.404,.209,.404);
      ring(honey,0,s*.227,0,.303,.026,vertical);
    }
    star(white,0,0,.318,.146);
    star(gold,0,0,.355,.074);
    for(const s of sides){
      ring('#139e94',0,s*.362,0,.402,.029,vertical,32);
      for(let j=0;j<3;j++)ball(sky,s*.227,.097-j*.097,.215,.026);
    }
  } else return false;
  return true;
}
