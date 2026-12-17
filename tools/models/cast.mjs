import { sides, side, around, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, cream, leather } from './toy-kit.mjs';

// coat, contrast trim, hair, skin
const outfits = {
  hero:      [blue,gold,'#3b2045','#ffa772'],
  explorer:  ['#ec9436','#20796f',leather,'#a95637'],
  ninja:     ['#545ec0',coral,ink,'#e9a26d'],
  witch:     ['#55328a','#ff8439','#9e62dc','#f5ab84'],
  princess:  ['#fb5c97',gold,'#f58a31','#ffc090'],
  king:      ['#963777',gold,'#99432b','#be643e'],
  queen:     [violet,gold,'#372240','#925037'],
  wizard:    ['#4352cd',sky,white,'#ffa979'],
  superhero: ['#3379fa',coral,'#231f3d','#b36240'],
  pirate:    ['#e73a48',ink,'#593043','#c67849'],
  doctor:    [white,'#12b9ba','#422438','#9e5337'],
  chef:      [white,coral,'#652932','#efa678'],
  knight:    ['#9aabd9','#4757a4',ink,'#efa273'],
  diver:     ['#ff7628','#273652',ink,'#be6d46'],
  astronaut: [white,blue,ink,'#ffa977'],
  robot:     ['#29bfe7','#ff8026',ink,ink],
  alien:     [violet,sky,mint,'#70e897'],
};

export function buildCast(id,k) {
  if (!Object.hasOwn(outfits,id)) return false;
  const { group, ball, box, cyl, rod, line, ring, eye, star, smile, face }=k;
  const [coat,trim,hair,skin]=outfits[id];
  const dress=['princess','witch','queen','wizard'].includes(id);
  const crown=['princess','queen','king'].includes(id);
  const helmet=['knight','astronaut','diver','robot'].includes(id);
  const tech=helmet && id!=='knight';
  const hood=id==='ninja';
  const silver='#ccdcff';
  const pants=tech?coat:hood?'#3c417f':ink;
  for (const s of sides) {
    const x=s*.155;
    group('Leg'+side(s),x,.57,0);
    cyl(pants,x,.37,0,.123,.107,.42);
    box(ink,x,.11,.052,.266,.19,.425,.08);
    box(trim,x,.073,.056,.27,.079,.426,.036);
    ball(tech?white:coat,x,.175,.1,.13,.098,.145);
    cyl(trim,x,.23,0,.121,.117,.06);
    if (tech) box(silver,x,.348,.096,.185,.134,.07,.032);
    group('Arm'+side(s),s*.286,.872,0);
    rod(coat,[s*.281,.873,0],[s*.432,.582,.035],.131,.097);
    ball(coat,s*.29,.866,0,.139,.143,.136);
    rod(trim,[s*.412,.65,.03],[s*.45,.562,.05],.116,.11);
    ball(tech||hood||id==='knight'?ink:skin,s*.458,.5,.069,.113,.133,.124);
    ball(tech||hood||id==='knight'?ink:skin,s*.414,.53,.157,.054);
    if (id==='diver') box(ink,x,.046,.259,.294,.07,.53,.03);
  }
  group('Torso',0,.58,0);
  cyl(coat,0,.74,0,.295,.24,.56);
  ball(coat,0,.91,0,.312,.182,.31);
  if (dress) {
    cyl(coat,0,.49,0,.226,.455,.67);
    cyl(trim,0,.163,0,.448,.465,.064);
    ring(white,0,.222,0,.427,.015,[pi/2,0,0]);
    for(const s of sides) line(trim,.019,[0,.65,.275],[s*.145,.4,.344],[s*.271,.17,.368]);
  }
  cyl(ink,0,.562,0,.26,.254,.091);
  box(gold,0,.565,.26,.149,.109,.043,.02);
  box(trim,0,.565,.29,.078,.05,.026,.01);
  if(id==='superhero'||id==='king') {
    box(coral,0,.658,-.27,.83,.96,.156,.074,[.2,0,0]);
  }
  cyl(trim,0,.992,0,.343,.308,.114);
  if(['hero','superhero','robot','knight','astronaut','alien'].includes(id)) {
    ball(ink,0,.793,.28,.15,.15,.045);
    star(id==='robot'?mint:gold,0,.796,.33,.124);
  } else if(id==='doctor') {
    for (const s of sides) line(ink,.018,[s*.163,.96,.258],[s*.18,.789,.251],[0,.71,.291]);
    ball(silver,0,.697,.315,.06,.06,.028);
    box(trim,.173,.801,.277,.12,.108,.035,.012);
    for(const angle of [0,pi/2]) box(white,.173,.801,.301,.082,.028,.019,0,[0,0,angle]);
  } else {
    for(let j=0;j<3;j++) ball(id==='chef'?ink:gold,0,.68+j*.103,.291,.027);
  }
  if(id==='ninja'||id==='hero'||id==='explorer') {
    line(trim,.057,[.17,.976,-.24],[.389,.94,-.339],[.575,1.02,-.45]);
    ball(trim,.178,.976,.23,.081);
  }
  if(tech||id==='explorer') box(id==='explorer'?leather:trim,0,.814,-.287,.503,.543,.286,.082);

  group('Head',0,1.032,0);
  const y=1.39;
  if(helmet) {
    const shell=id==='knight'?silver:coat;
    box(shell,0,y,0,.925,.788,.758,.262);
    box(trim,0,y,.262,.869,.594,.286,.132);
    box(ink,0,y,.295,.798,.515,.278,.126);
    for(const s of sides) {
      cyl(trim,s*.463,y,0,.151,.151,.112,[0,0,pi/2]);
      cyl(shell,s*.528,y,0,.103,.103,.043,[0,0,pi/2]);
      ball(gold,s*.559,y,0,.019,.044,.044);
    }
    if(id==='knight') {
      for(let i=-2;i<=2;i++) box(silver,i*.131,y-.027,.45,.059,.322,.062,.028);
      box('#6279b3',0,y+.187,.38,.971,.116,.231,.052);
      for(const s of sides) ball(honey,s*.18,y+.021,.435,.035,.068,.018);
      cyl(gold,0,1.824,0,.083,.127,.136);
      ball(coral,0,1.962,-.131,.121,.144,.31,[.263,0,0]);
      ball('#c82051',0,1.887,-.358,.091,.104,.19,[-.55,0,0]);
    } else {
      for(const s of sides) {
        if (id==='robot') {
          ball('#54fff7',s*.165,y,.435,.061,.098,.02);
          ball(white,s*.172,y+.04,.452,.026);
          box(white,s*.258,y+.325,.308,.089,.053,.034,.017);
        } else {
          ball(sky,s*.17,y-.01,.438,.041,.066,.016);
          ball('#cafbff',s*.17,y+.015,.447,.022);
        }
      }
      line('#a9fbff',.016,[-.265,1.531,.429],[-.19,1.572,.439],[-.079,1.579,.438]);
      line(mint,.012,[-.058,1.303,.44],[0,1.28,.445],[.058,1.303,.44]);
      if(id==='robot') {
        cyl(ink,0,1.857,0,.023,.027,.213);
        ball(coral,0,1.994,0,.091);
        ball(white,-.034,2.03,.065,.02);
      }
      if(id==='diver') {
        line(ink,.033,[.19,1.205,.43],[.447,1.162,.324],[.528,1.595,.217],[.528,1.88,.217]);
        cyl(gold,.528,1.868,.217,.068,.068,.124);
        cyl(trim,0,1.203,.449,.103,.103,.127,[pi/2,0,0]);
        cyl(silver,0,1.203,.516,.061,.061,.021,[pi/2,0,0]);
      }
      if(id==='astronaut') {
        box(white,0,1.742,.21,.549,.109,.196,.054);
        star(gold,0,1.75,.324,.054);
      }
    }
    return true;
  }
  if(crown||id==='witch') {
    ball(hair,0,1.309,-.129,.483,.488,.361);
    for(const s of sides) {
      line(hair,.106,[s*.356,1.535,0],[s*.428,1.257,.02],[s*.409,.95,-.052]);
      ball(gold,s*.424,1.205,.193,.048);
    }
  }
  ball(hood?coat:skin,0,y,0,.445,.401,.373,[],24);
  for(const s of sides) ball(hood?coat:skin,s*.429,1.345,0,.07,.092,.067);
  if(hood) box(skin,0,1.409,.225,.73,.255,.269,.118);
  if(id==='superhero') box(trim,0,1.407,.23,.83,.231,.264,.114);
  for(const s of sides) {
    const r=id==='alien'?.105:.058;
    eye(s*.164,1.386,.344,r);
    if(!hood) ball(id==='alien'?'#4dcd7b':pink,s*.239,1.292,.307,.056,.03,.026);
    if(!hood&&id!=='alien') ball(hair,s*.167,1.49,.339,.064,.018,.024,[0,0,s*.132]);
  }
  if(!hood) smile(0,1.283,.361,.057);
  if(hood) {
    box(trim,0,1.592,.195,.812,.085,.298,.042);
    star(honey,0,1.59,.362,.055);
  } else if(id==='alien') {
    for(const s of sides){
      rod(skin,[s*.17,1.679,0],[s*.248,1.97,0],.057,.034);
      ball(trim,s*.248,1.97,0,.078);
      ball('#39cc94',s*.115,1.616,.299,.047,.041,.027);
    }
  } else {
    ball(hair,0,1.594,-.06,.463,.256,.393);
    for(const s of sides) ball(hair,s*.351,1.535,.143,.09,.127,.106);
    for(let i=0;i<3;i++) ball(hair,-.236+i*.195,1.623+i*.022,.235,.162,.09,.128,[0,0,.268]);
    if (id==='hero') {
      // Flying goggles on a swept-back cap.
      ball(blue,0,1.765,-.045,.45,.19,.356);
      for(const s of sides) {
        cyl(gold,s*.178,1.755,.32,.143,.143,.09,[pi/2,0,0]);
        ball('#158bd3',s*.178,1.755,.378,.113,.112,.04);
        ball('#9af9ff',s*.178-.036,1.796,.408,.05,.02,.016,[0,0,.6]);
      }
    }
    if(crown) {
      cyl(gold,0,1.822,0,.343,.314,.159);
      around(7,(a)=>cyl(gold,Math.sin(a)*.256,1.945,Math.cos(a)*.256,0,.098,.205,[],6));
      ball(coral,0,1.866,.341,.063,.083,.041);
    }
    if(id==='pirate'){
      ball(ink,.167,1.395,.363,.113,.102,.042);
      line(ink,.023,[-.366,1.56,.188],[.136,1.419,.402],[.395,1.358,.179]);
      cyl(coral,0,1.672,0,.467,.49,.117);
      box('#373965',0,1.842,0,1.1,.149,.812,.074);
      box(gold,0,1.819,0,1.113,.047,.826,.023);
      ball('#414978',0,1.902,0,.42,.272,.343);
      star(white,0,1.966,.354,.141);
    }
    if(id==='wizard'||id==='witch'){
      const color=id==='witch'?'#302056':coat;
      cyl(color,0,1.736,0,.583,.605,.087);
      cyl(color,0,2.013,0,.135,.431,.55);
      cyl(trim,0,1.836,0,.376,.414,.092);
      rod(color,[0,2.258,0],[.259,2.489,.012],.149,.008);
      star(honey,0,1.893,.409,.111);
      if(id==='wizard'){
        ball(white,0,1.156,.246,.277,.217,.166);
        for(const s of sides) ball(white,s*.09,1.253,.38,.132,.063,.069,[0,0,s*-.37]);
        ball('#ffb285',0,1.307,.39,.052);
      }
    }
    if(id==='chef'){
      cyl(white,0,1.792,0,.416,.407,.298);
      for(let i=-1;i<=1;i++) ball(white,i*.273,1.979-(i*i)*.054,0,.23,.21,.339);
    }
    if(id==='explorer'){
      ball(cream,0,1.766,-.022,.42,.256,.39);
      cyl(leather,0,1.74,0,.431,.46,.094);
      cyl(cream,0,1.676,0,.567,.587,.081);
    }
    if(id==='doctor'){
      for (const s of sides) ring(ink,s*.164,1.391,.366,.108,.014);
      box(ink,0,1.414,.376,.107,.021,.022);
      cyl(trim,0,1.692,0,.464,.473,.073);
      cyl(silver,0,1.732,.426,.109,.109,.069,[pi/2,0,0]);
      ball(ink,0,1.732,.466,.031);
    }
    if (id==='king'||id==='chef') for (const s of sides)
      ball(id==='king'?hair:ink,s*.094,1.245,.362,.118,.051,.059,[0,0,-s*.304]);
  }
  return true;
}
