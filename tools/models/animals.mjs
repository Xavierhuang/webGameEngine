import { sides, side, pi, ink, white, gold, honey, sky, blue, mint, coral, pink, violet, leather, cream } from './toy-kit.mjs';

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
  const h=horse?1.26:turtle?.45:reptile?.894:.721;
  const hx=horse?.654:reptile?.669:.496;
  const c=horse?.606:turtle?.285:.518;
  const back=horse?-.088:-.097;
  group('Torso',back,c,0);
  ball(coat,back,c,0,.582,.372,.362,[],20);
  ball(bib,back+.056,c-.109,.053,.49,.292,.33);
  if(turtle){
    ball(trim,-.132,.497,0,.626,.402,.448);
    ball('#11ba8b',-.131,.563,0,.568,.37,.431);
    for(let i=-1;i<=1;i++) {
      ball('#36db9b',-.131+i*.302,.71-i*i*.079,.309,.129,.112,.096);
      cyl('#8be98e',-.13+i*.281,.912-i*i*.071,0,.144,.15,.044,[0,0,-i*.31],6);
    }
    ball(gold,-.104,.369,0,.629,.088,.47);
  } else if(horse) {
    rod(coat,[.233,c+.003,0],[hx,h,0],.274,.19);
    for(let i=0;i<5;i++) ball([coral,pink,gold,sky,violet][i],.362-.054*i,h+.121-.133*i,-.054,.169,.136,.131);
  } else if(reptile){
    if (dragon) group('Neck',.19,.53,0);
    rod(coat,[.19,.53,0],[hx,h,0],.314,.247);
    for(let i=0;i<5;i++)
      cyl(dragon?honey:trim,.366-i*.218,.927-.046*i,0,.013,.135,.311,[0,0,.328]);
    if(dragon) {
      for(const s of sides){
        group('Wing'+side(s),-.179,.75,s*.167);
        const points=[[0,.01],[-.358,.568],[-.857,.406],[-.701,.265],[-.808,.112],[-.609,.077],[-.514,-.097]];
        flat(trim,-.121,.74,s*.234,points,.043,.021,[0,s*.74,0]);
        line(coat,.032,[-.128,.745,s*.23],[-.38,1.321,s*.475],[-.768,1.157,s*.807]);
        rod(gold,[-.341,1.293,s*.451],[-.712,.849,s*.78],.028,.009);
      }
    }
  } else {
    cyl(puppy?blue:coral,.341,.554,0,.35,.36,.106,[0,0,-1.305]);
    ball(gold,.372,.48,.359,.08);
    if(id==='tiger'||id==='cat') for(let i=-1;i<=1;i++) {
      ball(trim,-.161+i*.198,.717,.231,.042,.154,.052,[.5,0,-.22]);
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
      rod(color,[x,c,z],[x,.139,z],leg*1.17,leg*.868);
      ball(color,x,c-.102,z,leg*1.186,leg*1.33,leg*1.089);
      ball(horse?trim:id==='fox'||id==='panda'?trim:bib,x+.039,.119,z,leg*1.231,.119,leg);
      if(reptile) for(let a=-1;a<=1;a++) ball(white,x+.167,.082,z+a*.054,.058,.048,.034,[],8);
    }
  }

  group('Tail',-.494,c,0);
  if(horse) for(let i=0;i<3;i++)
    line([pink,violet,sky][i],.073,[-.45,.68,i*.048],[-.793,.83-i*.103,i*.046],[-.995,.499-i*.124,0],[-1.045,.444-i*.104,0]);
  else if(rabbit||bear) ball(bib,-.718,.603,0,.157);
  else if(id==='fox'){
    ball(coat,-.82,.706,0,.202,.423,.221,[0,0,.752]);
    ball(white,-1.055,.98,0,.129,.189,.143,[0,0,.478]);
  } else if(turtle)rod(coat,[-.494,c,0],[-.865,.326,0],.127,.012);
  else if(reptile){
    const tip=[-1.397,.799,0];
    rod(coat,[-.41,.501,0],[-.919,.41,0],.263,.146);
    ball(coat,-.917,.417,0,.154);
    rod(coat,[-.914,.415,0],tip,.154,.014);
    if(dragon) ball(gold,...tip,.118,.166,.076,[0,0,-.37]);
  } else {
    const tip=[-.894,puppy?.947:1.18,0];
    line(coat,.082,[-.533,c,0],[-.91,.63,0],[-1.024,.911,0],tip);
    ball(id==='tiger'?ink:bib,...tip,.098);
  }

  group('Head',hx,h-.2,0);
  ball(coat,hx,h,0,.434,.402,.397,[],22);
  if(!reptile) for(const s of sides){
    const ex=hx+s*.296;
    if(rabbit){
      ball(coat,ex,h+.55,0,.138,.389,.128,[0,0,-s*.268]);
      ball(trim,ex,h+.556,.069,.077,.299,.087,[0,0,-s*.268]);
    } else if(bear){
      ball(id==='panda'?trim:coat,ex,h+.327,0,.151);
      ball(id==='panda'?ink:trim,ex,h+.333,.086,.096,.095,.061);
    } else if(puppy){
      ball(trim,ex+s*.083,h+.126,.051,.153,.308,.174,[0,0,s*.349]);
    } else {
      cyl(coat,ex,h+.31,0,.008,.183,.401,[0,0,-s*.331],8);
      cyl(horse?pink:id==='fox'?ink:coral,ex,h+.339,.088,0,.097,.25,[0,0,-s*.331],8);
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
    cyl(dragon?gold:trim,hx+s*.233,h+.395,-.053,.01,.103,.314,[-.327,0,-s*.266]);
  }
  group('Head');
  for(const s of sides){
    if(id==='panda')ball(ink,hx+s*.185,h+.026,.327,.119,.138,.057,[0,0,s*-.52]);
    if(id==='fox')ball(white,hx+s*.165,h-.13,.295,.212,.122,.093,[0,0,s*.325]);
    eye(hx+s*.178,h+.043,id==='panda'?.372:.352,.06);
    if(id!=='fox')ball(pink,hx+s*.273,h-.05,.299,.05,.029,.031);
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
    if(puppy) ball(coral,hx,h-.174,.419,.053,.067,.022);
    for(const s of sides) line(ink,.012,[hx,h-.102,.45],[hx+s*.039,h-.134,.445],[hx+s*.073,h-.117,.44]);
    if(id==='cat'||rabbit) for (const s of sides) for(let j=0;j<2;j++)
      rod(trim,[hx+s*.197,h-.097-j*.06,.357],[hx+s*.432,h-.055-j*.115,.344],.011,.006,8);
  }
  return true;
}
