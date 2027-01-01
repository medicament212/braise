'use strict';
const $=id=>document.getElementById(id),wrap=$('wrap'),cv=$('cv'),g=cv.getContext('2d');
let rot=false;
function resize(){let w=innerWidth,h=innerHeight;rot=h>w;if(rot)[w,h]=[h,w];wrap.style.width=w+'px';wrap.style.height=h+'px';wrap.style.transform=rot?`translateX(${innerWidth}px) rotate(90deg)`:'none'}
addEventListener('resize',resize);resize();

// stockage local (fichier du jeu et parties)
const idb=()=>new Promise((ok,ko)=>{const r=indexedDB.open('dosplayer',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
async function dbGet(k){try{const d=await idb();return await new Promise(ok=>{const r=d.transaction('f').objectStore('f').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)})}catch(e){return null}}
async function dbSet(k,v){try{const d=await idb();d.transaction('f','readwrite').objectStore('f').put(v,k)}catch(e){}}

let game=null,ci=null,ac=null,next=0;
dbGet('zip').then(z=>{if(z){game=z;$('play').hidden=false;$('info').textContent='Ton jeu est prêt.'}});
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;game=new Uint8Array(await f.arrayBuffer());dbSet('zip',game);start()};
$('play').onclick=()=>start();

async function start(){
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  $('info').textContent='Chargement…';$('play').hidden=$('pick').hidden=true;
  try{
    const all=fflate.unzipSync(game),bat=Object.keys(all).find(n=>/(^|\/)xargon\.bat$/i.test(n))||Object.keys(all).find(n=>/\.(bat|exe|com)$/i.test(n));
    if(!bat)throw new Error('aucun programme DOS dans ce zip');
    const dir=bat.slice(0,bat.lastIndexOf('/')+1),files=[];
    for(const[n,c]of Object.entries(all))if(n.startsWith(dir)&&!n.endsWith('/'))files.push({path:'GAME/'+n.slice(dir.length).toUpperCase(),contents:c});
    const conf={dosboxConf:`[sdl]\nautolock=false\n[cpu]\ncore=auto\ncycles=12000\n[mixer]\nrate=22050\n[sblaster]\nsbtype=sb16\noplrate=22050\n[autoexec]\nmount c .\nc:\ncd GAME\n${bat.slice(dir.length).replace(/\.\w+$/,'').toUpperCase()}\n`,jsdosConf:{version:'8'}};
    // les fichiers créés ou modifiés par le jeu remplacent ceux du zip
    const saved=(await dbGet('files'))||{};
    orig=new Map(files.map(f=>[f.path,f.contents.slice()]));kept={...saved};
    for(const[path,contents]of Object.entries(saved)){const f=files.find(x=>x.path===path);if(f)f.contents=contents;else files.push({path,contents})}
    emulators.pathPrefix='';
    ci=await emulators.dosboxDirect([conf,...files]);
    window.ci=ci;
    const ev=ci.events();
    ev.onFrameSize((w,h)=>{cv.width=w;cv.height=h});
    ev.onFrame((rgb,rgba)=>{const w=cv.width,h=cv.height,im=g.createImageData(w,h),d=im.data;
      if(rgb)for(let i=0,j=0;j<d.length;i+=3,j+=4){d[j]=rgb[i];d[j+1]=rgb[i+1];d[j+2]=rgb[i+2];d[j+3]=255}
      else if(rgba){d.set(rgba.subarray(0,d.length));for(let j=3;j<d.length;j+=4)d[j]=255}
      g.putImageData(im,0,0)});
    const rate=ci.soundFrequency();
    ev.onSoundPush(s=>{if(!ac||ac.state!=='running'||!rate)return;const b=ac.createBuffer(1,s.length,rate);b.getChannelData(0).set(s);const n=ac.createBufferSource();n.buffer=b;n.connect(ac.destination);
      if(next<ac.currentTime||next>ac.currentTime+.3)next=ac.currentTime+.05;n.start(next);next+=b.duration});
    $('start').hidden=true;
    setInterval(save,5000);
  }catch(e){console.error(e);$('info').textContent='Impossible de lancer le jeu : '+(e.message||e);$('pick').hidden=false}
}
let orig=new Map(),kept={},saving=false;
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
async function save(){if(!ci||saving)return;saving=true;
  try{const root=await ci.fsTree(),list=[];
    const walk=(n,p)=>{if(n.nodes)for(const c of n.nodes)walk(c,p?p+'/'+c.name:c.name);else list.push(p)};
    walk(root,'');let changed=false;
    for(const raw of list){const path=raw.slice(raw.indexOf('GAME/'));if(!raw.includes('GAME/'))continue;
      const data=await ci.fsReadFile(path),before=kept[path]||orig.get(path);
      if(!same(data,before)){kept[path]=data.slice();changed=true}}
    if(changed)await dbSet('files',kept);
  }catch(e){console.warn(e)}saving=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();ac&&ac.suspend()}else ac&&ac.resume()});

// boutons tactiles (codes clavier de l'émulateur)
const K={left:263,right:262,up:265,down:264,jump:342,fire:32,enter:257,esc:256};
function button(label,style,codes){const b=document.createElement('div');b.className='k';b.textContent=label;Object.assign(b.style,style);
  const press=v=>{b.classList.toggle('on',v);ac&&ac.resume();for(const c of codes)ci&&ci.sendKeyEvent(c,v)};
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(true)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>b.classList.contains('on')&&press(false));return b}
const pad=$('pad'),px=v=>v+'px',add=(l,s,c)=>pad.appendChild(button(l,s,c));
add('◀',{left:px(8),bottom:px(62),width:px(58),height:px(58)},[K.left]);
add('▶',{left:px(106),bottom:px(62),width:px(58),height:px(58)},[K.right]);
add('▲',{left:px(57),bottom:px(112),width:px(58),height:px(58)},[K.up]);
add('▼',{left:px(57),bottom:px(12),width:px(58),height:px(58)},[K.down]);
add('SAUT',{right:px(12),bottom:px(28),width:px(72),height:px(72),borderRadius:'50%'},[K.jump]);
add('TIR',{right:px(92),bottom:px(84),width:px(66),height:px(66),borderRadius:'50%'},[K.fire]);
add('ENTRÉE',{right:px(12),top:px(52),width:px(72),height:px(40)},[K.enter]);
add('ÉCHAP',{left:px(12),top:px(8),width:px(66),height:px(40)},[K.esc]);
add('Y',{left:px(12),top:px(56),width:px(44),height:px(40)},[89]);add('N',{left:px(62),top:px(56),width:px(44),height:px(40)},[78]);
const kbBtn=button('⌨',{right:px(12),top:px(8),width:px(72),height:px(36)},[]);pad.appendChild(kbBtn);
kbBtn.addEventListener('pointerdown',()=>{$('kb').hidden=!$('kb').hidden});
for(const ch of'1234567890AZERTYUIOPQSDFGHJKLMWXCVBN')$('kb').appendChild(button(ch,{},[ch.charCodeAt(0)]));
