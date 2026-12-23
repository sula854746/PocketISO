const $=i=>document.getElementById(i), status=t=>{$('status').textContent=t};
const KEYS=['ram','disk','arch','tb','net','nic','vga','bootf'];
let saved={ram:'1024',disk:'10',tb:'256',net:true};
try{Object.assign(saved,JSON.parse(localStorage.getItem('anux2')))}catch(e){}
const val=k=>$(k).type==='checkbox'?$(k).checked:$(k).value;
const save=()=>{try{localStorage.setItem('anux2',JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,val(k)]))))}catch(e){}};
for(const k of KEYS){if(saved[k]!==undefined)$(k)[$(k).type==='checkbox'?'checked':'value']=saved[k];$(k).onchange=save}
$('gear').onclick=()=>$('cfg').hidden=false; $('cClose').onclick=()=>$('cfg').hidden=true;
$('turbo').onclick=()=>{$('tb').value='512';$('nic').value='virtio-net-pci';save();status('Turbo on, applies on next Boot')};
$('eject').onclick=()=>{PocketISO.ejectIso();status('ISO removed')};
$('isoB').onclick=()=>PocketISO.pick(1);
$('createDisk').onclick=()=>PocketISO.createDisk(+$('disk').value); $('openDisk').onclick=()=>PocketISO.openDisk(); $('detach').onclick=()=>PocketISO.detachDisk();
const level=l=>/warning|\bwarn\b|\[W\]/i.test(l)?'warn':/error|fail|fatal|panic|could not|cannot|can't|not found|denied|invalid|abort|segfault|\[E\]|^(libqemu\w*\.so|qemu[\w-]*):/i.test(l)?'err':'';
let shown=null,timer=0;
function drawLog(){
  const text=PocketISO.log(),f=$('logFilter').value,key=f+text;if(key===shown)return;shown=key;
  const box=$('logText'),end=box.scrollHeight-box.scrollTop-box.clientHeight<30;
  const lines=text.replace(/\x1b\[[0-9;?]*[A-Za-z]/g,'').split(/\r?\n/).filter(l=>l.trim()).map(l=>[level(l),l]);
  const n=k=>lines.filter(x=>x[0]===k).length;$('logCount').textContent=n('err')+' errors · '+n('warn')+' warnings';
  box.textContent='';
  for(const[c,l]of lines){if(f==='all'||c===f||(f==='both'&&c)){const d=document.createElement('div');d.className=c;d.textContent=l;box.appendChild(d)}}
  if(!box.firstChild)box.textContent='No messages';
  if(end)box.scrollTop=box.scrollHeight;
}
$('logBtn').onclick=()=>{$('logBox').hidden=false;shown=null;drawLog();$('logText').scrollTop=1e9;timer=setInterval(drawLog,1500)};
$('logClose').onclick=()=>{$('logBox').hidden=true;clearInterval(timer)};
$('logFilter').onchange=drawLog;
const cv=$('fb'),g=cv.getContext('2d');
const hint=()=>cv.parentNode.querySelector('div');
function fit(){const s=$('stage'),k=Math.min(s.clientWidth/cv.width,s.clientHeight/cv.height);cv.style.setProperty('width',cv.width*k+'px','important');cv.style.setProperty('height',cv.height*k+'px','important')}
addEventListener('resize',()=>setTimeout(fit,100));

// ---- minimal VNC client ----
let ws=null,buf=new Uint8Array(0),want=null,wake=null;
function feed(d){const n=new Uint8Array(buf.length+d.length);n.set(buf);n.set(d,buf.length);buf=n;if(wake&&buf.length>=want){const w=wake;wake=null;w()}}
async function read(n){if(buf.length<n){want=n;await new Promise(r=>wake=r)}const o=buf.slice(0,n);buf=buf.subarray(n);return o}
const u16=(a,i)=>a[i]<<8|a[i+1], u32=(a,i)=>(u16(a,i)*65536)+u16(a,i+2);
const send=a=>{if(ws&&ws.readyState===1)ws.send(new Uint8Array(a))};
const b16=v=>[v>>8&255,v&255], b32=v=>[...b16(v>>>16),...b16(v&65535)];
const request=inc=>send([3,inc,0,0,0,0,...b16(cv.width),...b16(cv.height)]);
function size(w,h){cv.width=w;cv.height=h;fit()}
async function rfb(sock){
  await read(12);send([...'RFB 003.008\n'].map(c=>c.charCodeAt(0)));
  const n=(await read(1))[0];await read(n);send([1]);await read(4);send([1]);
  const init=await read(24);await read(u32(init,20));size(u16(init,0),u16(init,2));
  send([0,0,0,0,32,24,0,1,0,255,0,255,0,255,0,8,16,0,0,0]);           // RGBX
  send([2,0,0,3,...b32(0),...b32(1),...b32(-223>>>0)]);               // raw, copyrect, resize
  if(hint())hint().remove(); request(0);
  while(ws===sock){
    const t=(await read(1))[0];
    if(t===0){const h=await read(3);let c=u16(h,1),resized=false;
      while(c--){const r=await read(12),x=u16(r,0),y=u16(r,2),w=u16(r,4),ht=u16(r,6),enc=u32(r,8);
        if(enc===0){const p=await read(w*ht*4);for(let i=3;i<p.length;i+=4)p[i]=255;if(w&&ht)g.putImageData(new ImageData(new Uint8ClampedArray(p),w,ht),x,y)}
        else if(enc===1){const s=await read(4);g.drawImage(cv,u16(s,0),u16(s,2),w,ht,x,y,w,ht)}
        else{size(w,ht);resized=true}}
      request(resized?0:1)}
    else if(t===3){const h=await read(7);await read(u32(h,3))}
    else if(t===1){const h=await read(5);await read(u16(h,3)*6)}
  }
}
function connect(tries){
  buf=new Uint8Array(0);wake=null;
  const s=new WebSocket(PocketISO.url());s.binaryType='arraybuffer';ws=s;let got=false;
  s.onmessage=e=>{if(ws!==s)return;got=true;feed(new Uint8Array(e.data))};
  s.onclose=()=>{if(ws===s&&!got&&tries>0)setTimeout(()=>{if(ws===s)connect(tries-1)},500);else if(ws===s&&!got)status('No picture, open Log')};
  s.onopen=()=>rfb(s);
}
const down=()=>{if(ws){const s=ws;ws=null;s.close()}};
window.stopped=c=>{down();status('Machine stopped (code '+c+'), see Log')};
function boot(state){save();down();status('Booting…');
  const c=Object.fromEntries(KEYS.map(k=>[k,val(k)]));c.boot=c.bootf;c.cores=1;if(state)c.incoming=state;
  const err=PocketISO.start(JSON.stringify(c));if(err){status(err);return}
  status('Running · '+c.ram+' MB'+(c.net?' · WiFi on':''));connect(40)}
$('boot').onclick=()=>boot();
$('stop').onclick=()=>{down();PocketISO.stop();status('Stopped')};
$('reset').onclick=()=>{PocketISO.monitor('system_reset')};
$('saveState').onclick=()=>PocketISO.saveState(); $('loadState').onclick=()=>PocketISO.loadState();
// ---- mouse ----
let mask=0,mx=0,my=0,drag=false;
const ptr=()=>send([5,mask,...b16(mx),...b16(my)]);
const press=(bit,on)=>{mask=on?mask|bit:mask&~bit;ptr()};
function move(t){const r=cv.getBoundingClientRect();mx=Math.max(0,Math.min(cv.width-1,(t.clientX-r.left)*cv.width/r.width|0));my=Math.max(0,Math.min(cv.height-1,(t.clientY-r.top)*cv.height/r.height|0));ptr()}
const st=$('stage');let t0=0,moved=0,fingers=0,sx=0,sy=0;
st.addEventListener('touchstart',e=>{e.preventDefault();fingers=Math.max(fingers,e.touches.length);if(e.touches.length===1){t0=Date.now();moved=0;sx=e.touches[0].clientX;sy=e.touches[0].clientY;move(e.touches[0])}},{passive:false});
st.addEventListener('touchmove',e=>{e.preventDefault();const t=e.touches[0];if(Math.hypot(t.clientX-sx,t.clientY-sy)>10){moved=1;if(!(mask&1))press(1,true)}move(t)},{passive:false});
st.addEventListener('touchend',e=>{e.preventDefault();if(e.touches.length)return;
  if(!moved&&Date.now()-t0<300){const b=fingers>1?4:1;press(b,true);setTimeout(()=>press(b,false),60)}else if(!drag)press(1,false);fingers=0},{passive:false});
function hold(id,on,off){const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();b.classList.add('on');on()},{passive:false});
  for(const ev of ['touchend','touchcancel'])b.addEventListener(ev,e=>{e.preventDefault();b.classList.remove('on');off()},{passive:false})}
for(const[id,bit]of[['bl',1],['bm',2],['br',4]])hold(id,()=>press(bit,true),()=>press(bit,false));
$('bd').onclick=()=>{drag=!drag;$('bd').classList.toggle('on',drag);press(1,drag)};

// ---- keyboard (X11 keysyms) ----
const key=(k,d)=>send([4,d?1:0,0,0,...b32(k)]), tap=k=>{key(k,1);key(k,0)};
const K={Enter:0xff0d,Backspace:0xff08,Tab:0xff09,Escape:0xff1b,Delete:0xffff,ArrowLeft:0xff51,ArrowUp:0xff52,ArrowRight:0xff53,ArrowDown:0xff54};
for(const[id,k]of[['kenter','Enter'],['ku','ArrowUp'],['kd','ArrowDown'],['kl','ArrowLeft'],['kr','ArrowRight']])hold(id,()=>key(K[k],1),()=>key(K[k],0));
for(let i=1;i<=12;i++)hold('kf'+i,()=>key(0xffbd+i,1),()=>key(0xffbd+i,0));
for(const[id,k]of[['kshift',0xffe1],['kctrl',0xffe3]]){let on=false;$(id).onclick=()=>{on=!on;$(id).classList.toggle('on',on);key(k,on)}}
const kb=document.createElement('textarea');kb.id='kbInput';kb.setAttribute('autocapitalize','off');kb.setAttribute('autocorrect','off');document.body.appendChild(kb);
$('kbd').onclick=()=>kb.focus();
let old=' ';kb.value=old;
kb.addEventListener('input',()=>{const v=kb.value;let i=0;while(i<old.length&&i<v.length&&old[i]===v[i])i++;
  for(let j=i;j<old.length;j++)tap(K.Backspace);
  for(const c of v.slice(i))tap(c==='\n'?K.Enter:c.codePointAt(0)<256?c.codePointAt(0):0x1000000+c.codePointAt(0));
  old=v;if(v.length>100||!v||v.endsWith('\n')){old=kb.value=' '}});


window.rejected=why=>{
  const d=document.createElement('div');
  d.style.cssText='position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;background:#000e';
  d.innerHTML='<b style="color:#ff5c5c;font-size:22px">File rejected</b><span></span><small>Tap to close</small>';
  d.querySelector('span').textContent=why;d.onclick=()=>d.remove();$('stage').appendChild(d);
};

window.popup=text=>{rejected(text);const d=$('stage').lastChild;const h=d.querySelector('b');
  if(text.startsWith('Loaded')){h.textContent='File loaded';h.style.color='#7ee081'}else h.textContent='File problem'};
