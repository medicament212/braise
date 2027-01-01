'use strict';
const $=id=>document.getElementById(id),cv=$('c'),ctx=cv.getContext('2d');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},save=(k,v)=>{v.ts=Date.now();try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}cloudPush()};
const DIFFS=[{n:'Normal',ic:'🌙',hp:1,dmg:1,coin:1},{n:'Cauchemar',ic:'🩸',hp:9,dmg:4.5,coin:4},{n:'Enfer',ic:'👹',hp:22,dmg:8,coin:10}];
const STAGES=[[[45,'golem'],[100,'toad']],[[40,'golem'],[75,'golem'],[110,'toad']],[[40,'golem'],[70,'toad'],[125,'ent']],[[35,'golem'],[60,'toad'],[100,'golem'],[140,'ent']],[[40,'golem'],[75,'toad'],[115,'golem'],[150,'ent'],[185,'golem'],[210,'shadow']]];
const GOAL=[300,450,550,700,1500];
const DEF=()=>({coins:0,best:0,wins:0,up:{}});
const stored=load('br-save',null),ME=Object.assign(DEF(),stored||{fresh:1});
const bootTs=ME.ts||0,bootFresh=!!ME.fresh;
function normalize(){
ME.heroes=ME.heroes||[0];ME.hero=ME.hero||0;
ME.inv=ME.inv||{};ME.eq=ME.eq||{};ME.tal=ME.tal||{};ME.prestige=ME.prestige||0;ME.stage=ME.stage||0;ME.diff=ME.diff||0;
if(!ME.unlocked)ME.unlocked=ME.wins>0?2:1;ME.lvl=Math.min(ME.lvl??ME.unlocked-1,6);
if(!ME.prog){ME.prog={};for(let w=0;w<(ME.unlocked||1)-1;w++)ME.prog['0_'+w]=[1,1,1,1,1];if(ME.unlocked>=4&&ME.wins>=4)ME.prog['0_3']=[1,1,1,1,1]}
}
normalize();
const prog=(d,w)=>ME.prog[d+'_'+w]||[0,0,0,0,0],won=(d,w,st)=>prog(d,w)[st]&1;
const diffOpen=d=>d===0||!!won(d-1,6,4),worldOpen=(d,w)=>diffOpen(d)&&(w===0||!!won(d,w-1,4)),stageOpen=(d,w,st)=>worldOpen(d,w)&&(st===0||!!won(d,w,st-1));
const starsOf=m=>(m&1)+(m>>1&1)+(m>>2&1);
const SLOTS=[['staff','🪄','Bâton','% de dégâts',[8,16,30,55]],['cape','🧥','Cape','% de PV',[10,20,40,70]],['ring','💍','Anneau','% de pièces',[10,20,40,70]],['boots','👢','Bottes','% de vitesse',[4,7,11,16]]];
const RAR=[['Commun','#cfd6e6'],['Rare','#49a8ff'],['Épique','#c05cff'],['Légendaire','#ffb52e']];
const inv=k=>ME.inv[k]||(ME.inv[k]=[0,0,0,0]),eqR=k=>ME.eq[k]??-1,gear=k=>{const r=eqR(k);return r<0?0:SLOTS.find(x=>x[0]===k)[4][r]};
function addItem(k,r){inv(k)[r]++;if(r>eqR(k))ME.eq[k]=r}
function rollItem(L){const r=Math.random(),leg=.01+.008*L,epic=leg+.06+.025*L,rare=epic+.3+.02*L,t=r<leg?3:r<epic?2:r<rare?1:0,k=SLOTS[Math.random()*4|0][0];addItem(k,t);return{k,t}}
const TALENTS=[
 [['🔥','Brasier intérieur','+10 % de dégâts'],['💥','Combustion','Les monstres explosent parfois'],['☄️','Supernova rapide','Ultime chargé 15 % plus vite']],
 [['💨','Pas de lune','+6 % de vitesse'],['🩸','Lames vampires','Soigne en éliminant'],['🌙','Nuit sans fin','Ultime +2 s']],
 [['🛡️','Colosse','+30 PV'],['🌵','Épines','Riposte quand il est touché'],['🌋','Grand séisme','Étourdit 1 s de plus']],
 [['🎯','Précision','+7 % de coups critiques'],['⏱️','Célérité','Armes 6 % plus rapides'],['❄️','Temps figé','Ultime +1,5 s']]];
const tl=(h,i)=>ME.hero===h?(ME.tal[h]?.[i]||0):0;
const RELICS=[['boom','💣','Cœur explosif','Explosion géante tous les 100 monstres'],['vamp','🦇','Croc de vampire','2 % de chances de rendre 4 PV'],['greed','💰','Soif d’or','Pièces ×2, dégâts reçus +20 %'],['glass','⏳','Sablier ancien','L’ultime se charge 40 % plus vite'],['shield','🔰','Égide','Un bouclier bloque un coup toutes les 12 s'],['rage','😤','Rage','+50 % de dégâts sous la moitié de la vie'],['xp','📚','Grimoire','+35 % d’expérience'],['giant','🔮','Orbe géante','Zones d’effet +30 %']];
// ---------- sauvegarde en ligne (liée au compte) ----------
const cloud={state:'loading',doc:null,busy:false,dirty:false};
function cloudLabel(){const e=document.getElementById('sync');if(e)e.textContent={loading:'⏳ Chargement de ta sauvegarde…',ok:'☁️ Progression sauvegardée',local:'📱 Sauvegarde sur cet appareil seulement',error:'⚠️ Sauvegarde en ligne indisponible'}[cloud.state]}
async function cloudPush(){
  if(cloud.state!=='ok')return;cloud.dirty=true;if(cloud.busy)return;cloud.busy=true;
  while(cloud.dirty){cloud.dirty=false;try{await cloud.doc.set({json:JSON.stringify(ME),ts:ME.ts||Date.now()})}catch(e){cloud.state='error';cloudLabel();setTimeout(cloudInit,10000);break}}
  cloud.busy=false;
}
async function redeem(code){
  const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code.trim().toUpperCase()));
  if([...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')!=='612e6100122a6b91cc08063960809b6bc9e1bac120c7186b8cf77da5e8c902c4')return toast('❌ Code invalide');
  if(cloud.state==='loading')return toast('⏳ Chargement de ta sauvegarde…');
  if(ME.gift150k)return toast('Code déjà utilisé');
  ME.gift150k=1;ME.coins=(ME.coins||0)+150000;save('br-save',ME);wallet();toast('🎁 +150 000 pièces !')
}
function adopt(data){for(const k of Object.keys(ME))delete ME[k];Object.assign(ME,DEF(),data);normalize();try{localStorage.setItem('br-save',JSON.stringify(ME))}catch(e){}}
async function cloudInit(){
  if(!window.claude?.use){cloud.state='local';cloudLabel();return}
  try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=db&&user?await user.id():null;
    if(!id){cloud.state='local';cloudLabel();return}
    cloud.doc=db.doc('data/users/'+id+'/save');const snap=await cloud.doc.get();
    if(snap.exists){const d=snap.data();if(bootFresh||d.ts>bootTs){adopt(JSON.parse(d.json));if(!S)toMenu()}}
    else if(snap.metadata?.fromCache)throw new Error('cache');
    cloud.state='ok';cloudLabel();delete ME.fresh;save('br-save',ME);
  }catch(e){cloud.state='error';cloudLabel();setTimeout(cloudInit,10000)}
}
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
let W,H,DPR,SC;function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(2.5,devicePixelRatio||1);cv.width=W*DPR;cv.height=H*DPR;SC=clamp(W/430,.75,1.3)}
addEventListener('resize',resize);resize();

// ---------- sons ----------
let AC,lastS={};function beep(f,d=.08,type='square',vol=.04,slide=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
function snd(k){const now=performance.now();if(now-(lastS[k]||0)<60)return;lastS[k]=now;
  if(k==='hit')beep(rnd(180,240),.04,'square',.018);else if(k==='gem')beep(rnd(900,1200),.05,'sine',.05,500);else if(k==='hurt')beep(160,.2,'sawtooth',.08,-90);
  else if(k==='zap')beep(1500,.12,'sawtooth',.03,-1300);else if(k==='boom')beep(110,.4,'sawtooth',.09,-70);else if(k==='ice')beep(1800,.25,'triangle',.04,-900);
  else if(k==='level')[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.14,'square',.05),i*70));else if(k==='chest')[392,523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>beep(f,.18,'triangle',.08),i*90));
  else if(k==='boss')[120,100,80].forEach((f,i)=>setTimeout(()=>beep(f,.35,'sawtooth',.1),i*300));else if(k==='coin')beep(1400,.06,'square',.025,400)}

// ---------- dessins préparés ----------
function sprite(s,f){const c=document.createElement('canvas');c.width=c.height=s*3;c.u=s;const g=c.getContext('2d');g.scale(3,3);g.translate(s/2,s/2);f(g);return c}
const ell=(g,x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()};
const poly=(g,pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()};
const ink=g=>{g.strokeStyle='#160f2e';g.lineWidth=2.5;g.stroke()};
const eyes=(g,x,y,d,c='#fff',p='#1a1030')=>{for(const s of[-1,1]){ell(g,x+s*d,y,4,5,c);ell(g,x+s*d,y+1,2,3,p)}};
const glows={};function glow(color,r){const k=color+r;return glows[k]||(glows[k]=sprite(r*2,g=>{const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,color);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(-r,-r,r*2,r*2)}))}
const put=(img,x,y,s=1,rot=0,flip=false)=>{const w=img.u*s;ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);if(flip)ctx.scale(-1,1);ctx.drawImage(img,-w/2,-w/2,w,w);ctx.restore()};
function heroSprite(step,h,cp){const{hat,style}=h,cape=cp||h.cape;return sprite(64,g=>{
  const b=step?2:-2;ell(g,-7,22+b,6,4,'#2a1c52');ell(g,7,22-b,6,4,'#2a1c52');
  poly(g,[[-17,20],[-11,-4],[11,-4],[17,20],[0,16]],cape);ink(g);poly(g,[[-6,0],[6,0],[3,16],[-3,16]],'#ffd166');
  if(style===3){ell(g,-11,-6,8,14,'#c2385a');ell(g,11,-6,8,14,'#c2385a')}
  ell(g,0,-10,14,13,'#ffd9b0');ink(g);
  if(style===2){poly(g,[[-13,-6],[13,-6],[9,6],[0,11],[-9,6]],'#b5632a');ink(g)}
  eyes(g,2,-10,5);
  if(style===0){poly(g,[[-19,-14],[19,-14],[9,-20],[14,-32],[-2,-27],[-9,-19]],hat);ink(g);ell(g,14,-31,4,4,'#ffe14a');g.strokeStyle='#7a4a26';g.lineWidth=3;g.beginPath();g.moveTo(15,4);g.lineTo(22,-4);g.stroke();ell(g,23,0,5,6,'#ffcf3a')}
  else if(style===1){g.beginPath();g.arc(0,-12,17,Math.PI*.95,Math.PI*2.05);g.lineTo(11,-14);g.quadraticCurveTo(0,-22,-11,-14);g.closePath();g.fillStyle=hat;g.fill();ink(g);g.strokeStyle='#dff6ff';g.lineWidth=4;g.beginPath();g.arc(21,-2,10,-1.4,1.9);g.stroke()}
  else if(style===2){g.beginPath();g.arc(0,-15,14,Math.PI,TAU);g.closePath();g.fillStyle=hat;g.fill();ink(g);for(const k of[-1,1]){poly(g,[[k*12,-17],[k*24,-30],[k*17,-13]],'#f6e3c4');ink(g)}ell(g,-21,8,9,11,'#7c8db5');ink(g);ell(g,-21,8,3,3,'#ffd23f')}
  else{poly(g,[[-11,-20],[-13,-31],[-5,-25],[0,-34],[5,-25],[13,-31],[11,-20]],hat);ink(g);ell(g,0,-25,2.5,2.5,'#ff3d5d');ell(g,22,2,6,6,'#8fe9ff');ell(g,22,2,2.5,2.5,'#fff')}
})}
const HEROES=[{n:'Braise',d:'Mage équilibré · Traits de lumière',w:'bolt',price:0,style:0,cape:'#ff7b1c',hat:'#5b33c9'},
 {n:'Luna',d:'+12 % de vitesse · Faux de lune',w:'scythe',price:1500,style:1,cape:'#2fa8ff',hat:'#1f3f8f',spd:.12},
 {n:'Boris',d:'+60 PV · Cercle de braise',w:'aura',price:3000,style:2,cape:'#3f9a52',hat:'#9aa7c4',hp:60},
 {n:'Vera',d:'+20 % de dégâts · Foudre',w:'zap',price:6000,style:3,cape:'#d6336c',hat:'#ffd23f',dmg:.2}];
const hero=()=>HEROES[ME.hero];
const HERO=[heroSprite(0,hero()),heroSprite(1,hero())];
const RANKS=[['Apprenti','#ff9d2e'],['Veilleur','#49c6ff'],['Gardien','#ff4763'],['Archimage','#b35cff'],['Légende','#ffd23f']];
const rankOf=()=>Math.min(RANKS.length-1,((Object.values(ME.up).reduce((a,b)=>a+b,0))/8)|0);
function heroColors(){const r=eqR('cape'),c=r>0?RAR[r][1]:null;HERO[0]=heroSprite(0,hero(),c);HERO[1]=heroSprite(1,hero(),c)}
const DRAGON=[0,1].map(f=>sprite(40,g=>{for(const k of[-1,1]){poly(g,[[k*5,-1],[k*18,f?-11:5],[k*15,f?-2:10],[k*7,6]],'#2fbf9a');ink(g)}ell(g,0,2,8,10,'#52e8bd');ink(g);ell(g,0,6,4,5,'#fff3b0');ell(g,0,-7,9,8,'#52e8bd');ink(g);for(const k of[-1,1])poly(g,[[k*4,-13],[k*8,-19],[k*8,-10]],'#ffd23f');eyes(g,0,-8,4)}));
const FOES={
 slime:{hp:14,sp:46,r:13,dmg:7,xp:1,col:'#5ee05a',draw:(g,f)=>{const s=f?3:0;ell(g,0,4+s/2,15+s,13-s,'#5ee05a');ink(g);ell(g,-6,-2,4,3,'#c9ffbf');eyes(g,0,3,5)}},
 bat:{hp:10,sp:84,r:11,dmg:6,xp:1,col:'#b06bff',draw:(g,f)=>{const w=f?-9:5;for(const s of[-1,1]){poly(g,[[s*6,0],[s*26,w],[s*20,w+9],[s*13,6],[s*8,9]],'#7a3fd1');ink(g)}ell(g,0,0,10,11,'#9d5cff');ink(g);poly(g,[[-8,-7],[-6,-16],[-2,-9]],'#9d5cff');poly(g,[[8,-7],[6,-16],[2,-9]],'#9d5cff');eyes(g,0,-1,4,'#ffe14a')}},
 shroom:{hp:48,sp:36,r:15,dmg:10,xp:3,col:'#ff5d73',draw:(g,f)=>{ell(g,0,10,9,11,'#f6e3c4');ink(g);g.beginPath();g.ellipse(0,f?-1:1,19,15,0,Math.PI,TAU);g.closePath();g.fillStyle='#ff4763';g.fill();ink(g);ell(g,-8,-7,4,3,'#fff');ell(g,6,-9,3,3,'#fff');ell(g,11,-3,3,2,'#fff');eyes(g,0,8,4)}},
 skull:{hp:34,sp:62,r:12,dmg:11,xp:3,col:'#e8e6ff',draw:(g,f)=>{ell(g,-5,20+(f?2:-1),4,3,'#cfcbe8');ell(g,5,20+(f?-1:2),4,3,'#cfcbe8');poly(g,[[-9,2],[9,2],[6,18],[-6,18]],'#8f89b8');ink(g);ell(g,0,-7,13,12,'#f1efff');ink(g);ell(g,-5,-7,4,5,'#1a1030');ell(g,5,-7,4,5,'#1a1030');ell(g,-5,-6,1.6,2,'#ff3d3d');ell(g,5,-6,1.6,2,'#ff3d3d')}},
 goblin:{hp:160,sp:112,r:15,dmg:0,xp:0,col:'#ffd23f',loot:1,draw:(g,f)=>{ell(g,11,4,11,12,'#b5763c');ink(g);ell(g,11,4,4,5,'#ffd23f');ell(g,-3,6,9,11,'#c99a00');ink(g);ell(g,-5,-7,10,9,'#8ee04a');ink(g);for(const k of[-1,1])poly(g,[[-5+k*8,-10],[-5+k*19,-16+(f?3:0)],[-5+k*9,-3]],'#8ee04a');eyes(g,-5,-7,4,'#ffe14a');ell(g,-7,19+(f?-2:1),4,3,'#2a1c52');ell(g,1,19+(f?1:-2),4,3,'#2a1c52')}},
 golem:{hp:520,sp:34,r:27,dmg:18,xp:25,col:'#8aa0c0',elite:1,draw:(g,f)=>{for(const s of[-1,1]){ell(g,s*27,8+(f?s*3:-s*3),11,13,'#6f84a6');ink(g);ell(g,s*11,27,10,7,'#54658a')}poly(g,[[-24,-10],[-13,-27],[13,-27],[24,-10],[19,22],[-19,22]],'#8aa0c0');ink(g);poly(g,[[-6,-27],[2,-12],[-4,4],[3,22],[8,22],[2,4],[8,-12],[1,-27]],'#4ff0ff');eyes(g,0,-13,8,'#4ff0ff','#fff')}},
 toad:{hp:1500,sp:38,r:46,dmg:22,xp:80,col:'#3fbf6a',boss:'LE CRAPAUD ROI',draw:(g,f)=>{const s=f?3:0;for(const k of[-1,1])ell(g,k*38,30,17,10,'#2c9050');ell(g,0,6+s,46+s,38-s,'#3fbf6a');ink(g);ell(g,0,20,30,18,'#d9f7a0');for(const k of[-1,1]){ell(g,k*22,-26,15,15,'#3fbf6a');ink(g);ell(g,k*22,-27,9,10,'#ffe14a');ell(g,k*22,-27,3,8,'#1a1030')}g.strokeStyle='#160f2e';g.lineWidth=3;g.beginPath();g.arc(0,-2,22,.35,2.8);g.stroke();poly(g,[[-16,-34],[-18,-54],[-8,-43],[0,-57],[8,-43],[18,-54],[16,-34]],'#ffd23f');ink(g)}},
 ent:{hp:3600,sp:42,r:50,dmg:28,xp:150,col:'#b5763c',boss:'LE CHÊNE MAUDIT',draw:(g,f)=>{for(const k of[-1,1]){poly(g,[[k*22,-8],[k*56,-30+(f?6:0)],[k*62,-18],[k*30,14]],'#8a5428');ink(g);ell(g,k*18,48,15,9,'#6d3f1c')}poly(g,[[-28,-34],[28,-34],[34,46],[-34,46]],'#a4662f');ink(g);for(const[x,y,r]of[[-30,-40,20],[0,-50,26],[30,-40,20]]){ell(g,x,y,r,r*.85,'#2f8a4e');ink(g)}eyes(g,0,-12,13,'#ff9d2e','#fff');poly(g,[[-20,10],[-10,18],[0,9],[10,18],[20,10],[12,30],[-12,30]],'#231303')}},
 shadow:{hp:7500,sp:52,r:52,dmg:32,xp:0,col:'#ff3da6',boss:'LA REINE DES OMBRES',draw:(g,f)=>{const s=f?5:0;poly(g,[[-52-s,52],[-30,-20],[0,-40],[30,-20],[52+s,52],[30,38],[14,56],[0,40],[-14,56],[-30,38]],'#2b0f45');ink(g);ell(g,0,-22,24,24,'#43206b');ink(g);for(const k of[-1,1]){poly(g,[[k*14,-40],[k*40,-62],[k*24,-28]],'#ff3da6');ell(g,k*9,-23,6,4,'#ff3da6');ell(g,k*44,6+(k>0?s:-s),10,10,'#ff3da6')}poly(g,[[-10,-6],[0,14],[10,-6]],'#ff3da6')}}
};
const IMG={
 altar:sprite(54,g=>{g.fillStyle='#6a4a8a';g.fillRect(-18,6,36,14);g.strokeStyle='#160f2e';g.lineWidth=2.5;g.strokeRect(-18,6,36,14);poly(g,[[0,-24],[10,-6],[0,6],[-10,-6]],'#ff3da6');ink(g);ell(g,-2,-10,3,5,'#ffd0ec')}),
 bolt:sprite(28,g=>{poly(g,[[13,0],[-2,-5],[-13,0],[-2,5]],'#ffe14a');ell(g,3,0,4,3,'#fff')}),
 fly:sprite(28,g=>{ell(g,0,0,9,9,'#ffb02e');ell(g,-2,-2,4,4,'#fff3b0')}),
 scythe:sprite(44,g=>{g.fillStyle='#dff6ff';g.beginPath();g.arc(0,0,19,.2,3.6);g.arc(4,3,13,3.4,.4,true);g.fill();ink(g)}),
 orb:sprite(28,g=>{ell(g,0,0,9,9,'#ff3da6');ell(g,0,0,4,4,'#fff')}),
 coin:sprite(20,g=>{ell(g,0,0,8,8,'#ffc933');ink(g);ell(g,0,0,3,5,'#fff0a8')}),
 heart:sprite(30,g=>{poly(g,[[0,11],[-12,-2],[-8,-10],[0,-5],[8,-10],[12,-2]],'#ff4763');ink(g)}),
 magnet:sprite(30,g=>{g.strokeStyle='#ff4763';g.lineWidth=7;g.beginPath();g.arc(0,-1,8,0,Math.PI);g.stroke();g.fillStyle='#fff';g.fillRect(-11.5,-9,7,6);g.fillRect(4.5,-9,7,6)}),
 bomb:sprite(30,g=>{ell(g,0,3,10,10,'#3b3355');ink(g);ell(g,-3,0,3,3,'#a9a0d0');ell(g,7,-9,4,4,'#ffb02e')}),
 chest:sprite(44,g=>{g.fillStyle='#b5763c';g.fillRect(-17,-6,34,20);g.strokeStyle='#160f2e';g.lineWidth=2.5;g.strokeRect(-17,-6,34,20);g.beginPath();g.ellipse(0,-6,17,11,0,Math.PI,TAU);g.fillStyle='#d99a4e';g.fill();ink(g);g.fillStyle='#ffd23f';g.fillRect(-4,-10,8,13);g.fillRect(-17,-7,34,4)})
};
const GEMS=['#49e6ff','#6dff7a','#ff6be8'].map(c=>sprite(28,g=>{g.lineJoin='round';const d=[[0,-11],[9,0],[0,11],[-9,0]];poly(g,d,c);g.strokeStyle='#160f2e';g.lineWidth=6;g.stroke();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();poly(g,d.map(([x,y])=>[x*.84,y*.84]),c);poly(g,[[0,-7],[4,0],[0,2],[-4,0]],'#ffffffcc')}));
// ---------- mondes ----------
const TILE=512;
const WORLDS=[
 {n:'Forêt ensorcelée',ic:'🌲',base:'#152b2c',blot:['#172f2f','#132728','#19322f'],tuft:['#224a3d','#1e4038'],stone:['#2c3547','#3a455a'],speck:'#6d6a8c',glow:'#1d7f9a',night:'8,4,30',fire:'#b8ff7a',hue:0,hp:1,dmg:1,coin:1,boss:['LE CRAPAUD ROI','LE CHÊNE MAUDIT','LA REINE DES OMBRES']},
 {n:'Toundra gelée',ic:'❄️',base:'#27405f',blot:['#2a4566','#243b58','#2d496a'],tuft:['#3d6189','#355579'],stone:['#4d6d94','#62839f'],speck:'#9fc4e8',glow:'#3a6fd0',night:'6,14,40',fire:'#e8f6ff',hue:150,hp:2,dmg:1.6,coin:1.5,boss:['LE CRAPAUD DE GIVRE','LE SAPIN FÉROCE','LA REINE DES NEIGES NOIRES']},
 {n:'Désert des sables',ic:'🏜️',base:'#5a3f2c',blot:['#5f432f','#543a28','#654833'],tuft:['#7a5a3a','#6d4f34'],stone:['#6e4d38','#86634a'],speck:'#c9a277',glow:'#b56a1d',night:'40,14,6',fire:'#ffd98a',hue:290,hp:3,dmg:2.1,coin:2.1,boss:['LE CRAPAUD DES DUNES','LE TOTEM DE PIERRE','LA SULTANE MAUDITE']},
 {n:'Volcan infernal',ic:'🌋',base:'#241a22',blot:['#281d26','#1f161d','#2d2028'],tuft:['#4a2a2a','#3d2326'],stone:['#372c36','#483a45'],speck:'#a8421f',glow:'#c23a10',night:'30,4,4',fire:'#ff8a3d',hue:240,hp:4.4,dmg:2.7,coin:3,boss:['LE CRAPAUD DE LAVE','LE CHÊNE ARDENT','L’IMPÉRATRICE DES FLAMMES']},
 {n:'Abysses marins',ic:'🌊',base:'#0f3a4a',blot:['#12414f','#0d3544','#154756'],tuft:['#1f6a6a','#1a5a60'],stone:['#2d5a66','#3d7480'],speck:'#7fe0d0',glow:'#0fa0a8',night:'2,16,34',fire:'#9ff6ff',hue:100,hp:6,dmg:3.3,coin:4,boss:['LE CRAPAUD ABYSSAL','LE CORAIL VIVANT','LA SIRÈNE DES OMBRES']},
 {n:'Cimetière oublié',ic:'🪦',base:'#23252e',blot:['#272a34','#1f212a','#2b2e38'],tuft:['#3f4a42','#353f38'],stone:['#4a4d5a','#5f6373'],speck:'#8f9a7a',glow:'#4f8f3a',night:'6,8,10',fire:'#b9ff9a',hue:200,hp:8,dmg:4,coin:5.2,boss:['LE CRAPAUD ZOMBIE','L’ARBRE AUX PENDULES','LA VEUVE SPECTRALE']},
 {n:'Cité céleste',ic:'☁️',base:'#4a4a7a',blot:['#52528a','#45457a','#5a5a90'],tuft:['#7a78b0','#6c6aa0'],stone:['#8a88c0','#a6a4d8'],speck:'#ffe9a0',glow:'#d0a020',night:'20,14,50',fire:'#fff3b0',hue:40,hp:10.5,dmg:4.8,coin:6.5,boss:['LE CRAPAUD DIVIN','LE COLOSSE D’IVOIRE','L’ARCHANGE DÉCHU']}];
function makeGround(w){return sprite(TILE,g=>{g.translate(-TILE/2,-TILE/2);g.fillStyle=w.base;g.fillRect(0,0,TILE,TILE);
  const wrap=(x,y,f)=>{for(const dx of[-TILE,0,TILE])for(const dy of[-TILE,0,TILE])f(x+dx,y+dy)};
  for(let i=0;i<50;i++){const x=rnd(0,TILE),y=rnd(0,TILE),r=rnd(22,60),c=pick(w.blot);wrap(x,y,(a,b)=>ell(g,a,b,r,r*.6,c))}
  for(let i=0;i<90;i++){const x=rnd(0,TILE),y=rnd(0,TILE);g.strokeStyle=pick(w.tuft);g.lineWidth=2;wrap(x,y,(a,b)=>{g.beginPath();g.moveTo(a-4,b-5);g.lineTo(a,b);g.lineTo(a+1,b-8);g.moveTo(a,b);g.lineTo(a+5,b-4);g.stroke()})}
  for(let i=0;i<20;i++){const x=rnd(0,TILE),y=rnd(0,TILE);wrap(x,y,(a,b)=>ell(g,a,b,2,2,w.speck))}
  for(let i=0;i<5;i++){const x=rnd(0,TILE),y=rnd(0,TILE),r=rnd(7,13);wrap(x,y,(a,b)=>{ell(g,a,b,r,r*.65,w.stone[0]);ell(g,a-r*.25,b-r*.2,r*.5,r*.28,w.stone[1])})}
})}
function makeTree(i){return sprite(150,g=>{ell(g,6,50,40,14,'#0006');
  if(i===4){for(const[x,h,c]of[[-22,60,'#d6567a'],[0,92,'#e8784a'],[24,52,'#b858c8']]){g.strokeStyle=c;g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(x,50);g.quadraticCurveTo(x-14,50-h/2,x+4,50-h);g.stroke();g.beginPath();g.moveTo(x-6,50-h/2);g.lineTo(x+14,40-h/2-12);g.stroke()}return}
  if(i===5){g.fillStyle='#6a6e80';g.beginPath();g.rect(-18,-6,36,56);g.fill();ell(g,0,-6,18,16,'#6a6e80');g.fillStyle='#3a3d4a';g.fillRect(-4,-12,8,30);g.fillRect(-12,-4,24,8);return}
  if(i===6){g.fillStyle='#d8d4ee';g.fillRect(-14,-36,28,86);g.fillStyle='#b4afd6';for(const x of[-9,0,9])g.fillRect(x-2,-36,4,86);g.fillStyle='#ffd766';g.fillRect(-22,-46,44,11);g.fillRect(-22,46,44,8);return}
  if(i===0){g.fillStyle='#3d281f';g.fillRect(-9,0,18,50);for(const[x,y,r,c]of[[-28,2,30,'#0f2c2a'],[28,0,30,'#0f2c2a'],[0,-22,40,'#143834'],[-14,-4,28,'#194540'],[16,-24,22,'#20544a']])ell(g,x,y,r,r*.85,c)}
  else if(i===1){g.fillStyle='#3d2a2a';g.fillRect(-7,30,14,20);for(let k=0;k<3;k++){const y=34-k*27,w=42-k*10;poly(g,[[-w,y],[0,y-40],[w,y]],'#1d4d66');poly(g,[[-w*.45,y-22],[0,y-40],[w*.45,y-22]],'#a8c8e0')}}
  else if(i===2){for(const[x,y,w,h]of[[-9,-40,18,90],[-34,-10,12,34],[-34,14,30,12],[22,-26,12,36],[6,0,28,12]]){g.fillStyle='#2f5a3a';g.beginPath();g.roundRect?g.roundRect(x,y,w,h,7):g.rect(x,y,w,h);g.fill()}}
  else{poly(g,[[-40,50],[-18,-30],[-4,0],[10,-48],[42,50]],'#1a1016');poly(g,[[8,-36],[14,-8],[6,10],[18,50],[10,50],[0,12],[8,-6]],'#ff5a1f')}
})}
function makeLamp(i){return sprite(46,g=>{ell(g,0,14,14,6,'#0006');
  if(i===0){g.fillStyle='#9a917c';g.fillRect(-4,0,8,15);g.beginPath();g.ellipse(0,1,16,13,0,Math.PI,TAU);g.fillStyle='#2f86a0';g.fill();ell(g,-6,-5,3,3,'#9fd8e6')}
  else if(i===1){poly(g,[[-8,14],[-12,-2],[-3,-16],[3,0],[9,-9],[12,14]],'#5d8fc4');poly(g,[[-3,-16],[3,0],[-3,8]],'#a9d4f2')}
  else if(i===2){ell(g,0,4,12,11,'#c9bda0');ell(g,-4,3,3,4,'#3a2a1c');ell(g,4,3,3,4,'#3a2a1c');g.fillStyle='#c9bda0';g.fillRect(-6,12,12,5)}
  else if(i===4){ell(g,0,6,13,10,'#d9a0c0');ell(g,0,3,6,6,'#fff');}
  else if(i===5){g.fillStyle='#55596a';g.fillRect(-3,-2,6,18);ell(g,0,-6,7,8,'#9dff7a')}
  else if(i===6){poly(g,[[0,-18],[5,-5],[17,-4],[7,4],[11,16],[0,9],[-11,16],[-7,4],[-17,-4],[-5,-5]],'#ffd766')}
  else{ell(g,0,10,15,7,'#3a2229');ell(g,0,8,10,4,'#ff7a1f');ell(g,0,7,5,2,'#ffd23f')}
})}
// monstres propres à chaque monde
const SKINS=[{},
 {slime:(g,f)=>{ell(g,0,7,13,11,'#fff');ink(g);ell(g,0,-8+(f?1:-1),10,9,'#fff');ink(g);eyes(g,0,-9,4,'#1a1030','#1a1030');poly(g,[[0,-6],[12,-4],[0,-3]],'#ff8a1f');ell(g,0,6,2,2,'#1a1030')},
  shroom:(g,f)=>{ell(g,0,2,15,19,'#23314f');ink(g);ell(g,0,7,9,13,'#fff');eyes(g,0,-7,5);poly(g,[[-4,-2],[0,3],[4,-2]],'#ffb02e');for(const k of[-1,1]){ell(g,k*16,4+(f?k*3:-k*3),4,10,'#23314f');ell(g,k*7,21,6,3,'#ffb02e')}}},
 {slime:(g,f)=>{for(const k of[-1,1]){for(let i=0;i<3;i++){g.strokeStyle='#b8431f';g.lineWidth=3;g.beginPath();g.moveTo(k*7,i*5);g.lineTo(k*(17+(f&&i%2?2:0)),i*7+2);g.stroke()}ell(g,k*13,-11,6,5,'#ff7a3d');ink(g)}ell(g,0,3,11,12,'#ff7a3d');ink(g);g.strokeStyle='#ff7a3d';g.lineWidth=5;g.beginPath();g.moveTo(0,-7);g.quadraticCurveTo(f?6:-6,-22,0,-19);g.stroke();eyes(g,0,2,4)},
  shroom:(g,f)=>{for(const[x,y,w,h]of[[-9,-20,18,40],[-21,-6+(f?-2:2),14,9],[7,-2+(f?2:-2),14,9]]){g.fillStyle='#4fae5a';g.beginPath();g.rect(x,y,w,h);g.fill();ink(g)}eyes(g,0,-7,4,'#ffe14a');poly(g,[[-6,3],[0,7],[6,3],[0,12]],'#1a1030');ell(g,0,-21,5,4,'#ff5d9a')}},
 {slime:(g,f)=>{poly(g,[[-14,10],[-11,-4],[-6,0],[-2,f?-20:-15],[4,-4],[9,f?-10:-15],[14,10],[0,16]],'#ff6a1f');ink(g);ell(g,0,7,8,7,'#ffd23f');eyes(g,0,5,4)},
  shroom:(g,f)=>{for(const k of[-1,1]){poly(g,[[k*8,-12],[k*20,-26],[k*15,-6]],'#f6e3c4');ink(g);poly(g,[[k*10,2],[k*25,f?-6:4],[k*16,12]],'#8a1f2e')}ell(g,0,2,14,17,'#d93a3a');ink(g);eyes(g,0,-3,5,'#ffe14a');poly(g,[[-7,7],[-3,11],[0,7],[3,11],[7,7],[0,15]],'#fff')}},
 {slime:(g,f)=>{g.beginPath();g.arc(0,-3,15,Math.PI,TAU);g.closePath();g.fillStyle='#ff9ad0';g.fill();ink(g);g.strokeStyle='#ffc6e4';g.lineWidth=3;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*5,-2);g.quadraticCurveTo(i*5+(f?5:-5),8,i*6,18);g.stroke()}eyes(g,0,-9,5)},
  shroom:(g,f)=>{for(const k of[-1,1]){ell(g,k*19,-7+(f?k*3:-k*3),8,7,'#ff5a4d');ink(g);g.strokeStyle='#ff5a4d';g.lineWidth=4;for(let i=0;i<3;i++){g.beginPath();g.moveTo(k*9,6+i*3);g.lineTo(k*20,11+i*5);g.stroke()}}ell(g,0,4,16,12,'#ff5a4d');ink(g);eyes(g,0,-3,6)}},
 {slime:(g,f)=>{poly(g,[[-13,18+(f?3:0)],[-13,-4],[-8,-15],[8,-15],[13,-4],[13,18-(f?3:0)],[6,11],[0,18],[-6,11]],'#d8f0ff');ink(g);ell(g,-5,-4,3,4,'#1a1030');ell(g,5,-4,3,4,'#1a1030');ell(g,0,5,3,4,'#1a1030')},
  shroom:(g,f)=>{poly(g,[[-9,0],[9,0],[12,20],[-12,20]],'#6a5a48');ink(g);ell(g,0,-8,13,12,'#8fbf6a');ink(g);eyes(g,-1,-9,5,'#ffe14a');poly(g,[[-6,-1],[7,-2],[3,3],[-4,2]],'#1a1030');for(const k of[-1,1]){g.fillStyle='#8fbf6a';g.fillRect(k>0?9:-22,(f?k*3:-k*3),13,6)}}},
 {slime:(g,f)=>{for(const k of[-1,1]){ell(g,k*16,-2+(f?-4:3),10,6,'#fff');ink(g)}ell(g,0,2,11,11,'#ffe28a');ink(g);eyes(g,0,1,4);g.strokeStyle='#ffd23f';g.lineWidth=2.5;g.beginPath();g.ellipse(0,-13,9,3,0,0,TAU);g.stroke()},
  shroom:(g,f)=>{ell(g,0,2,16,18,'#cfd2ee');ink(g);g.fillStyle='#ffd23f';g.fillRect(-14,-6,28,6);eyes(g,0,-3,6,'#49e6ff');poly(g,[[-6,-16],[0,-26-(f?3:0)],[6,-16]],'#ff4763');for(const k of[-1,1])ell(g,k*10,20,6,4,'#8a8db8')}}];
function hueShift(img,deg){if(!deg)return img;const c=document.createElement('canvas');c.width=c.height=img.width;c.u=img.u;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;
  const a=deg*Math.PI/180,co=Math.cos(a),si=Math.sin(a),m=[.213+co*.787-si*.213,.715-co*.715-si*.715,.072-co*.072+si*.928,.213-co*.213+si*.143,.715+co*.285+si*.14,.072-co*.072-si*.283,.213-co*.213-si*.787,.715-co*.715+si*.715,.072+co*.928+si*.072];
  for(let i=0;i<p.length;i+=4){const r=p[i],gg=p[i+1],b=p[i+2];p[i]=m[0]*r+m[1]*gg+m[2]*b;p[i+1]=m[3]*r+m[4]*gg+m[5]*b;p[i+2]=m[6]*r+m[7]*gg+m[8]*b}g.putImageData(d,0,0);return c}
let ground,TREE,LAMP,curWorld=-1;
const white=img=>{const c=document.createElement('canvas');c.width=c.height=img.width;c.u=img.u;const g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return c};
function loadWorld(i){if(i===curWorld)return;curWorld=i;const w=WORLDS[i];ground=makeGround(w);TREE=makeTree(i);LAMP=makeLamp(i);
  let b=0;for(const k in FOES){const f=FOES[k],s=f.boss?136:f.elite?84:58,own=SKINS[i][k];
    f.img=[0,1].map(n=>{const img=sprite(s,g=>(own||f.draw)(g,n));return own?img:hueShift(img,w.hue)});f.white=f.img.map(white);if(f.boss)f.boss=w.boss[b++]}}

const FIRE=sprite(20,g=>{ell(g,0,0,7,7,'#ff7a1f');ell(g,1,-1,3,3,'#fff3b0')});
const FURY={flyR:sprite(28,g=>{ell(g,0,0,9,9,'#ff2a4d');ell(g,-2,-2,4,4,'#ffd0d8')}),flyV:sprite(28,g=>{ell(g,0,0,9,9,'#b23cff');ell(g,-2,-2,4,4,'#f0d0ff')}),
 bolt:sprite(28,g=>{poly(g,[[14,0],[-2,-6],[-14,0],[-2,6]],'#ff3dc8');ell(g,3,0,4,3,'#fff')}),
 scythe:sprite(44,g=>{g.fillStyle='#ff4763';g.beginPath();g.arc(0,0,19,.2,3.6);g.arc(4,3,13,3.4,.4,true);g.fill();ink(g)})};
// ---------- armes et bonus ----------
const WEAP={
 bolt:{n:'Traits de lumière',ic:'✨',d:'Tire sur le monstre le plus proche',need:'haste',evo:'Pluie d’étoiles'},
 fly:{n:'Lucioles de feu',ic:'🔥',d:'Tournent autour de toi',need:'magnet',evo:'Couronne solaire'},
 zap:{n:'Foudre',ic:'⚡',d:'Frappe des monstres au hasard',need:'power',evo:'Orage furieux'},
 scythe:{n:'Faux de lune',ic:'🌙',d:'Traverse tout et revient',need:'boots',evo:'Faux jumelles'},
 nova:{n:'Onde de givre',ic:'❄️',d:'Repousse et ralentit autour de toi',need:'heart',evo:'Grand blizzard'},
 aura:{n:'Cercle de braise',ic:'⭕',d:'Brûle ce qui s’approche',need:'regen',evo:'Brasier éternel'},
 meteor:{n:'Météores',ic:'🌠',d:'Tombent du ciel et explosent',need:'power',evo:'Apocalypse'},
 tornado:{n:'Tornade',ic:'🌪️',d:'Aspire et lacère les monstres',need:'boots',evo:'Ouragan'},
 clone:{n:'Double d’ombre',ic:'👥',d:'Un double qui tire avec toi',need:'haste',evo:'Armée d’ombres'}};
const PASS={power:{n:'Puissance',ic:'💪',d:'+15 % de dégâts'},haste:{n:'Hâte',ic:'⏱️',d:'Armes 9 % plus rapides'},boots:{n:'Bottes',ic:'👟',d:'+10 % de vitesse'},heart:{n:'Grand cœur',ic:'❤️',d:'+25 PV max et soin'},magnet:{n:'Aimant',ic:'🧲',d:'Ramasse de plus loin'},regen:{n:'Sève',ic:'🌿',d:'Rend 0,8 PV par seconde'}};
const UPS=[['hp','❤️','Vitalité','+20 PV',10],['dmg','💪','Force','+10 % de dégâts',10],['armor','🛡️','Armure','−5 % de dégâts reçus',8],['spd','👟','Agilité','+4 % de vitesse',6],['mag','🧲','Attirance','+15 % de portée de ramassage',6],['regen','🌿','Vigueur','+0,3 PV par seconde',5],['start','⚔️','Arsenal','Arme de départ +1 niveau',3],['pet','🐉','Petit dragon','Il tire plus fort et plus vite',6],['gold','🪙','Fortune','+12 % de pièces',8],['rev','🕊️','Seconde chance','Revivre une fois par partie',1]];
const up=k=>ME.up[k]||0,heroLv=()=>1+UPS.reduce((n,u)=>n+up(u[0]),0);
const price=(k,l)=>k==='rev'?1200:k==='start'?600*(l+1):120+90*l;
// couleurs de furie (arme au niveau max)
const maxed=k=>(S.w[k]||0)>=5;

// ---------- partie ----------
const DUR=240;let S=null;
function newGame(){
  const H0=hero(),hp=Math.round((100+20*up('hp')+(H0.hp||0)+30*tl(2,0))*(1+gear('cape')/100)*(1+.1*ME.prestige));loadWorld(ME.lvl);heroColors();
  S={W:WORLDS[ME.lvl],D:DIFFS[ME.diff],wi:ME.lvl,st:ME.stage,di:ME.diff,relic:{},relicQ:0,marks:[],twist:[],clones:[],loot:[],evT:22,rush:0,freeze:0,buff:null,shieldT:0,t:0,x:0,y:0,hp,max:hp,vx:0,vy:0,face:1,inv:0,lv:1,xp:0,need:5,w:{[H0.w]:1+up('start')},H0,ult:0,ultNeed:90,pet:{x:-30,y:-30,cd:1,fetch:.5},bossKills:0,chests:0,ults:0,endless:ME.endless&&ME.wins>0,boost:1,bi:0,cd:{},evo:{},p:{},foes:[],shots:[],eshots:[],items:[],fx:[],nums:[],parts:[],kills:0,coins:0,spawn:0,events:[],
    state:'play',shake:0,msg:null,combo:0,comboT:0,revive:up('rev')>0,flash:0,queue:0,joy:null,zoom:1};
  for(let i=0;i<14;i++)S.items.push({type:'gem',v:1,x:rnd(-220,220),y:rnd(-220,220)});
  document.querySelectorAll('.screen').forEach(e=>e.classList.remove('on'));
  S.events=S.endless?[]:STAGES[S.st].map(e=>e.slice());S.finalT=S.endless?0:S.events[S.events.length-1][0];
  say(S.W.ic+' '+S.W.n+(S.endless?'':' · '+(S.st+1)),2.2);
}
const say=(t,d=1.6,c='#fff')=>S.msg={t,d,m:d,c};
const lv=k=>S.w[k]||0,pl=k=>S.p[k]||0;
const dmgMul=()=>(1+.15*pl('power'))*(1+.1*up('dmg'))*(1+(S.H0.dmg||0))*(1+gear('staff')/100)*(1+.1*ME.prestige)*(1+.1*tl(0,0))*(S.relic.rage&&S.hp<S.max/2?1.5:1),cdMul=()=>Math.pow(.91,pl('haste'))*Math.pow(.94,tl(3,1)),speed=()=>150*(1+.1*pl('boots'))*(1+.04*up('spd'))*(1+(S.H0.spd||0))*(1+gear('boots')/100)*(1+.06*tl(1,0))*(S.buff?.k==='luna'?1.35:1),pickR=()=>62*(1+.35*pl('magnet'))*(1+.15*up('mag'));

function spawn(type,x,y){
  const f=FOES[type];if(x===undefined){const a=rnd(0,TAU),d=Math.hypot(W,H)/2/SC+60;x=S.x+Math.cos(a)*d;y=S.y+Math.sin(a)*d}
  const k=f.boss?1:1+S.t/95+(S.t>150?(S.t-150)/70:0),hp=f.hp*(f.elite?1+S.t/110:k)*S.W.hp*S.boost*S.D.hp*(1+.18*S.st);
  const e={type,f,x,y,hp,max:hp,r:f.r,kx:0,ky:0,hit:0,slow:0,ph:rnd(0,9),atk:3,dash:0,ax:0,ay:0};S.foes.push(e);return e;
}
function spawner(dt){
  if(S.endless){S.boost=1+Math.pow(Math.max(0,S.t-210)/70,1.5);if(!S.events.length)S.events.push([S.t+45,['golem','toad','golem','ent','golem','shadow'][S.bi++%6]])}
  while(S.events.length&&S.t>=S.events[0][0]){const[,t]=S.events.shift(),e=spawn(t);if(!S.endless&&!S.events.length)e.final=true;if(FOES[t].boss){say('⚠ '+FOES[t].boss+' ⚠',2.5,'#ff5d73');snd('boss');S.shake=8}else say('Un golem approche !',1.6,'#8fe9ff')}
  S.spawn-=dt;const boss=S.foes.some(e=>e.f.boss);
  if(S.spawn<=0){
    S.spawn=.5;const cap=Math.min(280,(30+S.t*1.15)*(S.rush>0?1.6:1));if(S.foes.length<cap){
      let n=Math.round((2+S.t/22)*(boss?.5:1)*(S.rush>0?1.8:1));
      for(let i=0;i<n;i++){const r=Math.random();spawn(S.t>95&&r<.22?'skull':S.t>55&&r<.34?'shroom':S.t>22&&r<.55?'bat':'slime')}
    }
  }
  for(const m of[60,130,200])if(S.t>=m&&S.t-dt<m){say('ESSAIM !',1.5,'#c39bff');const type=m>150?'skull':'bat';for(let i=0;i<40;i++){const a=i/40*TAU;spawn(type,S.x+Math.cos(a)*360,S.y+Math.sin(a)*360)}}
}
const num=(x,y,v,c='#fff',s=13)=>{if(S.nums.length<60)S.nums.push({x:x+rnd(-8,8),y,v,c,s,t:.7})};
const part=(x,y,c,n,sp=140,life=.5)=>{for(let i=0;i<n&&S.parts.length<260;i++){const a=rnd(0,TAU),v=rnd(.3,1)*sp;S.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c,t:life*rnd(.5,1),m:life,s:rnd(2,5)})}};
function hurtFoe(e,d,kb=0,fx=S.x,fy=S.y,show=true){
  if(e.hp<=0)return;const crit=Math.random()<.1+.07*tl(3,0);d*=dmgMul()*(crit?2:1)*rnd(.9,1.1);e.hp-=d;e.hit=.09;snd('hit');
  if(show)num(e.x,e.y-e.r,Math.round(d),crit?'#ffd23f':'#fff',crit?19:13);
  if(kb&&!e.f.boss){const a=Math.atan2(e.y-fy,e.x-fx),k=e.f.elite?kb*.2:kb;e.kx+=Math.cos(a)*k;e.ky+=Math.sin(a)*k}
  if(e.hp<=0)die(e);
}
function drop(type,x,y,v){if(S.items.length>420&&type==='gem'){const g=S.items.find(i=>i.type==='gem');if(g){g.v+=v;return}}S.items.push({type,x,y,v})}
function die(e){
  const f=e.f;S.kills++;if(!S.ulting&&!S.buff&&!S.freeze)S.ult=Math.min(S.ultNeed,S.ult+(1+.15*tl(0,2))*(S.relic.glass?1.4:1));if(f.boss)S.bossKills++;
  if(tl(0,1)&&Math.random()<.025*tl(0,1))S.marks.push({x:e.x,y:e.y,t:.05,r:60,dmg:30});
  if(tl(1,1)&&Math.random()<.012*tl(1,1))S.hp=Math.min(S.max,S.hp+3);
  if(S.relic.vamp&&Math.random()<.02)S.hp=Math.min(S.max,S.hp+4);
  if(S.relic.boom&&S.kills%100===0){S.marks.push({x:S.x,y:S.y,t:.05,r:280,dmg:150});S.shake=12;say('💣 BOUM !',.8,'#ff9d2e')}
  if(f.loot){S.shake=8;say('JACKPOT ! 💰',1.4,'#ffd23f');for(let i=0;i<14;i++)drop('coin',e.x+rnd(-50,50),e.y+rnd(-50,50),3);return}S.combo++;S.comboT=1.6;part(e.x,e.y,f.col,f.boss?60:f.elite?30:7,f.boss?320:150,f.boss?1:.45);
  if([25,50,100,200,400,800].includes(S.combo))say('COMBO ×'+S.combo+' !',1.1,'#ffd23f');
  if(f.boss){S.shake=16;S.flash=.5;snd('boom');for(let i=0;i<14;i++)drop('coin',e.x+rnd(-60,60),e.y+rnd(-60,60),5);
    if(e.final||Math.random()<.35){const it=rollItem(S.wi+S.di*4+(e.final?1:0));S.loot.push(it);say(RAR[it.t][0].toUpperCase()+' ! '+SLOTS.find(x=>x[0]===it.k)[1],1.8,RAR[it.t][1])}
    if(e.final){S.state='winning';S.wait=1.6;say('L’AUBE SE LÈVE !',3,'#ffd23f');for(const o of S.foes)if(o!==e){part(o.x,o.y,o.f.col,4);o.hp=0}return}
    drop('chest',e.x,e.y,3);drop('heart',e.x+40,e.y);return}
  if(f.elite){if(Object.keys(S.relic).length<3&&S.kills>0)S.relicQ++;drop('chest',e.x,e.y,1);S.shake=8;snd('boom');return}
  drop('gem',e.x,e.y,f.xp);const r=Math.random();
  if(r<.07)drop('coin',e.x+10,e.y,1);else if(r<.076)drop('heart',e.x,e.y+8);else if(r<.079)drop('magnet',e.x,e.y+8);else if(r<.082)drop('bomb',e.x,e.y+8);
}
function hurt(d){
  if(S.inv>0||S.state!=='play')return;if(S.relic.shield&&S.shieldT<=0){S.shieldT=12;S.inv=1;say('🔰 Bloqué !',.7,'#8fe9ff');return}
  if(tl(2,1))S.marks.push({x:S.x,y:S.y,t:.05,r:120,dmg:25*tl(2,1)});
  d*=S.W.dmg*(1-.05*up('armor'))*Math.sqrt(S.boost)*S.D.dmg*(1+.12*S.st)*(S.relic.greed?1.2:1);S.hp-=d;S.inv=.6;S.shake=7;S.combo=0;snd('hurt');navigator.vibrate&&navigator.vibrate(25);num(S.x,S.y-30,'-'+Math.round(d),'#ff5d73',18);
  if(S.hp<=0){
    if(S.revive){S.revive=false;S.hp=S.max*.6;S.inv=2.5;S.flash=.7;say('SECONDE CHANCE !',2,'#8fffd0');for(const e of S.foes)if(!e.f.boss&&Math.hypot(e.x-S.x,e.y-S.y)<260)hurtFoe(e,9999,0,S.x,S.y,false)}
    else{S.hp=0;S.state='dying';S.wait=1.2;part(S.x,S.y,'#ff7b1c',50,260,1)}
  }
}
const near=(x,y,max=1e9)=>{let best=null,d=max*max;for(const e of S.foes){if(e.hp<=0)continue;const q=(e.x-x)**2+(e.y-y)**2;if(q<d){d=q;best=e}}return best};
function boom(x,y,r,dmg,c='#ff9d2e'){S.fx.push({k:'nova',x,y,r,t:.3,m:.3,c});part(x,y,c,10,220,.4);for(const e of S.foes)if(e.hp>0&&(e.x-x)**2+(e.y-y)**2<(r+e.r)**2)hurtFoe(e,dmg,140,x,y,false)}
const area=()=>S.relic.giant?1.3:1;
function weapons(dt){
  for(const k in S.w)if(S.w[k]>=5&&!S.fury?.[k]){(S.fury=S.fury||{})[k]=1;say('🔥 FURIE : '+WEAP[k].n+' !',2,'#ff5ce1');S.flash=.35;S.shake=10;snd('chest')}
  const cd=S.cd;for(const k in S.w)cd[k]=(cd[k]??.3)-dt;
  const E=S.evo;
  if(S.w.bolt&&cd.bolt<=0){const l=lv('bolt'),t=near(S.x,S.y,420);if(t){cd.bolt=(E.bolt?.28:.75-l*.04)*cdMul();const n=E.bolt?7:1+(l>=2)+(l>=4),a0=Math.atan2(t.y-S.y,t.x-S.x);
    for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*(E.bolt?.22:.14);S.shots.push({k:'bolt',x:S.x,y:S.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,t:1,dmg:11+l*3,pierce:E.bolt?4:l>=3?2:1,hit:new Set})}}}
  if(S.w.zap&&cd.zap<=0){const l=lv('zap'),pool=S.foes.filter(e=>e.hp>0&&Math.abs(e.x-S.x)<W/2/SC&&Math.abs(e.y-S.y)<H/2/SC);if(pool.length){cd.zap=(E.zap?.8:2.1-l*.18)*cdMul();snd('zap');S.shake=Math.max(S.shake,2);
    const n=E.zap?9:l+1;for(let i=0;i<n;i++){const t=pick(pool);S.fx.push({k:'zap',x:t.x,y:t.y,t:.22,m:.22,max:maxed('zap')});for(const e of S.foes)if((e.x-t.x)**2+(e.y-t.y)**2<(44+e.r)**2)hurtFoe(e,26+l*8,60,t.x,t.y)}}}
  if(S.w.scythe&&cd.scythe<=0){const l=lv('scythe'),t=near(S.x,S.y);cd.scythe=(2.2-l*.12)*cdMul();const a=t?Math.atan2(t.y-S.y,t.x-S.x):0,n=E.scythe?6:l>=4?3:l>=2?2:1;
    for(let i=0;i<n;i++){const b=a+i*TAU/n;S.shots.push({k:'scythe',x:S.x,y:S.y,vx:Math.cos(b)*430,vy:Math.sin(b)*430,ax:-Math.cos(b)*560,ay:-Math.sin(b)*560,t:1.6,dmg:18+l*7+(E.scythe?14:0),pierce:999,hit:new Set,s:E.scythe?1.4:1,back:false})}}
  if(S.w.nova&&cd.nova<=0){const l=lv('nova'),r=(E.nova?270:100+l*22)*area();cd.nova=(E.nova?2:3.4-l*.2)*cdMul();S.fx.push({k:'nova',x:S.x,y:S.y,r,t:.45,m:.45,c:maxed('nova')?'#d76bff':0});snd('ice');
    for(const e of S.foes)if((e.x-S.x)**2+(e.y-S.y)**2<(r+e.r)**2){e.slow=E.nova?3:1.6;hurtFoe(e,14+l*7,230)}}
  if(S.w.aura&&cd.aura<=0){const l=lv('aura'),r=auraR();cd.aura=.4*cdMul();for(const e of S.foes)if((e.x-S.x)**2+(e.y-S.y)**2<(r+e.r)**2)hurtFoe(e,(E.aura?20:4+l*2.2),18,S.x,S.y,Math.random()<.25)}
  if(S.w.meteor&&cd.meteor<=0){const l=lv('meteor'),pool=S.foes.filter(e=>e.hp>0&&Math.abs(e.x-S.x)<W/2/SC&&Math.abs(e.y-S.y)<H/2/SC);if(pool.length){cd.meteor=(E.meteor?1.1:3.2-l*.22)*cdMul();const n=E.meteor?7:1+(l>=2)+(l>=4);for(let i=0;i<n;i++){const t=pick(pool);S.marks.push({x:t.x+rnd(-20,20),y:t.y+rnd(-20,20),t:.7+i*.08,r:(70+l*6)*area()*(E.meteor?1.2:1),dmg:45+l*18})}}}
  if(S.w.tornado&&cd.tornado<=0){const l=lv('tornado'),t=near(S.x,S.y,380);if(t){cd.tornado=(E.tornado?2.2:4.5-l*.3)*cdMul();const n=E.tornado?3:1+(l>=4),a0=Math.atan2(t.y-S.y,t.x-S.x);for(let i=0;i<n;i++){const a=a0+i*TAU/n;S.twist.push({x:S.x,y:S.y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,t:2.4+l*.2,tick:0,r:(44+l*5)*area(),dmg:7+l*3})}snd('ice')}}
  if(S.w.clone){const l=lv('clone'),n=E.clone?4:1+(l>=4);S.clones=[];for(let i=0;i<n;i++){const a=-S.t*.9+i*TAU/n;S.clones.push([S.x+Math.cos(a)*105,S.y+Math.sin(a)*105])}
    if(cd.clone<=0){cd.clone=(E.clone?.45:1-l*.08)*cdMul();for(const[x,y]of S.clones){const t=near(x,y,330);if(t){const a=Math.atan2(t.y-y,t.x-x);S.shots.push({k:'bolt',x,y,vx:Math.cos(a)*470,vy:Math.sin(a)*470,t:1,dmg:9+l*4,pierce:1+(l>=3),hit:new Set})}}}}
  for(const m of S.marks){m.t-=dt;if(m.t<=0){boom(m.x,m.y,m.r,m.dmg,maxed('meteor')?'#c04bff':'#ff9d2e');S.shake=Math.max(S.shake,4);snd('boom')}}S.marks=S.marks.filter(m=>m.t>0);
  for(const v of S.twist){v.t-=dt;v.x+=v.vx*dt;v.y+=v.vy*dt;v.tick-=dt;const hit=v.tick<=0;if(hit)v.tick=.25;for(const e of S.foes){const dx=v.x-e.x,dy=v.y-e.y,d=Math.hypot(dx,dy);if(d<v.r+e.r+30&&!e.f.boss&&!e.f.elite&&d>4){e.x+=dx/d*90*dt;e.y+=dy/d*90*dt}if(hit&&e.hp>0&&d<v.r+e.r)hurtFoe(e,v.dmg,0,v.x,v.y,Math.random()<.3)}}S.twist=S.twist.filter(v=>v.t>0);
  if(S.w.fly){const l=lv('fly'),n=E.fly?8:1+l,rad=E.fly?105:68+l*5;S.flies=[];for(let i=0;i<n;i++){const a=S.t*(E.fly?3.6:2.9)+i*TAU/n,x=S.x+Math.cos(a)*rad,y=S.y+Math.sin(a)*rad;S.flies.push([x,y]);
    for(const e of S.foes)if(e.hp>0&&(e.x-x)**2+(e.y-y)**2<(e.r+11)**2&&!(e.flyT>S.t)){e.flyT=S.t+.35;hurtFoe(e,(E.fly?30:9+l*4),120)}}}
}
const auraR=()=>(S.evo.aura?150:58+lv('aura')*13)*(S.relic.giant?1.3:1);

function bossAI(e,dt,dx,dy,d){
  e.atk-=dt;if(e.atk>0)return;
  const ring=(n,sp,off=0)=>{for(let i=0;i<n;i++){const a=i/n*TAU+off;S.eshots.push({x:e.x,y:e.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:5,dmg:e.f.dmg*.6})}snd('zap')};
  e.n=(e.n||0)+1;
  if(e.type==='toad'){if(e.n%2){e.dash=1.4;e.ax=dx/d;e.ay=dy/d}else ring(12,130,rnd(0,1));e.atk=3.2}
  else if(e.type==='ent'){if(e.n%3===0){for(let i=0;i<8;i++){const a=i/8*TAU;spawn('shroom',e.x+Math.cos(a)*90,e.y+Math.sin(a)*90)}}else{ring(16,140,e.n*.2)}e.atk=2.8}
  else{const m=e.n%3;if(m===0){for(let i=0;i<14;i++)spawn('bat',e.x+rnd(-80,80),e.y+rnd(-80,80))}else if(m===1){ring(20,150,e.n*.15);S.later=[.45,()=>e.hp>0&&ring(20,150,e.n*.15+.16)]}else{e.dash=1.5;e.ax=dx/d;e.ay=dy/d}e.atk=2.5}
}
function xpGain(v){S.xp+=v*(S.relic.xp?1.35:1);while(S.xp>=S.need){S.xp-=S.need;S.lv++;S.need=Math.round(4+S.lv*2.6+S.lv*S.lv*.1);S.queue++}}
function options(){
  const o=[];
  for(const k in WEAP){const l=lv(k),w=WEAP[k];
    if(l>=5&&!S.evo[k]&&pl(w.need))o.push({evo:1,k,ic:'🌟',n:w.evo,d:'ÉVOLUTION de '+w.n,tag:'ÉVOLUTION',go:()=>S.evo[k]=true});
    else if(l<5&&(l||Object.keys(S.w).length<5))o.push({k,ic:w.ic,n:w.n,d:w.d+(l?'':' · évolue avec '+PASS[w.need].ic),tag:l?'Niv. '+(l+1):'NOUVEAU',go:()=>S.w[k]=l+1})}
  for(const k in PASS){const l=pl(k),p=PASS[k];const link=Object.keys(S.w).find(w=>WEAP[w].need===k&&!S.evo[w]);
    if(l<5&&(l||Object.keys(S.p).length<4))o.push({k,ic:p.ic,n:p.n,d:p.d+(link&&!l?' · fait évoluer '+WEAP[link].ic:''),tag:l?'Niv. '+(l+1):'NOUVEAU',go:()=>{S.p[k]=l+1;if(k==='heart'){S.max+=25;S.hp=Math.min(S.max,S.hp+50)}}})}
  if(!o.length)o.push({ic:'🍗',n:'Festin',d:'Rend 40 PV',tag:'',go:()=>S.hp=Math.min(S.max,S.hp+40)},{ic:'🪙',n:'Butin',d:'+30 pièces',tag:'',go:()=>S.coins+=30});
  return o.sort(()=>Math.random()-.5).sort((a,b)=>(b.evo||0)-(a.evo||0));
}
const card=(o,cls='')=>{const b=document.createElement('button');b.className='card '+(o.evo?'evo ':'')+cls;b.innerHTML=`<span class="ic">${o.ic}</span><span><b>${o.n}</b>${o.d}</span><i>${o.tag||''}</i>`;return b};
function showCards(title,list,onpick){
  S.state='menu';S.joy=null;$('lvlT').textContent=title;const C=$('choices');C.innerHTML='';const at=performance.now();
  for(const o of list){const b=card(o);b.onclick=()=>{if(performance.now()-at<350)return;$('lvl').classList.remove('on');S.state='play';onpick(o)};C.appendChild(b)}
  $('lvl').classList.add('on');
}
function levelUp(){S.queue--;snd('level');showCards('NIVEAU '+S.lv+' !',options().slice(0,3),o=>{o.go();S.fx.push({k:'nova',x:S.x,y:S.y,r:150,t:.45,m:.45,c:'#ffd23f'});for(const e of S.foes)if(!e.f.boss&&Math.hypot(e.x-S.x,e.y-S.y)<150){const a=Math.atan2(e.y-S.y,e.x-S.x);e.kx+=Math.cos(a)*320;e.ky+=Math.sin(a)*320}S.inv=Math.max(S.inv,.5)})}
function openChest(base){
  snd('chest');S.chests++;const r=Math.random(),n=base>1?(r<.35?5:3):(r<.08?5:r<.3?3:1),got=[];
  for(let i=0;i<n;i++){const o=options()[0];o.go();got.push(o)}
  const c=20*n;S.coins+=c;
  showCards(n===5?'💎 JACKPOT ×5 !':n===3?'✨ COFFRE ×3 !':'🎁 COFFRE',[...got,{ic:'🪙',n:'+'+c+' pièces',d:'Toucher pour continuer',tag:'OK'}],()=>{});
  const kids=$('choices').children;[...kids].forEach((b,i)=>{b.style.visibility='hidden';setTimeout(()=>{b.style.visibility='visible';snd('coin')},180*i)});
}

function pet(dt){
  const P=S.pet,l=up('pet'),a=S.t*1.4,tx=S.x+Math.cos(a)*52,ty=S.y-30+Math.sin(a*1.7)*18,k=1-Math.pow(.01,dt);P.x+=(tx-P.x)*k;P.y+=(ty-P.y)*k;
  P.cd-=dt;if(P.cd<=0){const t=near(P.x,P.y,300);if(t){P.cd=1.1-l*.11;const b=Math.atan2(t.y-P.y,t.x-P.x);S.shots.push({k:'fire',x:P.x,y:P.y,vx:Math.cos(b)*380,vy:Math.sin(b)*380,t:1,dmg:9+l*6,pierce:1+(l>=3),hit:new Set})}}
  P.fetch-=dt;if(P.fetch<=0){P.fetch=.35-l*.03;let best=null,bd=380**2;for(const it of S.items)if(!it.pull&&(it.type==='gem'||it.type==='coin')){const d=(it.x-S.x)**2+(it.y-S.y)**2;if(d<bd){bd=d;best=it}}if(best){best.pull=160;part(best.x,best.y,'#52e8bd',3,60,.3)}}
}
function ultimate(){
  if(!S||S.state!=='play'||S.ult<S.ultNeed)return;S.ult=0;S.ultNeed=Math.round(S.ultNeed*1.25);S.ults++;
  if(ME.hero){S.flash=.5;S.shake=14;S.inv=2;snd('chest');snd('boom');navigator.vibrate&&navigator.vibrate([40,30,80]);
    if(ME.hero===1){S.buff={k:'luna',t:6+2*tl(1,2),tick:0};say('🌙 DANSE LUNAIRE !',1.6,'#8fd8ff')}else if(ME.hero===2){S.buff={k:'quake',t:1.6,tick:0};say('🌋 SÉISME !',1.6,'#ffb02e')}else{S.freeze=4+1.5*tl(3,2);S.eshots=[];say('❄️ TEMPS FIGÉ !',1.6,'#8fe9ff')}return}
  S.ulting=true;S.flash=.8;S.shake=20;S.inv=1.6;snd('boom');snd('chest');navigator.vibrate&&navigator.vibrate([40,30,80]);say('☄️ SUPERNOVA !',1.6,'#ffd23f');
  for(const[r,c]of[[200,'#fff'],[340,'#ffd23f'],[480,'#ff5ce1']])S.fx.push({k:'nova',x:S.x,y:S.y,r,t:.8,m:.8,c});
  const R=Math.hypot(W,H)/2/SC+40;for(const e of S.foes)if(Math.hypot(e.x-S.x,e.y-S.y)<R)hurtFoe(e,e.f.boss?e.max*.12/dmgMul():e.f.elite?e.max*.7/dmgMul():1e7,0,S.x,S.y,false);
  S.eshots=[];S.ulting=false;
}
function showRelics(){S.relicQ--;const list=RELICS.filter(r=>!S.relic[r[0]]).sort(()=>Math.random()-.5).slice(0,3);if(!list.length)return;snd('chest');
  showCards('🏺 RELIQUE !',list.map(r=>({k:r[0],ic:r[1],n:r[2],d:r[3],tag:'RELIQUE',evo:1})),o=>{S.relic[o.k]=1;S.inv=1})}
function events(dt){
  S.rush-=dt;S.evT-=dt;if(S.evT>0||S.foes.some(e=>e.f.boss))return;S.evT=rnd(28,42);const r=Math.random(),a=rnd(0,TAU);
  if(r<.4){const e=spawn('goblin',S.x+Math.cos(a)*200,S.y+Math.sin(a)*200);e.life=13;say('💰 GOBELIN AU TRÉSOR !',1.8,'#ffd23f');snd('coin')}
  else if(r<.7){S.items.push({type:'altar',v:0,x:S.x+Math.cos(a)*190,y:S.y+Math.sin(a)*190});say('⛩️ Un autel apparaît…',1.8,'#ff5ce1')}
  else{for(let i=0;i<45;i++)S.items.push({type:'gem',v:i%9?1:3,x:S.x+rnd(-200,200),y:S.y+rnd(-300,300)});say('💎 PLUIE DE CRISTAUX !',1.8,'#49e6ff');snd('chest');S.flash=.3}
}
function altar(){showCards('⛩️ AUTEL MAUDIT',[{ic:'👹',n:'Accepter le défi',d:'25 s de horde, +150 pièces',tag:'RISQUÉ',evo:1,go:()=>{S.rush=25;S.coins+=150;say('LA HORDE ARRIVE !',1.6,'#ff5d73')}},{ic:'🕊️',n:'Passer son chemin',d:'Rend 20 PV',tag:'SAFE',go:()=>S.hp=Math.min(S.max,S.hp+20)}],o=>o.go())}
function buffs(dt){
  S.shieldT-=dt;S.freeze=Math.max(0,S.freeze-dt);const b=S.buff;
  if(S.freeze>0){S.zt=(S.zt||0)-dt;if(S.zt<=0){S.zt=.25;const t=pick(S.foes);if(t){S.fx.push({k:'zap',x:t.x,y:t.y,t:.2,m:.2,max:1});boom(t.x,t.y,60,80,'#8fe9ff');snd('zap')}}}
  if(!b)return;b.t-=dt;b.tick-=dt;
  if(b.k==='luna'){S.inv=Math.max(S.inv,.1);if(b.tick<=0){b.tick=.18;for(let i=0;i<3;i++){const a=S.t*5+i*TAU/3;S.shots.push({k:'scythe',x:S.x,y:S.y,vx:Math.cos(a)*470,vy:Math.sin(a)*470,ax:-Math.cos(a)*520,ay:-Math.sin(a)*520,t:1.5,dmg:40,pierce:999,hit:new Set,s:1.2,back:false})}}}
  else if(b.k==='quake'&&b.tick<=0){b.tick=.5;boom(S.x,S.y,300,90,'#c9a050');S.shake=18;snd('boom');for(const e of S.foes)if(Math.hypot(e.x-S.x,e.y-S.y)<340)e.stun=(e.f.boss?1:2.5)+tl(2,2)}
  if(b.t<=0)S.buff=null;
}
function update(dt){
  if(S.later){S.later[0]-=dt;if(S.later[0]<=0){S.later[1]();S.later=null}}
  if(S.state==='dying'||S.state==='winning'){S.wait-=dt;tickFx(dt);if(S.wait<=0)finish(S.state==='winning');return}
  S.t+=dt;S.inv-=dt;S.comboT-=dt;if(S.comboT<=0)S.combo=0;
  S.x+=S.vx*speed()*dt;S.y+=S.vy*speed()*dt;if(S.vx)S.face=S.vx<0?-1:1;
  S.hp=Math.min(S.max,S.hp+(.8*pl('regen')+.3*up('regen'))*dt);
  spawner(dt);events(dt);buffs(dt);
  const F=S.foes;
  for(const e of F){if(e.hp<=0)continue;e.hit-=dt;e.slow-=dt;const dx=S.x-e.x,dy=S.y-e.y,d=Math.hypot(dx,dy)||1;
    if(e.stun>0||S.freeze>0){e.stun-=dt;e.x+=e.kx*dt*.2;e.y+=e.ky*dt*.2;e.kx*=.9;e.ky*=.9;continue}
    if(e.f.loot){e.life-=dt;const a=Math.atan2(-dy,-dx)+Math.sin(S.t*3+e.ph)*.9,v=d<260?e.f.sp:40;e.x+=Math.cos(a)*v*dt;e.y+=Math.sin(a)*v*dt;if(e.life<=0){e.hp=0;say('Le gobelin s’est enfui…',1.2)}continue}
    if(S.di&&!e.f.boss&&(e.type==='skull'||e.type==='shroom')){e.atk-=dt;if(e.atk<=0&&d<300){e.atk=S.di>1?2.6:4.5;S.eshots.push({x:e.x,y:e.y,vx:dx/d*120,vy:dy/d*120,t:3,dmg:e.f.dmg*.6})}}
    if(S.di>1&&e.type==='bat'){e.atk-=dt;if(e.atk<=0&&d<220){e.atk=3;e.kx+=dx/d*420;e.ky+=dy/d*420}}
    if(e.f.boss)bossAI(e,dt,dx,dy,d);
    let sp=e.f.sp*(e.slow>0?.45:1)*(S.t>180&&!e.f.boss?1.18:1)*(S.t>300&&e.f.boss&&!S.endless?2:1);
    if(e.dash>0){e.dash-=dt;if(e.dash<.9){e.x+=e.ax*300*dt;e.y+=e.ay*300*dt}}
    else{e.x+=dx/d*sp*dt;e.y+=dy/d*sp*dt}
    e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=Math.pow(.004,dt);e.ky*=Math.pow(.004,dt);
    if(d>900&&!e.f.boss&&!e.f.elite){const a=rnd(0,TAU),q=Math.hypot(W,H)/2/SC+60;e.x=S.x+Math.cos(a)*q;e.y=S.y+Math.sin(a)*q}
    else if((e.f.boss||e.f.elite)&&d>1100){e.x=S.x-dx/d*-500;e.y=S.y-dy/d*-500}
    if(d<e.r+11)hurt(e.f.dmg)
  }
  // les monstres se poussent entre eux (grille)
  const grid=new Map;for(const e of F){const k=(e.x>>6)*10007+(e.y>>6);let c=grid.get(k);if(!c)grid.set(k,c=[]);if(c.length<6){for(const o of c){const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy),m=(e.r+o.r)*.8;if(d<m&&d>.01){const p=(m-d)/d*.25;if(!e.f.boss){e.x+=dx*p;e.y+=dy*p}if(!o.f.boss){o.x-=dx*p;o.y-=dy*p}}}c.push(e)}}
  weapons(dt);pet(dt);
  for(const s of S.shots){s.t-=dt;if(s.k==='scythe'){s.vx+=s.ax*dt;s.vy+=s.ay*dt;if(!s.back&&s.vx*s.ax+s.vy*s.ay>0){s.back=true;s.hit.clear()}}
    s.x+=s.vx*dt;s.y+=s.vy*dt;const rr=s.k==='scythe'?22*s.s:8;
    for(const e of F){if(s.pierce<=0)break;if(e.hp>0&&!s.hit.has(e)&&(e.x-s.x)**2+(e.y-s.y)**2<(e.r+rr)**2){s.hit.add(e);s.pierce--;hurtFoe(e,s.dmg,90,s.x-s.vx*.05,s.y-s.vy*.05)}}
    if(s.pierce<=0)s.t=0}
  S.shots=S.shots.filter(s=>s.t>0);
  for(const s of S.eshots){if(S.freeze>0)continue;s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if((s.x-S.x)**2+(s.y-S.y)**2<324){hurt(s.dmg);s.t=0}}
  S.eshots=S.eshots.filter(s=>s.t>0);
  S.foes=S.foes.filter(e=>e.hp>0);
  const R=pickR();let chest=null;
  for(const it of S.items){const dx=S.x-it.x,dy=S.y-it.y,d=Math.hypot(dx,dy)||1;
    if(it.type!=='chest'&&it.type!=='altar'&&(d<R||it.pull)){it.pull=(it.pull||120)+900*dt;it.x+=dx/d*Math.min(d,it.pull*dt);it.y+=dy/d*Math.min(d,it.pull*dt)}
    if(d<(it.type==='chest'||it.type==='altar'?34:18)&&!chest&&!S.altar){it.done=true;
      if(it.type==='gem'){xpGain(it.v);snd('gem')}else if(it.type==='coin'){S.coins+=it.v;snd('coin')}
      else if(it.type==='heart'){S.hp=Math.min(S.max,S.hp+30);num(S.x,S.y-30,'+30','#6dff7a',20);snd('level')}
      else if(it.type==='magnet'){for(const o of S.items)if(o.type==='gem'||o.type==='coin')o.pull=400;say('AIMANT !',1,'#8fe9ff')}
      else if(it.type==='bomb'){S.flash=.6;S.shake=14;snd('boom');for(const e of S.foes)if(!e.f.boss&&Math.hypot(e.x-S.x,e.y-S.y)<Math.hypot(W,H)/2/SC)hurtFoe(e,e.f.elite?200:9999,0,S.x,S.y,false)}
      else if(it.type==='altar')S.altar=true;else chest=it}}
  S.items=S.items.filter(i=>!i.done);
  tickFx(dt);
  if(S.state!=='play')return;
  if(chest)openChest(chest.v);else if(S.altar){S.altar=false;altar()}else if(S.relicQ>0)showRelics();else if(S.queue>0)levelUp();
}
function tickFx(dt){
  for(const f of S.fx)f.t-=dt;S.fx=S.fx.filter(f=>f.t>0);
  for(const n of S.nums){n.t-=dt;n.y-=40*dt}S.nums=S.nums.filter(n=>n.t>0);
  for(const p of S.parts){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.93;p.vy*=.93}S.parts=S.parts.filter(p=>p.t>0);
  S.shake*=Math.pow(.01,dt);S.flash-=dt;if(S.msg){S.msg.d-=dt;if(S.msg.d<=0)S.msg=null}
}
function finish(win){
  S.state='over';let gain=Math.round((S.coins*(S.relic.greed?2:1)+S.kills/12+S.t/4+(win?300:0))*(1+.12*up('gold'))*S.W.coin*S.D.coin*(1+gear('ring')/100)*(1+.2*ME.prestige));
  let mask=0,bonus=0;if(win&&!S.endless){mask=1|(S.hp>=S.max/2?2:0)|(S.kills>=GOAL[S.st]?4:0);const k=S.di+'_'+S.wi,a=prog(S.di,S.wi).slice(),old=a[S.st];a[S.st]=old|mask;ME.prog[k]=a;
    bonus=Math.round((starsOf(a[S.st])-starsOf(old))*80*S.W.coin*S.D.coin);gain+=bonus;if(mask&4&&!(old&4))S.loot.push(rollItem(S.wi+S.di*4+1))}

  ME.coins+=gain;ME.best=Math.max(ME.best,S.kills);if(win)ME.wins++;if(S.endless)ME.bestT=Math.max(ME.bestT||0,S.t|0);progressMissions();save('br-save',ME);wallet();
  $('endT').textContent=win?'🌅 VICTOIRE !':S.endless?'♾️ Fin de course':'💀 La nuit a gagné';
  $('again').textContent=win&&!S.endless&&(S.st<4||S.wi<6)?'SUIVANT ▶':'REJOUER';S.won=win;const s=Math.floor(S.t);
  $('endS').innerHTML=`Temps : ${s/60|0}:${String(s%60).padStart(2,'0')}<br>Monstres vaincus : ${S.kills}<br>Niveau ${S.lv}`+(win&&!S.endless?`<br><span style="font-size:34px">${[1,2,4].map(b=>mask&b?'⭐':'☆').join(' ')}</span><br><small>⭐ victoire · ⭐ 50 % de vie · ⭐ ${GOAL[S.st]} monstres</small>${bonus?`<br><b style="color:#ffd166">Bonus étoiles +${bonus} 🪙</b>`:''}`:'')+S.loot.map(i=>`<br><b style="color:${RAR[i.t][1]}">${SLOTS.find(x=>x[0]===i.k)[1]} ${SLOTS.find(x=>x[0]===i.k)[2]} ${RAR[i.t][0]}</b>`).join('')+(win||S.endless?'':'<br>Renforce ton perso et reviens !');
  $('end').classList.add('on');let n=0;const iv=setInterval(()=>{n=Math.min(gain,n+Math.ceil(gain/30));$('endC').textContent='+'+n+' 🪙';snd('coin');if(n>=gain)clearInterval(iv)},50);
}

// ---------- affichage ----------
const hash=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
function text(t,x,y,s,c='#fff',al='center'){ctx.font=`900 ${s}px -apple-system,system-ui,sans-serif`;const w=ctx.measureText(t).width;if(al==='center'&&w>W-20){s*=(W-20)/w;ctx.font=`900 ${s}px -apple-system,system-ui,sans-serif`}ctx.textAlign=al;ctx.lineJoin='round';ctx.lineWidth=s/4.5;ctx.strokeStyle='#160f2e';ctx.strokeText(t,x,y);ctx.fillStyle=c;ctx.fillText(t,x,y)}
function bar(x,y,w,h,k,c,bg='#000a'){ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-2,y-2,w+4,h+4,h/2+2):ctx.rect(x-2,y-2,w+4,h+4);ctx.fill();if(k>0){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,Math.max(h,w*Math.min(1,k)),h,h/2):ctx.rect(x,y,w*k,h);ctx.fill()}}
let dark,darkKey;
function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#152b2c';ctx.fillRect(0,0,W,H);if(!S)return;
  const T=S.t,sh=S.shake,ox=W/2+rnd(-sh,sh),oy=H/2+rnd(-sh,sh);
  ctx.save();ctx.translate(ox,oy);ctx.scale(SC,SC);ctx.translate(-S.x,-S.y);
  const hw=W/2/SC+90,hh=H/2/SC+110,x0=S.x-hw,x1=S.x+hw,y0=S.y-hh,y1=S.y+hh;
  for(let x=Math.floor(x0/TILE)*TILE;x<x1;x+=TILE)for(let y=Math.floor(y0/TILE)*TILE;y<y1;y+=TILE)ctx.drawImage(ground,x,y,TILE+1,TILE+1);
  const see=(x,y,m=60)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  const trees=[];ctx.globalCompositeOperation='lighter';
  for(let i=Math.floor(x0/300)-1;i<=x1/300+1;i++)for(let j=Math.floor(y0/300)-1;j<=y1/300+1;j++){const h=hash(i,j),x=i*300+hash(j,i)*220,y=j*300+hash(i+9,j)*220;if(h<.3)trees.push([x,y]);else if(h<.55){put(glow(S.W.glow,70),x,y,.6+.1*Math.sin(T*2+h*40));ctx.globalCompositeOperation='source-over';put(LAMP,x,y);ctx.globalCompositeOperation='lighter'}}
  if(S.w.aura){const r=auraR(),mx=maxed('aura');put(glow(mx?'#7a18c9':'#a8460f',100),S.x,S.y,r/100*1.15);ctx.strokeStyle=mx?'#e45cff':'#ff8a2e';ctx.lineWidth=mx?5:3;ctx.setLineDash([14,10]);ctx.lineDashOffset=-T*60;ctx.beginPath();ctx.arc(S.x,S.y,r,0,TAU);ctx.stroke();ctx.setLineDash([])}
  put(glow('#6a4a16',150),S.x,S.y);
  if(eqR('staff')>0||ME.prestige)put(glow(eqR('staff')>0?RAR[eqR('staff')][1]+'88':'#ffd23f88',46),S.x,S.y+4,1+.12*Math.sin(T*4));
  for(const m of S.marks){ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#ff9d2e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(m.x,m.y,m.r*Math.max(0,1-m.t),0,TAU);ctx.stroke();ctx.globalCompositeOperation='lighter';if(m.t<.7){put(glow('#ff7a1f',26),m.x+m.t*140,m.y-m.t*420,1.2);put(IMG.orb,m.x+m.t*140,m.y-m.t*420,1.3)}}
  for(const it of S.items)if(it.type==='chest')put(glow('#c98a00',60),it.x,it.y,1+.2*Math.sin(T*6));
  ctx.globalCompositeOperation='source-over';
  for(const it of S.items){if(!see(it.x,it.y))continue;const b=Math.sin(T*5+it.x)*2;
    const gi=it.v>=20?2:it.v>=3?1:0,big=it.type!=='gem'&&it.type!=='coin';
    ctx.globalCompositeOperation='lighter';put(glow(it.type==='gem'?['#0b7f99','#158a2a','#a0188a'][gi]:it.type==='coin'?'#9a6a00':'#b8b8ff',big?34:18),it.x,it.y+b,1+.15*Math.sin(T*6+it.y));ctx.globalCompositeOperation='source-over';
    if(big){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(it.x,it.y+b,19+2*Math.sin(T*6),0,TAU);ctx.stroke()}
    put(it.type==='gem'?GEMS[gi]:IMG[it.type],it.x,it.y+b,it.type==='gem'?(gi===2?1.35:1):it.type==='coin'?1.25:1.15)}
  ctx.fillStyle='#0005';for(const e of S.foes)if(see(e.x,e.y)){ctx.beginPath();ctx.ellipse(e.x,e.y+e.r,e.r,e.r*.35,0,0,TAU);ctx.fill()}
  ctx.beginPath();ctx.ellipse(S.x,S.y+22,15,5,0,0,TAU);ctx.fill();
  const order=S.foes.filter(e=>see(e.x,e.y)).sort((a,b)=>a.y-b.y);
  const drawHero=()=>{if(S.state==='dying')return;if(S.inv>0&&(S.inv*14|0)%2)return;const moving=S.vx||S.vy;put(HERO[moving?(T*9|0)%2:0],S.x,S.y-(moving?Math.abs(Math.sin(T*14))*3:0),1,0,S.face<0)};
  let heroDone=false;
  for(const e of order){if(!heroDone&&e.y>S.y){drawHero();heroDone=true}
    if(e.dash>.9){ctx.strokeStyle='#ff3d5d99';ctx.lineWidth=e.r*1.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+e.ax*270,e.y+e.ay*270);ctx.stroke()}
    const fr=((T*6+e.ph)|0)%2,flash=e.hit>0&&!e.f.boss;put((flash?e.f.white:e.f.img)[fr],e.x,e.y,e.hit>0&&e.f.boss?1.04:1,0,e.x>S.x);
    if(e.slow>0){ctx.fillStyle='#8fe9ff55';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,TAU);ctx.fill()}
    if(e.f.elite&&e.hp<e.max)bar(e.x-26,e.y-e.r-22,52,5,e.hp/e.max,'#8fe9ff')}
  if(!heroDone)drawHero();
  put(DRAGON[(T*7|0)%2],S.pet.x,S.pet.y,1,0,false);
  for(const[x,y]of trees){ctx.globalAlpha=Math.hypot(x-S.x,y-30-S.y)<80?.28:1;put(TREE,x,y-30)}ctx.globalAlpha=1;
  ctx.globalCompositeOperation='lighter';
  if(S.w.fly&&S.flies)S.flies.forEach(([x,y],i)=>{const mx=maxed('fly');put(glow(mx?(i%2?'#ff1f4b':'#a31cff'):'#ff7b00',mx?30:22),x,y);put(mx?(i%2?FURY.flyR:FURY.flyV):IMG.fly,x,y,S.evo.fly?1.5:mx?1.25:1)});
  for(const v of S.twist){for(let i=0;i<5;i++){ctx.strokeStyle=maxed('tornado')?'#ff6ad5':'#bfefff';ctx.globalAlpha=.75-i*.1;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(v.x+Math.sin(T*14+i)*5,v.y+18-i*13,v.r*(.35+i*.17),v.r*(.12+i*.05),0,T*12+i,T*12+i+4.6);ctx.stroke()}ctx.globalAlpha=1}
  for(const[x,y]of S.clones){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.55;put(HERO[(T*9|0)%2],x,y);ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';put(glow(maxed('clone')?'#e0103c':'#6a3cff',30),x,y)}
  for(const s of S.shots){if(s.k==='fire'){put(glow('#c9500a',20),s.x,s.y);put(FIRE,s.x,s.y,1.1)}else if(s.k==='bolt'){const mx=maxed('bolt');put(glow(mx?'#d6109a':'#c99a00',mx?22:16),s.x,s.y);put(mx?FURY.bolt:IMG.bolt,s.x,s.y,mx?1.4:1.1,Math.atan2(s.vy,s.vx))}else{const mx=maxed('scythe');put(glow(mx?'#e0103c':'#2a6fd6',34),s.x,s.y,s.s*(mx?1.3:1));ctx.globalCompositeOperation='source-over';put(mx?FURY.scythe:IMG.scythe,s.x,s.y,s.s*(mx?1.2:1),T*18);ctx.globalCompositeOperation='lighter'}}
  for(const f of S.fx){const k=f.t/f.m;ctx.globalAlpha=k;
    if(f.k==='nova'){ctx.strokeStyle=f.c||'#8fe9ff';ctx.lineWidth=6+14*k;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(1-k*k),0,TAU);ctx.stroke()}
    else{for(const[w,c]of f.max?[[14,'#ff1f4b'],[4,'#ffd9e6']]:[[10,'#5a7dff'],[3,'#fff']]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();let x=f.x+rnd(-30,30),y=f.y-340;ctx.moveTo(x,y);for(let i=1;i<=6;i++)ctx.lineTo(i===6?f.x:f.x+rnd(-18,18),y+i*340/6);ctx.stroke()}put(glow(f.max?'#ff2a55':'#6f8dff',55),f.x,f.y)}
    ctx.globalAlpha=1}
  for(const s of S.eshots){put(glow('#d6116f',24),s.x,s.y);put(IMG.orb,s.x,s.y,1.15);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(s.x,s.y,11,0,TAU);ctx.stroke()}
  for(const p of S.parts){ctx.globalAlpha=p.t/p.m;ctx.fillStyle=p.c;ctx.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s)}ctx.globalAlpha=1;
  for(let i=0;i<26;i++){const x=S.x-hw+((hash(i,1)*900+Math.sin(T*.5+i)*50-S.x)%(2*hw)+2*hw)%(2*hw),y=S.y-hh+((hash(i,2)*1400-T*12-S.y)%(2*hh)+2*hh)%(2*hh);put(glow(S.W.fire,6),x,y,.7+.5*Math.sin(T*3+i))}
  ctx.globalCompositeOperation='source-over';
  for(const n of S.nums){ctx.globalAlpha=Math.min(1,n.t*3);text(n.v,n.x,n.y,n.s,n.c)}ctx.globalAlpha=1;
  bar(S.x-22,S.y+30,44,5,S.hp/S.max,S.hp/S.max<.3?'#ff3d5d':'#6dff7a');
  ctx.restore();
  // nuit qui se lève
  const dawn=clamp((T-200)/40,0,1),key=W+'x'+H+ME.lvl+'_'+ME.diff;if(darkKey!==key){darkKey=key;dark=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.28,W/2,H/2,Math.hypot(W,H)*.58);{const n=['',  '70,0,14','60,0,0'][ME.diff]||S.W.night;dark.addColorStop(0,`rgba(${n},0)`);dark.addColorStop(1,`rgba(${n},.72)`)}}
  ctx.fillStyle=dark;ctx.fillRect(0,0,W,H);
  if(dawn){ctx.fillStyle=`rgba(255,140,60,${dawn*.12})`;ctx.fillRect(0,0,W,H)}
  if(S.hp<S.max*.3&&S.state==='play'){ctx.strokeStyle=`rgba(255,40,70,${.35+.25*Math.sin(T*8)})`;ctx.lineWidth=16;ctx.strokeRect(0,0,W,H)}
  if(S.di){ctx.strokeStyle=S.di>1?'#ff7a3d77':'#c9d6ff55';ctx.lineWidth=1.5;ctx.beginPath();for(let i=0;i<70;i++){const x=(hash(i,3)*W*1.3-T*90)%(W*1.3),y=(hash(i,4)*H+T*(520+i%7*40))%H,xx=(x+W*1.3)%(W*1.3);ctx.moveTo(xx,y);ctx.lineTo(xx-4,y+14)}ctx.stroke()}
  if(S.freeze>0){ctx.fillStyle='rgba(120,210,255,.18)';ctx.fillRect(0,0,W,H)}
  {const r=Object.keys(S.relic);r.forEach((k,i)=>text(RELICS.find(x=>x[0]===k)[1],24+i*30,H-82,18))}
  if(S.flash>0){ctx.fillStyle=`rgba(255,255,255,${Math.min(.8,S.flash)})`;ctx.fillRect(0,0,W,H)}
  // interface
  const top=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--top'))||14;
  bar(14,top,W-28,12,S.xp/S.need,'#49e6ff');text('Niv. '+S.lv,W-16,top+36,16,'#8fe9ff','right');
  const left=S.endless?Math.floor(T):Math.max(0,Math.ceil(S.finalT-T)),boss=S.foes.find(e=>e.f.boss);
  text(left||S.endless?`${left/60|0}:${String(left%60).padStart(2,'0')}`:'BOSS !',W/2,top+42,26);if(left||S.endless)text(S.endless?'♾️ sans fin':'avant le boss final',W/2,top+58,11,'#d9ccff');
  text('💀 '+S.kills,16,top+36,16,'#fff','left');text('🪙 '+S.coins,16,top+58,16,'#ffd166','left');
  if(boss){text(boss.f.boss,W/2,top+82,14,'#ff9bb0');bar(30,top+90,W-60,12,boss.hp/boss.max,'#ff3d5d')}
  let i=0;for(const k in S.w){if(S.w[k]>=5){ctx.fillStyle='#c01fd0aa';ctx.beginPath();ctx.arc(24+i*34,H-53,17,0,TAU);ctx.fill()}text(S.evo[k]?'🌟':WEAP[k].ic,24+i*34,H-46,22);text(S.evo[k]?'MAX':S.w[k],24+i*34,H-26,11,'#ffd166');i++}
  i=0;for(const k in S.p){text(PASS[k].ic,W-70-i*30,H-46,18);text(S.p[k],W-70-i*30,H-26,11,'#8fe9ff');i++}
  {const x=W-52,y=H-118,k=S.ult/S.ultNeed,full=k>=1,r=34+(full?Math.sin(T*9)*3:0);if(full){ctx.globalCompositeOperation='lighter';put(glow('#ffb000',70),x,y);ctx.globalCompositeOperation='source-over'}
    ctx.fillStyle=full?'#ff7a00':'#120c2acc';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.lineWidth=6;ctx.strokeStyle='#ffffff30';ctx.stroke();ctx.strokeStyle=full?'#fff':'#ffd23f';ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*k);ctx.stroke();
    ctx.globalAlpha=full?1:.6;text(['☄️','🌙','🌋','❄️'][ME.hero],x,y+7,28);ctx.globalAlpha=1;text(full?'ULTIME !':Math.floor(k*100)+' %',x,y+r+14,11,full?'#ffd23f':'#fff')}
  ctx.fillStyle='#0008';ctx.beginPath();ctx.arc(W-26,top+66,17,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(W-32,top+59,4,14);ctx.fillRect(W-24,top+59,4,14);
  if(S.combo>=10)text('×'+S.combo,W/2,H*.2,22+Math.min(16,S.combo/20),'#ffd23f');
  if(S.msg){ctx.globalAlpha=Math.min(1,S.msg.d*3);text(S.msg.t,W/2,H*.27,30,S.msg.c);ctx.globalAlpha=1}
  const j=S.joy;if(j){ctx.lineWidth=3;ctx.strokeStyle='#fff6';ctx.fillStyle='#fff2';ctx.beginPath();ctx.arc(j.x,j.y,52,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#fffc';ctx.beginPath();ctx.arc(j.x+S.vx*40,j.y+S.vy*40,22,0,TAU);ctx.fill()}
  else if(T<5)text('Glisse ton pouce pour bouger',W/2,H*.72,18);
}
// ---------- commandes ----------
const safe=()=>{const d=document.createElement('div');d.style.paddingTop='env(safe-area-inset-top)';document.body.appendChild(d);const v=parseInt(getComputedStyle(d).paddingTop)||0;d.remove();document.documentElement.style.setProperty('--top',(v+12)+'px')};
cv.addEventListener('pointerdown',e=>{if(!S||S.state!=='play')return;e.preventDefault();const top=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--top'))||14;
  if(e.clientX>W-56&&e.clientY>top+40&&e.clientY<top+96){S.state='pause';S.joy=null;S.vx=S.vy=0;$('pause').classList.add('on');return}
  if(Math.hypot(e.clientX-(W-52),e.clientY-(H-118))<46&&S.ult>=S.ultNeed){ultimate();return}
  S.joy={x:e.clientX,y:e.clientY,id:e.pointerId};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const j=S&&S.joy;if(!j||e.pointerId!==j.id)return;let dx=e.clientX-j.x,dy=e.clientY-j.y;const d=Math.hypot(dx,dy);
  if(d>52){j.x+=dx*(1-52/d);j.y+=dy*(1-52/d);dx*=52/d;dy*=52/d}const m=Math.min(1,Math.hypot(dx,dy)/34),a=Math.atan2(dy,dx);S.vx=d<5?0:Math.cos(a)*m;S.vy=d<5?0:Math.sin(a)*m});
const release=e=>{if(S&&S.joy&&S.joy.id===e.pointerId){S.joy=null;S.vx=S.vy=0}};cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',release);
const keys={};const onKey=(e,v)=>{if(!e.key.startsWith('Arrow')||!S)return;keys[e.key]=v;S.vx=(keys.ArrowRight||0)-(keys.ArrowLeft||0);S.vy=(keys.ArrowDown||0)-(keys.ArrowUp||0)};addEventListener('keydown',e=>{onKey(e,1);if(e.key===' ')ultimate()});addEventListener('keyup',e=>onKey(e,0));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&S.state==='play'){S.state='pause';S.joy=null;S.vx=S.vy=0;$('pause').classList.add('on')}});
const unlock=()=>{if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A}AC&&AC.resume()};
const show=id=>{document.querySelectorAll('.screen').forEach(e=>e.classList.remove('on'));$(id).classList.add('on')};
function wallet(){document.querySelectorAll('.wallet').forEach(e=>e.textContent=ME.coins);badges()}
const MISSIONS={kill:['Éliminer {n} monstres','💀',1000,250],boss:['Vaincre {n} boss','👑',3,300],level:['Atteindre le niveau {n}','⭐',18,250],coins:['Ramasser {n} pièces','🪙',100,200],ult:['Lancer {n} fois l’ultime','☄️',3,200],games:['Jouer {n} parties','🎮',3,150],chest:['Ouvrir {n} coffres','🎁',4,250]};
function daily(){const d=new Date().toDateString();if(!ME.daily||ME.daily.date!==d){const keys=Object.keys(MISSIONS).sort(()=>Math.random()-.5).slice(0,3);ME.daily={date:d,chest:false,list:keys.map(k=>({k,p:0,claimed:false}))};save('br-save',ME)}return ME.daily}
function progressMissions(){const v={kill:S.kills,boss:S.bossKills,level:S.lv,coins:S.coins,ult:S.ults,games:1,chest:S.chests};for(const m of daily().list)m.p=m.k==='level'?Math.max(m.p,v[m.k]):m.p+v[m.k]}
const ready=m=>!m.claimed&&m.p>=MISSIONS[m.k][2];
function badges(){const d=daily();$('dChest').classList.toggle('dot',!d.chest);$('navM').classList.toggle('dot',d.list.some(ready));
  $('hName').textContent=hero().n;$('hRank').textContent=RANKS[rankOf()][0]+' · niv. '+heroLv();$('hRank').style.color=RANKS[rankOf()][1];
  const h=$('avatar').getContext('2d');h.clearRect(0,0,96,96);h.drawImage(HERO[0],-10,-2,116,116)}
let page='perso';
function openPage(p){unlock();S=null;page=p;show('shop');shop();$('shop').scrollTop=0}
function shop(){wallet();heroColors();const L=$('items');const sc=$('shop').scrollTop;L.innerHTML='';
  const add=(o,off,fn,cls='')=>{const b=card(o,(off?'off ':'')+cls);b.onclick=fn;L.appendChild(b);return b};
  const keep=()=>{save('br-save',ME);shop()},buy=(p,fn)=>{if(ME.coins<p){toast('Pas assez de pièces');return}ME.coins-=p;fn();snd('level');keep()};
  const head=t=>{const d=document.createElement('div');d.style.textAlign='center';d.innerHTML=t;L.appendChild(d);return d};
  const portrait=(h,extra)=>{const c=document.createElement('canvas');c.width=c.height=240;c.style.cssText='width:110px;height:110px;display:block;margin:0 auto';const g=c.getContext('2d');g.drawImage(HERO[0],10,20,200,200);if(extra)g.drawImage(DRAGON[0],150,20,90,90);h.prepend(c)};
  const stats=()=>`PV +${20*up('hp')+(hero().hp||0)} · cape +${gear('cape')} % · dégâts +${10*up('dmg')+Math.round((hero().dmg||0)*100)+gear('staff')} % · armure ${5*up('armor')} %`;
  if(page==='perso'){$('pageT').textContent='Mon perso';
    portrait(head(`<b style="font-size:18px;color:${RANKS[rankOf()][1]}">${RANKS[rankOf()][0]} · niveau ${heroLv()}${ME.prestige?' · ✨'+ME.prestige:''}</b><br><span style="opacity:.75;font-size:12px">${stats()}</span>`),1);
    const can=heroLv()>=30;add({ic:'✨',n:'Prestige '+(ME.prestige+1),d:can?'Remet les attributs à 0 : +10 % dégâts et PV, +20 % pièces, pour toujours':'Atteins le niveau 30 ('+heroLv()+'/30)',tag:can?'FAIRE':'🔒'},!can,()=>{if(!can)return;if(!ME.askP){ME.askP=1;toast('Touche encore pour confirmer le prestige');return}ME.askP=0;ME.prestige++;ME.up={};snd('chest');toast('✨ PRESTIGE '+ME.prestige+' !');keep()},can?'evo':'');
    for(const[k,ic,n,d,max]of UPS){const l=up(k),p=price(k,l);add({ic,n:n+(max>1?' · '+l+'/'+max:''),d,tag:l>=max?'MAX':p+' 🪙'},l<max&&ME.coins<p,()=>{if(l<max)buy(p,()=>ME.up[k]=l+1)})}}
  else if(page==='gear'){$('pageT').textContent='Équipement';
    portrait(head(`<span style="font-size:12px;opacity:.8">Les boss lâchent des objets.<br>3 identiques fusionnent en un meilleur.</span>`));
    for(const[k,ic,n,u,vals]of SLOTS){const c=inv(k),r=eqR(k);const b=add({ic,n:n+(r<0?' · aucun':' · '+RAR[r][0]),d:r<0?'Bats un boss pour en trouver':'+'+vals[r]+' '+u,tag:''},r<0,()=>{});if(r>=0)b.style.borderColor=RAR[r][1];
      const row=document.createElement('div');row.className='rar';c.forEach((q,t)=>{const x=document.createElement('button');x.style.borderColor=RAR[t][1];x.style.color=RAR[t][1];x.textContent=t<3&&q>=3?'⚒️ Fusionner '+q:RAR[t][0].slice(0,4)+'. ×'+q;x.className=(r===t?'on ':'')+(q?'':'none');
        x.onclick=()=>{if(t<3&&c[t]>=3){c[t]-=3;c[t+1]++;if(t+1>=eqR(k))ME.eq[k]=t+1;else if(!c[eqR(k)])ME.eq[k]=c.map((v,i)=>v?i:-1).reduce((a,b)=>Math.max(a,b));snd('chest');toast('⚒️ '+n+' '+RAR[t+1][0]+' !');keep()}else if(q){ME.eq[k]=t;snd('coin');keep()}};row.appendChild(x)});L.appendChild(row)}}
  else if(page==='heroes'){$('pageT').textContent='Héros';const ULT=['☄️ Supernova','🌙 Danse lunaire','🌋 Séisme','❄️ Temps figé'];
    HEROES.forEach((h,i)=>{const own=ME.heroes.includes(i),sel=ME.hero===i;
      const b=add({ic:'',n:h.n,d:h.d+'<br>Ultime : '+ULT[i],tag:sel?'✔':own?'Choisir':h.price+' 🪙'},!own&&ME.coins<h.price,()=>{if(own){ME.hero=i;keep()}else buy(h.price,()=>{ME.heroes.push(i);ME.hero=i})},sel?'evo':'');
      const c=document.createElement('canvas');c.width=c.height=144;c.style.cssText='width:64px;height:64px';c.getContext('2d').drawImage(heroSprite(0,h),0,6,144,144);b.querySelector('.ic').appendChild(c);b.querySelector('.ic').style.width='64px';
      if(sel)TALENTS[i].forEach(([ic,n,d],j)=>{const l=ME.tal[i]?.[j]||0,p=600*(l+1);add({ic,n:n+' · '+l+'/3',d,tag:l>=3?'MAX':p+' 🪙'},l<3&&ME.coins<p,()=>{if(l<3)buy(p,()=>{(ME.tal[i]=ME.tal[i]||[0,0,0])[j]=l+1})},'tal')})})}
  else{$('pageT').textContent='Missions du jour';const D=daily();head('<span style="opacity:.75;font-size:13px">Nouvelles missions chaque jour</span>');
    for(const m of D.list){const[t,ic,n,r]=MISSIONS[m.k],ok=ready(m),b=add({ic,n:t.replace('{n}',n),d:Math.min(m.p,n)+' / '+n,tag:m.claimed?'✔':ok?'PRENDRE '+r:r+' 🪙'},m.claimed,()=>{if(ready(m)){m.claimed=true;ME.coins+=r;snd('chest');keep()}},ok?'evo':'');
      const bar=document.createElement('u');bar.innerHTML=`<s style="width:${Math.min(100,m.p/n*100)}%"></s>`;b.querySelector('b').parentNode.appendChild(bar)}}
  $('shop').scrollTop=sc}
function openDaily(){unlock();const D=daily();if(D.chest){toast('Reviens demain pour un nouveau coffre 🎁');return}
  const g=[200,250,300,300,400,500,800][Math.random()*7|0];D.chest=true;ME.coins+=g;save('br-save',ME);snd('chest');toast('🎁 Coffre du jour : +'+g+' 🪙');wallet()}
let toastT;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200)}
function worldUI(){if(!diffOpen(ME.diff))ME.diff=0;const d=ME.diff,w=WORLDS[ME.lvl],e=ME.endless&&ME.wins>0,open=worldOpen(d,ME.lvl);loadWorld(ME.lvl);heroColors();
  $('wname').textContent=(open?w.ic:'🔒')+' '+w.n;const tot=prog(d,ME.lvl).reduce((n,m)=>n+starsOf(m),0);$('wsub').textContent='Monde '+(ME.lvl+1)+' / '+WORLDS.length+' · ⭐ '+tot+'/15 · 🪙 ×'+w.coin*DIFFS[d].coin;
  const P=$('stages');P.innerHTML='';P.style.display=e?'none':'flex';for(let i=0;i<5;i++){const b=document.createElement('button'),o=stageOpen(d,ME.lvl,i),n=starsOf(prog(d,ME.lvl)[i]);b.className=(i===ME.stage?'sel ':'')+(o?'':'lock');b.innerHTML=(o?(i===4?'👑':i+1):'🔒')+'<small>'+'★'.repeat(n)+'☆'.repeat(3-n)+'</small>';b.onclick=()=>{if(!o){toast('Termine l’étape précédente');return}ME.stage=i;save('br-save',ME);worldUI()};P.appendChild(b)}
  $('wlock').textContent=e?(ME.bestT?'Record : '+(ME.bestT/60|0)+':'+String(ME.bestT%60).padStart(2,'0'):'Tiens le plus longtemps possible'):open?'':'Bats le monde précédent pour entrer';
  $('prev').style.opacity=ME.lvl?1:.25;$('nextw').style.opacity=ME.lvl<WORLDS.length-1?1:.25;
  $('mStory').classList.toggle('sel',!e);$('mEndless').classList.toggle('sel',!!e);$('mEndless').textContent=ME.wins>0?'♾️ Sans fin':'🔒 Sans fin';
  $('diff').innerHTML=DIFFS[d].ic+'<small>'+DIFFS[d].n+'</small>';wallet()}
const toMenu=()=>{S=null;show('menu');worldUI()};
function setWorld(i){ME.lvl=clamp(i,0,WORLDS.length-1);let st=0;while(st<4&&stageOpen(ME.diff,ME.lvl,st+1))st++;ME.stage=st;save('br-save',ME);worldUI()}
$('prev').onclick=()=>setWorld(ME.lvl-1);$('nextw').onclick=()=>setWorld(ME.lvl+1);
$('diff').onclick=()=>{const n=(ME.diff+1)%3;if(!diffOpen(n)){if(ME.diff){ME.diff=0}else{toast('🩸 Cauchemar : termine les 7 mondes');return}}else ME.diff=n;setWorld(0)};
$('mStory').onclick=()=>{ME.endless=false;save('br-save',ME);worldUI()};$('mEndless').onclick=()=>{if(!ME.wins){toast('Gagne une partie pour débloquer ce mode');return}ME.endless=true;save('br-save',ME);worldUI()};
$('navH').onclick=()=>openPage('heroes');$('navP').onclick=()=>openPage('perso');$('navE').onclick=()=>openPage('gear');$('navM').onclick=()=>openPage('missions');$('dChest').onclick=openDaily;
// décor animé du menu
function menuScene(t){
  ctx.setTransform(DPR,0,0,DPR,0,0);const w=WORLDS[ME.lvl],cx=W/2,cy=H*.42,k=Math.min(1,H/760);
  const o=(t*14)%TILE;for(let x=-o;x<W;x+=TILE)for(let y=-o;y<H;y+=TILE)ctx.drawImage(ground,x,y,TILE+1,TILE+1);
  ctx.globalCompositeOperation='lighter';put(glow(w.glow,200),cx,cy,1.4);ctx.globalAlpha=.35;ctx.fillStyle=RANKS[rankOf()][1];
  for(let i=0;i<10;i++){const a=i/10*TAU+t*.15;ctx.globalAlpha=.07;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,H*.5,a,a+.28);ctx.fill()}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const put2=(x,y,sc)=>put(TREE,x,y,sc);put2(-5,cy-40,1.3);put2(W+8,cy-90,1.1);put2(W-10,cy+110,1.25);put2(8,cy+140,1);
  [['slime',-.36,.07],['bat',.36,-.13],['shroom',.33,.1],['skull',-.34,-.1]].forEach(([n,dx,dy],i)=>{const f=FOES[n],y=cy+dy*H+Math.sin(t*2+i*2)*7,x=cx+dx*W;ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(x,cy+dy*H+24,18,6,0,0,TAU);ctx.fill();put(f.img[(t*3+i|0)%2],x,y,1.1,0,dx<0)});
  for(const[r,c]of[[92,'#0007'],[78,RANKS[rankOf()][1]],[70,'#1b1240']]){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(cx,cy+78*k,r*k,r*.32*k,0,0,TAU);ctx.fill()}
  ctx.globalCompositeOperation='lighter';put(glow(RANKS[rankOf()][1],80),cx,cy+60*k,1.2*k);ctx.globalCompositeOperation='source-over';
  put(HERO[(t*3|0)%2],cx,cy+Math.sin(t*2.2)*5,2.8*k);
  put(DRAGON[(t*7|0)%2],cx+Math.cos(t*.9)*125*k,cy-105*k+Math.sin(t*1.8)*18*k,1.7*k,0,Math.sin(t*.9)<0);
  ctx.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const x=(hash(i,1)*W+Math.sin(t+i)*20),y=((hash(i,2)*H-t*(15+i%5*7))%H+H)%H;put(glow(w.fire,7),x,y,.5+.5*Math.sin(t*3+i))}ctx.globalCompositeOperation='source-over';
  const gr=ctx.createLinearGradient(0,0,0,H);gr.addColorStop(0,`rgba(${w.night},.85)`);gr.addColorStop(.28,`rgba(${w.night},0)`);gr.addColorStop(.58,`rgba(${w.night},0)`);gr.addColorStop(.85,`rgba(${w.night},.92)`);ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);
}
const openShop=()=>openPage('perso');
const canPlay=()=>(ME.endless&&ME.wins>0)?worldOpen(ME.diff,ME.lvl):stageOpen(ME.diff,ME.lvl,ME.stage);
$('play').onclick=()=>{if(cloud.state==='loading'&&performance.now()<9000){toast('⏳ Chargement de ta sauvegarde…');return}if(!canPlay()){toast('🔒 Termine d’abord les étapes précédentes');return}unlock();safe();newGame()};
$('again').onclick=()=>{if(S.won&&!S.endless){if(ME.stage<4)ME.stage++;else if(ME.lvl<WORLDS.length-1){ME.lvl++;ME.stage=0}save('br-save',ME)}unlock();safe();newGame()};$('upg').onclick=openShop;$('back').onclick=$('home').onclick=toMenu;
$('resume').onclick=()=>{$('pause').classList.remove('on');S.state='play'};$('quit').onclick=()=>{$('pause').classList.remove('on');finish(false)};
let last=0;function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!S){menuScene(now/1000);return}if(S.state==='play'||S.state==='dying'||S.state==='winning')update(dt);draw()}
$('codebtn').onclick=()=>{const b=$('codebox');b.hidden=!b.hidden};$('codeok').onclick=()=>{redeem($('codein').value);$('codein').value='';$('codebox').hidden=true};
worldUI();requestAnimationFrame(loop);cloudLabel();cloudInit();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
