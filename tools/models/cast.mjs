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
  superhero: ['#279eff','#ff475e','#231f3d','#b36240'],
  pirate:    ['#e73a48',ink,'#593043','#c67849'],
  doctor:    [white,'#12b9ba','#422438','#9e5337'],
  chef:      [white,coral,'#652932','#efa678'],
  knight:    ['#9aabd9','#4757a4',ink,'#efa273'],
  diver:     ['#ffa630','#19699b',ink,'#be6d46'],
  astronaut: [white,blue,ink,'#ffa977'],
  robot:     ['#29bfe7','#ff8026',ink,ink],
  alien:     [violet,sky,mint,'#70e897'],
};

export function buildCast(id,k) {
  if (!Object.hasOwn(outfits,id)) return false;
  const { group, ball, box, cyl, rod, line, ring, eye, star, smile, flat }=k;
  const [coat,trim,hair,skin]=outfits[id];
  const dress=['princess','witch','queen','wizard'].includes(id);
  const crown=['princess','queen','king'].includes(id);
  const helmet=['knight','astronaut','diver','robot'].includes(id);
  const tech=helmet && id!=='knight';
  const hood=id==='ninja';
  const silver='#ccdcff';
  const accent=tech ? '#80faff' : hood ? honey : id==='pirate' ? gold : white;
  const gauntlets=helmet||hood||id==='superhero';
  const pants=tech?coat:hood?'#3c417f':ink;
  for (const s of sides) {
    const x=s*.155;
    group('Leg'+side(s),x,.57,0);
    cyl(pants,x,.37,0,.123,.107,.42);
    box(ink,x,.11,.052,.266,.19,.425,.08);
    box(trim,x,.073,.056,.27,.079,.426,.036);
    ball(tech?white:coat,x,.175,.1,.13,.098,.145);
    cyl(trim,x,.23,0,.121,.117,.06);
    if (tech||id==='knight') {
      box(silver,x,.348,.096,.185,.134,.07,.032);
      box(trim,x,.35,.135,.093,.037,.019,.009);
    }
    // Contrasting toe caps and fasteners travel with the feet.
    box(gauntlets ? trim : white,x,.117,.251,.218,.075,.049,.024);
    if (!dress) for (const y of [.209,.242]) box(accent,x,y,.229-(y-.209)*.74,.115,.018,.027,.008);
    group('Arm'+side(s),s*.286,.872,0);
    rod(coat,[s*.281,.873,0],[s*.432,.582,.035],.131,.097);
    ball(coat,s*.29,.866,0,.139,.143,.136);
    rod(trim,[s*.412,.65,.03],[s*.45,.562,.05],.116,.11);
    ball(tech||hood||id==='knight'?ink:skin,s*.458,.5,.069,.113,.133,.124);
    ball(tech||hood||id==='knight'?ink:skin,s*.414,.53,.157,.054);
    if (gauntlets||crown) {
      ball(helmet ? silver : trim,s*.325,.887,.008,.151,.121,.151);
      ball(trim,s*.352,.901,.131,.079,.045,.029,[0,0,-s*.34]);
    }
    if(id==='superhero') {
      rod(gold,[s*.417,.646,.032],[s*.432,.618,.04],.12,.115);
      group('Leg'+side(s));
      box(trim,x,.346,.093,.201,.214,.083,.041);
      box(honey,x,.427,.139,.171,.045,.019,.009);
    }
    if (id==='diver') {
      group('Leg'+side(s));
      box(ink,x,.046,.259,.294,.07,.53,.03);
      box(coat,x,.084,.384,.17,.013,.234,.006);
    }
  }
  group('Torso',0,.58,0);
  cyl(coat,0,.74,0,.295,.24,.56);
  ball(coat,0,.91,0,.312,.182,.31);
  if (dress) {
    cyl(coat,0,.49,0,.226,.455,.67);
    cyl(trim,0,.163,0,.448,.465,.064);
    ring(white,0,.222,0,.427,.015,[pi/2,0,0]);
    for(const s of sides) {
      line(trim,.016,[0,.65,.275],[s*.136,.405,.352],[s*.268,.17,.378]);
      for(let j=0;j<3;j++) {
        const a=s*(.83+j*.35);
        const point=[.441*Math.sin(a),.247,.441*Math.cos(a)];
        if (crown) ball(honey,...point,.023);
        else star(honey,...point,j===0?.042:.027,.013,[0,a,0]);
      }
    }
    if (crown) {
      const jewel=id==='queen' ? mint : '#ff538e';
      flat(trim,0,.355,.411,[[0,.114],[.079,0],[0,-.113],[-.079,0]],.024,.009,[-.32,0,0]);
      ball(jewel,0,.359,.439,.046,.068,.02);
    }
  }
  cyl(ink,0,.562,0,.26,.254,.091);
  box(gold,0,.565,.26,.149,.109,.043,.02);
  box(trim,0,.565,.29,.078,.05,.026,.01);
  if(id==='superhero'||id==='king') {
    flat(id==='king'?'#981e50':coral,0,.56,-.335,
      [[-.31,.433],[.31,.433],[.483,-.418],[.205,-.343],[0,-.459],[-.205,-.343],[-.483,-.418]],
      .059,.018,[.26,0,0]);
    star(gold,0,.63,-.386,.17,.026,[.26,0,0]);
    if(id==='superhero')for(const s of sides) {
      line(honey,.024,[s*.294,.911,.131],[s*.162,.833,.26],[s*.112,.752,.283]);
      ball(gold,s*.278,.953,.164,.046);
    }
  }
  cyl(trim,0,.992,0,.343,.308,.114);
  cyl(crown?honey:accent,0,.945,0,.322,.31,.022);
  if (crown) {
    // Scalloped ermine collar and jewel clasp.
    for(let j=-4;j<=4;j++) ball(white,Math.sin(j*.319)*.312,.963+Math.abs(j)*.01,Math.cos(j*.319)*.313,.067);
    ball(gold,0,.927,.36,.077,.082,.037);
    ball(id==='queen'?mint:coral,0,.928,.386,.051,.053,.024);
  }
  if (tech) {
    for (const s of sides) box(trim,s*.201,.761,.191,.061,.264,.052,.025,[0,s*.71,0]);
    for (let i=-1;i<=1;i++) box(i===1?gold:mint,i*.065,.627,.26,.045,.024,.038,.01);
  }
  if(['hero','superhero','robot','knight','astronaut','alien'].includes(id)) {
    ball(ink,0,.793,.28,.15,.15,.045);
    if (id==='robot') {
      ring(sky,0,.796,.326,.105,.015);
      ball(mint,0,.796,.325,.064,.064,.023);
      ball(white,-.014,.814,.344,.018);
    } else {
      ring(id==='alien'?mint:trim,0,.793,.312,.131,.016);
      star(id==='alien'?sky:gold,0,.796,.33,.111);
    }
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
  if(tech||id==='explorer') {
    box(id==='explorer'?leather:trim,0,.814,-.287,.503,.543,.286,.082);
    box(coat,0,.869,-.429,.364,.194,.063,.031);
    if(tech)for(let i=-1;i<=1;i++)box(ink,0,.72+i*.052,-.428,.269,.022,.019,.008);
    else {
      // Crossbody field satchel with a fold-over flap.
      line(leather,.034,[-.235,.97,.226],[0,.807,.306],[.228,.63,.192]);
      box('#ad532d',.225,.579,.192,.23,.233,.149,.042,[0,.33,0]);
      box('#f5ae4b',.225,.624,.261,.246,.109,.047,.022,[0,.33,0]);
      ball(honey,.238,.596,.291,.025);
    }
  }
  if (id==='chef') {
    for(const s of sides) {
      ball(trim,s*.066,.932,.304,.079,.046,.051,[0,0,s*.35]);
      box(ink,s*.116,.705,.25,.048,.048,.042,.02);
    }
    box(white,0,.474,.223,.379,.178,.046,.022);
    box(trim,0,.423,.248,.341,.021,.013,.006);
  }
  if (id==='pirate'||hood) {
    line(id==='pirate'?leather:'#262657',.045,[.248,.964,.217],[0,.794,.315],[-.223,.609,.203]);
    box(gold,-.017,.777,.353,.107,.099,.019,.009,[0,0,-.803]);
    box(ink,-.017,.777,.364,.068,.055,.013,.006,[0,0,-.803]);
  }

  group('Head',0,1.032,0);
  const y=1.39;
  if(helmet) {
    const shell=id==='knight'?silver:coat;
    if (id==='diver') {
      box('#ffdb55',0,y,.254,.924,.668,.292,.142);
      for(const s of sides) {
        box(silver,s*.329,y+.288,.362,.078,.048,.042,.018);
        box('#74e7ff',s*.192,y-.168,.437,.118,.02,.017,.008);
      }
    }
    box(shell,0,y,0,.925,.788,.758,.262);
    box(trim,0,y,.262,.869,.594,.286,.132);
    box(ink,0,y,.295,.798,.515,.278,.126);
    for(const s of sides) {
      cyl(trim,s*.463,y,0,.151,.151,.112,[0,0,pi/2]);
      cyl(shell,s*.528,y,0,.103,.103,.043,[0,0,pi/2]);
      ball(gold,s*.559,y,0,.019,.044,.044);
    }
    if(tech) {
      // Layered enamel frame around the recessed display.
      box('#17335d',0,y+.106,.434,.674,.212,.012,.006);
      box('#245988',0,y+.185,.441,.536,.041,.014,.007);
      for (const s of sides) {
        box(id==='robot'?pink:sky,s*.246,y-.086,.439,.083,.022,.022,.01);
        ball(white,s*.386,y+.023,.401,.027);
      }
    }
    if(id==='knight') {
      for(let i=-2;i<=2;i++) box(silver,i*.131,y-.027,.45,.059,.322,.062,.028);
      box('#6279b3',0,y+.187,.38,.971,.116,.231,.052);
      for(const s of sides) {
        ball(honey,s*.195,y+.021,.435,.035,.068,.018);
        ball(gold,s*.392,y+.187,.501,.033);
      }
      flat(gold,0,y+.191,.51,[[0,.106],[.082,.014],[0,-.085],[-.082,.014]],.02,.009);
      ball(coral,0,y+.201,.537,.036);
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
      line('#a9fbff',.014,[-.265,1.531,.445],[-.19,1.572,.454],[-.079,1.579,.451]);
      ball(white,-.031,1.578,.456,.018);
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
  const alien=id==='alien';
  ball(hood?coat:skin,0,y,0,alien?.569:.445,.401,.373,[],24);
  for(const s of sides) ball(hood?coat:skin,s*.429,1.345,0,.07,.092,.067);
  if(hood) box(skin,0,1.403,.264,.741,.227,.278,.112);
  if(id==='superhero') {
    for(const s of sides) {
      ball(trim,s*.174,1.394,.314,.218,.123,.085,[0,0,s*.217]);
      flat(trim,s*.306,1.444,.298,[[0,-.103],[s*.148,.094],[-s*.108,.048]],.049,.012);
    }
    box(trim,0,1.415,.37,.191,.074,.059,.029);
  }
  for(const s of sides) {
    const r=id==='alien'?.105:.067;
    const masked=hood||id==='superhero';
    eye(s*(alien?.204:.164),1.389,masked?.401:.349,r);
    if (hood) ball(ink,s*.164,1.469,.407,.075,.018,.016,[0,0,s*.235]);
    if(!hood) ball(id==='alien'?'#4dcd7b':pink,s*(alien?.336:.239),1.292,.307,.056,.03,.026);
    if(!masked&&id!=='alien') ball(hair,s*.167,1.512,.335,.066,.017,.025,[0,0,s*.112]);
  }
  if(!hood) smile(0,alien?1.245:1.291,.362,.072);
  if(hood) {
    box(trim,0,1.592,.195,.812,.085,.298,.042);
    star(honey,0,1.59,.362,.055);
    for (const s of sides) line('#303363',.011,[s*.327,1.273,.275],[s*.201,1.216,.31],[0,1.185,.322]);
  } else if(id==='alien') {
    for(const s of sides){
      rod(skin,[s*.17,1.679,0],[s*.248,1.97,0],.057,.034);
      ball(trim,s*.248,1.97,0,.078);
      ball('#39cc94',s*.115,1.616,.299,.047,.041,.027);
      ball(mint,s*.548,1.339,0,.103,.085,.09,[0,0,s*.42]);
      ball(honey,s*.575,1.265,.044,.036);
      ball(white,s*.229,1.99,.067,.026);
    }
  } else {
    ball(hair,0,1.594,-.06,.463,.256,.393);
    for(const s of sides) ball(hair,s*.351,1.535,.143,.09,.127,.106);
    for(let i=0;i<3;i++) ball(hair,-.236+i*.195,1.623+i*.022,.235,.162,.09,.128,[0,0,.268]);
    if (id==='hero') {
      // Flying goggles on a swept-back cap.
      ball(blue,0,1.765,-.045,.45,.19,.356);
      cyl(leather,0,1.756,-.047,.443,.456,.085);
      box(gold,0,1.761,.416,.127,.05,.044,.015);
      for(const s of sides) ball(trim,s*.418,1.708,.027,.067,.117,.122);
      for(const s of sides) {
        cyl(gold,s*.178,1.755,.362,.143,.143,.09,[pi/2,0,0]);
        ball('#158bd3',s*.178,1.755,.416,.113,.112,.04);
        ball('#9af9ff',s*.178-.036,1.796,.446,.05,.02,.016,[0,0,.6]);
      }
    }
    if(crown) {
      cyl(gold,0,1.822,0,.343,.314,.159);
      const stones=id==='queen'?mint:id==='princess'?'#ff3881':coral;
      around(7,(a)=>{
        const x=Math.sin(a)*.279, z=Math.cos(a)*.279;
        cyl(gold,x,1.945,z,.012,.112,.205,[],6);
        ball(honey,x,2.046,z,.032);
        ball(stones,x*1.203,1.821,z*1.203,.033);
      });
      ring(honey,0,1.761,0,.329,.017,[pi/2,0,0]);
      ball(stones,0,1.865,.346,.065,.084,.042);
      ball(white,-.017,1.896,.382,.016);
    }
    if(id==='pirate'){
      ball(ink,.167,1.395,.363,.113,.102,.042);
      line(ink,.023,[-.366,1.56,.188],[.136,1.419,.402],[.395,1.358,.179]);
      cyl(coral,0,1.672,0,.467,.49,.117);
      box('#373965',0,1.842,0,1.1,.149,.812,.074);
      box(gold,0,1.819,0,1.113,.047,.826,.023);
      ball('#414978',0,1.902,0,.42,.272,.343);
      star(white,0,1.966,.354,.141);
      ring(gold,-.456,1.273,.044,.072,.018);
      ball(gold,.165,1.401,.404,.033);
    }
    if(id==='wizard'||id==='witch'){
      const color=id==='witch'?'#302056':coat;
      cyl(color,0,1.736,0,.583,.605,.087);
      cyl(color,0,2.013,0,.135,.431,.55);
      cyl(trim,0,1.836,0,.376,.414,.092);
      rod(color,[0,2.258,0],[.259,2.489,.012],.149,.008);
      star(honey,0,1.893,.409,.111);
      for (let i=0;i<3;i++) {
        const a=i%2===0?-.67:.51,r=.297-i*.053;
        star(i===1?white:honey,Math.sin(a)*r,2.009+i*.1,Math.cos(a)*r,.053-i*.006,.015,[-.45,a,0]);
      }
      ball(honey,.257,2.485,.013,.053);
      ring(trim,0,1.731,0,.588,.021,[pi/2,0,0]);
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
      ball(trim,.218,1.841,.321,.081,.081,.031,[0,.401,0]);
      star(honey,.225,1.846,.354,.049);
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
