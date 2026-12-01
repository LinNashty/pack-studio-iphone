// The sleeve is open down its two long sides. Under it, the lid of the
// printed carton folds at the back shoulder and its front flap untucks.
export const ittfBoxSize = {width: 510, height: 790};
const clamp = value => Math.min(1, Math.max(0, value));
const ease = (p, start, end) => {
  const t = clamp((p-start)/(end-start));
  return t*t*(3-2*t);
};
let surfaces;
export function warmITTFBox() {
  if (!surfaces) {
    surfaces = new Image();
    surfaces.src = '/pack-studio-iphone/assets/ittf-pack/carton-surfaces.webp';
  }
  return surfaces;
}

// x runs left to right, z runs front to back and y runs down the print.
const project = ([x,z,y]) => [7 + 379*x + 115*z, 38 + 77*x - 31*z + 667*y];
const face = (z, top=0, bottom=1) => [[0,z,top],[1,z,top],[1,z,bottom],[0,z,bottom]];
const roof = [[0,1,0],[1,1,0],[1,0,0],[0,0,0]];
const flank = [[1,0,0],[1,1,0],[1,1,1],[1,0,1]];
const projected = points => points.map(project);

function paintPlane(ctx, texture, source, corners) {
  const [a,b,,d] = corners;
  const [sx,sy,sw,sh] = source;
  ctx.save();
  ctx.transform((b[0]-a[0])/sw, (b[1]-a[1])/sw,
                (d[0]-a[0])/sh, (d[1]-a[1])/sh, a[0],a[1]);
  ctx.drawImage(texture,sx,sy,sw,sh,0,0,sw,sh);
  ctx.restore();
}
function tint(ctx, points, color) {
  ctx.beginPath();
  for (const [i,[x,y]] of points.entries()) {
    if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function crease(ctx, points, color, weight) {
  ctx.beginPath();
  for (const [i,[x,y]] of points.entries()) {
    if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
}
const surface = (ctx, atlas, index, plane) =>
  paintPlane(ctx,atlas,[(index%4)*440,Math.floor(index/4)*768,440,768],projected(plane));

function forward(plane) {
  const [a,b,,d]=projected(plane);
  return (b[0]-a[0])*(d[1]-a[1]) - (b[1]-a[1])*(d[0]-a[0])>0;
}
function liner(ctx,plane) {
  const corners=projected(plane), [a,,c]=corners;
  const stock=ctx.createLinearGradient(a[0],a[1],c[0],c[1]);
  stock.addColorStop(0,'#b3beb1');stock.addColorStop(.52,'#e4e4d9');stock.addColorStop(1,'#c5d0c4');
  tint(ctx,corners,stock);
}

function openLid(p) {
  const hinge = 1.22 * ease(p,.36,.79);
  const flap = .73 * ease(p,.26,.61);
  const depth = 27.6/128;
  function rotate(point,angle,pivotZ) {
    const [x,z,y] = point, dz=(z-pivotZ)*depth;
    return [x, pivotZ + (dz*Math.cos(angle)-y*Math.sin(angle))/depth,
            y*Math.cos(angle)+dz*Math.sin(angle)];
  }
  const lid = pt => rotate(pt,hinge,1);
  const panel = pt => lid(rotate(pt,flap,0));
  return {lid,panel};
}
function renderInner(ctx,atlas,packet,p) {
  // From the landing angle the rear wall is visible on the inside.
  tint(ctx,projected(face(1,.002,1)),'#dadad2');
  const inside = projected(roof);
  const well = ctx.createLinearGradient(inside[0][0],inside[0][1],inside[3][0],inside[3][1]);
  well.addColorStop(0,'#15251e');well.addColorStop(.57,'#465a4c');well.addColorStop(1,'#16261f');
  tint(ctx,inside,well);
  if(packet?.width) {
    const width=packet.naturalWidth||packet.width, height=packet.naturalHeight||packet.height;
    for(let i=4;i>=0;i--) {
      const z=.12+i*.18, y=.074+(i%2)*.017;
      paintPlane(ctx,packet,[0,0,width,height],
        projected([[.036,z,y],[.964,z,y+.004],[.964,z,y+.89],[.036,z,y+.886]]));
    }
  }
  surface(ctx,atlas,3,flank);
  surface(ctx,atlas,2,face(0));
  const slot = projected([[.325,0,.476],[.365,0,.461],[.64,0,.461],[.674,0,.476]]);
  crease(ctx,slot,'#2444367a',1.1);

  const {lid,panel}=openLid(p);
  const ear=flank.map(([x,z,y])=>panel([x,z,y*.586]));
  surface(ctx,atlas,forward(ear)?6:7,ear);
  const top=roof.map(lid);
  if(forward(top))surface(ctx,atlas,5,top);else liner(ctx,top);
  const creasePoints=projected(top);
  crease(ctx,[creasePoints[3],creasePoints[2]],'#f1eee2a1',1);
  const flap=face(0,0,.586).map(panel);
  if(p>.32) {
    // The unprinted locking tongue clears the front-wall slot as the panel lifts.
    const tongue=[[.043,0,.58],[.96,0,.58],[.96,0,.71],[.94,0,.758],[.88,0,.782],
      [.82,0,.777],[.78,0,.75],[.69,0,.652],[.65,0,.65],[.58,0,.699],[.42,0,.699],
      [.35,0,.65],[.31,0,.652],[.22,0,.75],[.18,0,.777],[.12,0,.782],[.06,0,.758],[.043,0,.71]];
    ctx.save();ctx.globalAlpha*=ease(p,.32,.46);
    tint(ctx,projected(tongue.map(panel)),'#d7dacf');ctx.restore();
  }
  if(forward(flap))surface(ctx,atlas,4,flap);else liner(ctx,flap);
  const corners=projected(flap);
  crease(ctx,[corners[3],corners[2]],'#98a798',1.15);
}
function renderSleeve(ctx,atlas,p,inside) {
  const slip=ease(p,0,.43), leave=ease(p,.30,.44);
  if(leave>=1)return;
  ctx.save();
  ctx.translate(402*slip+28*leave,78*slip+5*leave);
  ctx.globalAlpha=1-leave;
  if(inside) {
    liner(ctx,face(1.012,-.004,1.004));
    liner(ctx,roof.map(([x,z])=>[x,z,1.004]));
    ctx.restore();return;
  }
  const roofOuter=roof.map(([x,z,y])=>[x*1.008-.005,(z-.5)*1.025+.5,y-.005]);
  const band=face(-.016,-.004,1.001).map(([x,z,y])=>[x*1.008-.005,z,y]);
  surface(ctx,atlas,1,roofOuter);
  surface(ctx,atlas,0,band);
  const corners=projected(band), cap=projected(roofOuter);
  crease(ctx,[cap[0],cap[1],cap[2]],'#b6d5c38f',1.05);
  crease(ctx,[corners[3],corners[0],corners[1],corners[2]],'#d6e5d9ae',1.05);
  // A hairline of the stock is visible at the open side of the sleeve.
  crease(ctx,[corners[2],corners[1],cap[1]],'#f0eee0c7',1.3);
  ctx.restore();
}

export function renderITTFBox(ctx,w,h,p,atlas,packet) {
  ctx.save();
  ctx.scale(w/ittfBoxSize.width,h/ittfBoxSize.height);
  renderSleeve(ctx,atlas,p,true);
  renderInner(ctx,atlas,packet,p);
  renderSleeve(ctx,atlas,p,false);
  ctx.restore();
}
export function drawITTFBox(ctx,closed,w,h,p,packet) {
  const atlas = warmITTFBox();
  if(p<=0 || !atlas.complete || !atlas.naturalWidth) {
    ctx.drawImage(closed,0,0,w,h);return;
  }
  renderITTFBox(ctx,w,h,p,atlas,packet);
}
