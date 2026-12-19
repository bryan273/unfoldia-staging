// Ground floor library. Door A leads straight out beside the stair tower.
// The west call point rings the reception bell at the other end of the hall.
export const exits = { west:5.2, east:13.45, panel:7.02 };
export function stairCopy(i18n) {
  const rows = {
    st_title:['The Last Stair','Tangga Terakhir','最后一段楼梯','Cầu thang cuối cùng'],
    st_west:['B  /  CALL DESK','B  /  BEL LOKET','B  /  前台铃','B  /  GỌI QUẦY'],
    st_east:['A  /  STAIRS','A  /  TANGGA','A  /  楼梯','A  /  CẦU THANG'],
    st_plan:['A cuts straight to the stairs. B rings reception. Let the footsteps pass first.',
      'A langsung ke tangga. B membunyikan bel resepsionis. Tunggu langkah lewat.',
      'A 门直达楼梯。B 门旁可按前台铃，等脚步声走远再出去。','A đi thẳng tới cầu thang. B gọi chuông lễ tân. Đợi tiếng chân đi qua.'],
    st_map:['The bell rings at the far end of the hall. Both doors lead to the first landing.',
      'Bel berbunyi di ujung jauh lorong. Kedua pintu menuju bordes pertama.',
      '铃声从走廊另一端传来。两扇门都通往第一处楼梯平台。','Chuông vang ở cuối hành lang. Cả hai cửa đều dẫn tới chiếu nghỉ đầu tiên.'],
    st_read:['Red means footsteps at the door. Watch the light or press E at the yellow call box.',
      'Merah berarti ada langkah di pintu. Awasi lampu atau tekan E di kotak kuning.',
      '红灯表示脚步近了。看灯，或在黄色呼叫盒前按 E。','Đèn đỏ báo có người sát cửa. Nhìn đèn hoặc nhấn E ở hộp vàng.'],
    st_bot:['Wait for green at A, or use E at the yellow box by B to draw the bot away.',
      'Tunggu hijau di A atau tekan E di kotak kuning dekat B untuk memancing robot.',
      '等 A 门亮绿灯，或去 B 门旁的黄色呼叫盒按 E 引开机器人。','Chờ đèn A xanh hoặc nhấn E ở hộp vàng cạnh B để dụ rô-bốt đi.'],
    st_wait:['Footsteps at A. Stay behind the door.','Langkah di A. Berlindung di balik pintu.','A 门外有脚步。先躲在门后。','Tiếng chân ở A. Nấp sau cửa.'],
    st_gap:['A is clear. Cross before the steps return.','A lengang. Lewat sebelum langkah kembali.','A 门外暂时安全。趁现在过去。','A đang trống. Qua trước khi nó quay lại.'],
    st_bell:['Ring reception','Bunyikan bel resepsionis','按响前台铃','Gọi chuông lễ tân'],
    st_drawing:['The desk is ringing. Wait for the steps to pass B.','Bel berbunyi. Tunggu langkah melewati B.','前台铃响了。等脚步走过 B 门。','Chuông đang reo. Chờ bước chân đi qua B.'],
    st_distracted:['It went to reception. Take B and turn right.','Ia menuju resepsionis. Keluar lewat B, belok kanan.','它去前台了。出 B 门右转。','Nó đi về quầy rồi. Ra B, rẽ phải.'],
    st_chase:['It saw you. Break sight and ring the box by B.','Kamu terlihat. Putus pandangan, bunyikan bel di B.','被发现了。躲开视线，去 B 门按铃。','Nó thấy bạn rồi. Khuất tầm mắt rồi bấm chuông B.'],
    st_empty:['The hall is empty. Both doors lead to the stairs.','Lorong kosong. Kedua pintu menuju tangga.','走廊空了。两扇门都通往楼梯。','Hành lang trống. Cả hai cửa đều dẫn tới cầu thang.'],
    st_direct:['You took the short way. The footsteps are still below.','Kamu ambil jalan pintas. Langkah itu masih di bawah.','你走了近路。脚步声还在楼下。','Bạn đi đường tắt. Tiếng chân vẫn còn ở tầng dưới.'],
    st_late:['You made it up with company. Pry the gate now.','Kamu diikuti sampai tangga. Segera buka palang.','它跟到了楼梯口。赶快撬开闸门。','Nó theo đến cầu thang. Cạy cổng ngay.'],
    st_quiet:['The bell drew it to reception. You made the landing.','Ia mengejar bunyi bel. Kamu sampai di bordes.','铃声把它引回了前台。楼梯安全了。','Chuông dụ nó về lễ tân. Cầu thang đã an toàn.'],
    st_plain:['The library is behind you. Open the first gate.','Perpustakaan sudah terlewati. Buka gerbang pertama.','你已离开图书馆。打开第一道闸门。','Đã qua thư viện. Mở cổng đầu tiên.'],
    st_hall:['Stairs at the east end. Keep moving.','Tangga di ujung timur. Terus bergerak.','楼梯在东头。继续走。','Cầu thang ở cuối phía đông. Đi tiếp.'],
    st_relay:['CCTV  /  2F','CCTV  /  LT 2','监控  /  二楼','CCTV  /  TẦNG 2'],
    st_power:['Power the CCTV trail  −15%','Nyalakan jalur CCTV  −15%','点亮监控室引导灯  −15%','Bật đèn chỉ lối CCTV  −15%'],
    st_need:['Need 15% charge. The stairs are open.','Perlu daya 15%. Tangga tetap terbuka.','电量不足 15%。可以直接上楼。','Cần 15% pin. Cầu thang đã mở.'],
    st_offer:['Use the blue panel beside the gate to light the way to CCTV for 15% battery, or keep climbing.',
      'Panel biru di samping palang menyalakan jalur CCTV. Pakai 15% daya senter atau langsung naik.',
      '闸门旁的蓝色面板能点亮监控室引导灯。消耗 15% 电量，或直接上楼。',
      'Bảng xanh cạnh cổng thắp đèn chỉ lối CCTV. Dùng 15% pin hoặc đi thẳng lên.'],
    st_paid:['The emergency circuit is live. Follow the blue strips on Floor 2.',
      'Jalur darurat menyala. Ikuti garis biru di lantai 2.',
      '应急电路已接通。跟着二楼的蓝色灯带走。','Mạch dự phòng đã có điện. Theo dải đèn xanh trên tầng 2.'],
    st_kept:['Battery saved. Look for the CCTV sign on the south wall.',
      'Daya tersimpan. Cari papan CCTV di dinding selatan.',
      '保留了电量。找南墙上的监控室标牌。','Đã giữ lại pin. Tìm biển CCTV trên tường phía nam.'],
    st_return:['The call box is ready again.','Bel bisa dipakai lagi.','可以再按一次。','Có thể bấm chuông lại.'],
  };
  for(const [key,values] of Object.entries(rows))['en','id','zh','vi'].forEach((lang,i)=>i18n[lang][key]=values[i]);
}

export function createStairRun(api) {
  const {G,world,player,T,THREE,play,saveGame,radio}=api;
  const {west,east,panel}=exits;
  const lite=G.gameMode==='lite';
  const state={door:'',rang:false,spotted:false,landing:'',calls:0,signal:false};
  const display={};
  const host=()=>!G.mp||G.host;
  const active=()=>api.current()==='q_boards';
  const nearBox=p=>p.z< -1.7 && (p.x-panel)**2+(p.z+1.96)**2<2.26**2;
  let guardId=null, until=0, nextCall=0, right=false, rest=0, soundAt=0, seenCalls=0, started=false;
  const guard=()=>world.zmap?.get(guardId);
  const position=(x,z=0)=>new THREE.Vector3(x,1.4,z);
  const pulse=()=>play('clang',{pos:position(-12),ref:2.9,vol:.51,rate:1.4});
  function addSigns(){
    const {profile,signOn,markNoMerge,TEX,MAT}=api;
    const box=(x,h,z,w,b,d,m)=>{
      const obj=profile(w,b,d,m);
      obj.position.set(x,h,z);world.levels[0].add(obj);return obj;
    };
    const lamp=(x,h,z,len)=>{
      const mat=new THREE.MeshStandardMaterial({color:0x231c14,roughness:.42,emissive:0xffa136,emissiveIntensity:1.15});
      return markNoMerge(box(x,h,z,len,.094,.076,mat));
    };
    for(const [x,key] of [[west,'st_west'],[east,'st_east']]){
      box(x,2.57,-1.764,2.39,.51,.082,MAT.rail);
      signOn(0,x,2.57,-1.815,Math.PI,TEX.sign(T(key),'#17201d','#fcf3d6'),2.28,.41,.8);
      display[key]=lamp(x,2.285,-1.817,1.54);
    }
    const enamel=new THREE.MeshStandardMaterial({color:0xd89723,metalness:.37,roughness:.43,emissive:0x5e3004,emissiveIntensity:.72});
    box(panel,1.41,-1.854,.76,.98,.24,enamel);
    box(panel,1.45,-1.993,.60,.73,.045,MAT.rail);
    for(let i=0;i<5;i++)box(panel,1.75-i*.04,-2.02,.45,.015,.012,MAT.metal);
    const button=new THREE.Mesh(new THREE.CylinderGeometry(.125,.14,.101,24),enamel);
    button.rotation.x=Math.PI/2;button.position.set(panel,1.34,-2.061);world.levels[0].add(button);
    display.box=lamp(panel,1.105,-2.035,.41);
    signOn(0,panel,2.051,-1.778,Math.PI,TEX.sign(T('st_bell'),'#301d07','#ffe496'),1.52,.28,.88);
    box(panel,2.51,-1.75,.04,1.56,.052,MAT.rail);
  }
  // The panel powers a personal route indicator, so it only consumes the
  // caller's charge. The shared gate and security objective never depend on it.
  const relay={x:16.53,z:2.18,cost:15};
  let rail,screen,door;
  function addRelay(){
    const {profile,signOn,markNoMerge,TEX,MAT,CFG,doorPoint}=api;
    door=doorPoint(world.roomDoor['2:S2']);
    const part=(f,x,h,z,w,b,d,m)=>{
      const o=profile(w,b,d,m);o.position.set(x,f*CFG.FH+h,z);
      world.levels[f].add(o);return o;
    };
    const blue=new THREE.MeshStandardMaterial({color:0x103945,metalness:.38,roughness:.36,emissive:0x10445c,emissiveIntensity:.8});
    const lit=()=>new THREE.MeshStandardMaterial({color:0x0a2738,roughness:.49,emissive:0x78dbfa,emissiveIntensity:1.2});
    part(1,relay.x,1.46,2.29,.72,.94,.2,blue);
    part(1,relay.x,1.48,2.17,.62,.77,.05,MAT.rail);
    signOn(1,relay.x,CFG.FH+1.69,2.136,Math.PI,TEX.sign(T('st_relay'),'#10272d','#a9e3fa'),.54,.19,1.1);
    signOn(1,relay.x,CFG.FH+1.47,2.136,Math.PI,TEX.sign('− 15 %','#191c1c','#ffc37b'),.5,.15,.93);
    screen=markNoMerge(part(1,relay.x,1.25,2.123,.35,.095,.06,lit()));
    // No extra point lights. Align the marker with this seed's actual door.
    rail=new THREE.Group();markNoMerge(rail);world.levels[2].add(rail);
    const place=o=>{markNoMerge(o);rail.add(o);};
    const x=door.x,mat=lit();
    for(let i=15.5;i>x+.25;i-=1.65)place(part(2,i,.018,-.92,1.04,.016,.074,mat));
    place(part(2,x,.018,-1.14,.068,.016,.79,mat));
    place(part(2,x,2.27,-1.425,1.69,.069,.08,mat));
    for(const dx of [-.89,.89])place(part(2,x+dx,1.18,-1.426,.057,2.21,.077,mat));
    place(part(2,x+.9,2.58,-.835,.08,.42,1.24,MAT.rail));
    place(signOn(2,x+.949,2*CFG.FH+2.58,-.835,Math.PI/2,TEX.sign(T('st_relay'),'#062e40','#b6eeff'),1.19,.38,1.25));
    rail.visible=false;
  }
  function showRelay(){
    if(rail)rail.visible=!!state.signal&&api.current()==='q_sec';
    if(screen)screen.material.emissive.setHex(state.signal?0x60eea4:0x5cbfec);
  }
  function supply(add){
    const p=player.pos,x=relay.x-p.x,z=relay.z-p.z;
    if(state.signal||player.floor!==1||!G.gatesOpen.has(1)||p.x<16||p.x>17.05||p.z<.1||
       -Math.sin(player.yaw)*x-Math.cos(player.yaw)*z<.56*Math.hypot(x,z))return;
    if(player.battery<relay.cost||!api.INV.flashlight){
      add('e',relay.x,relay.z,1,{label:T('st_need'),fn:()=>radio(T('st_need'))},false,.02);return;
    }
    add('e',relay.x,relay.z,1,{label:T('st_power'),fn:()=>{
      if(state.signal||player.battery<relay.cost||api.current()!=='q_sec')return;
      player.battery-=relay.cost;
      api.INV.battery=player.battery;
      if(!player.battery)player.on=false;
      state.signal=true;showRelay();
      api.hudInv();play('beep',{vol:.43,rate:1.15});radio(T('st_paid'));saveGame();
    }},false,.02);
  }
  function signalStep(target){
    const upstairs=player.floor===2;
    const action=state.signal?'st_paid':upstairs?'st_kept':player.floor===1&&player.pos.x<17.6?'st_offer':'qh_sec';
    return {title:T('q_sec'),story:T('qh_sec'),action:T(action),
      point:state.signal&&upstairs&&door?{x:door.x,z:door.z,f:2}:target,
      label:upstairs?T('st_relay'):T('sg_stairs')};
  }
  function threat(){
    const z=guard();
    if(!z||z.dead)return 'empty';
    if(z.state==='chase')return 'chase';
    if(until>G.time)return z.g.position.x<west-2.25?'distracted':'drawing';
    return z.g.position.x>east-(lite?3.25:3.6)?'wait':'gap';
  }
  function cue(){
    const t=active()?threat():'off';
    const light=(obj,c)=>obj?.material.emissive.setHex(c);
    if(display.prev!==t){
      const red=t==='chase'||t==='wait'||t==='drawing';
      light(display.st_east,t==='off'?0x513424:red?0xff230c:0x42f592);
      light(display.st_west,t==='chase'?0xff230c:t==='distracted'||t==='empty'?0x42f592:0xffab21);
      display.prev=t;
    }
    light(display.box,nextCall>G.time?0x3b2617:0xffb32a);
  }
  // If it followed you through A, let it retrace the open doorway to the hall.
  // A direct path to reception would cut through the caller and block B.
  let backViaA=false;
  function bellTarget(p){
    if(p.z>-.85)backViaA=false;
    return backViaA?{x:east,z:.28}:{x:-15,z:0};
  }
  function call(p,f){
    if(!host()||!active()||f!==0||!nearBox(p)||G.time<nextCall)return;
    const z=guard();
    if(!z||z.dead||z.f!==0)return;
    nextCall=G.time+(lite?4:7);
    until=G.time+(lite?23:17);
    state.calls++;state.rang=true;seenCalls=state.calls;
    z.evidence=null;z.loseT=0;z.lureT=until-G.time;
    z.interruptPatrol();
    if(z.portal?.phase!=='cross')api.releasePortal(z);
    z.callUntil=until;
    const pos=z.g.position;
    const leaf=world.layout?.[0]?.rooms.find(r=>r.key==='S3')?.doors[1];
    backViaA=!!(pos.z< -1.56 && pos.x>west+1 && (leaf?.open||leaf?.broken));
    z.state='investigate';z.invest=bellTarget(pos);z.investT=until-G.time;
    pulse();
    play('clunk',{vol:.42});
    saveGame();
  }
  function offer(add){
    if(api.current()==='q_sec')return supply(add);
    if(!active()||player.floor!==0||!nearBox(player.pos)||!guard()||guard().dead)return;
    const dx=panel-player.pos.x,dz=-2-player.pos.z;
    if((-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)<.43*Math.hypot(dx,dz))return;
    if(G.time<nextCall)return;
    add('e',panel,-2,0,{label:T('st_bell'),fn:()=>{
      if(host())call(player.pos,0);
      else api.send({t:'ev',k:'stairCall'});
    }},false,.012);
  }
  function patrol(dt){
    const z=guard();
    if(!z||z.dead)return;
    if(!started){
      started=true;
      rest=G.time+(lite?.5:1.2+(G.seed%4)*.26);
      if(host()&&z.state==='idle')z.waitT=rest-G.time;
    }
    const p=z.g.position;
    if(z.state==='chase'&&player.floor===0&&z.f===0&&Math.hypot(p.x-player.pos.x,p.z-player.pos.z)<9)state.spotted=true;
    if(host()&&z.f===0&&!z.flight&&(!z.portal||until>G.time)&&z.state!=='chase'&&z.lureT<=Math.max(0,until-G.time)+.1){
      if(until>G.time){
        z.invest=bellTarget(p);z.state='investigate';z.investT=until-G.time;
        z.lureT=until-G.time;
      }else{
        if(G.time>=rest){
          const tx=right?14.95:lite?5.35:6.72;
          if(Math.hypot(tx-p.x,p.z)<1.12){
            right=!right;rest=G.time+(right?(lite?4.5:1.1+((G.seed+Math.floor(G.time))%5)*.26):.66);
            z.state='idle';z.waitT=rest-G.time+.12;z.invest=null;
            if(right){
              // While stopped, the guard faces away to listen at the west door.
              z.lureT=rest-G.time;
            }
          }else{
            z.state='investigate';z.invest={x:tx,z:0};z.investT=8;
          }
        }
      }
    }
    if(player.floor===0&&Math.hypot(p.x-player.pos.x,p.z-player.pos.z)<10&&G.time>soundAt&&z.state!=='idle'){
      play('zstep',{pos:p,vol:1.1,rate:lite?1.12:.89});
      soundAt=G.time+(z.state==='chase'?.48:.86);
    }
  }
  const diverted=()=>!!(state.rang&&guard()&&!guard().dead&&guard().g.position.x<west);
  function restart(){
    if(active()){
      player.pos.set(10.85,.1,-6.23);player.yaw=2.99;player.pitch=.04;
      state.door='';state.spotted=false;state.rang=false;
    }else{
      player.pos.set(-21.5,.1,0);player.yaw=Math.atan2(1.1,-1.15);player.pitch=-.36;
    }
  }
  function tick(dt){
    if(rail&&rail.visible!==(state.signal&&api.current()==='q_sec'))showRelay();
    if(!active()){
      const z=guard();
      if(host()&&z&&!z.dead&&['q_crowbar','q_torch'].includes(api.current())&&z.state!=='chase'){
        z.state='idle';z.waitT=1;z.yaw=-Math.PI/2 + Math.sin(G.time*.6)*.25;
      }
      cue();return;
    }
    if(!state.landing && !player.dead && !player.down){
      if(player.floor===0){
        const p=player.pos;
        if(p.z<-1.68&&p.x>2)state.door='';
        if(p.z>=-1.58&&p.z<-.63&&!state.door){
          if(Math.abs(p.x-east)<.92)state.door='A';
          else if(Math.abs(p.x-west)<.92)state.door='B';
        }
      }
      if(player.floor===1&&player.pos.x>16){
        state.landing=diverted()?'quiet':
          state.spotted?'late':state.door==='A'?'direct':'plain';
        radio(T('st_'+state.landing));
        saveGame();
      }
    }
    if(!state.landing||G.mp)patrol(dt);
    cue();
  }
  function step(fallback){
    if(!active()||!fallback)return fallback;
    if(state.landing&&player.floor===1)return {...fallback,story:T('st_'+state.landing),title:T('st_title')};
    if(player.floor!==0)return fallback;
    const p=player.pos;
    if(p.z>=-1.55||p.x<2)return {...fallback,story:T('st_hall')};
    if(p.x>12.2&&p.z<-6.79)return {...fallback,title:T('st_title'),story:T('st_plan')};
    const t=threat();
    const byWest=p.x<9.2;
    const instructed=p.z> -5.5;
    const choose=byWest||t==='drawing'||t==='distracted';
    const box=byWest&&G.time>=nextCall&&!['distracted','drawing','empty'].includes(t);
    let hint=instructed?T('st_'+t):T(lite?'st_bot':'st_plan');
    if(box&&t!=='chase')hint=T(lite?'st_bot':'st_read');
    return {
      title:T('st_title'),action:hint,story:T('st_map'),label:T(box?'st_bell':choose?'st_west':'st_east'),
      point:{x:box?panel:choose?west:east,z:box?-2:-1.6,f:0},fork:{west,east,panel,t},
    };
  }
  return {state,addSigns,addRelay,signalStep,lit:()=>!!rail?.visible,tick,offer,step,restart,diverted,brief:()=>radio(T('st_plan')),
    assign(z){guardId=z.id;z.yaw=-Math.PI/2;z.waitT=1;},
    request(r){if(r&&!r.down&&!r.dead&&!r.spec)call(r,r.f);},
    packet(){return [guardId,state.calls,Math.max(0,until-G.time),Math.max(0,nextCall-G.time)];},
    receive(a){
      if(!a||host())return;
      guardId=a[0];
      if(seenCalls<a[1]){
        if(seenCalls||a[2]>13)pulse();
        seenCalls=state.calls=a[1];state.rang=true;
      }
      until=G.time+a[2];nextCall=G.time+a[3];
    },
    restore(s){
      if(!s)return;
      Object.assign(state,s);showRelay();
      // A checkpoint returns the player to the floor entrance. Never restore stale
      // pursuit or a spent diversion as if the guard were still at reception.
      if(!state.landing){state.door='';state.rang=false;state.spotted=false;}
    },
  };
}

export function drawStairs(ctx,fork,label,T) {
  if(!fork)return;
  const {west,east,panel,t}=fork;
  ctx.save();
  const path=(x,bend,hue)=>{
    ctx.beginPath();ctx.strokeStyle=hue;ctx.lineWidth=.15;ctx.setLineDash([.33,.19]);
    ctx.moveTo(10.85,-6.25);ctx.lineTo(10.85,-4.64);ctx.lineTo(x,-4.64);
    ctx.lineTo(x,bend);ctx.lineTo(16.57,bend);ctx.lineTo(17.2,1.18);ctx.stroke();
    ctx.setLineDash([]);ctx.fillStyle=hue;
    ctx.beginPath();ctx.arc(x,-1.63,.46,0,Math.PI*2);ctx.fill();
  };
  const blue=t==='wait'||t==='chase'?'#ff8e72':'#68e4bf';
  path(west,-.58,'#ffc273');path(east,.31,blue);
  label('B',west-1.08,-2.62,1.7,'#ffcf92');
  label('A',east+1.05,-2.62,1.7,blue);
  ctx.fillStyle='#ffb752';ctx.fillRect(panel-.29,-2.22,.58,.58);
  ctx.restore();
}
