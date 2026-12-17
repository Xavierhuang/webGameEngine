import { sides, side, around, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, leather, cream } from './toy-kit.mjs';

const birds={penguin:'#243663',bird:'#36a7f6',owl:'#bf6b3d',parrot:coral};
export function buildCreature(id,k){
  const {group,ball,box,cyl,rod,line,flat,star,ring,eye,smile,face}=k;
  group('Torso',0,.32,0);
  if(Object.hasOwn(birds,id)){
    const feather=birds[id],owl=id==='owl',parrot=id==='parrot';
    ball(feather,0,.513,0,.434,.494,.398);
    ball(parrot?gold:owl?cream:white,0,.417,.178,.35,.361,.265);
    for(const s of sides){
      group('Wing'+side(s),s*.314,.592,0);
      for(let i=0;i<3;i++) ball(parrot?[blue,mint,gold][i]:i===1&&id==='bird'?blue:feather,
        s*(.487-i*.028),.419+i*.061,.174-i*.143,.132,.289,.116,[0,0,s*.562]);
      group('Leg'+side(s),s*.156,.203,0);
      ball('#fd8c23',s*.173,.095,.117,.147,.081,.218);
    }
    group('Head',0,.601,0);
    ball(feather,0,.799,0,.475,.438,.415,[],20);
    for(const s of sides){
      ball(white,s*.18,.814,.292,.222,.215,.119);
      eye(s*.172,.831,.403,owl?.114:.07);
      if(owl)cyl(feather,s*.311,1.114,-.002,.012,.18,.356,[0,0,-s*.46],6);
      else ball(pink,s*.257,.714,.388,.06,.031,.019);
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
    ball(bee?gold:shark?white:coral,.333,.443,0,.358,.318,.317);
    if(bee){
      for(let i=0;i<2;i++)ball(ink,-.343+i*.27,.432,0,.117,.334+i*.013,.306+i*.009);
      rod(ink,[-.543,.428,0],[-.745,.436,0],.082,.003);
      for(const s of sides){
        group('Torso');
        line(ink,.02,[.317+s*.124,.696,.062],[.326+s*.223,.879,.027],[.317+s*.247,.931,.029]);
        ball(ink,.317+s*.247,.943,.029,.047);
        group('Wing'+side(s),-.104,.641,s*.138);
        ball('#9eeefd',-.104,.763,s*.331,.222,.114,.346,[-s*.57,.349,0]);
        ball(white,-.148,.836,s*.387,.104,.068,.188,[-s*.57,.349,0]);
      }
    } else {
      if(!shark) for(let i=0;i<2;i++)ball(white,-.276+i*.356,.432,0,.11,.353,.321);
      flat(color,-.099,.657,0,[[-.222,.017],[-.168,.345],[.132,0]],.057,.027);
      for(const s of sides) ball(color,-.082,.326,s*.312,.218,.067,.141,[s*.24,0,.47]);
      group('Tail',-.484,.447,0);
      flat(color,-.531,.433,0,[[0,0],[-.357,.323],[-.264,0],[-.357,-.304]],.106,.031);
    }
    group('Head',.307,.43,.1);
    for(const s of sides)eye(.36+s*.146,.473,.285,.055);
    smile(.36,.382,.31,.095);
    if(shark) for(const s of sides)cyl(white,.36+s*.075,.343,.299,.025,0,.079,[],6);
    if(!shark)for(const s of sides)ball(pink,.36+s*.193,.403,.261,.054,.027,.03);
  } else if(id==='ghost'||id==='monster'){
    const ghost=id==='ghost',color=ghost?'#d7eeff':'#9665f5';
    ball(color,0,.687,0,.494,.564,.456);
    if(ghost){
      cyl(color,0,.431,0,.457,.511,.512);
      around(9,a=>ball(color,.373*Math.sin(a),.165,.373*Math.cos(a),.154,.161,.154));
      star(gold,.261,1.162,.223,.112);
    } else {
      ball('#f294f8',0,.486,.282,.301,.292,.157);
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
    smile(0,.632,.395,.165);
    cyl(gold,0,1.025,0,.111,.096,.171);
    for(let i=-1;i<=1;i++)ball(honey,i*.093,1.137,.025,.038);
  } else if(['spider','crab','octopus','jellyfish'].includes(id)){
    const crab=id==='crab',spider=id==='spider',jelly=id==='jellyfish';
    const color=spider?'#a27bfa':crab?'#ff513c':jelly?'#9c72ff':'#ff5985';
    const y=jelly?.93:.465;
    ball(color,0,y,spider?-.11:0,.455,crab?.277:.407,spider?.519:.353);
    if(spider){
      ball('#6352b0',0,.387,.284,.37,.312,.293);
      for(let i=-1;i<=1;i++)ball(violet,i*.157,.83-i*i*.043,-.166,.071,.051,.091);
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
          line(spider?'#614d9b':color,.048,[s*.242,.369,z],[x,.408,z],[x+s*.106,.057,z+.036]);
        } else {
          const a=s*(.344+j*.776),x=Math.sin(a),d=Math.cos(a);
          line(color,.092,[x*.223,.36,d*.191],[x*.391,.144,d*.325],[x*.612,.17,d*.429],[x*.686,.262,d*.44]);
          ball('#ffc49f',x*.572,.119,d*.446,.05);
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
        }
      }
    }
    group('Head',0,.646,0);
    ball('#5b4499',.019,.773,0,.157);
    for(const s of sides) ball(white,.147,.789,s*.064,.038,.041,.03);
  } else if(id==='snail'){
    ball(mint,0,.18,0,.592,.143,.21);
    ball('#c57afa',-.19,.479,0,.354,.365,.258);
    const path=[];
    for(let j=0;j<28;j++){
      const t=j*.353,r=.017+.008*j;
      path.push([-.188+r*Math.cos(t),.478+r*Math.sin(t),.259-r*r]);
    }
    line(honey,.028,...path);
    rod(mint,[.35,.146,0],[.452,.596,0],.141,.13);
    group('Head',.455,.526,0);
    ball(mint,.448,.619,0,.233,.199,.191);
    for(const s of sides){
      rod(mint,[.447+s*.082,.728,0],[.447+s*.118,.946,0],.032);
      ball(white,.447+s*.118,.952,0,.086);
      eye(.447+s*.118,.954,.073,.041);
    }
    smile(.455,.593,.191,.072);
  } else if(id==='snake'){
    const pts=[];
    for(let j=0;j<24;j++)pts.push([-.964+.061*j,.116,Math.sin(j*.291)*.372]);
    line('#25c885',.123,...pts);
    for(let j=3;j<23;j+=4) ball(honey,pts[j][0],.217,pts[j][2],.063,.029,.063);
    group('Head',.396,.13,.134);
    ball('#4adc83',.573,.229,.17,.318,.212,.284);
    for(const s of sides) eye(.607+s*.123,.307,.409,.054);
    line(coral,.022,[.65,.203,.396],[.73,.169,.549],[.791,.159,.676]);
    rod(coral,[.745,.17,.585],[.654,.153,.693],.021,.006);
  } else return false;
  return true;
}
