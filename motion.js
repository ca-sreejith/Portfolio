const $=selector=>document.querySelector(selector);
// Set the public URL of each completed project to activate its entry.
const projectURLs={model:'',dashboard:''};
for(const [id,title] of [['model','Three-statement model'],['dashboard','Power BI dashboard']]){
  if(!projectURLs[id].startsWith('https://'))continue;
  const link=document.createElement('a');
  link.href=projectURLs[id];
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.className='textlink';
  link.setAttribute('aria-label','View '+title);
  link.textContent='View project ↗';
  document.getElementById(id).querySelector('.case-meta span').replaceWith(link);
}
const chapters=[...document.querySelectorAll('section')];
$('.progress').lastChild.textContent=String(chapters.length).padStart(2,'0');
const nav=$('nav'), menu=$('#menu'), links=[...nav.children,$('.connect')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function tick(){ $('time').textContent=clock.format(new Date()) }
tick();setInterval(tick,1000);
const loop=chapters[0].cloneNode(true);
loop.id='loop';loop.inert=true;loop.setAttribute('aria-hidden','true');
$('main').append(loop);
const scenes=[...chapters,loop].map(section=>({section,copy:section.querySelector('.copy'),art:section.querySelector('.art')}));
const dots=links.map((link,i)=>{
  const dot=document.createElement('button');
  dot.setAttribute('aria-label',link.textContent);
  dot.onclick=()=>go(i);
  $('#lines').append(dot);
  return dot;
});
let current=-1,scheduled=false;
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?'Close':'Menu';
  nav.classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
function go(i){
  toggleMenu(false);
  const target=i<0?chapters.at(-1):scenes[i].section;
  window.scrollTo({top:target.offsetTop,behavior:reduced.matches||document.body.classList.contains('still')?'instant':'smooth'});
}
document.querySelectorAll('a[href^="#"]').forEach(link=>link.onclick=e=>{
  e.preventDefault();
  go(chapters.indexOf($(link.hash)));
});
$('#prev').onclick=()=>go(current-1);
$('#next').onclick=()=>go(current+1);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')toggleMenu(false);
  if(e.target.matches("input"))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
    e.preventDefault();
    go(e.key==='Home'?0:e.key==='End'?chapters.length-1:e.key==='ArrowRight'?current+1:current-1);
  }
});
$('#restart').onclick=()=>go(chapters.length);
// A continuous copper thread. Interpolate between measured chapter starts,
// so the marker also tracks chapters taller than the viewport.
const track=$('#track'),ink=$('#ink'),bead=$('#bead'),halo=$('#halo');
function moveThread(progress){
  const w=$('#thread').clientWidth,h=$('#thread').clientHeight;
  const phase=progress*2*Math.PI;
  const cursor=progress/chapters.length;
  const center=w*.5;
  let d='M '+center+' 0';
  for(let i=0;i<6;i++){
    const y=h*i/6, dy=h/6;
    const bend=(i%2?-1:1)*w*(.22+.24*Math.sin(phase+i*.9));
    d+=' C '+(center+bend)+' '+(y+dy*.33)+' '+(center+bend)+' '+(y+dy*.67)+' '+center+' '+(y+dy);
  }
  track.setAttribute('d',d);ink.setAttribute('d',d);
  const length=track.getTotalLength();
  const portion=.04+.92*cursor;
  ink.style.strokeDasharray=(length*portion)+' '+length;
  const point=track.getPointAtLength(portion*length);
  for(const dot of [bead,halo]){
    dot.setAttribute('cx',point.x);dot.setAttribute('cy',point.y);
  }
  const cover=Math.max(0,1-Math.min(progress,chapters.length-progress)*2);
  document.body.style.setProperty('--cover',cover);
  $('#thread').style.opacity=cursor>.95?1-(cursor-.95)*18:1;
}
function update(){
  scheduled=false;
  const vh=innerHeight;
  // The duplicate opening shot allows the last scene to track into the first.
  if(scrollY>0 && scrollY>=loop.offsetTop-1 || (scrollY>0 && scrollY+vh>=document.documentElement.scrollHeight-1)){
    window.scrollTo({top:0,behavior:'instant'});
  }
  let selected=0, progress=0;
  scenes.forEach(({section,art,copy},i)=>{
    const rect=section.getBoundingClientRect();
    if(rect.top<=0)progress=i+Math.min(1,-rect.top/rect.height);
    if(rect.top<=vh*.5)selected=i%chapters.length;
    if(rect.bottom<0||rect.top>vh)return;
    // Avoid covering the first or last lines of long mobile chapters.
    const offset=rect.top>0?rect.top:Math.min(0,rect.bottom-vh);
    const t=reduced.matches||document.body.classList.contains('still')?0:Math.max(-1,Math.min(1,offset/vh));
    const fade=Math.max(0,1-Math.pow(Math.abs(t),2)*1.65);
    art.style.transform='translate3d(0,'+(-t*vh*.34)+'px,'+(-t*260)+'px) rotateY('+(-t*12)+'deg)';
    copy.style.transform='translate3d(0,'+(-t*vh*.14)+'px,'+(-t*110)+'px)';
    art.style.opacity=copy.style.opacity=fade;

  });
  moveThread(reduced.matches||document.body.classList.contains('still')?selected:progress);
  if(selected!==current){
    current=selected;
    $('output').value=String(selected+1).padStart(2,'0');
    links.forEach((link,i)=>[link,dots[i]].forEach(el=>el.setAttribute('aria-current',String(i===current))));
    $('#next').setAttribute('aria-label',current===chapters.length-1?'Return home':'Next chapter');
  }
}
function schedule(){
  if(!scheduled){scheduled=true;requestAnimationFrame(update)}
}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule);
reduced.addEventListener('change',schedule);
document.fonts.ready.then(schedule);
update();
const sound = $('#audio');
let audio, volume;
sound.onclick = async () => {
  if(!audio){
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = 0;
    volume.connect(audio.destination);
    for(const freq of [146.83,220,293.66,369.99,440.4]){
      const tone=audio.createOscillator(), gain=audio.createGain();
      const lfo=audio.createOscillator(), depth=audio.createGain();
      tone.frequency.value=freq;
      gain.gain.value=.025;
      depth.gain.value=.022;
      lfo.frequency.value=.048+Math.random()*.12;
      lfo.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(volume);
      tone.start(); lfo.start();
    }
  }
  await audio.resume();
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  volume.gain.setTargetAtTime(enabled?.55:0,audio.currentTime,enabled?.5:.08);
  sound.setAttribute('aria-pressed',enabled);
  sound.lastChild.textContent=enabled?'Sound on':'Sound off';
};

// Keep normal page scrolling available while either gallery is visible.
function gallery(root, selector, titles) {
  const items=[...root.querySelectorAll(selector)];
  const [prev,next]=root.querySelectorAll('.switch button');
  const play=root.querySelector('#play');
  let index=0, visible=false, paused=reduced.matches;
  function sync(){
    if(!play)return;
    items.forEach((video,i)=>{
      if(i!==index || paused || !visible || document.hidden)video.pause();
      else video.play().catch(()=>state());
    });
    state();
  }
  function state(){
    const stopped=items[index].paused;
    play.textContent=stopped?'▶':'❚❚';
    play.setAttribute('aria-label',stopped?'Play preview':'Pause preview');
  }
  function show(step){
    index=(index+step+items.length)%items.length;
    items.forEach((item,i)=>{
      item.dataset.place=(i-index+items.length)%items.length;
      item.setAttribute('aria-hidden',String(i!==index));
    });
    if(play&&step)items[index].currentTime=0;
    root.querySelector('.switch span').textContent=titles[index];
    sync();
  }
  prev.onclick=()=>show(-1);
  next.onclick=()=>show(1);
  let start;
  root.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
  root.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))show(dx<0?1:-1);
    start=null;
  });
  if(play){
    play.onclick=()=>{paused=!items[index].paused;sync()};
    items.forEach((video,i)=>{
      video.onplay=video.onpause=state;
      video.onended=()=>{if(i===index)show(1)};
    });
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
    new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>.32;sync();
    },{threshold:[0,.33]}).observe(root);
  }
  show(0);
}
gallery($('.issues'),'img',['09  /  SpiceJet','08  /  Tata Sons','03  /  IndiGo']);
gallery($('.reels'),'video',['Debt Snowball','Day 13 · Tax losses']);

// Pointer-driven light, parallax and floating copper flecks.
const dust=$('#dust'),brush=dust.getContext('2d'),effects=$('#effects');
let width,height,particles,frameId,previousTime=0;
let mx=0,my=0,dx=0,dy=0,focus=0,inside=false,pausedFX=reduced.matches;
function sizeDust(){
  const scale=Math.min(2,devicePixelRatio);
  width=innerWidth;height=innerHeight;
  dust.width=width*scale;dust.height=height*scale;
  brush.setTransform(scale,0,0,scale,0,0);
  particles=Array.from({length:Math.min(108,Math.max(24,Math.round(width*height/13000)))},()=>({
    x:Math.random()*width,y:Math.random()*height,z:.3+Math.random(),phase:Math.random()*6.28,vx:0,vy:0
  }));
}
function paint(t){
  frameId=requestAnimationFrame(paint);
  if(t-previousTime<15)return;
  const dt=Math.min(.044,(t-previousTime)/1000);
  previousTime=t;
  const ease=1-Math.exp(-dt*7);
  focus+=((inside?1:0)-focus)*ease;
  dx+=((inside?mx/width*2-1:0)-dx)*ease;
  dy+=((inside?my/height*2-1:0)-dy)*ease;
  if(Math.abs(dx)+Math.abs(dy)>.0001||inside){
    const style=document.body.style;
    style.setProperty('--px',(dx*11).toFixed(2)+'px');
    style.setProperty('--py',(dy*8).toFixed(2)+'px');
    style.setProperty('--rx',(-dy).toFixed(3));
    style.setProperty('--ry',dx.toFixed(3));
    style.setProperty('--angle',(Math.hypot(dx,dy)*2.8).toFixed(2)+'deg');
  }
  brush.clearRect(0,0,width,height);
  if(focus>.01){
    const light=brush.createRadialGradient(mx,my,0,mx,my,235);
    light.addColorStop(0,'rgba(229,144,70,'+(.11*focus)+')');
    light.addColorStop(1,'rgba(229,144,70,0)');
    brush.fillStyle=light;brush.fillRect(mx-235,my-235,470,470);
  }
  for(const p of particles){
    const ax=p.x-mx,ay=p.y-my,d=Math.hypot(ax,ay)||1;
    const force=focus*Math.max(0,1-d/155);
    const drag=Math.exp(-dt*3.2);
    p.vx=p.vx*drag+dt*force*(ax-ay*.45)/d*560;
    p.vy=p.vy*drag+dt*force*(ay+ax*.45)/d*560;
    p.x=(p.x+dt*(p.vx+Math.sin(t*.0007+p.phase)*10*p.z)+width)%width;
    p.y=(p.y+dt*(p.vy-12*p.z)+height)%height;
    const radius=p.z*(1.32+force);
    brush.fillStyle='rgba(179,93,46,'+(.26+.12*Math.sin(p.phase+t*.0016)+force*.28)+')';
    brush.beginPath();brush.arc(p.x,p.y,radius,0,Math.PI*2);brush.fill();
  }
}
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  mx=e.clientX;my=e.clientY;inside=true;
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>inside=false);
window.addEventListener('blur',()=>inside=false);
function refreshEffects(){
  cancelAnimationFrame(frameId);
  document.body.classList.toggle('still',pausedFX);
  effects.title=pausedFX?'Enable visual effects':'Pause visual effects';
  effects.setAttribute('aria-label',effects.title);
  dust.hidden=pausedFX;
  if(pausedFX){
    ['--px','--py','--rx','--ry','--angle'].forEach(k=>document.body.style.removeProperty(k));
  }else if(!document.hidden)frameId=requestAnimationFrame(paint);
  schedule();
}
effects.onclick=()=>{pausedFX=!pausedFX;refreshEffects()};
reduced.addEventListener('change',()=>{pausedFX=reduced.matches;refreshEffects()});
document.addEventListener('visibilitychange',refreshEffects);
window.addEventListener('resize',sizeDust);
sizeDust();refreshEffects();
