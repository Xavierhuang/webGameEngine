import { sides, side, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, cream } from './toy-kit.mjs';

const fur={
  cat:['#ff9a32','#fff2ce','#bf5430'], tiger:['#ff9028',white,'#482436'],
  dog:['#c8824e',cream,'#663847'], puppy:['#f1b45e',white,'#ad5a2f'],
  fox:['#fe5e28',white,'#422238'], bear:['#ae6132','#ffd899','#6b372d'],
  panda:[white,white,'#27233e'], rabbit:[white,'#ffe0dd','#ffa3aa'],
  unicorn:['#fff6ee','#ffb8e2','#b158ee'], dinosaur:['#40cc83','#ffe88b','#157e69'],
  dragon:['#f44148','#ffbf49','#712149'], turtle:['#8fd84b','#ffde71','#149779'],
};
export function buildAnimal(id,k,metal=false){
  if(!Object.hasOwn(fur,id)) return false;
  const [coat,bib,trim]=id==='dragon' && !metal ? ['#21b7ad','#ffe778','#3753ab'] : fur[id];
  const {group,ball,box,cyl,rod,line,flat,ring,star,eye,smile}=k;
  const reptile=['dinosaur','dragon','turtle'].includes(id);
  const dragon=id==='dragon', horse=id==='unicorn', turtle=id==='turtle';
  const bear=['panda','bear'].includes(id), rabbit=id==='rabbit', puppy=['puppy','dog'].includes(id);
  const tiger=id==='tiger',cat=id==='cat',fox=id==='fox';
  const h=horse?1.206:turtle?.45:reptile?.894:rabbit?.69:.747;
  const hx=horse?.654:reptile?.669:.496;
  const c=horse?.606:turtle?.285:.518;
  const back=horse?-.088:-.097;
  group('Torso',back,c,0);
  ball(coat,back,c,0,.582,.372,.362,[],20);
  ball(bib,back+.056,c-.128,0,.49,.286,.357);
  if(turtle){
    ball(trim,-.132,.497,0,.626,.402,.448);
    ball('#11ba8b',-.131,.563,0,.568,.37,.431);
    // Nested hexagons wrap around the domed shell.
    for (let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const x=-.13+i*.298, z=j*.28, y=.927-i*i*.057-j*j*.091-i*i*j*j*.034;
      const rot=[j*.644,.014,-i*.398];
      cyl('#197b61',x,y,z,.165,.178,.047,rot,6);
      cyl(i===j?'#9bea69':'#57da8a',x+i*.012,y+.027,z+j*.018,.109,.144,.041,rot,6);
    }
    ball(gold,-.104,.369,0,.629,.088,.47);
  } else if(horse) {
    rod(coat,[.233,c+.003,0],[hx,h,0],.274,.19);
    for(const s of sides) {
      star(gold,-.323,.706,s*.333,.079);
      ball(pink,-.449,.61,s*.299,.038);
    }
    for(let i=0;i<5;i++) ball([coral,pink,gold,sky,violet][i],.362-.054*i,h+.121-.133*i,-.054,.169,.136,.131);
  } else if(reptile){
    if (dragon) group('Neck',.19,.53,0);
    rod(coat,[.19,.53,0],[hx,h,0],.314,.247);
    for(let i=0;i<5;i++)
      cyl(dragon?honey:trim,.366-i*.218,.927-.046*i,0,.013,.135,.311,[0,0,.328]);
    for(const s of sides) {
      for(let i=0;i<3;i++) {
        const x=-.451+i*.176;
        ball(dragon?bib:'#8dec9f',x,.641+(i%2)*.076,s*(i===0?.263:.313),.048,.05,.037);
      }
      if(!dragon)continue;
      group('Wing'+side(s),-.154,.701,s*.171);
      // Each membrane spans the same spar endpoints as its raised ribs.
      const sweep=metal?.83:.665;
      const anchor=[-.129,.734,s*.191], rot=[0,s*sweep,0];
      const tip=metal?[-1.15,.476]:[-1.104,.643];
      const knuckle=metal?[-.365,.754]:[-.428,.66];
      const tips=[tip,[-.927,.14],[-.647,-.127],[-.24,-.136]];
      const web=[[0,0],knuckle,tip,[-.896,.358],[-.861,.269],tips[1],[-.748,.149],[-.688,.061],tips[2],[-.427,-.012],tips[3]];
      flat(trim,...anchor,web,.047,.013,rot);
      const wingPoint=([x,y],d=0)=>[anchor[0]+x*Math.cos(sweep)+d*Math.sin(sweep),
        anchor[1]+y,s*(.191-x*Math.sin(sweep)+d*Math.cos(sweep))];
      const spine=wingPoint(knuckle);
      rod(coat,anchor,spine,.071,.051);
      ball(gold,...spine,.062);
      rod(honey,spine,wingPoint([knuckle[0]-.055,knuckle[1]+.126]),.047,.002);
      for(let j=0;j<tips.length;j++){
        const end=wingPoint(tips[j]);
        rod(coat,spine,end,j===0?.053:.038,.016);
        if(j>0)rod(metal?'#e55042':'#41cfeb',wingPoint(knuckle,.033),wingPoint(tips[j],.032),.023,.011);
        if(j<3)ball(gold,...end,.031);
        if(!metal&&j>0) {
          const p=wingPoint([-.815+.172*j,.491-.138*j],.027);
          ball(sky,...p,.044,.056,.021,rot);
        }
      }
      if(metal) {
        // Segmented bronze leading edge distinguishes the armoured dragon.
        for (let j=1;j<=3;j++) {
          const a=wingPoint([knuckle[0]*j/4,knuckle[1]*j/4]);
          rod('#b85119',a,[a[0]-.039,a[1]+.08,a[2]+s*.053],.082,.069);
          ball(honey,a[0],a[1]+.035,a[2]+s*.064,.025);
        }
      }
    }
  } else {
    const ribbon=puppy?blue:fox?'#137b7c':coral;
    if(!tiger){
      cyl(ribbon,.31,.503,0,.355,.356,.117,[0,0,-1.283]);
      // Tie the bell to the collar and give the plush animals a bow.
      if(bear||rabbit||fox)for(const s of sides)
        ball(ribbon,.306+s*.104,.421,.362,.128,.098,.052,[0,0,s*.336]);
      ball(gold,.297,.401,.376,.072);
      ball(honey,.277,.424,.434,.021);
      ball(ink,.297,.373,.442,.014);
    }
    if(tiger||cat) for(let i=-1;i<=1;i++) for(const s of sides){
      ball(trim,-.155+i*.198,.738,s*.265,.051,tiger?.196:.143,.049,[s*.669,0,-.22]);
      if(tiger)ball(trim,-.152+i*.197,.855,s*.109,.054,.041,.136,[s*.291,0,0]);
    }
    if(id==='dog') for(const s of sides) {
      ball(trim,-.291,.671,s*.288,.15,.146,.071,[s*.499,0,0]);
      ball(trim,-.108,.547,s*.353,.042);
    }
    if(id==='panda')ball(trim,.186,c,0,.165,.343,.366);
  }

  for(const s of sides) for(const f of sides){
    const x=f*.342-.071,z=s*.229;
    const part='Leg'+(f===1?'Front':'Back')+side(s);
    const leg=horse?.139:bear?.16:.128;
    const color=id==='panda'?trim:coat;
    group(part,x,c-.054,z);
    if(turtle) {
      ball(coat,x,.186,z*1.46,.145,.134,.163);
      ball(bib,x,.074,z*1.46,.149,.049,.159);
    } else if(id==='dinosaur'&&f>0) {
      rod(coat,[.264,.65,z],[.459,.539,z*1.49],.085,.063);
      ball(bib,.482,.522,z*1.49,.087,.071,.063);
    } else {
      rod(color,[x,c-.088,z],[x,.139,z],leg*1.147,leg*.868);
      ball(color,x,c-.102,z,leg*1.186,leg*1.33,leg*1.089);
      ball(horse?trim:id==='fox'||id==='panda'?trim:bib,x+.039,.119,z,leg*1.231,.119,leg);
      if(reptile) for(let a=-1;a<=1;a++) ball(white,x+.167,.082,z+a*.054,.058,.048,.034,[],8);
      else if(horse) cyl(gold,x,.193,z,.143,.149,.048);
      else for(let a=-1;a<=1;a++)
        ball(fox||id==='panda'?'#513953':bib,x+.122,.074,z+a*.068,.076,.062,.048,[],8);
    }
  }

  group('Tail',-.494,c,0);
  if(horse) for(let i=0;i<3;i++)
    line([pink,violet,sky][i],.073,[-.45,.68,i*.048],[-.793,.83-i*.103,i*.046],[-.995,.499-i*.124,0],[-1.045,.444-i*.104,0]);
  else if(rabbit||bear) {
    ball(bib,-.718,.603,0,.157);
    if(rabbit)for(const s of sides)ball(white,-.822,.584,s*.054,.103);
  }
  else if(id==='fox'){
    ball(coat,-.82,.706,0,.202,.423,.221,[0,0,.752]);
    ball(white,-1.055,.98,0,.129,.189,.143,[0,0,.478]);
  } else if(turtle)rod(coat,[-.494,c,0],[-.865,.326,0],.127,.012);
  else if(reptile){
    const tip=[-1.397,.799,0];
    rod(coat,[-.41,.501,0],[-.919,.41,0],.263,.146);
    ball(coat,-.917,.417,0,.154);
    rod(coat,[-.914,.415,0],tip,.154,.014);
    for(let j=0;j<3;j++) cyl(dragon?honey:trim,-.886-j*.126,.586+j*.086,0,.008,.071-j*.009,.154,[0,0,.384],8);
    if(dragon) {
      flat(gold,...tip,[[-.182,.237],[.037,.19],[.133,-.109],[-.081,-.055]],.089,.018);
      for(const s of sides)ball(metal?coral:sky,tip[0]-.036,tip[1]+.075,s*.053,.056,.11,.025,[0,0,.61]);
    }
  } else {
    const tip=[puppy?-.998:-1.134,puppy?.947:1.072,0];
    line(coat,.098,[-.533,c,0],[-.943,.601,0],[-1.207,.848,0],tip);
    ball(tiger?ink:bib,...tip,.107);
    if(cat||tiger) {
      cyl(trim,-1.205,.911,0,.102,.102,.052,[0,0,-.141]);
      rod(trim,[-1.134,.704,0],[-1.174,.755,0],.105);
      rod(trim,[-.951,.609,0],[-1.003,.626,0],.105);
    }
  }

  group('Head',hx,h-.2,0);
  ball(coat,hx,h,0,horse?.443:.427,dragon?.382:.424,.397,[],26);
  if(fox||cat||tiger) for(const s of sides) {
    const cheeks=cat?bib:white;
    ball(cheeks,hx+s*.189,h-.132,.302,.177,.102,.084,[0,0,s*.294]);
    for(let i=0;i<2;i++)rod(fox?white:coat,[hx+s*.311,h-.093+i*.079,.113],[hx+s*(.438+i*.036),h-.143+i*.095,.148],.122,.012,10);
  }
  if(id==='puppy'||id==='dog') ball(id==='puppy'?white:trim,hx-.169,h+.066,.31,.149,.199,.079,[0,-.437,-.392]);
  if(!reptile) for(const s of sides){
    const ex=hx+s*.296;
    if(rabbit){
      const tilt=s<0?1.009:-.307;
      const x=s<0?ex-.149:ex, y=h+(s<0?.376:.558);
      ball(coat,x,y,0,.14,.343,.122,[0,0,tilt]);
      ball(trim,x,y,.078,.081,.269,.071,[0,0,tilt]);
    } else if(bear){
      ball(id==='panda'?trim:coat,ex,h+.327,0,.151);
      ball(id==='panda'?ink:trim,ex,h+.333,.086,.096,.095,.061);
    } else if(puppy){
      ball(trim,ex+s*.083,h+.126,.051,.153,.308,.174,[0,0,s*.349]);
    } else {
      // Soft triangular ears with a visible inset instead of a hidden cone.
      const tilt=[0,0,-s*.253];
      flat(fox?ink:coat,ex,h+.293,0,[[-.174,-.102],[0,.218],[.143,-.109]],.133,.028,tilt);
      flat(fox?coral:pink,ex,h+.335,.108,[[-.091,-.112],[0,.111],[.096,-.112]],.027,.012,tilt);
    }
  }
  if(horse){
    cyl(gold,hx,h+.582,0,.006,.114,.466);
    for(let j=0;j<3;j++)ring(honey,hx,h+.442+j*.094,0,.086-j*.021,.016,[pi/2,0,0]);
    for(let j=-1;j<=1;j++)ball([violet,pink,sky][j+1],hx+j*.126,h+.298,.173,.134,.132,.123);
  }
  if(id==='cat'||id==='tiger') for(let i=-1;i<=1;i++)
    ball(trim,hx+i*.12,h+.269,.263,.033,i?.082:.112,.045,[-.67,0,0]);
  if(reptile&&!turtle) for(const s of sides){
    if (metal) group('Horn'+side(s),hx+s*.233,h+.238,0);
    const base=[hx+s*.232,h+.301,-.054];
    const elbow=[hx+s*.307,h+.479,-.079];
    rod(dragon?gold:trim,base,elbow,.104,.062);
    rod(dragon?honey:trim,elbow,[hx+s*(metal?.424:.325),h+(metal?.644:.589),-.151],.063,.002);
    ball(dragon?gold:trim,...elbow,.064);
    if (metal) rod(ink,base,[hx+s*.262,h+.367,-.062],.113,.1);
  }
  group('Head');
  if (dragon) {
    for(const s of sides) {
      const fin=[0,s*.342,-s*.162];
      flat(coat,hx+s*.353,h+.067,-.061,[[0,-.151],[s*.186,-.037],[s*.13,.032],[s*.208,.161],[0,.129]],.105,.015,fin);
      ball(bib,hx+s*.403,h+.108,.013,.083,.049,.036,[0,0,s*.273]);
    }
    if(metal){
      flat(gold,hx,h+.276,.282,[[0,.18],[.162,.058],[0,-.118],[-.162,.058]],.029,.014,[-.658,0,0]);
      ball('#39e1fe',hx,h+.286,.311,.059,.081,.039,[-.631,0,0]);
    }else for(let i=-1;i<=1;i++) ball(mint,hx+i*.101,h+.278-.041*i*i,.291,.047);
  }
  for(const s of sides){
    if(id==='panda')ball(ink,hx+s*.185,h+.026,.327,.119,.138,.057,[0,0,s*-.52]);
    if(id==='fox')ball(white,hx+s*.165,h-.13,.295,.212,.122,.093,[0,0,s*.325]);
    eye(hx+s*.178,h+.056,id==='panda'?.381:puppy&&s<0?.376:.357,.079);
    if(bear||puppy||reptile) ball(id==='panda'?trim:bib,hx+s*.178,h+.192,.314,.05,.018,.026,[0,0,-s*.226]);
    ball(pink,hx+s*.274,h-.058,fox||cat||tiger?.376:.309,.056,.031,.031);
  }
  if(turtle){ smile(hx,h-.078,.395,.088);return true; }
  if(reptile||horse){
    if (metal) group('Snout',hx,h-.114,.323);
    ball(horse?bib:coat,hx,h-.115,.34,.254,.158,.171);
    for(const s of sides){
      ball(reptile?trim:pink,hx+s*.091,h-.079,.497,.027,.019,.019);
      if(reptile)cyl(white,hx+s*.119,h-.241,.451,.034,.001,.073,[],8);
    }
    smile(hx,h-.157,.504,.075);
  } else {
    ball(id==='panda'?white:bib,hx,h-.101,.33,.197,.141,.119);
    ball(rabbit||id==='cat'?'#d55271':ink,hx,h-.066,.448,.071,.047,.036);
    ball(white,hx-.018,h-.054,.481,.019,.01,.009);
    if(puppy) ball(coral,hx,h-.173,.439,.053,.067,.022);
    for(const s of sides) line(ink,.012,[hx,h-.102,.45],[hx+s*.039,h-.134,.445],[hx+s*.073,h-.117,.44]);
    if(id==='cat'||rabbit) for (const s of sides) for(let j=0;j<2;j++)
      rod(trim,[hx+s*.197,h-.097-j*.06,.357],[hx+s*.432,h-.055-j*.115,.344],.011,.006,8);
  }
  return true;
}
