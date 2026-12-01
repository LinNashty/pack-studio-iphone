// Card-local coordinates keep the same wake lengths at table and inspection scale.
// The lens sprites are generated once; the evolving paths are drawn directly, with no blur pass.
const TAU = Math.PI * 2;
const W = 100, H = 140, padX = 32, padY = 32.2;
const period = (n, length = 1) => ((n % length) + length) % length;
const clamp = x => Math.max(0, Math.min(1, x));
const noise = n => period(Math.sin(n * 12.9898 + 4.73) * 43758.5453);
const optics = {
  silver: ['#85c4dd','#f1ffff','#7d98c5'],
  jade: ['#20d6ac','#c8fff3','#4298d0'],
  diamond: ['#37aaff','#d2fcff','#707efa'],
  voltage: ['#9764ff','#f0cfff','#458bff'],
  rose: ['#f363b7','#fff0f3','#bd67ef'],
  sun: ['#ffb34d','#fff9d1','#ff8478'],
  galaxy: ['#8279ff','#b9ffff','#ff81c8'],
  void: ['#8850e8','#e2ceff','#be4fa8']
};

const sprites = new Map();
function bloom(ctx, x, y, radius, color, alpha, ratio = 1) {
  let image = sprites.get(color);
  if (!image) {
    image = document.createElement('canvas');
    image.width = image.height = 64;
    const paint = image.getContext('2d');
    const light = paint.createRadialGradient(32,32,0,32,32,32);
    for (const [stop, opacity] of [[0,'ff'],[.14,'ce'],[.40,'60'],[.71,'17'],[1,'00']]) {
      light.addColorStop(stop, color + opacity);
    }
    paint.fillStyle = light;
    paint.fillRect(0,0,64,64);
    sprites.set(color,image);
  }
  ctx.globalAlpha = clamp(alpha);
  ctx.drawImage(image,x-radius,y-radius*ratio,radius*2,radius*2*ratio);
}

function star(ctx, x, y, radius, color, alpha) {
  bloom(ctx,x,y,radius*2.8,color,alpha*.47);
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();ctx.moveTo(x,y-radius*1.5);
  ctx.quadraticCurveTo(x+radius*.075,y-radius*.14,x+radius,y);
  ctx.quadraticCurveTo(x+radius*.09,y+radius*.08,x,y+radius*1.5);
  ctx.quadraticCurveTo(x-radius*.09,y+radius*.08,x-radius,y);
  ctx.quadraticCurveTo(x-radius*.09,y-radius*.10,x,y-radius*1.5);ctx.fill();
}

// Arc-length path around the print. A filament can round a corner without changing speed.
const round = 4, corner = Math.PI * round / 2;
const edges = [
  [W-2*round,round,0,1,0], [corner,W-round,round,-Math.PI/2],
  [H-2*round,W,round,0,1], [corner,W-round,H-round,0],
  [W-2*round,W-round,H,-1,0], [corner,round,H-round,Math.PI/2],
  [H-2*round,0,H-round,0,-1], [corner,round,round,Math.PI]
];
const length = edges.reduce((sum,p)=>sum+p[0],0);
function rim(distance, lift = 0) {
  let d = period(distance,length);
  for (const e of edges) {
    if (d > e[0]) { d -= e[0]; continue; }
    if (e.length===5) {
      const [,x,y,tx,ty] = e;
      return {x:x+tx*d+ty*lift,y:y+ty*d-tx*lift,nx:ty,ny:-tx};
    }
    const angle = e[3]+d/round, nx = Math.cos(angle), ny = Math.sin(angle);
    return {x:e[1]+nx*(round+lift),y:e[2]+ny*(round+lift),nx,ny};
  }
  return {x:round,y:-lift,nx:0,ny:-1};
}

// A brush with taper at both ends. Width is measured normal to its changing centerline.
function ribbon(ctx,points,color,width,alpha) {
  if (points.length<3 || alpha<=.002) return;
  const n=points.length-1;
  ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;ctx.beginPath();
  ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<n;i++) {
    const a=points[i-1],b=points[i+1],p=points[i];
    const dx=b.x-a.x,dy=b.y-a.y, thick=width*Math.sin(Math.PI*i/n)**.67/(Math.hypot(dx,dy)||1);
    p.lx=p.x-dy*thick;p.ly=p.y+dx*thick;
    ctx.lineTo(p.lx,p.ly);
  }
  ctx.lineTo(points[n].x,points[n].y);
  for(let i=n-1;i>0;i--){
    const p=points[i];ctx.lineTo(2*p.x-p.lx,2*p.y-p.ly);
  }
  ctx.closePath();ctx.fill();
}

function travel(ctx,t,seed,palette,kind) {
  const silver=kind==='silver', jade=kind==='jade';
  const fronts=silver?1:2, speed=silver?99:jade?78:83;
  for(let i=0;i<fronts;i++){
    const sign=i===1?-1:1, head=seed*length+i*210+t*speed*sign;
    const reach=silver?77:jade?64:92;
    for(let lane=0;lane<(silver?2:3);lane++){
      const pts=[];
      for(let n=0;n<=20;n++){
        const k=n/20,d=head-sign*reach*(1-k);
        const lift=.25+Math.sin(Math.PI*k)*((lane+1)*1.65+
          1.8*Math.sin(k*4.1-t*2.0+lane*2.1)+.7*Math.sin(k*9+t*2.3));
        pts.push(rim(d,lift));
      }
      if(lane===0)ribbon(ctx,pts,palette[0],2.8,.21);
      ribbon(ctx,pts,lane===0?palette[1]:palette[lane===1?0:2],lane===0?.48:.28,lane===0?.93:.67);
    }
    const p=rim(head,.8);
    bloom(ctx,p.x,p.y,silver?6.5:12,palette[0],.82);
    star(ctx,p.x,p.y,silver?1.55:2.15,palette[1],.98);
    radiance(ctx,p, silver?0:1,silver?22:28,silver?3.4:6.5,.83);
    if(silver)continue;
    for(let n=0;n<(jade?13:8);n++){
      const r=noise(n+11*i+seed),life=1.05+r*.76;
      const age=period(t/life+r*7);
      const d=head-sign*(age*life*speed-noise(n+seed+15)*9);
      const q=rim(d), spread=(6+14*r)*age;
      const x=q.x+q.nx*spread+Math.sin(age*5+n)*age*2;
      const y=q.y+q.ny*spread-age*(1+7*r);
      const alpha=Math.sin(Math.PI*age)**.6;
      bloom(ctx,x,y,(.8+r)*2.25,palette[0],alpha*.68);
      ctx.fillStyle=n%3?palette[1]:palette[0];ctx.globalAlpha=alpha;
      ctx.beginPath();ctx.arc(x,y,(.22+.52*r)*(1-.36*age),0,TAU);ctx.fill();
      if(jade && n%5===1)star(ctx,x,y,(.6+.7*r)*alpha,palette[1],alpha*.9);
    }
  }
}

function cutGlass(ctx,t,seed,p,rose) {
  ctx.save();ctx.beginPath();ctx.roundRect(0,0,W,H,3);ctx.clip();
  const f=period(t*(rose?.37:.42)+seed), cx=-58+f*244;
  const beam=ctx.createLinearGradient(cx-42,0,cx+45,28);
  for(const [at,a] of [[0,'00'],[.23,'05'],[.41,'2a'],[.47,'58'],[.50,'0a'],[.54,'32'],[.70,'0c'],[1,'00']])
    beam.addColorStop(at,(at===.47?p[1]:p[0])+a);
  ctx.fillStyle=beam;ctx.globalAlpha=.87;ctx.fillRect(0,0,W,H);
  for(let i=0;i<(rose?8:5);i++){
    const n=noise(i+seed*19),phase=period(t*.46+n);
    const side=i%2===0?-1:1, x=(side<0?0:W)+side*(1+n*3), y=4+n*128;
    const size=(rose?18:12)*(1+.35*n), skew=Math.sin(phase*TAU)*size*.38;
    ctx.globalAlpha=.28*Math.sin(phase*Math.PI)**2;ctx.fillStyle=i%3?p[0]:p[1];
    ctx.beginPath();ctx.moveTo(x,y-size);ctx.lineTo(x-side*size*(.18+phase*.54),y+skew);
    ctx.lineTo(x,y+size*1.16);ctx.fill();
    ctx.globalAlpha*=1.8;ctx.lineWidth=.24;ctx.strokeStyle=p[1];ctx.stroke();
  }
  ctx.restore();
}

// A refracted pencil of light separates into plates as it climbs the long side.
// Its point of incidence follows a different path from the broad face reflection.
function prism(ctx,t,seed,p) {
  for(let i=0;i<2;i++){
    const phase=period(t*.61+seed+i*.5),side=i?-1:1;
    const x=i?0:W, y=H*(1.12-1.24*phase),gain=Math.sin(Math.PI*phase)**.6;
    const beam=ctx.createLinearGradient(x,y,x-side*20,y-28);
    beam.addColorStop(0,p[1]+'b0');beam.addColorStop(.23,p[0]+'50');beam.addColorStop(1,p[0]+'00');
    ctx.fillStyle=beam;ctx.globalAlpha=.72*gain;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-side*(10+8*phase),y-34);ctx.lineTo(x-side*3,y-12);ctx.fill();
    const streak=[{x:x+side*1.2,y:y+18}, {x,y}, {x:x-side*(4+phase*4),y:y-18},
                  {x:x-side*16,y:y-28}];
    ribbon(ctx,streak,p[0],1.5,.5*gain);ribbon(ctx,streak,p[1],.34,.95*gain);
    radiance(ctx,{x,y,nx:side,ny:0},2,27,7,gain);
    bloom(ctx,x,y,12,p[0],gain*.88);
    star(ctx,x,y,2.4+phase,p[1],gain);
    for(let j=0;j<6;j++){
      const u=period(phase*1.8+j*.176),n=noise(i*7+j+seed);
      const qx=x+side*(2+u*(4+n*10)),qy=y+2+u*(18+n*10),r=.78+n*.65;
      ctx.fillStyle=j%2?p[1]:p[0];ctx.globalAlpha=gain*Math.sin(u*Math.PI)*.78;
      ctx.beginPath();ctx.moveTo(qx,qy-r*1.7);ctx.lineTo(qx+r*.54,qy);
      ctx.lineTo(qx,qy+r*1.7);ctx.lineTo(qx-r*.45,qy);ctx.closePath();ctx.fill();
    }
  }
}

// The wave from the seal loses coherence as it spreads. Its crest and its afterglow
// have separate radii, angular velocities and extinction; the centre stays readable.
function discharge(ctx,t,seed,p,dark) {
  const periodSec=dark?2.9:3.35;
  for(let fold=0;fold<2;fold++) {
    const age=period(t/periodSec+seed-fold*.19);
    const envelope=Math.sin(Math.PI*age)**1.2;
    const spread=(25+67*age**.78)*(fold?.92:1);
    ctx.save();
    ctx.translate(50+2.4*Math.sin(t*.61+seed),70+1.6*Math.cos(t*.49+fold));
    ctx.rotate((dark?-.54:.34)*t+seed*TAU+fold*.89);
    ctx.scale(1,1.03+.13*Math.sin(t*.59+fold));
    ctx.globalAlpha=envelope*(fold?.52:.88);
    drawPlate(ctx,dark?4:3,fold,-spread,-spread,spread*2,spread*2);
    ctx.restore();
  }
  // Specular glints breathe at the rim as the main wave leaves the seal.
  const cycle=t/periodSec+seed;
  for(let i=0;i<2;i++){
    const k=period(cycle+i*.49);
    const gain=Math.sin(Math.PI*k)**3;
    const pos=rim((seed+i*.47)*length+14*Math.sin(k*TAU),1);
    bloom(ctx,pos.x,pos.y,3+9*gain,p[0],.65*gain);
    star(ctx,pos.x,pos.y,.5+2.4*gain,p[1],gain);
  }
}

function lightning(ctx,t,seed,p) {
  for(let i=0;i<3;i++){
    const cycle=t*(.93+i*.12)+seed+i*.37;
    const phase=period(cycle), event=Math.floor(cycle);
    const life=clamp(phase/.22)*clamp((.92-phase)/.36);
    if(!life)continue;
    const anchor=noise(event+seed*9+11*i)*length;
    const distance=52+36*noise(i+event+32),reach=clamp(phase/.34);
    const pts=[];
    for(let j=0;j<=17;j++){
      const k=j===0?0:j===17?1:(j+(noise(j*5+event+i)-.5)*1.1)/17;
      const ease=Math.sin(k*Math.PI);
      const jolt=(noise(j*7+event+i)**1.8-.19)*10.4;
      const lift=.55+ease*(1.6+jolt+Math.sin(k*9+Math.sin(t*8)*.55)*2.6);
      pts.push(rim(anchor+(i%2?-1:1)*reach*distance*k,lift));
    }
    ribbon(ctx,pts,p[0],1.75,life*.28);ribbon(ctx,pts,p[0],.72,life);
    ribbon(ctx,pts,p[1],.225,life);
    const m=pts[10],q=rim(anchor+(i%2?-1:1)*reach*distance*.58);
    const fork=[m,{x:m.x+2*q.nx-1.4*q.ny,y:m.y+2*q.ny+1.4*q.nx},
      {x:m.x+4*q.nx+.9*q.ny,y:m.y+4*q.ny-.9*q.nx},{x:m.x+8*q.nx-3*q.ny,y:m.y+8*q.ny+3*q.nx}];
    ribbon(ctx,fork,p[1],.26,life*.85);
    const head=pts.at(-1);
    radiance(ctx,head,3,25,8.5,life*.86);
    bloom(ctx,head.x,head.y,5,p[0],life*.9);
    bloom(ctx,pts[0].x,pts[0].y,9,p[2],life*.54);
  }
}

function flare(ctx,t,seed,p) {
  for(let i=0;i<2;i++){
    const cycle=t*.67+seed+i*.5, f=period(cycle);
    const pos=rim(noise(Math.floor(cycle)+i+seed)*length);
    const a=Math.sin(Math.PI*f)**2, radius=2+a*4;
    bloom(ctx,pos.x,pos.y,7+9*a,p[0],a*.80);
    for(let j=0;j<5;j++){
      const angle=j*TAU/5+t*.13+i, dx=Math.cos(angle),dy=Math.sin(angle);
      const reach=radius*(j===0?2.8:1.5);
      ribbon(ctx,[{x:pos.x-dx*1.8,y:pos.y-dy*1.8},pos,
        {x:pos.x+dx*reach,y:pos.y+dy*reach}],p[1],j===0?.47:.28,a);
    }
    star(ctx,pos.x,pos.y,radius*.8,p[1],a);
  }
}

function orbital(ctx,t,seed,p) {
  const number=3, pitch=-.46+.08*Math.sin(t*.68+seed),cos=Math.cos(pitch),sin=Math.sin(pitch);
  function arm(theta,lane){
    const wave=Math.sin(theta*3+t*1.8+lane*1.31), rx=59+3.4*lane+wave*2.25;
    const ry=39+2.5*lane+3*Math.cos(theta*2-t*1.15);
    const sx=rx*Math.cos(theta),sy=ry*Math.sin(theta);
    return {x:50+sx*cos-sy*sin,y:70+sx*sin+sy*cos};
  }
  for(let i=0;i<number;i++){
    const h=t*(1.24+i*.055)+seed*TAU+i*TAU/number;
    const span=1.23+.52*(.5+.5*Math.sin(t*.81+i*1.95));
    const points=[];
    for(let j=0;j<=29;j++){
      const k=j/29;points.push(arm(h-(1-k)*span,i*.66));
    }
    const hue=p[i];
    for(let j=5;j<points.length-2;j+=4){
      const body=points[j],gain=Math.sin(j/(points.length-1)*Math.PI);
      bloom(ctx,body.x,body.y,2.3+gain*5.1,hue,gain*.30,.75);
    }
    ribbon(ctx,points,hue,1.37,.46);
    ribbon(ctx,points,hue,.64,.79);
    ribbon(ctx,points,p[1],.21,.84);
    const head=points.at(-1);star(ctx,head.x,head.y,1.15+i*.25,p[1],.88);
    for(let n=0;n<8;n++){
      const phase=period(t*.62+noise(n+seed+i));
      const q=arm(h-phase*2.0+noise(n+2*i)*.2,i*.66+(noise(9+n)-.45)*2.9);
      const size=.35+noise(n*3+seed)*.55;
      bloom(ctx,q.x,q.y,size*2,hue,.63*(1-phase));
      ctx.globalAlpha=(1-phase)*.90;ctx.fillStyle=p[1];
      ctx.beginPath();ctx.arc(q.x,q.y,size*.64,0,TAU);ctx.fill();
    }
  }
}

// Shared preprinted density fields. Advect, turn and dissolve them at full cadence;
// generating noise on the first frame of an opened pack would block input.
const textureUrl='/pack-studio-iphone/assets/print/optics/back-caustics.webp';
const tileSize=192;
const cloudColumns={sun:0,galaxy:1,void:2};
let texture=null;
let texturePending=false;
function prepareTexture(repaint){
  if(texture || texturePending)return;
  texturePending=true;
  const source=new Image();
  source.decoding='async';
  source.onload=()=>{
    texture=source;texturePending=false;repaint();
  };
  source.onerror=()=>{texturePending=false;};
  source.src=textureUrl;
}
function drawPlate(ctx,column,row,x,y,width,height){
  if(texture)ctx.drawImage(texture,column*tileSize,row*tileSize,tileSize,tileSize,x,y,width,height);
}

function radiance(ctx,point,column,width,depth,gain) {
  ctx.save();
  ctx.translate(point.x,point.y);
  ctx.transform(point.ny,-point.nx,point.nx,point.ny,0,0);
  ctx.globalAlpha=gain;
  drawPlate(ctx,column,2,-width/2,-depth*.23,width,depth);
  ctx.restore();
}

function nebula(ctx,t,seed,kind) {
  const dark=kind==='void',sun=kind==='sun',n=sun?5:7;
  const corners=dark?[90,321]:sun?[16,250]:[124,351];
  ctx.globalCompositeOperation=dark?'source-over':'lighter';
  if(dark){
    const sink=rim(corners[0]-11+7*Math.sin(t*.48+seed),4);
    bloom(ctx,sink.x,sink.y,22,'#050410',.93,.83);
    ctx.globalCompositeOperation='lighter';
    bloom(ctx,sink.x-8,sink.y+5,12,'#aa388d',.51);
    ctx.globalCompositeOperation='source-over';
  }
  for(let i=0;i<n;i++){
    const r=noise(i+seed),u=period(t*(.20+.07*r)+seed+i*.372);
    const wander=23*Math.sin(t*.62+seed*TAU+i*.37);
    const distance=corners[i%2]+wander+(r-.5)*47+(dark?1-u:u)*(24+19*r);
    const q=rim(distance,2+2*r);
    const out=dark?10*(1-u):5*u;
    // The bright, near layers shear past the broader mist and dissipate continuously.
    const size=(16+12*r)*(dark?1.19-.32*u:.72+.55*u);
    ctx.save();ctx.translate(q.x+out*q.nx,q.y+out*q.ny+(dark?3:-5)*u);
    ctx.rotate(Math.atan2(q.ny,q.nx)+i*.86+u*(i%3?-1:1)*1.27);
    ctx.globalAlpha=Math.sin(Math.PI*u)**.68*(dark?.98:sun?.76:.92);
    drawPlate(ctx,cloudColumns[kind],i%2,-size*1.39,-size*.85,size*2.78,size*1.70);
    ctx.restore();
  }
  ctx.globalCompositeOperation='lighter';
}
function sunburst(ctx,t,seed,p) {
  for(let i=0;i<9;i++) {
    const r=noise(seed+i),phase=period(t*(.4+.12*r)+r*4);
    const alpha=Math.sin(Math.PI*phase)**1.5;
    const base=rim((i%2?length*.52:0)+6+33*r+3*Math.sin(t*1.07+i));
    const ray=9+phase*(17+17*r),side=i%2?-1:1,spread=(r-.55)*.58;
    const a={x:base.x-spread*1.7,y:base.y+side*3},b={x:base.x,y:base.y},
      c={x:base.x+spread*ray,y:base.y-side*ray};
    const fade=clamp((32-Math.max(-c.y,c.y-H))/8);
    ribbon(ctx,[a,b,c],p[0],2.25,alpha*fade*.22);
    ribbon(ctx,[a,b,c],p[0],.65,alpha*fade*.90);
    bloom(ctx,base.x,base.y,6+r*4,p[0],alpha*.42);
  }
  flare(ctx,t,seed,p);
}

// Eddies follow the edge tangent before curling out into the air. Dark matter
// reverses the drift so its violet filaments collapse into the stock.
function vapor(ctx,t,seed,p,dark) {
  for(let lane=0;lane<3;lane++){
    const speed=.22+lane*.034, age=period(t*speed+seed+lane*.37);
    const direction=lane%2?-1:1;
    const inlet=(seed+lane*.39)*length+18*Math.sin(t*.69+lane);
    const gain=Math.sin(Math.PI*age)**.75;
    const tail=dark?1-age:age;
    const points=[];
    for(let j=0;j<=11;j++){
      const u=j/11, twist=u*(4.7+tail*1.8)+lane+t*.92;
      const spread=(2.7+tail*10.3)*Math.sin(Math.PI*u);
      const p=rim(inlet+direction*(u*(31+tail*17)+10*tail),
                  .6+spread*(.78+.58*Math.sin(twist))+.9*Math.sin(2*twist));
      points.push(p);
    }
    const hue=p[lane===1?2:0];
    ribbon(ctx,points,hue,1.68,gain*.24);
    ribbon(ctx,points,hue,.58,gain*.76);
    const head=points[dark?2:9];
    bloom(ctx,head.x,head.y,4+gain*4.5,hue,gain*.38,.8);
    for(let dust=0;dust<4;dust++){
      const n=noise(dust+lane*5+seed),u=period(age+n);
      const origin=points[2+dust*2];
      const drift=(dark?1-u:u)*(3+n*6);
      const x=origin.x+origin.nx*drift, y=origin.y+origin.ny*drift-u*(2+4*n);
      const opacity=gain*Math.sin(Math.PI*u);
      if(dust===0)star(ctx,x,y,.66+n*.56,p[1],opacity*.92);
      else bloom(ctx,x,y,.86+n*1.12,hue,opacity*.81);
    }
  }
}

// Each stock shares one decoded image containing its three registered scatter
// bands. Once mounted, the browser can breathe the bands without repainting them.
const cupCycles={'ittf-pearl':3.6,'ittf-emerald':2.8,'ittf-gold':2.65};
const cupImages=new Map();
const cupRimUrl=kind=>'/pack-studio-iphone/assets/print/optics/'+kind+'-rim.webp';
export function warmCupEdges(kinds,signal) {
  if(signal.aborted)return;
  for(const kind of kinds){
    if(cupImages.has(kind))continue;
    const image=new Image();
    image.decoding='async';
    image.fetchPriority='low';
    cupImages.set(kind,image);
    image.src=cupRimUrl(kind);
    image.decode().catch(()=>cupImages.delete(kind));
  }
}

function mountCupRim(el,kind){
  const cycle=cupCycles[kind];
  el.style.setProperty('--cup-period',cycle+'s');
  el.style.setProperty('--near-lag',(cycle*.48/TAU)+'s');
  el.style.setProperty('--far-lag',(cycle*1.30/TAU)+'s');
  el.style.setProperty('--cup-sheet','url("'+cupRimUrl(kind)+'")');
  if(!el.firstElementChild)for(const band of ['far','near','edge']){
    const layer=document.createElement('i');
    layer.className='cup-scatter scatter-'+band;
    el.append(layer);
  }
}

function draw(state,time) {
  const {ctx,cw,ch,kind,seed,p}=state;
  if(!cw||!ch)return;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);
  const sx=cw/(W+2*padX),sy=ch/(H+2*padY);
  ctx.setTransform(sx,0,0,sy,padX*sx,padY*sy);
  ctx.globalCompositeOperation='lighter';
  const t=time + seed*2.7;
  if(kind==='sun'||kind==='galaxy'||kind==='void')nebula(ctx,t,seed,kind);
  if(kind==='silver'||kind==='jade')travel(ctx,t,seed,p,kind);
  if(kind==='diamond'||kind==='rose')cutGlass(ctx,t,seed,p,kind==='rose');
  if(kind==='diamond')prism(ctx,t,seed,p);
  if(kind==='voltage'||kind==='void')lightning(ctx,t,seed,p);
  if(kind==='rose')flare(ctx,t,seed,p);
  if(kind==='sun')sunburst(ctx,t,seed,p);
  if(kind==='galaxy'||kind==='void')vapor(ctx,t,seed,p,kind==='void');
  if(kind==='galaxy')orbital(ctx,t,seed,p);
  if(kind==='rose'||kind==='void')discharge(ctx,t,seed,p,kind==='void');
  if(kind==='sun')vapor(ctx,t*.85,seed,p,false);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}

function register() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const seen = new Set(), running = new Set(), pool = new WeakMap();
  const touch=matchMedia('(pointer:coarse)');
  let pending=0, nextFrame=0;
  function advance(now) {
    pending=0;
    // Keep 60 independent optical samples per second on high-refresh touch screens.
    if(!touch.matches || now>=nextFrame-1){
      for(const state of running)draw(state,now*.001);
      nextFrame=touch.matches?Math.max(nextFrame+1000/60,now):now;
    }
    if(running.size)pending=requestAnimationFrame(advance);
  }
  function schedule() {
    running.clear();
    const modal=document.querySelector('dialog[open]');
    for(const state of seen){
      const el=state.el;
      const visible=!document.hidden && (!modal || modal.contains(el)) && !el.closest('.st-room[data-paused]');
      if(cupCycles[state.kind]){
        // Re-enter the current breath when scrolling the card back into view.
        if(visible&&!el.hasAttribute('data-emitting')){
          const cycle=cupCycles[state.kind];
          const phase=period((performance.now()*.001+state.seed*2.7)/cycle+.25);
          el.style.setProperty('--cup-delay',(-phase*cycle)+'s');
        }
        el.toggleAttribute('data-emitting',visible);
      }else if(visible){
        if(reduced.matches)draw(state,1.12);
        else running.add(state);
      }
    }
    if(running.size&&!pending)pending=requestAnimationFrame(advance);
    else if(!running.size&&pending){cancelAnimationFrame(pending);pending=0;}
  }
  const observer = new IntersectionObserver(entries=>{
    for(const entry of entries){
      const state=pool.get(entry.target);
      if(!state)continue;
      if(entry.isIntersecting && entry.intersectionRect.width>0)seen.add(state);
      else {
        seen.delete(state);
        if(cupCycles[state.kind])state.el.removeAttribute('data-emitting');
      }
    }
    schedule();
  });
  const sizes=new ResizeObserver(entries=>{
    for(const entry of entries){
      const state=pool.get(entry.target);if(!state)continue;
      const {width,height}=entry.contentRect;
      const dpr=Math.min(devicePixelRatio||1,1.65,640/Math.max(1,width,height));
      state.cw=Math.round(width*dpr);state.ch=Math.round(height*dpr);
      if(state.canvas.width!==state.cw)state.canvas.width=state.cw;
      if(state.canvas.height!==state.ch)state.canvas.height=state.ch;
      if(seen.has(state))draw(state,reduced.matches?1.12:performance.now()*.001);
    }
  });
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  new MutationObserver(schedule).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open','data-paused']});
  customElements.define('pack-rarity-flow',class extends HTMLElement {
    connectedCallback(){
      if(pool.has(this))return;
      const kind=this.dataset.optic, p=optics[kind];
      if(!p&&!cupCycles[kind])return;
      const seed=noise(Number(this.dataset.seed)+11);
      const card=this.closest('.card.reverse');
      if(card){
        // Rebuilding neighbouring tiles must not restart their tremor together.
        const phase=(Number(this.dataset.seed)*.137)%2.1;
        card.style.setProperty('--wake-delay',(-performance.now()/1000-phase).toFixed(3)+'s');
      }
      if(cupCycles[kind]){
        mountCupRim(this,kind);
        pool.set(this,{el:this,kind,seed});
        observer.observe(this);
        return;
      }
      prepareTexture(schedule);
      const canvas=this.querySelector('canvas')||document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      if(!canvas.parentNode)this.append(canvas);
      const state={el:this,canvas,ctx,cw:0,ch:0,kind,p,seed};
      pool.set(this,state);sizes.observe(this);observer.observe(this);
    }
    disconnectedCallback(){
      const state=pool.get(this);if(!state)return;
      if(cupCycles[state.kind])this.removeAttribute('data-emitting');
      observer.unobserve(this);sizes.unobserve(this);seen.delete(state);running.delete(state);pool.delete(this);
      if(!running.size&&pending){cancelAnimationFrame(pending);pending=0;}
    }
  });
}
if(typeof window!=='undefined' && window.customElements && !customElements.get('pack-rarity-flow'))register();
