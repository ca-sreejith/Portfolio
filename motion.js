const $ = selector => document.querySelector(selector);
const menu = $('#menu'), nav = $('nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
nav.onclick = () => toggleMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

// A closed liquid ribbon. Waves propagate around its circumference.
const canvas=$('canvas'), hero=$('#home'), motion=$('#motion');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
const count=224, sides=80, TAU=Math.PI*2;
const height=new Float32Array(count), speed=new Float32Array(count);
let x=0,y=0,tx=0,ty=0,time=0,frame,last=0,visible=true;
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function step(dt){
  const f=1-Math.exp(-dt*5);
  x+=(tx-x)*f;y+=(ty-y)*f;
  for(let i=0;i<count;i++){
    const curve=height[(i+1)%count]+height[(i+count-1)%count]-2*height[i];
    speed[i]+=(curve*6200-height[i]*14-speed[i]*3.6)*dt;
  }
  for(let i=0;i<count;i++)height[i]+=speed[i]*dt;
}
function disturb(e){
  if(paused)return;
  const r=canvas.getBoundingClientRect();
  tx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));
  ty=Math.max(-1,Math.min(1,1-(e.clientY-r.top)/r.height*2));
  if(Math.hypot(tx,ty)>1)return;
  const j=Math.round(count*(1+Math.atan2(ty,tx)/TAU));
  for(let k=-16;k<=16;k++){
    const i=(j+k)%count;
    speed[i]=Math.min(1.1,speed[i]+(e.type==='pointerdown'?1:.095)*Math.exp(-k*k/44));
  }
}
hero.addEventListener('pointermove',disturb);
hero.addEventListener('pointerdown',disturb);
hero.onpointerleave=()=>{tx=ty=0};
let render;
if(gl){
  const program=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec2 uv;
    attribute vec3 wave;
    uniform float t;
    uniform vec2 mouse;
    varying vec3 N,P;
    vec3 surface(float a,float b,float h){
      float k=a*3.+t*.83;
      float radius=.519+.10*sin(k)+.049*cos(2.*a-t*.69)+.032*sin(5.*a+t)+h;
      float z=.212*cos(k)+.102*sin(2.*a+t*.8);
      float tube=.232+.042*cos(3.*a-t)+.029*sin(2.*a+1.4*t)+.02*cos(3.*b+4.*a+t);
      tube+=.012*sin(6.*a-2.*b+t*1.7);
      vec3 p=vec3((radius+tube*cos(b))*vec2(cos(a),sin(a)),z+tube*sin(b));
      float tilt=.28*sin(t*.69)+mouse.y*.36;
      p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.yz;
      tilt=.27*cos(.54*t)+mouse.x*.41;
      p.xz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xz;
      return p;
    }
    void main(){
      P=surface(uv.x,uv.y,wave.y);
      vec3 da=surface(uv.x+.02805,uv.y,wave.z)-surface(uv.x-.02805,uv.y,wave.x);
      vec3 db=surface(uv.x,uv.y+.01,wave.y)-surface(uv.x,uv.y-.01,wave.y);
      N=normalize(cross(da,db));
      gl_Position=vec4(P.xy,-P.z*.7,1.-P.z*.13);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 N,P;
    float band(float a,float w){return exp(-a*a/(w*w));}
    void main(){
      vec3 n=normalize(N);
      vec3 eye=normalize(vec3(-P.xy,6.-P.z));
      vec3 r=reflect(-eye,n);
      float f=pow(1.-max(0.,dot(n,eye)),3.);
      float a=r.y+.21*r.x-.14*r.z;
      vec3 c=vec3(.018,.028,.05);
      c+=vec3(.26,.36,.49)*band(a-.52,.34);
      c+=vec3(.8,.87,.98)*band(a-.63,.121);
      c+=vec3(.72,.86,1.)*band(a-.31,.02);
      c+=vec3(.2,.32,.47)*band(a+.72,.2);
      c+=vec3(.93,.96,1.)*band(r.x+.79+.18*r.z,.095);
      c+=vec3(1.,.41,.17)*band(r.x-.72-.2*r.y,.13);
      c+=vec3(1.,.69,.4)*band(r.x-.77-.2*r.y,.026);
      c+=vec3(.8,.92,1.)*band(a+.44,.03)*smoothstep(-.4,.7,r.z);
      c+=vec3(.5,.66,.83)*f;
      c*=.72+.43*P.z+.22*P.y;
      c*=smoothstep(.02,.36,length(P.xy))*.74+.26;
      gl_FragColor=vec4(pow(c,vec3(.79)),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const uv=[],indices=[], waves=new Float32Array(count*sides*3);
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
    uv.push(i*TAU/count,j*TAU/sides);
    const a=i*sides+j,b=((i+1)%count)*sides+j,d=(j+1)%sides-j;
    indices.push(a,b,b+d,a,b+d,a+d);
  }
  function attr(name,data,n){
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,0,0);
  }
  attr('uv',new Float32Array(uv),2);attr('wave',waves,3);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const t=gl.getUniformLocation(program,'t'),mouse=gl.getUniformLocation(program,'mouse');
  render=()=>{
    for(let i=0,k=0;i<count;i++)for(let j=0;j<sides;j++){
      waves[k++]=height[(i+count-1)%count];waves[k++]=height[i];waves[k++]=height[(i+1)%count];
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,waves);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(t,time*.62+1.4);gl.uniform2f(mouse,x,y);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
  function resize(){
    canvas.width=canvas.height=Math.min(1450,Math.ceil(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    gl.viewport(0,0,canvas.width,canvas.height);render();
  }
  window.addEventListener('resize',resize);
  resize();
}else{
  canvas.classList.add('fallback');
  render=()=>canvas.style.rotate=(time*10+x*20)+'deg';
}
function animate(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  time+=dt;
  for(let i=0;i<5;i++)step(dt/5);
  render();
  frame=requestAnimationFrame(animate);
}
function refresh(){
  cancelAnimationFrame(frame);
  document.documentElement.classList.toggle('paused',paused);
  motion.setAttribute('aria-label',paused?'Play animation':'Pause animation');
  motion.querySelector('path').setAttribute('d',paused?'M8 5L18 12L8 19Z':'M8 5v14M16 5v14');
  if(visible&&!paused)frame=requestAnimationFrame(animate);
}
motion.onclick=()=>{paused=!paused;refresh()};
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(hero);
refresh();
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
