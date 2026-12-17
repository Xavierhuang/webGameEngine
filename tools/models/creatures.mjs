import { sides, side, around, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, leather, cream } from './toy-kit.mjs';

const birds={penguin:'#243663',bird:'#36a7f6',owl:'#bf6b3d',parrot:coral};
export function buildCreature(id,k){
  const {group,ball,box,cyl,rod,line,flat,star,ring,eye,smile,face}=k;
  group('Torso',0,.32,0);
  if(Object.hasOwn(birds,id)){
    const feather=birds[id],owl=id==='owl',parrot=id==='parrot';
    ball(feather,0,.513,0,.434,.494,.398);
    ball(parrot?gold:owl?cream:white,0,.417,.178,.35,.361,.265);
    if (id==='penguin') {
      cyl(coral,0,.558,0,.437,.449,.123);
      box(coral,.209,.418,.386,.144,.305,.072,.035,[0,.378,.357]);
      box(honey,.253,.311,.411,.157,.041,.038,.015,[0,.378,.357]);
      ball('#dc2b51',.167,.553,.391,.083);
    } else {
      for(let j=-1;j<=1;j++) {
        ball(parrot?blue:feather,j*.137,.358,-.399,.104,.291,.083,[.96,0,-j*.294]);
        if(owl) for(const s of sides)ball('#d79561',j*.144+s*.031,.371-.064*(j*j),.432-.042*(j*j),.019,.056,.012,[0,0,-s*.7]);
      }
    }
    for(const s of sides){
      group('Wing'+side(s),s*.314,.592,0);
      for(let i=0;i<3;i++) ball(parrot?[blue,mint,gold][i]:i===1&&id==='bird'?blue:feather,
        s*(.487-i*.028),.419+i*.061,.174-i*.143,.132,.289,.116,[0,0,s*.562]);
      const patch=owl?'#e29a53':parrot?gold:id==='penguin'?'#455393':'#46dfff';
      for(let j=0;j<3;j++)ball(patch,s*(.454+.062*j),.522-j*.071,.282-j*.012,
        .054,.084,.032,[0,0,s*.615]);
      group('Leg'+side(s),s*.156,.203,0);
      ball('#fd8c23',s*.173,.095,.117,.147,.081,.218);
      for(let j=-1;j<=1;j++)ball(gold,s*.173+j*.078,.073,.268,.057,.046,.095,[0,j*.392,0]);
    }
    group('Head',0,.601,0);
    ball(feather,0,.799,0,.475,.438,.415,[],20);
    for(const s of sides){
      ball(white,s*.18,.814,.292,.222,.215,.119);
      if(owl)ring(gold,s*.182,.838,.382,.179,.024);
      eye(s*.172,.831,.405,owl?.109:.079);
      if(owl)cyl(feather,s*.311,1.114,-.002,.012,.18,.356,[0,0,-s*.46],6);
      else ball(pink,s*.257,.714,.388,.06,.031,.019);
    }
    if(owl) {
      box(gold,0,.851,.429,.062,.033,.044,.016);
      for(const s of sides)ball(cream,s*.289,1.131,.106,.071,.127,.074,[0,0,-s*.559]);
    }
    if(parrot||id==='bird'){
      for(let i=0;i<3;i++)ball(i===1?gold:feather,.043*i,1.21,-i*.074,.069,.151,.09,[-.553,0,-.24]);
    }
    ball(parrot?ink:'#fc871a',0,.722,.421,.115,parrot?.161:.066,.156,[.28,0,0]);
    ball(parrot?'#555786':gold,0,.753,.458,.128,.075,.14);
  } else if(id==='fish'||id==='shark'||id==='bee'){
    const bee=id==='bee',shark=id==='shark';
    const color=bee?gold:shark?'#3676c9':'#ff6136';
    ball(color,-.074,.429,0,.523,.34,.309);
    // The cranium and expression must turn together on the head joint.
    group('Head',.307,.43,.1);
    if(shark) {
      ball(color,.327,.465,0,.359,.321,.32);
      ball('#e6f8ff',.335,.326,.104,.348,.203,.223);
      for (let j=0;j<3;j++)ball('#9cdeff',.205+j*.085,.659+.037*(j%2),.215,.028);
    } else ball(bee?gold:coral,.333,.443,0,.358,.318,.317);
    group('Torso');
    if(bee){
      for(let i=0;i<2;i++)ball('#492649',-.343+i*.254,.43,0,.127,.33+i*.022,.301+i*.018);
      for(const x of [-.262,-.023])for(const s of sides)ball(ink,x,.168,s*.162,.064,.078,.059);
      rod(ink,[-.543,.428,0],[-.745,.436,0],.082,.003);
      for(const s of sides){
        group('Head');
        line(ink,.02,[.317+s*.124,.696,.062],[.326+s*.223,.879,.027],[.317+s*.247,.931,.029]);
        ball(ink,.317+s*.247,.943,.029,.047);
        group('Wing'+side(s),-.104,.641,s*.138);
        ball('#85e6ff',-.193,.822,s*.318,.184,.101,.358,[-s*.84,-s*.496,0]);
        ball('#dcfcff',-.219,.859,s*.353,.141,.092,.287,[-s*.84,-s*.496,0]);
        ball('#80d8ff',-.355,.725,s*.321,.14,.059,.216,[-s*.498,-s*.849,0]);
        ball(white,-.287,.972,s*.443,.068,.053,.089);
      }
    } else {
      if(!shark) for(let i=0;i<2;i++) {
        const x=-.298+i*.367;
        ball('#b32941',x,.432,0,.139,.354,.327);
        ball(white,x,.432,0,.103,.364,.341);
      }
      flat(color,-.099,.657,0,[[-.222,.017],[-.161,.165],[-.17,.339],[.061,.192],[.154,0]],.057,.027);
      for(const s of sides) {
        ball(color,-.095,.317,s*.302,.209,.077,.146,[s*.24,0,.47]);
        ball(shark?'#84c6ff':gold,-.21,.263,s*.382,.099,.039,.056,[s*.24,0,.47]);
        if(shark) for(let j=0;j<3;j++)ball('#17376b',.022-j*.069,.494,s*.295,.014,.061,.017,[0,0,.221]);
      }
      group('Tail',-.484,.447,0);
      const width=shark?.588:.387;
      flat(color,-.519,.433,0,[[.093,0],[-width,shark?.403:.314],[-width*.81,0],[-width,-.287]],.106,.031);
      for(const s of sides)for(const a of sides)
        rod(shark?'#8ee4ff':gold,[-.639,.433,s*.082],[-.479-width*.94,.433+a*.193,s*.082],.011,.021);
    }
    group('Head',.307,.43,.1);
    for(const s of sides)eye(.349+s*.143,.495,.295,.069);
    if(shark) {
      ball(ink,.349,.367,.329,.15,.074,.027);
      ball(coral,.349,.332,.35,.087,.027,.013);
      for(let j=-2;j<=2;j++)cyl(white,.349+j*.048,.392,.357,.022,.001,.053,[],8);
    } else smile(.35,.384,.32,.079);
    if(!shark)for(const s of sides)ball(pink,.36+s*.193,.403,.261,.054,.027,.03);
  } else if(id==='ghost'||id==='monster'){
    const ghost=id==='ghost',color=ghost?'#d7eeff':'#9665f5';
    ball(color,0,.687,0,.494,.564,.456);
    if(ghost){
      cyl(color,0,.431,0,.457,.511,.512);
      around(9,a=>ball(color,.373*Math.sin(a),.165,.373*Math.cos(a),.154,.161,.154));
      star(gold,.261,1.162,.223,.112);
      star(white,.261,1.162,.248,.064);
      for(const s of sides) {
        ball(violet,s*.071,.534,.457,.088,.063,.033,[0,0,s*.252]);
        ball('#896bf4',s*.304,.309,.358,.042);
      }
      ball(gold,0,.535,.49,.042);
    } else {
      ball('#f294f8',0,.486,.282,.301,.292,.157);
      for(let i=-1;i<=1;i++) ball('#5c3db6',i*.107,1.251,.019,.086,.114-.021*i*i,.109,[0,0,-i*.36]);
      for(const s of sides)for(let j=0;j<2;j++)ball('#5e44b3',s*(.329+j*.043),.68+j*.09,.322-j*.064,.047,.056,.031);
      for(let i=0;i<3;i++)box('#fecc7a',0,.36+i*.088,.437,.346-i*.01,.035,.022,.011);
    }
    for(const s of sides){
      if(!ghost){
        group('Leg'+side(s),s*.19,.328,0);
        ball(color,s*.219,.168,.04,.206,.185,.226);
        for(let i=-1;i<=1;i++)ball(white,s*.227+i*.085,.098,.242,.041,.042,.074);
      }
      group('Arm'+side(s),s*.367,.68,0);
      ball(color,s*.499,.628,.047,.146,.27,.146,[0,0,s*(ghost?-.87:.52)]);
    }
    group('Head',0,.786,0);
    if(!ghost){
      for(const s of sides){
        cyl(gold,s*.29,1.239,0,.013,.114,.344,[0,0,-s*.6]);
        ball(color,s*.169,1.052,.21,.204);
        ball(white,s*.169,1.058,.323,.153);
        eye(s*.158,1.062,.456,.075);
        cyl(white,s*.116,.801,.45,.049,0,.119,[],8);
      }
      smile(0,.87,.44,.176);
    } else face(0,.768,.422,.174,.068);
  } else if(id==='frog'){
    ball('#36c376',0,.38,0,.429,.337,.377);
    ball('#f6edaa',0,.296,.184,.339,.254,.226);
    for(const s of sides){
      group('Leg'+side(s),s*.32,.334,0);
      ball('#1cac75',s*.394,.233,-.047,.22,.184,.272);
      ball(mint,s*.327,.077,.15,.18,.075,.199);
      for(let i=-1;i<=1;i++)ball('#adee63',s*.309+i*.103,.062,.326,.068);
    }
    group('Head',0,.53,0);
    ball('#64dd70',0,.655,0,.5,.276,.407);
    for(const s of sides){
      ball('#64dd70',s*.255,.874,.114,.202);
      ball(white,s*.255,.9,.192,.155);
      eye(s*.25,.902,.313,.092);
      ball(pink,s*.287,.64,.336,.077,.04,.032);
    }
    smile(0,.632,.406,.165);
    for (const s of sides) {
      ball('#148558',s*.061,.739,.39,.019,.026,.014);
      ball(coral,s*.083,.456,.39,.089,.058,.049,[0,0,s*.24]);
    }
    ball(gold,0,.454,.428,.05);
    ball(coral,0,1.075,.111,.036);
    cyl(gold,0,1.025,0,.111,.096,.171);
    for(let i=-1;i<=1;i++) {
      cyl(gold,i*.088,1.136,.016,.016,.052,.104,[],8);
      ball(honey,i*.093,1.186,.016,.034);
    }
  } else if(['spider','crab','octopus','jellyfish'].includes(id)){
    const crab=id==='crab',spider=id==='spider',jelly=id==='jellyfish';
    const color=spider?'#a27bfa':crab?'#ff513c':jelly?'#9c72ff':'#ff5985';
    const y=jelly?.93:.465;
    ball(color,0,y,spider?-.11:0,.455,crab?.277:.407,spider?.519:.353);
    if(spider){
      ball('#6352b0',0,.387,.284,.37,.312,.293);
      star(honey,0,.868,-.146,.139,.034,[-pi/2,0,0]);
      for(const s of sides)for(let j=0;j<2;j++)ball(pink,s*(.187+.085*j),.786-j*.051,-.204+j*.16,.055);
      for (const s of sides)eye(s*.264,.498,.476,.032);
    }
    if(crab) {
      for(const s of sides) {
        ball(pink,s*.217,.455,.329,.068,.031,.024);
        for(let j=0;j<3;j++)ball('#fdac43',s*(.248+j*.059),.56-j*.047,.267-j*.04,.028);
      }
    } else if(!spider) {
      for(const s of sides)for(let j=0;j<3;j++)ball(j===1?white:'#ffd1ec',s*(.108+.07*j),y+.233-j*.026,.28-j*.011,.028);
      if(!jelly){
        cyl('#30418b',0,.86,0,.192,.171,.052,[],24);
        cyl(white,0,.947,0,.243,.178,.147,[],24);
        star(gold,0,.964,.212,.063);
      }
    }
    if(jelly){
      around(10,a=>ball('#e991ff',Math.sin(a)*.333,.779,Math.cos(a)*.263,.121,.118,.117));
      for(let i=-1;i<=1;i++)ball('#e3beff',i*.195,1.198-i*i*.064,.232,.046);
    }
    for(const s of sides){
      group((crab?'Arm':'Tentacles')+side(s),s*.26,y-.1,0);
      if(crab){
        rod(color,[s*.326,.411,0],[s*.605,.733,0],.071);
        ball(color,s*.642,.815,0,.201,.206,.188);
        for (const f of sides)ball(color,s*.649+f*.098,.966,0,.089,.154,.108,[0,0,-f*.474]);
      }
      for(let j=0;j<(crab?3:4);j++){
        const z=j*.193-.292;
        if(jelly){
          const x=s*(.051+j*.081);
          line(j%2?pink:sky,.045,[x,.796,z],[x+s*.073,.466,z],[x,.29,z],[x+s*.03,.057+.074*(j%2),z]);
        } else if(crab||spider){
          const x=s*(.56+.094*Math.sin(j));
          ball(spider?violet:'#ee3529',x,.408,z,.063);
          line(spider?'#614d9b':color,.048,[s*.242,.369,z],[x,.408,z],[x+s*.106,.057,z+.036]);
        } else {
          const a=s*(.344+j*.776),x=Math.sin(a),d=Math.cos(a);
          line(color,.092,[x*.223,.36,d*.191],[x*.391,.144,d*.325],[x*.612,.17,d*.429],[x*.686,.262,d*.44]);
          for(const r of [.45,.555,.657]) ball('#ffc49f',x*r,.085+(r-.45)*.384,d*r*.735,.046);
        }
      }
    }
    if(crab)for(const s of sides){
      ball(white,s*.175,.696,.159,.131);
      eye(s*.173,.708,.264,.077);
    }
    if(crab)smile(0,.435,.35,.101);
    else face(0,y-(spider?.06:0),spider?.548:.329,.151,.068);
  } else if(id==='butterfly'){
    ball('#583e95',0,.5,0,.109,.345,.107);
    for (const s of sides){
      line(ink,.02,[0,.788,s*.03],[0,1.046,s*.134],[0,1.064,s*.244]);
      ball(gold,0,1.065,s*.244,.039);
      group('ButterflyWing'+side(s),0,.531,0);
      for(const f of sides) {
        const z=s*(f===1?.415:.327),y=f===1?.738:.333;
        const w=f===1?.43:.321;
        const r=[s*f*.747,0,0];
        ball('#5b4699',0,y,z,.051,w,.27,r);
        for (const front of sides) {
          ball(f===1?violet:pink,.021*front,y,z,.059,w*.891,.221,r);
          ball(f===1?sky:honey,.065*front,y+f*.056,z+s*.052,.026,.173,.113,r);
          ball(white,.074*front,y+f*.14,z+s*.177,.013,.058,.045,r);
          ball(f===1?'#344bbb':'#ff883f',.085*front,y+f*.043,z+s*.046,.014,.101,.068,r);
          for(let j=0;j<3;j++)ball(white,.068*front,y+f*(.148-j*.083),z+s*(.217+j*.012),.016,.027,.021);
        }
      }
    }
    group('Head',0,.646,0);
    ball('#5b4499',.019,.773,0,.157);
    for(const s of sides) {
      ball(white,.161,.789,s*.065,.036,.067,.042);
      ball(ink,.185,.785,s*.066,.026,.046,.03);
      ball(white,.208,.805,s*.06,.015);
    }
    for(let j=0;j<3;j++)ball('#9f6be9',.081,.335+j*.093,0,.04,.039,.086);
  } else if(id==='snail'){
    ball(mint,0,.18,0,.592,.143,.21);
    ball('#c57afa',-.19,.479,0,.354,.365,.258);
    const path=[];
    for(let j=0;j<28;j++){
      const t=j*.353,r=.017+.008*j;
      path.push([-.188+r*Math.cos(t),.478+r*Math.sin(t),.259-r*r]);
    }
    for(const s of sides)line(honey,.027,...path.map(([x,y,z])=>[x,y,s*z]));
    ring('#ea91ff',-.19,.479,0,.326,.036,[],32);
    for(let j=0;j<5;j++)ball('#52efbb',-.467+j*.162,.154,.197,.033);
    rod(mint,[.35,.146,0],[.452,.596,0],.141,.13);
    group('Head',.455,.526,0);
    ball(mint,.448,.619,0,.233,.199,.191);
    for(const s of sides){
      rod(mint,[.447+s*.082,.728,0],[.447+s*.118,.946,0],.032);
      ball(white,.447+s*.118,.952,0,.086);
      eye(.447+s*.118,.954,.073,.041);
    }
    for(const s of sides)ball(pink,.448+s*.139,.594,.151,.039,.021,.021);
    smile(.455,.593,.191,.072);
  } else if(id==='snake'){
    const pts=[];
    for(let j=0;j<24;j++)pts.push([-.964+.061*j,.116,Math.sin(j*.291)*.372]);
    line('#25c885',.123,...pts);
    for(let j=3;j<23;j+=4) {
      const [x,,z]=pts[j];
      ball('#157e68',x,.213,z,.085,.039,.084);
      ball(honey,x,.229,z,.058,.032,.055);
    }
    group('Head',.396,.13,.134);
    ball('#4adc83',.573,.229,.17,.318,.212,.284);
    ball('#89eb73',.58,.158,.263,.28,.136,.198);
    for(const s of sides) {
      eye(.607+s*.123,.307,.409,.06);
      ball('#115863',.617+s*.049,.221,.443,.016);
      ball(pink,.59+s*.204,.223,.376,.046,.022,.028);
    }
    line(coral,.022,[.65,.203,.396],[.73,.169,.549],[.791,.159,.676]);
    rod(coral,[.745,.17,.585],[.654,.153,.693],.021,.006);
  } else return false;
  return true;
}
