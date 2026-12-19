import {spotFor} from './passages.js';
import {byRoom,open,portals,rooms} from './plan.js';

const ink='#292015',red='#992411',teal='#014b50',paper='#faeccb';
let bamboo;
export function loadInk(refresh){
  if(bamboo)return;
  bamboo=new Image();
  bamboo.onload=refresh;
  bamboo.src=new URL('../../assets/map02/scroll/bamboo.webp',import.meta.url);
}
export const numberOf=part=>rooms.indexOf(part)+1;

// Draw in CSS pixels so the lettering and marker sizes survive a change of scope.
export function drawScroll(canvas,area,steps,state,pose,here,targets,text,mini,focus,objective){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return [];
  const dpr=Math.min(3,Math.max(2,devicePixelRatio));
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineCap='round';
  const left=Math.min(...area.map(r=>r.l)),right=Math.max(...area.map(r=>r.r));
  const top=Math.min(...area.map(r=>r.n)),bottom=Math.max(...area.map(r=>r.s));
  const pad=mini?7:14;
  const scale=Math.min((w-2*pad)/(right-left),(h-2*pad)/(bottom-top));
  const x=u=>w/2+(u-(left+right)/2)*scale,z=v=>h/2+(v-(top+bottom)/2)*scale;
  const boxes=area.map(r=>({r,l:x(r.l),t:z(r.n),w:r.w*scale,h:r.d*scale}));
  const sx=x(pose.x),sy=z(pose.z),radius=mini?5.6:Math.min(15,Math.max(8,scale*1.23));
  let seed=76;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function line(a,b,c,d,color,width){
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function oval(a,b,rx,ry,color,width,fill,angle=0){
    ctx.beginPath();ctx.ellipse(a,b,rx,ry,angle,0,Math.PI*2);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  // Tapered ink with deterministic dry edges. Never regenerate noise per frame.
  function brush(a,b,c,d,width,color=ink){
    const n=Math.max(3,Math.ceil(Math.hypot(c-a,d-b)/5));
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(d-b,c-a));
    const length=Math.hypot(c-a,d-b);
    ctx.fillStyle=color;ctx.beginPath();
    for(const sign of [1,-1])for(let i=0;i<=n;i++){
      const u=sign>0?i/n:1-i/n;
      ctx.lineTo(u*length,width*(sign*(.37+random()*.28)+Math.sin(17*u)*.1));
    }
    ctx.closePath();ctx.fill();
    if(!mini){
      for(let j=0;j<4;j++){
        const y=(random()-.5)*width*1.7;
        line(-random()*2,y,length+random()*2,y+random()-.5,color+'88',.52);
      }
    }
    ctx.restore();
  }
  function empty(a,b,width,height){
    return boxes.every(box=>box.l>=a+width||box.t>=b+height||box.l+box.w<=a||box.t+box.h<=b);
  }
  if(!mini){
    const size=Math.min(w*.49,202);
    for(const factor of [1,.8,.6]){
      const a=size*factor;
      if(!empty(0,h-a*.52,a,a*.52))continue;
      if(bamboo?.naturalWidth){
        // The mobile illustration includes the boat. The wider scroll has a separate river scene.
        const half=bamboo.height/2;
        ctx.drawImage(bamboo,0,w>=355?half:0,bamboo.width,half,0,h-a*.52,a,a*.52);
      }
      break;
    }
    if(empty(w-48,0,48,66)){
      const a=w-24,b=39;
      oval(a,b,17,17,ink,.9);line(a-22,b,a+22,b,ink,.9);line(a,b-18,a,b+22,ink,.9);
      ctx.font='700 15px FerryBrush,serif';ctx.fillStyle=ink;ctx.fillText('N',a,11);
      ctx.fillStyle=red;ctx.fill(new Path2D('M'+a+' '+(b-19)+'l5 25 -5 -3 -5 3Z'));
    }
  }
  for(const {r,l,t,w:width,h:height} of boxes){
    const task=targets.includes(r.id);
    ctx.fillStyle=r===here?'#1678672e':task?'#dc57272b':'#58351810';
    ctx.fillRect(l,t,width,height);
    if(!mini){
      ctx.save();ctx.beginPath();ctx.rect(l,t,width,height);ctx.clip();
      for(let i=0;i<width;i+=4)line(l+i,t+1,l+i-5,t+8,'#50351740',.8);
      for(let i=0;i<height;i+=4)line(l+1,t+i,l+6,t+i-5,'#50351740',.8);
      if(r.id==='stairs'||r.id==='descent'){
        for(let i=1;i<=8;i++){
          if(r.id==='stairs')line(l+i*width/9,t,l+i*width/9,t+height,ink+'77',1);
          else line(l,t+i*height/9,l+width,t+i*height/9,ink+'77',1);
        }
      }
      for(let i=0;i<7;i++){
        const a=l+random()*width,b=t+random()*height;
        oval(a,b,3,3,'#60351c24',1);oval(a,b,5,5,'#60351c22',.6);
      }
      if(r.id===focus){ctx.strokeStyle=red;ctx.lineWidth=5;ctx.setLineDash([5,3]);ctx.strokeRect(l+4,t+4,width-8,height-8);}
      ctx.restore();
    }
    const wall=mini?1.35:Math.min(4.3,Math.max(2,scale*.34));
    brush(l,t,l+width,t,wall);brush(l,t,l,t+height,wall);
    brush(l,t+height,l+width,t+height,wall);brush(l+width,t,l+width,t+height,wall);
  }
  for(const door of portals){
    if(!area.includes(byRoom[door.from])||!area.includes(byRoom[door.to]))continue;
    ctx.save();ctx.translate(x(door.x),z(door.z));
    if(door.east)ctx.rotate(Math.PI/2);
    const half=door.width*scale/2;
    if(open(door,state)){
      const depth=mini?2:5;
      ctx.clearRect(-half,-depth,half*2,depth*2);
      for(const side of [-half,half])brush(side,-depth,side,depth,mini?1:1.8,steps.some(s=>s.door===door)?red:ink);
      if(!mini&&half>7){
        line(-half,0,-half+4,-half*.8,ink,.95);
        ctx.beginPath();ctx.arc(-half,0,half,-1.1,0);ctx.strokeStyle=ink+'77';ctx.stroke();
      }
    }else if(!mini){
      oval(0,0,6.3,6.3,red,1.6,paper);line(-3,-3,3,3,red,1.5);line(-3,3,3,-3,red,1.5);
    }
    ctx.restore();
  }
  const pins=boxes.filter(b=>targets.includes(b.r.id)).map(({r,l,t,w,h})=>{
    let a=l+w*.31,b=t+h*.74;
    // In the destination room show the walkable approach, never a solution hotspot.
    if(r===here&&objective?.id){
      const approach=spotFor(objective.id,state.flags);
      if(approach){
        a=x(approach.x);b=z(approach.z);
        // When zoomed out, separate the symbols along the true bearing.
        const distance=Math.hypot(a-sx,b-sy);
        if(mini&&distance>.62*scale&&distance<12){
          a=Math.max(l+4,Math.min(l+w-4,sx+(a-sx)*12/distance));
          b=Math.max(t+4,Math.min(t+h-4,sy+(b-sy)*12/distance));
        }
      }
    }
    return {a,b,r};
  }).filter(p=>p.r!==here||Math.hypot(p.a-sx,p.b-sy)>radius+(mini?4:7));
  const path=[[sx,sy],...steps.map(({door})=>[x(door.x),z(door.z)])];
  const end=pins.find(p=>p.r===steps.at(-1)?.room);
  if(end)path.push([end.a,end.b]);
  if(steps.length){
    for(const [color,width] of [[paper,mini?3.5:6],[red,mini?1.65:3]]){
      ctx.beginPath();for(const [a,b] of path)ctx.lineTo(a,b);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    if(!mini)for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[c,d]=path[i];
      if(Math.hypot(c-a,d-b)<34)continue;
      ctx.save();ctx.translate((a+c)/2,(b+d)/2);ctx.rotate(Math.atan2(d-b,c-a));
      for(const side of [-1,1]){
        line(-4,side*4,2,0,paper,5);line(-4,side*4,2,0,red,2);
      }
      ctx.restore();
    }
  }
  function pin(a,b){
    const k=mini?4.2:Math.min(9,Math.max(5,scale*.82));
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.PI/4);
    ctx.fillStyle=paper;ctx.fillRect(-k*.7,-k*.7,k*1.4,k*1.4);
    ctx.strokeStyle=red;ctx.lineWidth=mini?1.3:1.9;ctx.strokeRect(-k*.7,-k*.7,k*1.4,k*1.4);
    oval(0,0,k*.35,k*.35,red,.5,red);ctx.restore();
  }
  for(const p of pins)pin(p.a,p.b);
  if(!mini){
    for(const box of boxes){
      const {r,l,t,w:width,h:height}=box;
      const label=text(r.id),task=targets.includes(r.id);
      const color=r===here?teal:task?red:ink;
      // A landing can be narrower than two lines. Write its name in the
      // empty margin below the treads when that margin is still undiscovered.
      if(r.id==='stairs'&&height<37&&t+height+37<h&&empty(l+1,t+height+1,width-2,36)){
        const parts=label.split(' ');
        const rows=parts.length>1?[parts.shift(),parts.join(' ')]:[label];
        ctx.font='700 13px FerryBrush,KaiTi,serif';
        if(rows.every(s=>ctx.measureText(s).width<width)){
          ctx.fillStyle=ink;
          rows.forEach((s,i)=>ctx.fillText(s,l+width/2,t+height+12+14*i));
          continue;
        }
      }
      const size=Math.min(w<355?16:21,Math.floor(height*.42),Math.floor(width*.38));
      const words=label.split(' ');
      const choices=[[label]];
      for(let i=1;i<words.length;i++)choices.push([words.slice(0,i).join(' '),words.slice(i).join(' ')]);
      // Fit on the quiet side of the route. A numbered entry remains available for narrow landings.
      let best;
      for(let font=size;font>=12;font--){
        ctx.font='700 '+font+'px FerryBrush,KaiTi,serif';
        for(const lines of choices){
          const tw=Math.max(...lines.map(s=>ctx.measureText(s).width)),th=font*lines.length;
          if(tw>width-9||th>height-6)continue;
          for(const v of [.5,.32,.68,.2,.8])for(const u of [.5,.32,.68]){
            const a=l+width*u,b=t+height*v;
            if(Math.min(a-l,l+width-a)<tw/2+4||Math.min(b-t,t+height-b)<th/2+3)continue;
            const near=(x,y,pad)=>Math.abs(x-a)<tw/2+pad&&Math.abs(y-b)<th/2+pad;
            if(near(sx,sy,radius+1)||pins.some(p=>near(p.a,p.b,8)))continue;
            let score=font*2-Math.abs(v-.5)*10-Math.abs(u-.5)*8-lines.length;
            for(let i=1;i<path.length;i++){
              const [x0,y0]=path[i-1],[x1,y1]=path[i];
              for(let j=0;j<=12;j++)if(near(x0+(x1-x0)*j/12,y0+(y1-y0)*j/12,3)){score-=15;break;}
            }
            if(!best||score>best.score)best={score,a,b,font,tw,th,lines};
          }
        }
      }
      if(!best){
        let a=l+width/2,b=t+height*(task ? .34 : .5);
        if(r===here){
          // Place the room index on the far side of the player on dense charts.
          a=sx<a?l+width-9:l+9;
          b=sy<t+height/2?t+height-9:t+9;
          if(Math.hypot(a-sx,b-sy)<radius+8)continue;
        }
        if(task&&r!==here)a=l+width*.65;
        const dot=Math.max(6.5,Math.min(9,width*.27,height*.33));
        oval(a,b,dot,dot,color,1.2,paper);
        ctx.font='bold '+(dot<8?10:12)+'px system-ui';ctx.fillStyle=color;ctx.fillText(numberOf(r),a,b);
        continue;
      }
      const {a,b,font,tw,th,lines}=best;
      if(task&&tw+14<width&&th+10<height&&Math.min(a-l,l+width-a)>tw*.55+3){
        oval(a,b,tw*.55+4,th*.62+2,red,1.7,null,-.09);
        oval(a+1,b,tw*.56+5,th*.62+3,red+'99',.8,null,-.13);
      }
      if(r===here)brush(a-tw*.44,b+th*.56,a+tw*.44,b+th*.51,1.4,teal);
      ctx.font='700 '+font+'px FerryBrush,KaiTi,serif';
      ctx.lineWidth=3;ctx.strokeStyle=paper;ctx.fillStyle=color;
      lines.forEach((s,i)=>{
        const y=b+(i-(lines.length-1)/2)*font+1;
        ctx.strokeText(s,a,y);ctx.fillText(s,a,y);
      });
      if(r.h&&height>th+46&&b+th/2+24<t+height){
        ctx.font='700 14px FerryBrush,serif';ctx.fillText((r.h>0?'+':'')+r.h+' m',a,b+th/2+17);
      }
    }
  }
  ctx.save();ctx.translate(sx,sy);ctx.rotate(-pose.yaw);ctx.scale(radius,radius);
  const light=ctx.createLinearGradient(0,0,0,-3);
  light.addColorStop(0,'#014b5099');light.addColorStop(1,'#014b5000');
  ctx.fillStyle=light;ctx.fill(new Path2D('M0 0L-1.8 -3H1.8Z'));
  oval(0,0,1,1,teal,mini?.23:.14,paper);
  ctx.fillStyle=teal;ctx.fill(new Path2D('M0 -.79L.56 .57 0 .31 -.56 .57Z'));
  ctx.restore();
  return boxes;
}
