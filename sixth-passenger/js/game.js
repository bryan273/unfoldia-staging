import { CAMPAIGNS, resolveMapId, campaignBuilder } from './campaigns.js';
import { reels as mingReels, chapters as mingChapters, installMingText } from './map-jiangshi.js?v=gulungan1';
import { REELS as baseReels, FPS } from '../assets/v2/cinema/film.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V2, IS_BROWSER } from './v2-assets.js?v=seowon2';
import { createStairRun, stairCopy, exits } from '../js/last-stair.js';
import { installSchoolText, mountSchoolGuide, openingStep } from '../js/seowon-guide.js';

import { createVillageTerrain } from '../js/village-terrain.js';
import * as villageGrounding from '../js/village-grounding.js';

const REELS={...baseReels,...mingReels};
let ming=null, ferry=null;
const ancient=()=>G.mapId==='jiangshi';
const openVillage=()=>CAMPAIGNS[G.mapId]?.topology==='open-village';

/* =====================================================================
   SECTION A · CONFIG · STATE · UTILS · DOM · INPUT
===================================================================== */
window.addEventListener('error', e=>{
  const el=document.getElementById('err');
  el.style.display='block';
  el.textContent+='[ERR] '+(e.message||e.error)+'\n  at '+(e.filename||'')+':'+(e.lineno||'')+'\n';
});
const $=id=>document.getElementById(id);
const QA_HEADLESS=Boolean((typeof navigator!=='undefined'&&navigator.webdriver)||new URLSearchParams(location.search).has('qa'));
const NOLOCK=QA_HEADLESS||new URLSearchParams(location.search).has('nolock'); // debug/trackpad/headless-QA mode: never lock pointer or auto-pause
const CFG={
  FLOORS:7, FH:3.4,                       // levels: 0 = GROUND, 1..6 = FLOORS 1..6, 7 = ROOF
  PLATE:{x0:-24,x1:24,z0:-11,z1:11},
  TOWER:{x0:16,x1:24,z0:-2.5,z1:2.5},
  LANE:{x0:17,x1:23,z0:0.6,z1:1.8},      // stair lane footprint (hole in plates)
  STEP:0.25,                              // visual step depth
  CORR:{x0:-24,x1:16,z0:-1.6,z1:1.6},
  GRAV:-16, JUMP:5.0,
  WALK:3.7, SPRINT:6.2, CROUCH:1.7,
  EYE:1.62, EYE_CROUCH:1.0, R:0.35,
  BAT_DRAIN:100/360,                      // % per second while flashlight on
  ROOF_Y:0,                               // computed below
};
CFG.ROOF_Y=CFG.FLOORS*CFG.FH;
/* rooftop finale tuning: everything up there is faster and angrier */
const ROOF={
  PAD:Object.freeze({x:2,z:0,f:CFG.FLOORS}),
  SPEED:0.85, SPEED_FLARE:0.95,  // chase-speed multipliers (before / after the flare is lit)
  WINDUP:1.1, COOLDOWN:1.6,      // attack wind-up multiplier (>1 = slower), seconds between swings
  DMG:0.85,
  HOLD:15,                       // seconds the circle must be held
  WAVE_EVERY:3.0, WAVE_N:4, MAX_ALIVE:16,
  FIRST_WAVE:2.0,                  // seconds before the first wave
  TOTAL:34,                      // hard cap: zombies the roof sends in one run (waves + brute + boss)
  BOSS_AT:7.5,                    // seconds after the flare before the big one climbs over the parapet
  RADIUS:2.0,
};

/* ---------------- game modes ---------------- */
const MODES={
  scary:{id:'scary',label:'NIGHTMARE',fog:0x040406,fogD:0.040,bg:0x020204,hemi:false,
    zSpeed:1,zDmg:1,zHp:1,batDrain:1,loot:1,blood:true,jumpscares:true,reverb:true,sky:'night',
    ringC:'255,45,35',ringW:'255,150,50',
    winE:0x141f33,winI:0.9},
  lite:{id:'lite',label:'DAYLIGHT DRILL',fog:0x9db4c8,fogD:0.026,bg:0x8fb3d4,hemi:true,
    zSpeed:0.85,zDmg:0.5,zHp:0.7,batDrain:0.45,loot:1.7,blood:false,jumpscares:false,reverb:false,sky:'day',
    ringC:'60,150,255',ringW:'255,175,60',
    winE:0xdfeeff,winI:1.5},
};
let MD=MODES.scary;   // active mode params · set before world build
/* scary sound name -> friendly replacement (used only when MD is lite) */
const LMAP={growl1:'servo',growl2:'whir',growl3:'beep',scream:'boing',screech:'boing',zstep:'rstep',
  stinger:'boing',alarm:'happyAlarm',hurt:'pop',whisper:'whir',creak:'servo',clang:'pop',
  snarl:'servo',zbreath:'whir',breath:'whir',pstepRun:'rstep',pstepWalk:'rstep',pstepSneak:'rstep',buzz:'whir',
  zroar:'boing',eat:'pop',zmouth:'servo',hitMelee:'pop',hitBullet:'pop',pscream:'boing',alert:'beep'};

/* ---------------- i18n (EN / 简体中文 / Tiếng Việt / Bahasa Indonesia) ---------------- */
const LANGS=['en','zh','vi','id'];
let LANG='en';
try{const l=localStorage.getItem('zf_lang') || localStorage.getItem('suite-lang') || navigator.language.split('-')[0];LANG=LANGS.includes(l)?l:'en';}catch(e){}
const I18N={
en:{
 /* ---- menu / lobby ---- */
 sub_scary:'Seowon High School · The Last Night',sub_lite:'Seowon High School · Helper-Bot Mischief Day',
 m_modelabel:'GAME MODE',m_namelabel:'YOUR NAME',lbl_lang:'Language',m_solo:'Solo Escape',m_host:'Host Co-op',m_join:'Join Co-op',m_connect:'Connect',
 m_roomcode:'ROOM CODE',tab_play:'Play',tab_how:'How to play',wake:' -  CLICK TO WAKE UP  - ',
 footer:'Rooftop Escape by Unfoldia Lab · unfoldialab.com',
 mode_scary:'NIGHTMARE',mode_lite:'DAYLIGHT DRILL',
 mode_scary_d:'Dark halls · zombies · blood · jump scares · heartbeat',
 mode_lite_d:'Bright & friendly · silly helper-bots · paint splats · zero scares',
 howto:'<div class="hl"><b>What makes it special:</b> <b>Branching story</b> · your 7-second choice about Ji-eun changes what happens next · <b>AI companion</b> who fights, retreats and talks · <b>24-step mission chain</b> · <b>Heartbeat tension system</b> · <b>Last stand</b> + cinematic ending.</div>'+
  '<b>Goal:</b> climb from the entrance hall to the <b>rooftop</b> · 6 floors · light the <b>signal flare</b> and survive <b>15 seconds</b> in the landing circle until the helicopter picks you up.<br>'+
  '<b>Missions are a chain.</b> Every step must be finished in order before the next one unlocks · the panel top-left always shows the current step and which key to use. Hold <b>[Tab]</b> for the whole plan.<br>'+
  '<b>Controls:</b> <b>[E]</b> take items · open doors · read notes · use terminals · swipe keycards · <b>talk</b> to survivors (again for the next line). '+
  '<b>[Q]</b> for physical work: <b>tap</b> it to kick boards in, <b>hold</b> it to pry boards, pull breakers, light the flare or revive a friend (you can let go and come back · progress is kept). <b>[Space]</b> only jumps.<br>'+
  '<b>Stairwell gates</b> are locked · keycards, power, and a crowbar open them. Use CCTV for cameras and the evacuation record. For the Floor 3 shutter, hold [Q] continuously at the wall panel beside the Floor 2 security desk.<br>'+
  '<b>Listen.</b> The ring around your crosshair lights up when something moves near you. <b>Look.</b> Blood around a door means something inside. The upper floors have <b>no power</b> · flashlight [F] eats battery, grab batteries.<br>'+
  '<b>Flares [G]</b> pull enemies away. <b>Medkits [H]</b> heal. <b>Crouch [C]</b> to sneak. <b>Sprint [Shift]</b> is loud. <b>SMG [2]</b> (hold the mouse button for full-auto) is in the Floor 2 security room.<br>'+
  '<b>Two modes:</b> NIGHTMARE · dark, zombies, blood. DAYLIGHT DRILL · bright, friendly robots, zero scares. <b>Co-op:</b> host a room and share the code (up to 4, the host\'s mode applies; [T] chat, [Z] ping).<br>Keyboard + mouse. Click the game once to lock the mouse.<br><b>No weapon? Use your fists.</b> <b>[LMB]</b> always punches · about four punches to put a zombie down, two swings with the crowbar, two SMG rounds. The rooftop boss takes a magazine.',
 cont:'CONTINUE · {f} · {m}',
 lb_title:'SURVIVORS LOBBY',lb_share:'SHARE THIS ROOM CODE WITH YOUR FRIENDS',lb_copy:'click the code to copy · friends press “Join Co-op” and type it',
 lb_startn:'Start escape ({n} survivors)',lb_start0:'Start solo anyway',lb_wait:'Waiting for host…',lb_leave:'Leave',lb_copied:'COPIED!',
 lb_hostnote:'Host: keep this tab open and in front · the whole building runs on your computer.',
 msg_creating:'Creating room…',t_midjoin:'Joining an escape in progress…',t_midkit:'Starter kit: flashlight, crowbar and a few 9mm rounds.',lb_squad:'SURVIVORS',
 msg_connecting:'Connecting to {c}…',msg_connected:'Connected! Waiting for host…',msg_entercode:'Enter the room code your friend shared.',
 msg_slow:'Still connecting… some networks take up to 15 seconds.',msg_retry:'No answer yet · trying again…',msg_relay:'No direct route (VPN, proxy or network rules) · connecting through the relay…',msg_noroom:'Room {c} not found. Check the code, and keep the host\'s lobby open.',msg_p2pfail:'Couldn\'t reach the room, directly or through the relay. Check the code, make sure the host\'s lobby is still open, and that the internet works.',msg_neterr:'Network error: {e} · check your connection.',msg_hostclosed:'Host closed the room.',
 /* ---- HUD ---- */
 hud_hp:'HEALTH',hud_st:'STAMINA',hud_bt:'FLASHLIGHT',hud_crowbar:'CROWBAR [1]',hud_fists:'FISTS [LMB]',
 boss_tag:'THE BUTCHER',boss_in:'<b>Something huge comes over the parapet. It is not in a hurry.</b>',boss_down:'<i>The big one goes down. The roof shakes.</i>',
 t_kill_wrong:'She was human. The whole floor heard what you did.',
 jieun_kill_swarm:'<b>They heard the scream. They are coming down the corridor · hold the room or run for the stairs.</b>',hud_flare:'FLARE [G]',hud_med:'MEDKIT [H]',hud_cards:'KEYCARDS',hud_ammo:'SMG [2]',
 floor:'FLOOR {n}',floor0:'GROUND · ENTRANCE',roof:'ROOFTOP · EXTRACTION',fl_ground:'GROUND',fl_roof:'ROOF',fl_floor:'F{n}',
 wp_roof:'⬆ STAIRWELL · up to the ROOFTOP',wp_up:'⬆ STAIRWELL · east end of the hall · up to {f}',wp_down:'⬇ STAIRWELL · east end of the hall · back down to {f}',
 wp_here:'OBJECTIVE · {d} m',wp_search:'NO MARKER · SEARCH THE ROOMS ON {f}',
 hint:'[E] take / open / use / talk · [Q] kick · [HOLD Q] pry / breaker / flare<br>[F] light · [G] flare · [H] medkit · [C] sneak · [1]/[2] weapon · [LMB] attack (fists if unarmed) · [V] camera · [Tab] goals · [I] help · [Esc] pause',
 hint_mp:'<br>[T] chat · [Z] ping · HOLD [Q] on a downed friend to revive',
 k_e:'E',k_hold:'HOLD Q',k_enter:'E',k_space:'Q',mw_how:'HOW',help_show:'<b>[I]</b> Stuck? Show the way',help_hide:'<b>[I]</b> Hide help',
 col_red:'RED',col_blue:'BLUE',col_yellow:'YELLOW',col_green:'GREEN',
 pause_title:'PAUSED',pause_action:'Pause',opt_sens:'Mouse sensitivity',opt_vol:'Volume',opt_fov:'Field of view',btn_resume:'<kbd>[E]</kbd> Resume',btn_quit:'<kbd>[X]</kbd> Quit to menu',
 ctrl:'<div><b>WASD</b> move</div><div><b>Mouse</b> look</div><div><b>Shift</b> sprint (loud)</div><div><b>Space</b> jump</div><div><b>E</b> take · open · use · talk</div><div><b>Q (tap)</b> kick boards</div><div><b>Hold Q</b> pry · breaker · flare · revive</div><div><b>E / Enter</b> respawn</div><div><b>C</b> crouch (sneak)</div><div><b>F</b> flashlight</div><div><b>G</b> throw flare</div><div><b>H</b> use medkit</div><div><b>LMB</b> attack</div><div><b>1 / 2</b> crowbar / SMG</div><div><b>V</b> 1st / 3rd person</div><div><b>I</b> mission help</div><div><b>Tab</b> objectives</div><div><b>T / Z</b> chat / ping (co-op)</div><div><b>Esc</b> pause</div>',
 goals_title:'ESCAPE PLAN',
 cc_down:'NO SIGNAL',cc_error:'VIDEO UNAVAILABLE',cc_live:'LIVE',cc_backup:'BACKUP POWER',cc_main:'MAINS',cc_exit:'Exit',cc_keys:'A/D or ← → switch cameras',
 cctv_hint:'A/D or arrows switch cameras. [Space] advances the record. [E] or [Esc] exits.',cctv_cam:'CAM {n} · {m}',cl_next:'[SPACE] ▸ next',cc_you:'YOU',
 sg_override:'SHUTTER OVERRIDE',l_override:'Raise Floor 3 shutter',t_override_off:'No power. Start the generator in this room.',
 note_close:'[E] / [ESC] · put it down',
 death_h:'YOU DIED',death_l:'YOU GOT BONKED',death_p:'The building keeps your bones.',death_pl:'The bots gently roll you to a safe corner.',
 down_h:'YOU ARE DOWN',down_hl:'TACKLED!',
 down_mp:'A friend can revive you · hold on!',down_mp_l:'A friend can un-bonk you · hold on!',down_sp:'Nobody left to help you…',down_sp_l:'The bots are politely waiting. Ow.',
 down_help:'No retries left · a friend can HOLD [Q] next to you to help you up. Nobody coming? The run ends here.',
 death_restart:'The run is over. You will start again from the beginning.',
 lives_lbl:'RETRIES',btn_respawn:'RESPAWN NOW · [E]',death_left:'Respawning. Retries left after this: {n}',death_last:'This was your last retry · you get ONE more life. Die again and the run ends.',death_out:'No retries left. The tower keeps you.',skip:'SKIP ▶',
 /* ---- Ji-eun: suspicion, verdict, her voice ---- */
 sus_h:"⚠ SUSPICIOUS SURVIVOR",sus_hl:"🤔 SUSPICIOUS?",
 sus_who:"JI-EUN · alone on the infected floor",sus_whol:"JI-EUN · alone on the bot floor",
 sus_tell:"She might be <b>INFECTED</b>. Watch her closely while you talk <b>[E]</b>. When the talk ends you have <b>7 seconds</b> to decide: <b>TRUST</b> her or <b>KILL</b> her.",
 sus_telll:"Is she secretly a <b>bot</b>? Talk to her <b>[E]</b> and look for clues. Then you have <b>7 seconds</b> to decide.",
 sus_meter:"SUSPICION",
 sus_c0:"🩸 Blood on her sleeve, her hands, her cardigan",sus_c1:"😰 Shaking and sweating · won’t let you near",
 sus_c2:"🩹 Hides a bandage on her left arm",sus_c3:"🔥 Says the wound “burns” · like the bitten ones did",
 sus_c4:"👁 …but her eyes are clear, and she still sounds like herself",
 sus_c0l:"🎨 Paint splats on her sleeve",sus_c1l:"🙈 Won’t let you come close",sus_c2l:"💡 Something on her arm… blinking?",
 sus_c3l:"🤖 Says “beep” by accident",sus_c4l:"👁 …but she laughs like a real person",
 vd_trust_h:"YOU WERE RIGHT",vd_trust:"Ji-eun is <b>HUMAN</b>. The blood was Min-ho’s. The wound is a cut from a door.",
 vd_kill_h:"WRONG CHOICE",vd_kill:"Ji-eun was <b>HUMAN</b>. You killed your friend.<br>The wound was only a cut from a door.",
 vd_time_h:"TOO LATE",vd_time:"Ji-eun is <b>HUMAN</b> · but you hesitated, and they heard you. <b>Fight!</b>",
 vd_trust_l:"Ji-eun is a <b>real person</b>! Team-up time.",vd_kill_hl:"WRONG CALL",vd_kill_l:"Ji-eun was a <b>real person</b>. She walks home, a bit sad.",
 vd_card:"The <b style=\"color:#ffd23f\">YELLOW KEYCARD</b> is on the floor beside her · take it <b>[E]</b>.",
 jb_1:"“…Thank you for not leaving me in there.”",jb_2:"“I keep thinking about Min-ho. I held the door shut. I just… held it.”",
 jb_3:"“If I start acting weird… you do it. Okay? Promise me.”",jb_4:"“My hands won’t stop shaking. Keep going · I’m right behind you.”",
 jb_5:"“We’re really going to make it to the roof, right? Say yes.”",jb_see:"“Behind you -  no, THERE!”",
 jb_hurt:"“I’m okay… I’m okay. Keep moving.”",jb_med:"“…Thank you. Really. I thought you’d let me die.”",
 jbl_1:"“Thanks for teaming up!”",jbl_2:"“These bots are SO clingy.”",jbl_3:"“If I start beeping, that’s a joke. Probably.”",
 jbl_4:"“Onward! Roof or bust!”",jbl_5:"“Snacks after this. Big snacks.”",jbl_see:"“Bot incoming!”",jbl_hurt:"“Oof. Still fine!”",jbl_med:"“Thanks! Good as new.”",
 sg_elev:"ELEVATOR",
 /* ---- the ending ---- */
 end_1:"The helicopter drops out of the dark, rotors screaming. A rope ladder hits the roof.",
 end_2:"Hands grab your wrists and haul you up. The roof falls away beneath your feet.",
 end_3j:"Ji-eun climbs in after you. She doesn’t let go of your sleeve.",
 end_3k:"The seat next to you stays empty. You keep seeing Ji-eun’s face.",
 end_3n:"Below you, Seowon High keeps screaming. Smaller. Smaller.",
 end_4:"The rotor hum is the safest sound in the world. You haven’t slept since… you can’t remember.",
 end_5:"Your eyes close.",
 end_1l:"The rescue drone-copter whirs down out of the sky. A friendly rope ladder unrolls.",
 end_2l:"Up you go! The bots below wave their little arms.",
 end_4l:"The seat is soft. The hum is cozy. What a night.",end_5l:"Zzz…",
 outbreak:"THE OUTBREAK HAS SPREAD · TO BE CONTINUED",
 end_skip:"[Space] skip",
 vic_h:"CONGRATULATIONS",vic_sub:"YOU SURVIVED THE LAST NIGHT AT SEOWON HIGH",vic_subl:"YOU ESCAPED THE BOT-POCALYPSE",
 st_je:"Ji-eun: ",je_saved:"saved · she escaped with you",je_killed:"killed by you (she was human)",je_turned:"lost · she turned",je_left:"left behind",je_out:"went home safe",
 vic:'EXTRACTED',vic_p:'The helicopter lifts away from Seowon High. You made it.',vic_pl:'The rescue drone whisks you away from Seowon High. The bots wave goodbye. 🤖',
 st_time:'Time: ',st_kills:'Zombies put down: ',st_killsl:'Bots bounced: ',st_down:'Times down: ',st_squad:'Squad: {n} survivors',st_solo:'Solo escape',
 ring_a:'🟠 A faint arc · something is moving on that side. Listen. Guess.',
 ring_al:'🔵 A faint arc · a bot is active on that side',
 ring_b:'🔴 RED arc = it is CHASING you from that side! RUN.',ring_bl:'🔵 BRIGHT BLUE arc = the bot is coming straight for you!',
 p_wait:'Waiting for your squad in the circle ({i}/{t})',
 p_circle:'Light the flare first · HOLD [Q] in the circle',
 p_extract:'HELICOPTER IN {n}s · STAY IN THE CIRCLE',
 p_out:'OUT OF THE CIRCLE · the clock is rewinding ({n}s)',
 lock_hint:'🖱️ CLICK THE GAME TO CAPTURE THE MOUSE',
 chat_ph:'say something… (Enter to send)',
 /* ---- prologue ---- */
  film_skip:"Skip · Space / Esc",
  film_night:"SEOWON HIGH",
  film_day:"SCIENCE FAIR",
  menu_home:'Home',film_play:'Play',film_continue:'Continue',msg_kbm:'Keyboard and mouse required.',
  film_drone:"Ji-woo here. Six floors to the roof. The rescue drone lands at midnight.",
  film_droneTeam:"Find your friends. Six floors up. Meet the rescue drone at midnight.",
  film_night_0:"21:55 · Study camp at Seowon High. Five minutes until the doors lock.",
  film_night_1:"A specimen jar cracks in the Floor 5 biology lab. Screams echo down the stairs.",
  film_night_2:"Lockdown shutters seal every exit. The power dies. The infected spread floor by floor.",
  film_night_3:"You wake on the ground floor. Reach the roof before the midnight rescue helicopter leaves.",
  hide_hint:"Close the room door [E] and turn off your light [F] while crouched to HIDE.",
  film_c2_0:"The security cameras are still running.",
  film_c2_1:"The guard left a red keycard on the desk.",
  film_c3_0:"The gate on Floor 3 shudders open.",
  film_c3_1:"The stairs ahead are dark.",
  film_c4_0:"Floor 5. This is where the glass broke.",
  film_c4_1:"Someone behind the door is holding their breath.",
  film_c5_0:"The rooftop door gives way.",
  film_c5_1:"The pilot is searching for a signal.",
 pro_ss:'It was supposed to be one all-nighter at <em>Seowon High</em>. Study camp. Phones collected at the door. Main doors locked at 22:00.<br><br>At 23:12 a scream came from the <em>biology lab on Floor 5</em>. By 23:20 the corridors were <em>running</em>.<br><br>At 23:36 the school was <em>shut down</em>: gates locked, elevators and power cut. Only a few emergency lights stayed on.<br><br>Then the teachers stopped answering.<br><br>You wake on the entrance-hall floor. <em>Six floors</em> between you and the roof. You are not alone.',
 pro_sm:'It was supposed to be one all-nighter at <em>Seowon High</em>. Study camp. Phones collected at the door. Main doors locked at 22:00.<br><br>At 23:12 a scream came from the <em>biology lab on Floor 5</em>. By 23:20 the corridors were <em>running</em>.<br><br>At 23:36 the school was <em>shut down</em>: gates locked, elevators and power cut.<br><br>You and your friends wake on the entrance-hall floor, split in the dark. <em>Six floors</em> to the roof. You are not alone.',
 pro_ls:'It was <em>Science Fair prep night</em> at Seowon High · until somebody spilled a soda on the charging dock in the <em>Floor 5 robotics lab</em>.<br><br>Now every <em>helper-bot</em> in the building wants to hug you at 15 km/h. The school powered itself down to stop them. It did not work.<br><br>Ji-woo is on the radio: the <em>rescue drone-copter</em> lands on the <em>rooftop</em> at midnight. <em>Six floors</em> of overly enthusiastic robots. Say excuse me.',
 pro_lm:'It was <em>Science Fair prep night</em> at Seowon High · until somebody spilled a soda on the charging dock in the <em>Floor 5 robotics lab</em>.<br><br>Now every <em>helper-bot</em> in the building wants to hug you at 15 km/h. The school powered itself down to stop them. It did not work.<br><br>Ji-woo is on the radio: the <em>rescue drone-copter</em> lands on the <em>rooftop</em> at midnight. <em>Six floors</em>. Find your friends. Say excuse me.',
 br_h:'DAY 1 · 23:47 · SEOWON HIGH SCHOOL',
 br1:'Study camp. Phones collected. Doors locked at 22:00. Then the screaming started · and the school shut itself down.',
 br2:'Ji-woo, a student who made it upstairs, is on the radio: a military helicopter reaches the ROOFTOP at MIDNIGHT. It needs a signal flare to land.',
 br3:'Six floors. No elevator. No power above Floor 3. And something is moving in the dark between you and the roof.',
 br_m:'MAIN OBJECTIVE: ESCAPE · REACH THE ROOFTOP',
 /* ---- radio / story lines ---- */
 radio_name:'Ji-woo (radio)',
 radio_intro:'The stairwell tower is the only way up. Watch the blood on the floors · it marks where they nest.',
 radio_intro_l:'The stairwell is the only way up. The bots left paint footprints everywhere · cute, but watch the ring.',
 radio_cont:'Back in the tower. The stairwell remembers you.',radio_cont_l:'Back in the tower! The bots saved your spot in the queue.',
 radio_stairs:'The stairwell is the tower at the EAST end of the hall · follow the green arrows on the floor, through the glowing arch.',
 hint_stairtop:'Top of the stairs · step out SIDEWAYS onto the landing, then follow the signs.',
 phone_buzz:'Your phone buzzes. 3%.',phone_msg:'If you\'re alive, don\'t use your phone.',phone_die:'The phone dies.',
 s0:'Can you hear me? I\'m Ji-woo · I made it upstairs. A helicopter reaches the rooftop at midnight. Six floors. The only way out is up.',
 s1:'Floor 1. Classrooms. The stairwell gate up is boarded · you\'ll need that crowbar.',
 s2:'Floor 2. The security room still has backup power. Check the cameras · find out what happened.',
 sub_shots2:'Gunshots upstairs? Someone else is armed...',sub_shots3:'Again. Closer this time.',
 s3:'Floor 3. Someone is on that floor with you. I can hear him on the intercom · breathing hard.',
 s4:'Floor 4. The dark floor. The power has been off since the shutdown. Don\'t run · running wakes them.',
 s5:'Floor 5. The lab. The whole floor is a quarantine that failed. Ji-eun is up there somewhere.',
 s6:'Floor 6. Administration. No power, no sound. It should not be this quiet.',
 sl0:'Ground floor! The bots are charging… and hugging. The flashlight is on the front desk.',
 sl1:'Floor 1. Classrooms. The stair gate up is boarded · crowbar time.',
 sl2:'Floor 2. The security room has the camera terminal. Let\'s see what the bots did.',
 sl3:'Floor 3. Someone is on this floor · I heard an "ow" on the intercom.',
 sl4:'Floor 4. The bots unplugged everything up here. Flashlight on!',
 sl5:'Floor 5. The robotics lab. Ji-eun is hiding somewhere on this floor.',
 sl6:'Floor 6. Very quiet. Suspiciously quiet.',
 radio_horde:'GET THROUGH FLOOR 5 · QUIETLY! Find Ji-eun, then climb!',radio_horde_l:'The bots arranged a surprise parade on Floor 5. Find Ji-eun!',
 radio_finale:'Pilot: we can\'t land blind! Light a signal flare in the landing circle!',
 radio_powerfail:'Wait · even your exit lights just died. That wasn\'t me.',
 radio_wait:'It stopped hiding. It\'s coming for you · RUN for the roof!',
 knock_sub:'<i>Knock. Knock. Knock.</i>',
 w_seen:'<i>At the end of the corridor · something tall. Standing very still. Watching.</i>',
 w_gone:'<i>You blink. It\'s gone.</i>',
 w_chase:'<b style="color:#ff6b6b">IT STOPPED HIDING. RUN.</b>',
 w_roof:'<i>It is here too. It looks at the helicopter. Then at you.</i>',
 w_roofgone:'<i>The spotlight sweeps past. It is gone into the smoke.</i>',
 w_door:'<i>The roof door slams shut behind you.</i>',
 sub_scream:'<i style="color:#ff8080">A scream · the whole floor heard it.</i>',sub_scream_l:'<i>A bot squealed for its friends.</i>',
 sub_notbefore:'<i>That was not here before… was it?</i>',
 sub_behind:'<i>Something moved in the dark behind you.</i>',sub_blink:'<i>The lights blinked. Phew.</i>',
 sub_steps:'<i>Footsteps… then nothing.</i>',sub_thump:'<i>THUMP. Something in the hall.</i>',
 sub_farend:'<i>At the far end of the hallway · something is standing there.</i>',
 sub_card:'<i>The card reader beeped. Something answered it.</i>',
 sub_saw:'<b style="color:#ff6b6b">IT SAW YOU. RUN.</b>',
 sub_flare:'<i>Red light floods the roof. Every head on the rooftop turns toward you.</i>',
 /* ---- missions (a strict chain) ---- */
 mis:'MISSION: ESCAPE THE BUILDING',obj_upd:'NEW OBJECTIVE',objective_n:'OBJECTIVE {n}/{t}',t_objdone:'Objective complete',
 t_notyet:'Not yet · first: {o}',
 q_torch:'Find a flashlight · reception desk, Ground floor.',
 q_crowbar:'Get the crowbar from the janitor closet (Ground, south-east).',
 q_boards:'Floor 1: pry the boards off the stairwell gate.',
 q_sec:'Floor 2: find the security room (CCTV & POWER).',
 q_arch:'Use the CCTV terminal · watch the evacuation record.',
 q_red:'Take the RED keycard from the security desk.',
 q_power:'Start the generator · restore main power.',
 q_gate2:'Floor 2: unlock the stairwell gate with the RED card.',
 q_park:'Floor 3: someone is lying in the hall · check on him.',
 q_parktalk:'Talk to Mr. Park.',
 q_blue:'Take the BLUE keycard beside Mr. Park.',
 q_killpark:'Mr. Park has turned. Put him down.',q_killpark_l:'Mr. Park got reprogrammed! Bonk him to reboot him.',
 q_shutter:'Raise the Floor 3 shutter at the Floor 2 security wall panel.',
 q_gate3:'Floor 3: go through the open shutter up to Floor 4.',
 q_breaker:'Floor 4: reset the utility breaker (ELECTRICAL room).',
 q_gate4:'Floor 4: unlock the stairwell gate with the BLUE card.',
 q_jieun:'Floor 5: find Ji-eun in one of the rooms.',
 q_jtalk:'Talk to Ji-eun · then decide what to do about her.',
 q_yellow:'Take the ROOFTOP key (YELLOW card) Ji-eun put down.',
 q_gate5:'Floor 5: open the stairwell gate.',
 q_gate6:'Floor 6: unlock the rooftop gate with the YELLOW card.',
 q_roof:'Climb to the rooftop.',
 q_flare:'Light the signal flare in the landing circle.',
 q_hold:'Stay in the circle for 15 seconds until the helicopter lands.',
 qh_torch:'Desk by the sealed entrance · [E] take it · [F] toggles the light.',
 qh_crowbar:'The closet door is boarded · tap [Q] 3× to kick it in · [E] take the crowbar.',
 qh_boards:'Stairwell = green arrows, east end of the hall · HOLD [Q] at the gate to pry.',
 qh_sec:'South side of Floor 2, sign “CCTV & POWER” · [E] opens doors.',
 qh_arch:'Stand at the monitors · [E] uses the terminal.',
 qh_red:'Same desk as the monitors · [E] take it.',
 qh_power:'Generator at the back of the room · HOLD [Q] on the red handle.',
 qh_gate2:'Stairwell gate on Floor 2 · [E] swipes the card.',
 qh_park:'He is in the hall right outside the Floor 3 stairwell.',
 qh_parktalk:'Stand next to him · [E] to talk, [E] again for the next line.',
 qh_blue:'The card fell beside his hand · [E] take it.',
 qh_killpark:'Crowbar [1] or pistol [2] · [LMB] attack · hits from behind do double damage.',
 qh_shutter:'Return to security on Floor 2. Hold [Q] at the wall panel beside the desk to raise the Floor 3 shutter.',
 qh_gate3:'The shutter on Floor 3 is up · take the stairs to Floor 4.',
 qh_breaker:'South-east room of Floor 4 · HOLD [Q] on the green handle.',
 qh_gate4:'Stairwell gate on Floor 4 · [E] swipes the card.',
 qh_jieun:'No marker · open doors [E] and search. Listen: she makes small noises.',
 qh_jtalk:'Careful. Stand next to her · [E] to talk. When the choice appears you have 7 s: [1] or [2].',
 qh_yellow:'She left it on the floor for you · [E] take it.',
 qh_gate5:'Stairwell gate on Floor 5 · the lamp is green now · [E] opens it.',
 qh_gate6:'Stairwell gate on Floor 6 · [E] swipes the card.',
 qh_roof:'The stairwell goes all the way up.',
 qh_flare:'Green circle on the helipad · HOLD [Q] inside it to light the flare.',
 qh_hold:'Stay inside the circle · stepping out rewinds the clock · [H] medkit · [G] flare lures them away.',
 r_crowbar:'Good, a light. Keep the beam low. The janitor closet on the Ground floor has a crowbar · kick the boards in.',
 r_boards:'Crowbar? Good. The stairwell is the tower at the east end. The Floor 1 gate is boarded · pry it.',
 r_sec:'Floor 2 is security. The terminal there still has backup power.',
 r_arch:'That\'s the security room. The terminal archive recorded everything. Watch it.',
 r_red:'You saw it. The gate keys are on that desk. Take the red one.',
 r_power:'Red card. But the card readers are dead without power · the generator is in that room.',
 r_gate2:'MAIN POWER. The Floor 2 gate will take the red card now. Go up.',
 r_park:'Wait · I hear someone on Floor 3. Groaning. Right by the stairwell.',
 r_parktalk:'That\'s Mr. Park · the biology teacher. He\'s hurt. Talk to him. Carefully.',
 r_blue:'He wants you to take his card. Do it. Quickly.',
 r_killpark:'He\'s turning! Don\'t hesitate · that isn\'t Mr. Park anymore!',
 r_shutter:'I’m sorry. Mr. Park was a good teacher. Go back to security on Floor 2. Hold [Q] at the wall panel beside the desk.',
 r_gate3:'The shutter is up. Floor 4 is the dark floor · no power at all up there. Batteries.',
 r_breaker:'The electrical room on Floor 4 has a utility breaker. It powers the lock on the Floor 5 gate.',
 r_gate4:'Breaker on. Now the blue card · the Floor 4 gate.',
 r_jieun:'Floor 5. Ji-eun was hiding there · she stopped answering an hour ago. Find her. Check every room.',
 r_jtalk:'You found her? Thank god. Talk to her.',
 r_yellow:'She has the rooftop key · and she\'s coming with you. Good. Take the key.',
 r_gate5:'The breaker you pulled released the Floor 5 gate. Open it and climb.',
 r_gate6:'Floor 6. No power, not a sound. The rooftop gate takes the yellow card.',
 r_roof:'The last gate is open. The roof · go!',
 r_flare:'THE ROOF! Light the signal flare in the circle so the pilot can see you!',
 r_hold:'The pilot sees the flare! Fifteen seconds · HOLD THE CIRCLE!',
 /* ---- survivors ---- */
 l_talk:'Talk to {n}',
 npc1_name:'Mr. Park (bitten)',npc1l_name:'Mr. Park (zapped)',
 npc1_1:'…Don\'t come closer. Stay there. It bit me · my arm. I don\'t have long.',
 npc1_2:'I\'m Park. I teach biology. It started in the Floor 5 lab… then the school shut down. No power above this floor.',
 npc1_3:'My BLUE keycard opens the Floor 4 stairwell gate. It fell by my hand. Take it. Now.',
 npc1l_1:'Ow… a helper-bot zapped me with its "friendship beam". I feel… beepy.',
 npc1l_2:'I teach robotics. The bots got a bad update in the Floor 5 lab… then the school powered itself down.',
 npc1l_3:'My BLUE keycard opens the Floor 4 gate. It\'s right by my hand · take it!',
 park_run:'RUN… I can feel it… I\'m going to turn… RUN!',park_run_l:'Uh oh… beep… I\'m being REPROGRAMMED… get away… BOOP!',
 park_turn:'<i>Mr. Park\'s body jerks. His eyes roll back. He is getting up.</i>',park_turn_l:'<i>Mr. Park\'s eyes glow blue. He wants a hug. A BIG one.</i>',
 park_dead:'<i>Mr. Park is still. It\'s over.</i>',park_dead_l:'<i>Mr. Park sits down and reboots. He\'ll be fine. Probably.</i>',
 park_moan:'<i>A weak voice by the stairwell: “…help… over here…”</i>',
 park_tag:'MR. PARK',
 npc2_name:'Ji-eun',
 npc2_1:"Stay back! Those shots upstairs were mine. I held off the zombies until my SMG ran dry. Then I hid here.",
 je_give:"Share your ammo (−{n})",je_cache:"Hand over the refuge stash ({n})",
 je_ammo:"Ammo −{n} → Ji-eun +{n}",je_reserve:"Refuge stash → Ji-eun +{n}",je_peer:"Ji-eun +{n}",
 je_load:"Reloading SMG…",je_ready:"SMG ready",je_empty:"Ji-eun is out of ammo. Cover her!",
 npc2_2:'The blood? It\'s not mine. It\'s Min-ho\'s. My lab partner. I held the door and he -  he isn\'t Min-ho anymore. <i>(She pulls her sleeve down over the bandage.)</i>',
 npc2_3:'My arm? I cut it on the door when I ran. It just… burns a little. Everyone who got bitten said it burns. …I know how that sounds.',
 npc2_4:'I\'ve been sitting here an hour, waiting to change. I don\'t feel different. I just feel scared. …I have the ROOFTOP key. Please don\'t leave me here.',
 ch_warn:'⚠ DECIDE NOW',ch_q:'Is Ji-eun infected? Take her with you · or end it before it\'s too late.',
 ch_trust:'[1] TRUST HER',ch_trust_d:'take her with you',ch_kill:'[2] KILL HER',ch_kill_d:'don\'t take the risk',
 ch_q_l:'Is Ji-eun a bot in disguise? Team up · or send her home?',ch_kill_l:'[2] SEND HER HOME',ch_kill_dl:'don\'t take the risk',
 jieun_killed:'<i>She drops without a sound. You check her arm. A cut from a door. No bite. The blood was someone else\'s.</i>',
 jieun_killed_l:'<i>Ji-eun shrugs and walks off to the safe room. She was just a person after all.</i>',
 jieun_trusted:'<b>Ji-eun:</b> “Thank you… I -  I can barely stand. If you have a medkit…”',
 jieun_timeout:'⚠ TOO LATE · THEY FOUND YOU BOTH!',
 jieun_timeout_sub:'<b>Ji-eun:</b> “They heard us! Behind you!”',
 t_jieun_weak:'Ji-eun is exhausted and hurt · stand next to her and press [E] to give her a medkit.',
 l_givemed:'Give Ji-eun a medkit (+80)',t_gavemed:'Ji-eun is patched up · she can keep up now.',
 btn_givemed:'💉 GIVE JI-EUN A MEDKIT',t_givemed_far:'Get next to Ji-eun first.',
 t_jieun_join:'Ji-eun joins you · she stays near you, keeps you in sight and shoots anything that gets close. Keep her alive: zombies go for her too.',
 t_jieun_hurt:'Ji-eun is badly hurt · cover her!',t_jmed_by:'{n} patched Ji-eun up with a medkit.',
 jieun_dying:'<b>Ji-eun:</b> “It bit me… I’m sorry… r-run…”',
 jieun_turn:'<i>Ji-eun gets up. Her eyes are wrong.</i> Put her down.',
 jieun_zdead:'<i>It’s over, Ji-eun. You kept her from wandering the halls.</i>',
 jieun_out_l:'Ji-eun got bonked too many times · she heads back to the safe room.',
 npc2l_1:"Shh! Those shots upstairs were mine. I held off the bots until my SMG ran dry. Then I hid here.",
 npc2l_2:'The paint on my sleeve? Not mine. A bot hugged me. Hard.',
 npc2l_3:'Why is my arm blinking? It isn\'t. Stop looking at it.',
 npc2l_4:'I have the ROOFTOP key. Take me with you? …You look like you don\'t trust me.',
 jieun_sub:'<i>Somewhere in the south-west rooms · a bottle rolls across the floor.</i>',
 jieun_whisper:'<i>A whisper behind a door: “…is someone there?”</i>',
 jieun_found:'<i>Behind the shelf · a girl, knees pulled up, shaking. Blood on her sleeve. She hides her arm when she sees you. Careful.</i>',
 /* ---- toasts ---- */
 t_need_crowbar:'Boarded shut. You need a crowbar.',
 t_need_crowbar2:'You need a crowbar. (The janitor closet on the Ground floor can be kicked open.)',
 t_batt:'Battery +40%',t_flare:'Flare picked up · [G] to throw.',t_medkit:'Medkit picked up · [H] to use.',
 t_crowbar:'Crowbar · pry boards, swing at heads. [1] to select.',t_pistol:'SMG · HOLD [LMB] for full-auto · [1]/[2] switch weapons.',
 t_ammo:'Ammo +20 rounds.',t_torch:'Flashlight · [F] to toggle.',t_notorch:'No flashlight yet · check the reception desk (Ground floor).',
 t_batdead:'Battery is dead.',t_torchdead:'Flashlight died. Find batteries.',t_noflare:'No flares left.',t_nomedi:'No medkits.',t_medused:'Medkit used (+60 HP)',
 t_empty:'Click · empty. Ammo: STORAGE room (Floor 3, north-west) · ARMORY (Floor 5, north-east) · crate on the roof. [1] = crowbar.',
 sg_storage:'STORAGE · AMMO',sg_armory:'ARMORY · AMMO',t_nopistol:'No gun yet · the security guard left an SMG in the CCTV room (Floor 2).',
 t_w_melee:'Crowbar out.',t_w_pistol:'SMG out · {n} rounds.',t_up:'Back on your feet. Watch yourself.',
 t_respawn:'You wake up by the stairwell. Keep moving.',t_power:'MAIN POWER RESTORED · card readers online',
 t_power2:'BREAKER ON · the Floor 5 gate lock is released',t_shutter:'FLOOR 3 SHUTTER RELEASED',t_boards:'Boards pried off.',
 t_cardtaken:"{n} took the {c} keycard · mission updated.",t_rev_left:"Revived · back at half health. Revives left: {n}. Use a medkit.",t_rev_last:"Last revive used · if you go down again, you turn.",
 down_revleft:"revives left: {n}",turned_tag:"{n} (TURNED)",turned_sub:"{n} has turned into a zombie · put them down!",
 wipe_h:"EVERYONE TURNED",wipe_p:"The whole squad is gone. Seowon High keeps you all.",
 spec_h:"YOU TURNED",spec_watch:"Watching through {n}'s eyes",spec_none:"No one left to watch…",spec_prev:"◀ Prev [A]",spec_next:"Next [D] ▶",spec_quit:"Quit game",
 gv_h:"Give to {n}",gv_medkit:"Medkit",gv_ammo:"Ammo (up to 20)",gv_pistol:"SMG",gv_battery:"Battery (30%)",gv_flare:"Flare",gv_close:"[Esc] close",
 gv_hint:"<b>[B]</b> Give items to {n}",t_give_none:"Stand next to a friend to give items.",t_gave:"You gave {n} a {i}.",t_gotgift:"{n} gave you: {i}",
 v_mic_on:"Mic ON",v_mic_off:"Mic off",v_spk_on:"Voices",v_spk_off:"Muted",t_mic_on:"🎤 Mic on · talk to your squad. [M] to mute.",t_mic_off:"Mic off.",
 t_mic_denied:"Microphone blocked · allow it in the browser's address bar.",t_mic_na:"Voice chat isn't supported in this browser.",t_spk_on:"🔊 Friends' voices on.",t_spk_off:"🔇 Friends' voices muted.",
 t_friendcard:'A friend found the {c} keycard.',t_friendpower2:'A friend reset the breaker · the Floor 5 gate lock is released.',
 t_friendpower:'A friend restored MAIN POWER.',t_friendshutter:'A friend released the Floor 3 shutter.',
 t_revived:'You helped {n} up.',t_horde:'⚠ CONTAINMENT BREACH · FLOOR 5',t_horde_l:'🤖 BOT PARADE · FLOOR 5',
 t_disc:'Disconnected from host.',t_ping:'📡 {n} pinged {f}',t_joined:'{n} joined.',
 t_hostfocus:'Tab hidden · the squad keeps playing without you.',
 stealth_hidden:'HIDDEN',stealth_alert:'ALERT',stealth_spotted:'SPOTTED',door_hold:'DOOR HOLDING · {hp}%',door_breach:'0% BREACHED!',
 t_sneak:'[C] CROUCH to sneak · slow steps, lights off. They only see what is in front of them.',
 t_flarelit:'SIGNAL FLARE LIT · the helicopter is coming down!',
 t_lang:'Language switched: English',t_lang_mp:'Cannot change language mid-co-op · restart the room.',
 /* ---- interaction labels ---- */
 l_lock:'Padlocked. You need a crowbar.',l_unlock:'Pry off the padlock',t_unlocked:'Padlock broken.',
 l_open:'Open door',l_close:'Close door',l_pry:'Pry the boards off',l_kick:'Kick the boards in',l_boarded:'Boarded · you need a crowbar',
 l_gpry:'Pry the gate boards off',l_gboarded:'Boarded gate · you need a crowbar',
 l_gate:'Open the gate',l_gswipe:'Swipe the {c} keycard',l_glock:'Locked · {c} keycard',l_shutter:'Security shutter',l_maglock:'Gate · magnetic lock',
 l_cctv:'Use CCTV terminal',l_cctv_bak:'Use CCTV terminal (backup power)',
 l_br1:'Start the generator',l_br2:'Reset the utility breaker',l_revive:'Revive {n}',l_flarelight:'Light the signal flare',
 l_batt:'Take battery',l_flare:'Take flare',l_medkit:'Take medkit',l_crowbar:'Take crowbar',l_torch:'Take flashlight',l_note:'Read note',
 l_pistol:'Take SMG (+30 rounds)',l_ammo:'Take ammo box (+20)',l_card:'Take {c} keycard',l_elev:'Try the elevator',
 g_locked2:'Locked. It takes the {c} keycard · {where}.',g_accept:'{c} keycard accepted.',g_got:'{c} keycard picked up.',
 g_nopower:'The card reader is dead · no power. Start the generator in the Floor 2 security room.',
 g_shutter1:'Security shutter. No power · the generator is in the Floor 2 security room.',g_shutter2:'Hold [Q] at the wall panel beside the Floor 2 security desk.',
 g_power:'Magnetic lock engaged. Reset the utility breaker on Floor 4.',
 gw_red:'security room, Floor 2',gw_blue:'Mr. Park, Floor 3',gw_yellow:'Ji-eun, Floor 5',
 elev_dead:'ELEVATOR · NO POWER. The school shutdown cut it. The stairwell at the end of the hall is the only way up.',
 elev_jam:'ELEVATOR · DEAD. Something is knocking on the other side of the doors. Don\'t.',
 /* ---- signs & rooms ---- */
 sg_stairs:'STAIRWELL',sg_up:'↑ STAIRS',sg_exit:'◀ EXIT THIS WAY',sg_down:'↓ DOWN: {f}',sg_stairs_to:'STAIRS ⬅',sg_ooo:'OUT OF ORDER',sg_access:'{c} ACCESS',
 sg_entrance:'MAIN ENTRANCE · SEALED',sg_cctv:'CCTV & POWER',sg_elec:'ELECTRICAL',sg_server:'SERVER ROOM',
 sg_infir:'INFIRMARY',sg_roof:'ROOF ACCESS',sg_allfloors:'STAIRWELL ➜ ALL FLOORS',sg_wentup:'WE WENT UP →',sg_notsame:'THEY ARE NOT ALL THE SAME',
 rn00:'CLASS 1-1',rn01:'CLASS 1-2',rn02:'CLASS 2-1',rn03:'MUSIC ROOM',rn04:'ART ROOM',rn05:'LIBRARY',
 rn10:'STAFF ROOM',rn11:'OFFICE A',rn12:'OFFICE B',rn13:'ARCHIVE',rn14:'MEETING RM',rn15:'COPY ROOM',
 rn20:'LAB 1',rn21:'LAB 2',rn22:'COUNSELING',rn23:'DARKROOM',rn24:'STORAGE A',rn25:'STORAGE B',
 rn30:'DORM A',rn31:'DORM B',rn32:'COMMONS',rn33:'LAUNDRY',rn34:'PANTRY',rn35:'GYM STORE',
 /* ---- notes ---- */
 n1t:'JANITOR\'S LOG',n1b:'Third night shift this week. The bio lab on 5 keeps calling me to mop up "spills". Whatever they are, they smell wrong. Locked the stairwell gate like they asked. Red card is with the CCTV people on 2.',
 n2t:'CCTV OPERATOR NOTE',n2b:'Cameras 4 and up went dark at the shutdown. Before that, the Floor 6 feed showed SOMETHING pacing the east stairwell. It knows where the camera is. It looks BACK. Red keycard is on this desk · take it if you\'re reading this.',
 n3t:'LAB PREP ROOM SIGN-IN',n3b:'Blue access cards issued: ONE · Mr. Park (Biology). Last entry: "Subject 0 moved back to the Floor 5 lab. God forgive us." The door was boarded from the INSIDE.',
 n4t:'NOTE ON A BACKPACK',n4b:'We hid in the gym. Too loud. Too open. WE WENT UP. If anyone reads this · the east stairwell still works, but the dark floors… bring flares. And don\'t answer if something calls your name. · S.M.',
 n5t:'ELECTRICAL WARNING',n5b:'The shutdown cut the main feed. This utility breaker only powers the magnetic lock on the Floor 5 stairwell gate. Flip it and the lock releases. Watch the dark between here and there.',
 n6t:'INFIRMARY INTAKE',n6b:'Bite victims turn fast · minutes, not hours. That\'s what the sheet says now. They took the head nurse down to the Floor 5 lab at her own request. Nobody has written anything since.',
 n7t:'TORN DIARY PAGE',n7b:'The helicopter comes at midnight. They said the roof. They said it can\'t land without a flare. Our class made it to Floor 6 before the shouting started. If anyone reads this · RUN, don\'t count the dead.',
 n8t:'PAINTED ON THE WALL',n8b:'THE ROOF IS THE WAY OUT. LIGHT THE FLARE. HOLD THE CIRCLE. DON\'T LOOK DOWN THE STAIRWELL.',
 ph1t:'A STUDENT\'S PHONE (3%)',ph1b:'One new voice message, 23:29:\n\n"Everyone went to the gym. Someone said the roof was safe."\n\n(static)\n\n"…They were wrong."',
 bc_t:'EMERGENCY BROADCAST',bc_b:'MILITARY RELAY · 23:54\n\n"Extraction remains scheduled. Rooftop. Midnight. Light a signal flare in the landing circle · we will not land blind."\n\n"Do not engage the infected. Do not use elevators. Move between rooms, never along corridors."',
 /* ---- CCTV archive ---- */
 cl_h:'CCTV ARCHIVE · BACKUP POWER',cl_note:'A RED keycard sits on this desk. The generator in this room restores main power.',
 cl1:'23:31 · CAM 03 · STUDENTS MOVING UP. THE STAIRWELL IS THE ONLY ROUTE.',cl2:'23:33 · EMERGENCY LOCKDOWN BEGINS.',
 cl3:'23:34 · FLOOR 5 BIOLOGY LAB SEALED · CONTAINMENT FAILURE.',cl4:'23:35 · ELEVATORS DISABLED. 23:36 · SCHOOL SHUTDOWN · GATES LOCKED, POWER CUT.',
 cl5:'23:37 · SECURITY LEAVES. 23:38 · CAM 04 OFFLINE. 23:41 · CAM 03 · A TEACHER RUNNING. BLEEDING.',
 /* ---- chapter films ---- */
 ch2_t:'CHAPTER 2 · WHAT THE CAMERAS SAW',ch2_c:'Floor 2. The security room still has power · backup only. Whatever happened in this school tonight, the cameras recorded every minute of it.',
 ch3_t:'CHAPTER 3 · THE DARK FLOORS',ch3_c:'The Floor 3 shutter grinds open. Above it the school is dead: the shutdown cut the power. No lights. No cameras. Only your flashlight.',
 ch4_t:'CHAPTER 4 · THE BREACH',ch4_c:'Floor 5 is the biology lab · where it all began. The alarms say containment failed hours ago. Somewhere on this floor, Ji-eun is still hiding.',
 ch5_t:'CHAPTER 5 · MIDNIGHT',ch5_c:'The roof. Cold air and a helicopter circling in the dark. The pilot cannot land blind · light the signal flare, then hold the circle for fifteen seconds.',
},
zh:{
 sub_scary:'书元高中 · 最后一夜',sub_lite:'书元高中 · 助手机器人捣乱日',
 m_modelabel:'游戏模式',m_namelabel:'你的名字',lbl_lang:'语言',m_solo:'单人逃生',m_host:'创建联机',m_join:'加入联机',m_connect:'连接',
 m_roomcode:'房间代码',tab_play:'开始',tab_how:'玩法说明',wake:' -  点击苏醒  - ',
 footer:'Rooftop Escape by Unfoldia Lab · unfoldialab.com',
 mode_scary:'噩梦模式',mode_lite:'日间演习',
 mode_scary_d:'黑暗走廊 · 丧尸 · 血迹 · 惊吓场面 · 心跳音效',
 mode_lite_d:'明亮友好 · 呆萌机器人 · 颜料泼溅 · 零惊吓',
 howto:'<div class="hl"><b>特色：</b><b>分支剧情</b> -  - 你对智恩的7秒选择会改变之后的故事 · <b>AI同伴</b>会战斗、后撤、说话 · <b>24步任务链</b> · <b>心跳紧张系统</b> · <b>天台死守</b>与电影式结局。</div><b>目标：</b>从大厅爬到<b>天台</b>（共6层），点燃<b>信号弹</b>，在降落圈里坚持<b>15秒</b>，等直升机接你。<br><b>任务是一条链。</b>每一步都必须按顺序完成，下一步才会解锁 -  - 左上角面板永远显示当前步骤和要按的键。按住 <b>[Tab]</b> 查看完整计划。<br><b>操作：</b><b>[E]</b> 拾取物品 · 开关门 · 阅读纸条 · 使用终端 · 刷门禁卡 · 与幸存者<b>对话</b>（再按一次看下一句）。<b>[Q]</b> 做体力活：<b>连按</b>踹开木板，<b>按住</b>撬木板、拉电闸、点燃信号弹、扶起队友（中途松手也会保留进度）。<b>[Space]</b> 只用来跳跃。<br><b>楼梯闸门</b>都锁着 -  - 需要门禁卡、电力和撬棍。监控终端用于查看监控和撤离记录。在2层保安室桌旁的墙面开关处持续按住 [Q]，升起3层卷帘门。<br><b>听。</b>准星周围的光弧会指示附近的动静。<b>看。</b>门口的血迹说明里面有东西。高层<b>没有电</b> -  - 手电筒 [F] 很耗电，记得捡电池。<br><b>信号弹 [G]</b> 引开敌人。<b>医疗包 [H]</b> 回血。<b>[C] 蹲下</b>潜行。<b>[Shift] 冲刺</b>很吵。<b>冲锋枪 [2]</b>（按住鼠标连发）在2层保安室。<br><b>两种模式：</b>噩梦模式 -  - 黑暗、丧尸、血迹。日间演习 -  - 明亮、友好的机器人、零惊吓。<b>联机：</b>创建房间并分享代码（最多4人，以房主模式为准；[T] 聊天，[Z] 标记）。<br>需要键盘和鼠标。点击游戏画面锁定鼠标。<br><b>没有武器就用拳头。</b><b>[LMB]</b> 永远可以出拳 -  - 一只丧尸大约四拳，撬棍两下，冲锋枪两发。天台上的首领要打上一梭子。',
 cont:'继续游戏 · {f} · {m}',
 lb_title:'幸存者大厅',lb_share:'把这个房间代码分享给你的朋友',lb_copy:'点击代码复制 · 朋友点“加入联机”后输入即可',
 lb_startn:'开始逃生（{n} 名幸存者）',lb_start0:'仍要单人开始',lb_wait:'等待房主…',lb_leave:'离开',lb_copied:'已复制！',
 lb_hostnote:'房主：请保持此页面打开并在前台 -  - 整栋楼都在你的电脑上运行。',
 msg_creating:'正在创建房间…',t_midjoin:'正在加入进行中的逃生…',t_midkit:'新手装备：手电筒、撬棍和几发9毫米子弹。',lb_squad:'幸存者',
 msg_connecting:'正在连接 {c}…',msg_connected:'已连接！等待房主…',msg_entercode:'请输入朋友分享的房间代码。',
 msg_slow:'仍在连接……有些网络最多需要 15 秒。',msg_retry:'暂无响应 -  - 正在重试…',msg_relay:'无法直连（VPN、代理或网络限制） -  - 正在通过中继连接…',msg_noroom:'找不到房间 {c}。请检查代码，并让房主保持大厅打开。',msg_p2pfail:'无论直连还是中继都无法连到房间。请检查代码、确认房主的大厅仍然打开，并确认网络正常。',msg_neterr:'网络错误：{e} -  - 请检查网络。',msg_hostclosed:'房主已关闭房间。',
 hud_hp:'生命',hud_st:'体力',hud_bt:'手电筒',hud_crowbar:'撬棍 [1]',hud_fists:'拳头 [左键]',
 boss_tag:'屠夫',boss_in:'<b>有个巨物翻过女儿墙。它一点也不着急。</b>',boss_down:'<i>大家伙倒下了，整个天台都在震。</i>',
 t_kill_wrong:'她是人。整层楼都听见了你干的事。',
 jieun_kill_swarm:'<b>它们听见了那声惨叫，正从走廊涌过来 -  - 守住房间，或者冲向楼梯。</b>',hud_flare:'信号弹 [G]',hud_med:'医疗包 [H]',hud_cards:'门禁卡',hud_ammo:'冲锋枪 [2]',
 floor:'第 {n} 层',floor0:'地面层 -  - 大厅',roof:'天台 -  - 撤离点',fl_ground:'地面层',fl_roof:'天台',fl_floor:'{n}层',
 wp_roof:'⬆ 楼梯间 -  - 上到天台',wp_up:'⬆ 楼梯间 -  - 走廊东端 · 上到{f}',wp_down:'⬇ 楼梯间 -  - 走廊东端 · 下到{f}',
 wp_here:'目标 · {d} 米',wp_search:'没有标记 -  - 搜查{f}的房间',
 hint:'[E] 拾取/开门/使用/对话 · [Q] 踹 · [按住 Q] 撬/电闸/信号弹<br>[F] 手电 · [G] 信号弹 · [H] 医疗包 · [C] 潜行 · [1]/[2] 武器 · [LMB] 攻击 · [V] 视角 · [Tab] 目标 · [I] 帮助 · [Esc] 暂停',
 hint_mp:'<br>[T] 聊天 · [Z] 标记 · 在倒地队友旁按住 [Q] 救起',
 k_e:'E',k_hold:'按住 Q',k_enter:'E',k_space:'Q',mw_how:'怎么做',help_show:'<b>[I]</b> 卡住了？显示路线',help_hide:'<b>[I]</b> 隐藏帮助',
 col_red:'红色',col_blue:'蓝色',col_yellow:'黄色',col_green:'绿色',
 pause_title:'已暂停',pause_action:'暂停',opt_sens:'鼠标灵敏度',opt_vol:'音量',opt_fov:'视野',btn_resume:'<kbd>[E]</kbd> 继续',btn_quit:'<kbd>[X]</kbd> 退出到菜单',
 ctrl:'<div><b>WASD</b> 移动</div><div><b>鼠标</b> 视角</div><div><b>Shift</b> 冲刺（很吵）</div><div><b>Space</b> 跳跃</div><div><b>E</b> 拾取 · 开门 · 使用 · 对话</div><div><b>Q（连按）</b> 踹木板</div><div><b>按住 Q</b> 撬木板 · 电闸 · 信号弹 · 救人</div><div><b>E / Enter</b> 重生</div><div><b>C</b> 蹲下潜行</div><div><b>F</b> 手电筒</div><div><b>G</b> 投掷信号弹</div><div><b>H</b> 医疗包</div><div><b>LMB</b> 攻击</div><div><b>1 / 2</b> 撬棍 / 冲锋枪</div><div><b>V</b> 第一/第三人称</div><div><b>I</b> 任务帮助</div><div><b>Tab</b> 目标列表</div><div><b>T / Z</b> 聊天 / 标记（联机）</div><div><b>Esc</b> 暂停</div>',
 goals_title:'逃生计划',
 cc_down:'无信号',cc_error:'视频不可用',cc_live:'实时',cc_backup:'备用电源',cc_main:'主电源',cc_exit:'退出',cc_keys:'A/D 或 ← → 切换监控',
 cctv_hint:'A/D 或方向键切换监控。[Space] 查看下一条记录。[E] 或 [Esc] 退出。',cctv_cam:'摄像头 {n} · {m}',cl_next:'[Space] ▸ 下一条',cc_you:'你',
 sg_override:'卷帘门应急开关',l_override:'升起3层卷帘门',t_override_off:'没有电。请启动室内的发电机。',
 note_close:'[E] / [ESC] · 放下',
 death_h:'你死了',death_l:'被撞飞了！',death_p:'大楼留下了你的骸骨。',death_pl:'机器人轻轻把你挪到安全的角落。',
 down_h:'你倒下了',down_hl:'被扑倒了！',
 down_mp:'队友可以救你 -  - 坚持住！',down_mp_l:'队友可以把你扶起来 -  - 坚持住！',down_sp:'没有人能帮你了…',down_sp_l:'机器人正礼貌地等着。哎哟。',
 down_help:'没有重试机会了 -  - 队友可以在你身边按住 [Q] 扶起你。没人来？本次逃亡就到此为止。',
 death_restart:'逃亡失败。你将从头开始。',
 lives_lbl:'剩余重生',btn_respawn:'立即重生 · [E]',death_left:'正在重生。剩余重生次数：{n}',death_last:'这是你最后一次重生 -  - 你只剩这一条命了。再死一次，本次逃亡就结束。',death_out:'重生次数已用完。大楼留下了你。',skip:'跳过 ▶',
 sus_h:"⚠ 可疑的幸存者",sus_hl:"🤔 可疑？",
 sus_who:"智恩 · 独自躲在感染楼层",sus_whol:"智恩 · 独自躲在机器人楼层",
 sus_tell:"她可能已经<b>被感染</b>。交谈<b>[E]</b>时仔细观察她。对话结束后，你只有<b>7秒</b>做决定：<b>相信</b>她，还是<b>杀了</b>她。",
 sus_telll:"她其实是<b>机器人</b>吗？和她交谈<b>[E]</b>，寻找线索。然后你有<b>7秒</b>做决定。",
 sus_meter:"怀疑度",
 sus_c0:"🩸 袖子、双手、开衫上都是血",sus_c1:"😰 发抖、冒冷汗 -  - 不让你靠近",
 sus_c2:"🩹 藏着左臂上的绷带",sus_c3:"🔥 说伤口“烧得慌” -  - 被咬的人也这么说",
 sus_c4:"👁 ……但她眼神清醒，说话还是她自己",
 sus_c0l:"🎨 袖子上有颜料点",sus_c1l:"🙈 不让你靠近",sus_c2l:"💡 她手臂上……有东西在闪？",
 sus_c3l:"🤖 不小心说了一声“哔”",sus_c4l:"👁 ……但她笑起来像个真人",
 vd_trust_h:"你判断对了",vd_trust:"智恩是<b>人类</b>。那血是珉浩的，伤口只是被门划的。",
 vd_kill_h:"错误的选择",vd_kill:"智恩是<b>人类</b>。你杀了你的朋友。<br>那伤口只是被门划的。",
 vd_time_h:"太迟了",vd_time:"智恩是<b>人类</b> -  - 但你犹豫了，它们听见了。<b>战斗！</b>",
 vd_trust_l:"智恩是<b>真人</b>！组队出发。",vd_kill_hl:"判断失误",vd_kill_l:"智恩是<b>真人</b>。她有点难过地回家了。",
 vd_card:"<b style=\"color:#ffd23f\">黄色门禁卡</b>就在她身边的地上 -  - 按<b>[E]</b>拿走。",
 jb_1:"“……谢谢你没有把我丢在那里。”",jb_2:"“我一直在想珉浩。我把门抵住了。我就只是……抵住了。”",
 jb_3:"“要是我开始不对劲……你就动手。好吗？答应我。”",jb_4:"“我的手一直在抖。继续走 -  - 我就在你后面。”",
 jb_5:"“我们真的能到天台的，对吧？说是。”",jb_see:"“你后面 -  - 不，那边！”",
 jb_hurt:"“我没事……我没事。继续走。”",jb_med:"“……谢谢你。真的。我以为你会让我死。”",
 jbl_1:"“谢谢你和我组队！”",jbl_2:"“这些机器人也太黏人了。”",jbl_3:"“如果我开始哔哔叫，那是开玩笑。大概吧。”",
 jbl_4:"“前进！不到天台不罢休！”",jbl_5:"“结束后去吃零食。很多零食。”",jbl_see:"“机器人来了！”",jbl_hurt:"“哎哟。还好！”",jbl_med:"“谢谢！满血复活。”",
 sg_elev:"电梯",
 end_1:"直升机从黑暗中俯冲而下，旋翼轰鸣。一条绳梯落在天台上。",
 end_2:"有人抓住你的手腕把你拉上去。天台在你脚下远去。",
 end_3j:"智恩跟着你爬了进来。她一直抓着你的袖子不放。",
 end_3k:"你身边的座位空着。你总是看见智恩的脸。",
 end_3n:"脚下的书元高中还在尖叫。越来越小。越来越小。",
 end_4:"旋翼的嗡嗡声是世上最安全的声音。你已经不记得上次睡觉是什么时候了……",
 end_5:"你闭上了眼睛。",
 end_1l:"救援无人直升机从天而降，放下一条友好的绳梯。",
 end_2l:"上去吧！下面的机器人挥着小手。",
 end_4l:"座位软软的，嗡嗡声很舒服。真是漫长的一夜。",end_5l:"呼呼……",
 outbreak:"疫情已经蔓延 · 未完待续",
 end_skip:"[Space] 跳过",
 vic_h:"恭喜你",vic_sub:"你在书元高中的最后一夜活了下来",vic_subl:"你逃出了机器人末日",
 st_je:"智恩：",je_saved:"获救 -  - 她和你一起逃了出来",je_killed:"被你杀死（她是人类）",je_turned:"已失去 -  - 她变异了",je_left:"被留下了",je_out:"平安回家了",
 vic:'成功撤离',vic_p:'直升机载你飞离书元高中。你活下来了。',vic_pl:'救援无人机带你飞离书元高中。机器人向你挥手告别。🤖',
 st_time:'用时：',st_kills:'消灭丧尸：',st_killsl:'弹开的机器人：',st_down:'倒地次数：',st_squad:'小队：{n} 名幸存者',st_solo:'单人逃生',
 ring_a:'🟠 微弱的光弧 -  - 那个方向有东西在动。听。猜。',
 ring_al:'🔵 微弱的光弧 -  - 那个方向有机器人活动',
 ring_b:'🔴 红色光弧 = 它正从那边追你！快跑！',ring_bl:'🔵 亮蓝色光弧 = 机器人正朝你冲来！',
 p_wait:'在圈里等待队友（{i}/{t}）',
 p_circle:'先点燃信号弹 -  - 在圈内按住 [Q]',
 p_extract:'直升机 {n} 秒后到达 -  - 待在圈里',
 p_out:'离开了降落圈 -  - 倒计时正在倒退（{n} 秒）',
 lock_hint:'🖱️ 点击游戏画面以锁定鼠标',
 chat_ph:'说点什么…（回车发送）',
  film_skip:"跳过 · 空格 / Esc",
  film_night:"书元高中",
  film_day:"科学展",
  menu_home:'首页',film_play:'播放',film_continue:'继续',msg_kbm:'需要键盘和鼠标。',
  film_drone:"我是智宇。再上六层到天台，救援无人机午夜降落。",
  film_droneTeam:"找到队友。再上六层，午夜在天台等救援无人机。",
  film_night_0:"21:55 · 西源高中晚自习。还有五分钟锁门。",
  film_night_1:"五楼生物实验室的标本瓶裂了。尖叫声顺着楼梯传下来。",
  film_night_2:"封锁闸门关闭了所有出口。电力中断，感染者逐层扩散。",
  film_night_3:"你在底层大厅醒来。快上天台，赶上午夜撤离的直升机。",
  hide_hint:"蹲下时关上房门 [E] 并关闭手电 [F] 即可进入隐匿状态。",
  film_c2_0:"监控还在运转。",
  film_c2_1:"保安把红色门卡落在桌上了。",
  film_c3_0:"三楼的铁门震颤着升起。",
  film_c3_1:"前面的楼梯一片昏暗。",
  film_c4_0:"五楼。玻璃就是在这里碎的。",
  film_c4_1:"门后有人屏住了呼吸。",
  film_c5_0:"天台的门终于开了。",
  film_c5_1:"飞行员在寻找信号。",
 pro_ss:'本该只是<em>书元高中</em>的一夜通宵自习。学习集训。手机在门口统一收走。22:00 锁上大门。<br><br>23:12，<em>5层的生物实验室</em>里传出一声尖叫。23:20，走廊里的人已经在<em>狂奔</em>。<br><br>23:36，学校<em>全面封锁</em>：大门上锁，电梯和电源被切断。只剩几盏应急灯还亮着。<br><br>然后，老师们再也没有回应。<br><br>你在门厅的地板上醒来。你和天台之间隔着<em>六层楼</em>。你，不是一个人。',
 pro_sm:'本该只是<em>书元高中</em>的一夜通宵自习。学习集训。手机在门口统一收走。22:00 锁上大门。<br><br>23:12，<em>5层的生物实验室</em>里传出一声尖叫。23:20，走廊里的人已经在<em>狂奔</em>。<br><br>23:36，学校<em>全面封锁</em>：大门上锁，电梯和电源被切断。<br><br>你和朋友们在门厅醒来，散落在黑暗里。离天台还有<em>六层楼</em>。你，不是一个人。',
 pro_ls:'本来是书元高中的<em>科学展准备之夜</em> -  - 直到有人把汽水洒在了<em>5层机器人实验室</em>的充电底座上。<br><br>现在大楼里的每一台<em>助手机器人</em>都想以15公里时速拥抱你。学校自动断电想阻止它们。没用。<br><br>智宇在无线电里说：<em>救援无人直升机</em>午夜降落<em>天台</em>。<em>六层楼</em>热情过头的机器人。记得说“借过”。',
 pro_lm:'本来是书元高中的<em>科学展准备之夜</em> -  - 直到有人把汽水洒在了<em>5层机器人实验室</em>的充电底座上。<br><br>现在大楼里的每一台<em>助手机器人</em>都想以15公里时速拥抱你。学校自动断电想阻止它们。没用。<br><br>智宇在无线电里说：<em>救援无人直升机</em>午夜降落<em>天台</em>。<em>六层楼</em>。找到你的朋友。记得说“借过”。',
 br_h:'第一天 · 23:47 · 书元高中',
 br1:'通宵自习。手机统一上交。22:00 锁门。然后尖叫声响起 -  - 学校自动封锁了。',
 br2:'逃到楼上的学生智宇在无线电里说：军用直升机午夜到达天台。它需要信号弹才能降落。',
 br3:'六层楼。没有电梯。3层以上没有电。而在你和天台之间的黑暗里，有什么东西在动。',
 br_m:'主要目标：逃生 -  - 登上天台',
 radio_name:'智宇（无线电）',
 radio_intro:'楼梯塔是唯一的上楼通道。留意地上的血迹 -  - 那是它们巢穴的标记。',
 radio_intro_l:'楼梯间是唯一的上楼通道。机器人到处踩了颜料脚印 -  - 挺可爱，但盯紧光弧。',
 radio_cont:'回到大楼。楼梯间还记得你。',radio_cont_l:'回到大楼！机器人帮你留了队的位置。',
 radio_stairs:'楼梯间在走廊最东边的塔楼里 -  - 跟着地上的绿色箭头，穿过发光的拱门。',
 hint_stairtop:'到楼梯顶了 -  - 侧身走上平台，再跟着指示牌走。',
 phone_buzz:'你的手机震了一下。电量3%。',phone_msg:'如果你还活着，别用手机。',phone_die:'手机关机了。',
 s0:'能听到吗？我是智宇 -  - 我逃到楼上了。直升机午夜到天台。六层楼。唯一的出路：向上。',
 s1:'1层。教室。上楼的楼梯闸门被木板钉死了 -  - 你需要那根撬棍。',
 s2:'2层。保安室还有备用电源。看看摄像头 -  - 搞清楚发生了什么。',
 sub_shots2:'楼上有枪声？还有人带着枪……',sub_shots3:'又是枪声。这次更近了。',
 s3:'3层。那层还有别人。我在对讲系统里听到他 -  - 喘得很厉害。',
 s4:'4层。黑暗楼层。封锁之后这里就一直没电。别跑 -  - 跑动会吵醒它们。',
 s5:'5层。实验室。整层都是失效的隔离区。智恩就在上面某个地方。',
 s6:'6层。行政区。没有电，没有声音。不该这么安静。',
 sl0:'地面层！机器人在充电……还在抱人。手电筒在前台上。',
 sl1:'1层。教室。上楼的楼梯闸门被木板钉住了 -  - 该用撬棍了。',
 sl2:'2层。保安室有监控终端。看看机器人干了什么。',
 sl3:'3层。这层有人 -  - 我在对讲系统里听到一声“哎哟”。',
 sl4:'4层。机器人把这里的电全拔了。打开手电！',
 sl5:'5层。机器人实验室。智恩就躲在这层某处。',
 sl6:'6层。非常安静。安静得可疑。',
 radio_horde:'安静地穿过5层！先找到智恩，再往上爬！',radio_horde_l:'机器人在5层办了场惊喜游行。快找到智恩！',
 radio_finale:'飞行员：我们看不见，没法降落！在降落圈里点燃信号弹！',
 radio_powerfail:'等等 -  - 连你那边的出口灯都灭了。不是我干的。',
 radio_wait:'它不躲了。它冲你来了 -  - 快跑上天台！',
 knock_sub:'<i>咚。咚。咚。</i>',
 w_seen:'<i>走廊尽头 -  - 一个高高的影子。站着一动不动。看着。</i>',
 w_gone:'<i>你眨了下眼。它不见了。</i>',
 w_chase:'<b style="color:#ff6b6b">它不躲了。快跑。</b>',
 w_roof:'<i>它也在这里。它看了看直升机。然后看向你。</i>',
 w_roofgone:'<i>探照灯扫过。它消失在烟雾里。</i>',
 w_door:'<i>你身后的天台门砰地关上了。</i>',
 sub_scream:'<i style="color:#ff8080">一声尖叫 -  - 整层楼都听到了。</i>',sub_scream_l:'<i>一台机器人尖叫着呼唤同伴。</i>',
 sub_notbefore:'<i>这东西……刚才不在这里吧？</i>',
 sub_behind:'<i>黑暗中，有什么东西在你身后动了一下。</i>',sub_blink:'<i>灯闪了一下。呼。</i>',
 sub_steps:'<i>脚步声……然后什么都没有了。</i>',sub_thump:'<i>咚。走廊里有东西。</i>',
 sub_farend:'<i>走廊的另一头 -  - 有什么东西站在那里。</i>',
 sub_card:'<i>读卡器“嘀”了一声。有什么东西回应了它。</i>',
 sub_saw:'<b style="color:#ff6b6b">它看见你了。快跑。</b>',
 sub_flare:'<i>红光照亮了整个天台。天台上所有的脑袋都转向了你。</i>',
 mis:'任务：逃出大楼',obj_upd:'新目标',objective_n:'目标 {n}/{t}',t_objdone:'目标完成',
 t_notyet:'还不行 -  - 先完成：{o}',
 q_torch:'找到手电筒 -  - 地面层前台。',
 q_crowbar:'从杂物间（地面层东南角）拿到撬棍。',
 q_boards:'1层：撬开楼梯闸门上的木板。',
 q_sec:'2层：找到保安室（监控配电室）。',
 q_arch:'使用监控终端 -  - 查看撤离记录。',
 q_red:'从保安室的桌上拿走红色门禁卡。',
 q_power:'启动发电机 -  - 恢复主电源。',
 q_gate2:'2层：用红卡打开楼梯闸门。',
 q_park:'3层：走廊里躺着一个人 -  - 去看看他。',
 q_parktalk:'和朴老师交谈。',
 q_blue:'拿走朴老师身边的蓝色门禁卡。',
 q_killpark:'朴老师已经变异了。解决掉他。',q_killpark_l:'朴老师被重新编程了！敲一下让他重启。',
 q_shutter:'用2层保安室桌旁的墙面开关升起3层卷帘门。',
 q_gate3:'3层：穿过已打开的卷帘门，上到4层。',
 q_breaker:'4层：重置电气室的电闸。',
 q_gate4:'4层：用蓝卡打开楼梯闸门。',
 q_jieun:'5层：找到智恩 -  - 她躲在某个房间里。',
 q_jtalk:'和智恩交谈 -  - 然后决定怎么处置她。',
 q_yellow:'拿起智恩放下的天台钥匙（黄卡）。',
 q_gate5:'5层：打开楼梯闸门。',
 q_gate6:'6层：用黄卡打开天台闸门。',
 q_roof:'登上天台。',
 q_flare:'在降落圈里点燃信号弹。',
 q_hold:'在圈里坚持15秒，等直升机降落。',
 qh_torch:'封死的正门旁的桌子 · [E] 拾取 · [F] 开关手电。',
 qh_crowbar:'杂物间门被木板封住 · 连按 3 次 [Q] 踹开 · [E] 拿撬棍。',
 qh_boards:'楼梯间 = 绿色箭头，走廊东端 · 在闸门前按住 [Q] 撬开。',
 qh_sec:'2层南侧，牌子写着“监控配电室” · [E] 开门。',
 qh_arch:'站到显示器前 · [E] 使用终端。',
 qh_red:'就在显示器那张桌上 · [E] 拾取。',
 qh_power:'发电机在房间后部 · 在红色手柄上按住 [Q]。',
 qh_gate2:'2层的楼梯闸门 · [E] 刷卡。',
 qh_park:'他就在3层楼梯间出口外的走廊上。',
 qh_parktalk:'站到他身边 · [E] 对话，再按 [E] 听下一句。',
 qh_blue:'卡掉在他手边 · [E] 拾取。',
 qh_killpark:'撬棍 [1] 或冲锋枪 [2] · [LMB] 攻击 · 从背后攻击伤害加倍。',
 qh_shutter:'返回2层保安室。在桌旁的墙面开关处按住 [Q]，升起3层卷帘门。',
 qh_gate3:'3层的卷帘门已升起 · 走楼梯上4层。',
 qh_breaker:'4层东南角的房间 · 在绿色手柄上按住 [Q]。',
 qh_gate4:'4层的楼梯闸门 · [E] 刷卡。',
 qh_jieun:'没有标记 -  - 用 [E] 开门搜查。仔细听：她会发出轻微的声音。',
 qh_jtalk:'小心。站到她身边 · [E] 对话。选项出现后你只有 7 秒：[1] 或 [2]。',
 qh_yellow:'她把卡放在地上了 · [E] 拾取。',
 qh_gate5:'5层的楼梯闸门 · 指示灯已变绿 · [E] 打开。',
 qh_gate6:'6层的楼梯闸门 · [E] 刷卡。',
 qh_roof:'楼梯一直通到顶。',
 qh_flare:'直升机坪上的绿色圆圈 · 站在圈内按住 [Q] 点燃信号弹。',
 qh_hold:'待在圈内 -  - 离开会让倒计时倒退 · [H] 医疗包 · [G] 信号弹引开它们。',
 r_crowbar:'有光了，很好。手电压低。地面层的杂物间里有撬棍 -  - 把木板踹开。',
 r_boards:'拿到撬棍了？好。楼梯间在走廊东端的塔楼。1层的楼梯闸门被木板封住了 -  - 撬开它。',
 r_sec:'2层是保安区。那里的终端还有备用电源。',
 r_arch:'那就是保安室。终端的存档记录了一切。看看吧。',
 r_red:'你看到了。开闸门的卡就在那张桌上。拿红色的。',
 r_power:'红卡。但没电的话读卡器是死的 -  - 发电机就在那个房间。',
 r_gate2:'主电源恢复！2层的楼梯闸门现在认红卡了。上去。',
 r_park:'等等 -  - 我听到3层有人。在呻吟。就在楼梯间旁边。',
 r_parktalk:'那是朴老师 -  - 生物老师。他受伤了。跟他说话。小心点。',
 r_blue:'他要你拿走他的卡。快拿。',
 r_killpark:'他在变异！别犹豫 -  - 那已经不是朴老师了！',
 r_shutter:'……对不起。朴老师是位好老师。回到2层保安室，在桌旁的墙面开关处按住 [Q]。',
 r_gate3:'卷帘门升起来了。4层是黑暗楼层 -  - 那里完全没电。备好电池。',
 r_breaker:'4层的电气室里有一个电闸。它给5层楼梯闸门的锁供电。',
 r_gate4:'电闸合上了。现在用蓝卡 -  - 4层的楼梯闸门。',
 r_jieun:'5层。智恩一直躲在那里 -  - 一个小时前她就不回话了。找到她。每个房间都查一遍。',
 r_jtalk:'你找到她了？谢天谢地。跟她说话。',
 r_yellow:'天台钥匙在她那里 -  - 她也要跟你走。很好。拿上钥匙。',
 r_gate5:'你合上的电闸解除了5层楼梯闸门的锁。打开它，往上爬。',
 r_gate6:'6层。没有电，没有声音。天台闸门认黄卡。',
 r_roof:'最后一道门开了。天台 -  - 快去！',
 r_flare:'天台！在圈里点燃信号弹，让飞行员看到你！',
 r_hold:'飞行员看到信号弹了！十五秒 -  - 守住圆圈！',
 l_talk:'和 {n} 交谈',
 npc1_name:'朴老师（被咬伤）',npc1l_name:'朴老师（被电晕）',
 npc1_1:'……别靠近。就站在那儿。它咬了我 -  - 胳膊。我撑不了多久了。',
 npc1_2:'我姓朴，教生物。一切是从5层实验室开始的……然后学校就封锁了。这层以上都没有电。',
 npc1_3:'我的蓝色门禁卡能打开4层的楼梯闸门。它掉在我手边。拿走。快。',
 npc1l_1:'哎哟……一台助手机器人用“友谊光束”电了我。我感觉……嘀嘀的。',
 npc1l_2:'我教机器人课。5层实验室的机器人更新出错了……然后学校自动断电了。',
 npc1l_3:'我的蓝色门禁卡能打开4层的闸门。就在我手边 -  - 拿走！',
 park_run:'快跑……我感觉到了……我要变了……快跑！',park_run_l:'糟了……嘀……我正在被重新编程……快走开……哔！',
 park_turn:'<i>朴老师的身体猛地一抽。眼睛翻白。他站了起来。</i>',park_turn_l:'<i>朴老师的眼睛发出蓝光。他想要一个拥抱。一个超大的拥抱。</i>',
 park_dead:'<i>朴老师不动了。结束了。</i>',park_dead_l:'<i>朴老师坐下来重启了。他会没事的。大概吧。</i>',
 park_moan:'<i>楼梯间旁传来微弱的声音：“……救命……这边……”</i>',
 park_tag:'朴老师',
 npc2_name:'智恩',
 npc2_1:"别过来！楼上开枪的人是我。我用冲锋枪挡住了丧尸，子弹打光了，只好躲到这里。",
 je_give:"分给她 {n} 发子弹",je_cache:"把避难室的 {n} 发备用子弹交给她",
 je_ammo:"子弹 −{n} → 智恩 +{n}",je_reserve:"避难室备用弹药 → 智恩 +{n}",je_peer:"智恩 +{n} 发",
 je_load:"冲锋枪换弹中…",je_ready:"冲锋枪已装填",je_empty:"智恩没子弹了，掩护她！",
 npc2_2:'血？不是我的。是珉浩的，我的实验搭档。我抵住了门，然后他 -  - 他已经不是珉浩了。<i>（她把袖子往下拉，盖住绷带。）</i>',
 npc2_3:'我的手臂？逃跑时被门划的。只是……有点烧。被咬的人都说会烧。……我知道这听起来像什么。',
 npc2_4:'我在这里坐了一个小时，等着自己变异。我没觉得有什么不同，只是很害怕。……我有天台钥匙。求你别把我丢在这里。',
 ch_warn:'⚠ 立刻决定',ch_q:'智恩被感染了吗？带她一起走 -  - 还是趁来得及结束这一切？',
 ch_trust:'[1] 相信她',ch_trust_d:'带她一起走',ch_kill:'[2] 杀了她',ch_kill_d:'不冒这个险',
 ch_q_l:'智恩是伪装的机器人吗？组队 -  - 还是送她回家？',ch_kill_l:'[2] 送她回家',ch_kill_dl:'不冒这个险',
 jieun_killed:'<i>她无声地倒下。你查看她的手臂。只是门划的伤口。没有咬痕。那血是别人的。</i>',
 jieun_killed_l:'<i>智恩耸耸肩，走回安全屋。原来她只是个普通人。</i>',
 jieun_trusted:'<b>智恩：</b>“谢谢……我 -  - 我快站不住了。你要是有医疗包……”',
 jieun_timeout:'⚠ 太迟了 -  - 它们找到你们俩了！',
 jieun_timeout_sub:'<b>智恩：</b>“它们听见了！你后面！”',
 t_jieun_weak:'智恩又累又伤 -  - 站到她身边按 [E] 给她医疗包。',
 l_givemed:'给智恩医疗包（+80）',t_gavemed:'智恩包扎好了 -  - 她能跟上了。',
 btn_givemed:'💉 给智恩医疗包',t_givemed_far:'先走到智恩身边。',
 t_jieun_join:'智恩加入了你 -  - 她会待在你附近、不让你离开视线，并射击靠近的丧尸。保护好她：丧尸也会攻击她。',
 t_jieun_hurt:'智恩伤得很重 -  - 掩护她！',t_jmed_by:'{n} 用医疗包给智恩包扎了伤口。',
 jieun_dying:'<b>智恩：</b>“它咬到我了……对不起……快、快跑……”',
 jieun_turn:'<i>智恩站了起来。她的眼神不对了。</i>解决她。',
 jieun_zdead:'<i>结束了，智恩。至少她不会在走廊里游荡了。</i>',
 jieun_out_l:'智恩被敲中太多次 -  - 她回安全屋去了。',
 npc2l_1:"嘘！楼上开枪的人是我。我用冲锋枪挡住了机器人，子弹打光了，只好躲到这里。",
 npc2l_2:'我袖子上的颜料？不是我的。一个机器人抱了我。很用力。',
 npc2l_3:'我的手臂为什么在闪？没有在闪。别看了。',
 npc2l_4:'我有天台钥匙。带我一起走？……你看起来不太相信我。',
 jieun_sub:'<i>西南边的某个房间里 -  - 一个瓶子滚过地板。</i>',
 jieun_whisper:'<i>门后传来一声低语：“……外面有人吗？”</i>',
 jieun_found:'<i>书架后面 -  - 一个女孩抱着膝盖，浑身发抖。袖子上有血。看到你，她把手臂藏了起来。小心。</i>',
 t_need_crowbar:'被木板封死了。你需要撬棍。',
 t_need_crowbar2:'你需要撬棍。（地面层的杂物间可以踹开。）',
 t_batt:'电池 +40%',t_flare:'拾取信号弹 -  - 按 [G] 投掷。',t_medkit:'拾取医疗包 -  - 按 [H] 使用。',
 t_crowbar:'撬棍 -  - 可撬木板、攻击头部。按 [1] 选用。',t_pistol:'冲锋枪 -  - 按住 [LMB] 连发 · [1]/[2] 切换武器。',
 t_ammo:'弹药 +20 发。',t_torch:'手电筒 -  - 按 [F] 开关。',t_notorch:'还没有手电筒 -  - 去地面层前台看看。',
 t_batdead:'电池耗尽了。',t_torchdead:'手电筒没电了。去找电池。',t_noflare:'没有信号弹了。',t_nomedi:'没有医疗包了。',t_medused:'使用医疗包（+60 生命）',
 t_empty:'咔哒 -  - 空仓。弹药：3层西北的储藏室 · 5层东北的军械室 · 天台的弹药箱。按 [1] 换撬棍。',
 sg_storage:'储藏室 · 弹药',sg_armory:'军械室 · 弹药',t_nopistol:'还没有枪 -  - 保安把一把冲锋枪落在了2层监控室。',
 t_w_melee:'已切换撬棍。',t_w_pistol:'已切换冲锋枪 -  - {n} 发。',t_up:'重新站了起来。小心点。',
 t_respawn:'你在楼梯间醒来。继续前进。',t_power:'主电源已恢复 -  - 读卡器上线',
 t_power2:'电闸已合上 -  - 5层楼梯闸门的锁已解除',t_shutter:'3层卷帘门已升起',t_boards:'木板被撬开。',
 t_cardtaken:"{n}拿到了{c}门禁卡 -  - 任务已更新。",t_rev_left:"已被救起 -  - 只剩一半血量。剩余救援次数：{n}。快用医疗包。",t_rev_last:"最后一次救援已用完 -  - 再倒下你就会变异。",
 down_revleft:"剩余救援：{n}",turned_tag:"{n}（已变异）",turned_sub:"{n}变成了丧尸 -  - 解决掉他！",
 wipe_h:"全员变异",wipe_p:"整支小队都没了。书元高中留下了你们所有人。",
 spec_h:"你变异了",spec_watch:"正在通过{n}的视角观看",spec_none:"已经没有可观看的人了……",spec_prev:"◀ 上一个 [A]",spec_next:"下一个 [D] ▶",spec_quit:"退出游戏",
 gv_h:"给{n}",gv_medkit:"医疗包",gv_ammo:"弹药（最多20）",gv_pistol:"冲锋枪",gv_battery:"电池（30%）",gv_flare:"信号弹",gv_close:"[Esc] 关闭",
 gv_hint:"<b>[B]</b> 给{n}物品",t_give_none:"站到队友旁边才能给物品。",t_gave:"你给了{n}：{i}。",t_gotgift:"{n}给了你：{i}",
 v_mic_on:"麦克风开",v_mic_off:"麦克风关",v_spk_on:"语音开",v_spk_off:"已静音",t_mic_on:"🎤 麦克风已开 -  - 和队友说话。[M] 静音。",t_mic_off:"麦克风已关。",
 t_mic_denied:"麦克风被阻止 -  - 请在浏览器地址栏允许。",t_mic_na:"此浏览器不支持语音聊天。",t_spk_on:"🔊 已开启队友语音。",t_spk_off:"🔇 已静音队友语音。",
 t_friendcard:'队友找到了{c}门禁卡。',t_friendpower2:'队友合上了电闸 -  - 5层楼梯闸门的锁已解除。',
 t_friendpower:'队友恢复了主电源。',t_friendshutter:'队友解除了3层卷帘门。',
 t_revived:'你把 {n} 扶了起来。',t_horde:'⚠ 收容失效 -  - 5层',t_horde_l:'🤖 机器人大游行 -  - 5层',
 t_disc:'与房主断开连接。',t_ping:'📡 {n} 标记了{f}',t_joined:'{n} 加入了。',
 t_hostfocus:'标签页已隐藏 -  - 小队会在没有你的情况下继续游戏。',
 stealth_hidden:'已隐藏',stealth_alert:'警戒',stealth_spotted:'已暴露',door_hold:'门板耐久 · {hp}%',door_breach:'0% 门已破！',
 t_sneak:'[C] 蹲下潜行 -  - 脚步放轻，关掉手电。它们只看得见正前方。',
 t_flarelit:'信号弹已点燃 -  - 直升机正在下降！',
 t_lang:'语言已切换：中文',t_lang_mp:'联机中无法切换语言 -  - 请重开房间。',
 l_lock:'门上有挂锁，需要撬棍。',l_unlock:'撬掉挂锁',t_unlocked:'挂锁已撬开。',
 l_open:'开门',l_close:'关门',l_pry:'撬开木板',l_kick:'踹开木板',l_boarded:'被木板封住 -  - 需要撬棍',
 l_gpry:'撬开闸门上的木板',l_gboarded:'闸门被木板封住 -  - 需要撬棍',
 l_gate:'打开楼梯闸门',l_gswipe:'刷{c}门禁卡',l_glock:'已上锁 -  - 需要{c}门禁卡',l_shutter:'安全卷帘门',l_maglock:'楼梯闸门 -  - 电磁锁',
 l_cctv:'使用监控终端',l_cctv_bak:'使用监控终端（备用电源）',
 l_br1:'启动发电机',l_br2:'重置电闸',l_revive:'救起 {n}',l_flarelight:'点燃信号弹',
 l_batt:'拾取电池',l_flare:'拾取信号弹',l_medkit:'拾取医疗包',l_crowbar:'拾取撬棍',l_torch:'拾取手电筒',l_note:'阅读纸条',
 l_pistol:'拾取冲锋枪（+30发）',l_ammo:'拾取弹药箱（+20）',l_card:'拾取{c}门禁卡',l_elev:'试试电梯',
 g_locked2:'已上锁。需要{c}门禁卡 -  - {where}。',g_accept:'{c}门禁卡已验证。',g_got:'已拾取{c}门禁卡。',
 g_nopower:'读卡器没反应 -  - 没有电。先启动2层保安室的发电机。',
 g_shutter1:'安全卷帘门。没有电力 -  - 发电机在2层保安室。',g_shutter2:'请在2层保安室桌旁的墙面开关处按住 [Q]。',
 g_power:'电磁锁已锁死。请重置4层的电闸。',
 gw_red:'2层保安室',gw_blue:'3层的朴老师',gw_yellow:'5层的智恩',
 elev_dead:'电梯 -  - 没有电。学校封锁时被切断了。走廊尽头的楼梯间是唯一上楼的路。',
 elev_jam:'电梯 -  - 已失灵。有东西在门的另一侧敲。别开。',
 sg_stairs:'楼梯间',sg_up:'↑ 楼梯',sg_exit:'◀ 从这边出去',sg_down:'↓ 下楼：{f}',sg_stairs_to:'楼梯 ⬅',sg_ooo:'暂停使用',sg_access:'{c} 通行',
 sg_entrance:'正门 -  - 已封闭',sg_cctv:'监控配电室',sg_elec:'电气室',sg_server:'服务器室',
 sg_infir:'医务室',sg_roof:'天台通道',sg_allfloors:'楼梯间 ➜ 通往所有楼层',sg_wentup:'我们上楼了 →',sg_notsame:'它们并不都一样',
 rn00:'1-1教室',rn01:'1-2教室',rn02:'2-1教室',rn03:'音乐教室',rn04:'美术教室',rn05:'图书馆',
 rn10:'教师办公室',rn11:'办公室A',rn12:'办公室B',rn13:'档案室',rn14:'会议室',rn15:'文印室',
 rn20:'实验室1',rn21:'实验室2',rn22:'心理咨询室',rn23:'暗房',rn24:'储藏室A',rn25:'储藏室B',
 rn30:'宿舍A',rn31:'宿舍B',rn32:'公共区',rn33:'洗衣房',rn34:'配餐室',rn35:'器材室',
 n1t:'保洁员日志',n1b:'这周第三次夜班了。5层的生物实验室总让我去拖“洒出来的东西”。不管那是什么，气味都不对劲。按他们的要求锁了楼梯闸门。红卡在2层监控室的人手里。',
 n2t:'监控员留言',n2b:'学校封锁时，4号以上的摄像头全黑了。在那之前，6层的画面里有东西在东侧楼梯间来回踱步。它知道摄像头在哪。它会回头看你。红色门禁卡就在这张桌上 -  - 看到这张纸条就拿走吧。',
 n3t:'实验室准备室签到表',n3b:'已发放的蓝色门禁卡：一张 -  - 朴老师（生物）。最后一条记录：“0号样本已送回5层实验室。上帝原谅我们。”那扇门是从里面用木板封住的。',
 n4t:'书包上的便签',n4b:'我们躲在体育馆。太吵。太空旷。我们上楼了。如果有人看到这张纸 -  - 东侧楼梯间还能走，但黑暗的楼层……带上信号弹。还有，如果有东西喊你的名字，别回答。 -  -  S.M.',
 n5t:'电气警告',n5b:'封锁切断了主电源。这个电闸只给5层楼梯闸门的电磁锁供电。合上它，锁就会解除。小心这一路的黑暗。',
 n6t:'医务室登记',n6b:'被咬的人变异得很快 -  - 几分钟，不是几小时。登记表现在是这么写的。他们应护士长自己的要求，把她送去了5层实验室。从那以后，再没人写过任何东西。',
 n7t:'撕下的日记',n7b:'直升机午夜会来。他们说去天台。他们说没有信号弹它就没法降落。喊叫声响起前，我们班已经爬到了6层。如果有人读到这张纸 -  - 快跑，别去数死者。',
 n8t:'墙上的涂写',n8b:'天台是出路。点燃信号弹。守住圆圈。别朝楼梯间下面看。',
 ph1t:'学生的手机（3%）',ph1b:'一条新语音留言，23:29：\n\n“大家都去体育馆了。有人说天台是安全的。”\n\n（杂音）\n\n“……他们错了。”',
 bc_t:'紧急广播',bc_b:'军方中继 · 23:54\n\n“撤离计划不变。天台。午夜。在降落圈里点燃信号弹 -  - 我们不会盲降。”\n\n“不要与感染者交战。不要使用电梯。在房间之间移动，不要沿走廊走。”',
 cl_h:'监控存档 · 备用电源',cl_note:'这张桌上有一张红色门禁卡。这个房间里的发电机可以恢复主电源。',
 cl1:'23:31 · 03 号摄像头 -  - 学生正在向上撤离。楼梯间是唯一的路线。',cl2:'23:33 · 紧急封锁开始。',
 cl3:'23:34 · 5层生物实验室封闭 -  - 收容失败。',cl4:'23:35 · 电梯停用。23:36 · 学校封锁 -  - 大门锁闭，电源切断。',
 cl5:'23:37 · 保安撤离。23:38 · 04 号摄像头离线。23:41 · 03 号摄像头 -  - 一位老师在奔跑。在流血。',
 ch2_t:'第二章 · 摄像头看到了什么',ch2_c:'2层。保安室还有电 -  - 只是备用电源。今晚学校里发生的一切，摄像头都记录了下来。',
 ch3_t:'第三章 · 黑暗楼层',ch3_c:'3层的卷帘门嘎嘎升起。再往上，学校已经死了：封锁切断了电源。没有灯，没有摄像头。只有你的手电筒。',
 ch4_t:'第四章 · 收容失效',ch4_c:'5层是生物实验室 -  - 一切开始的地方。警报说收容几小时前就失败了。智恩还躲在这层的某个地方。',
 ch5_t:'第五章 · 午夜',ch5_c:'天台。冷风，直升机在黑暗中盘旋。飞行员没法盲降 -  - 点燃信号弹，然后在圈里坚持十五秒。',
}};
if(typeof window!=='undefined'&&window.ROOFTOP_I18N)Object.assign(I18N,window.ROOFTOP_I18N);   // + Vietnamese, Indonesian
REELS.night = {...REELS.night, frames:336, captions:[0,1,2,3].map(i=>({
  start:i*84, end:(i+1)*84, key:'film_night_'+i
}))};
const campLines={
  vi:['21:55 · Buổi tự học đêm ở trường Seowon. Còn năm phút nữa là khóa cửa.',
    'Lọ mẫu vật nứt trong phòng sinh học tầng 5. Tiếng hét vọng xuống cầu thang.',
    'Cửa cuốn chặn mọi lối ra. Điện tắt. Người nhiễm tràn qua từng tầng.',
    'Bạn tỉnh lại ở tầng trệt. Lên sân thượng trước khi trực thăng cứu hộ rời đi lúc nửa đêm.',
    'Đóng cửa phòng [E] và tắt đèn [F] khi ngồi cúi để ẨN NẤP.'],
  id:['21:55 · Belajar malam di SMA Seowon. Lima menit lagi pintu dikunci.',
    'Stoples spesimen retak di lab biologi lantai 5. Jeritan menggema menuruni tangga.',
    'Pintu darurat menutup semua jalan keluar. Listrik padam. Wabah menyebar dari lantai ke lantai.',
    'Kamu terbangun di lantai dasar. Capai atap sebelum helikopter penyelamat pergi tengah malam.',
    'Tutup pintu ruangan [E] dan matikan senter [F] sambil jongkok untuk SEMBUNYI.'],
};
for(const [lang,lines] of Object.entries(campLines)){
  const dict=I18N[lang]??={};
  lines.forEach((line,i)=>dict[i===4?'hide_hint':'film_night_'+i]=line);
  for(const key of ['howto','q_hold','r_hold','ch5_c']){
    if(dict[key])dict[key]=dict[key].replace(/30(?=\s*(?:giây|detik))|ba mươi|tiga puluh/gi,'15');
  }
}
// Compatibility with older clients that still request the last five-cue key.
for(const dict of Object.values(I18N))dict.film_night_4=dict.film_night_3;
installMingText(I18N);
installSchoolText(I18N);
stairCopy(I18N);
function T(k,vars){
  let d=(I18N[LANG]&&I18N[LANG][k]!==undefined)?I18N[LANG][k]:I18N.en[k];
  if(d===undefined)return k;
  if(vars)return String(d).replace(/\{(\w+)\}/g,(_,n)=>vars[n]!==undefined?vars[n]:'{'+n+'}');
  return d;
}
function hasT(k){return I18N[LANG]&&I18N[LANG][k]!==undefined||I18N.en[k]!==undefined;}
function floorName(f){if(openVillage())return world.district||CAMPAIGNS[G.mapId].title;if(ming)return ming.text('zone'+f);return f>=CFG.FLOORS?T('fl_roof'):(f===0?T('fl_ground'):T('floor',{n:f}));}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));}
function applyLang(){
  const set=(id,v)=>{const e=$(id);if(e&&v!==undefined&&v!==null)e.textContent=v;};
  const setP=(id,v)=>{const e=$(id);if(e&&v!==undefined&&v!==null)e.placeholder=v;};
  try{
    set('menuSub',T(G.selMode==='lite'?'sub_lite':'sub_scary'));
    set('lblMode',T('m_modelabel'));
    set('lblName',T('m_namelabel'));
    set('tabPlay',T('tab_play'));set('tabHow',T('tab_how'));
    set('btnSolo',T('m_solo'));set('btnHost',T('m_host'));set('btnJoin',T('m_join'));
    set('btnConnect',T('m_connect'));set('btnLobbyLeave',T('lb_leave'));
    setP('codeIn',T('m_roomcode'));setP('nameIn',{zh:'幸存者',vi:'Người sống sót',id:'Penyintas'}[LANG]||'Survivor');
    set('modeTitleScary',T('mode_scary'));set('modeDescScary',T('mode_scary_d'));
    set('modeTitleLite',T('mode_lite'));set('modeDescLite',T('mode_lite_d'));
    const mh=$('menuHow');if(mh)mh.innerHTML=T('howto');
    set('menuFooter',T('footer'));
    set('homeText',T('menu_home'));
    $('codeIn').ariaLabel=T('m_roomcode');
    $('lobbyCode').title=T('lb_copy');
    if(IS_BROWSER)document.documentElement.lang=LANG;
    const save=loadSave();
    if(save)set('btnContinue',T('cont',{f:floorName(save.checkpoint|0),m:T(save.mode==='lite'?'mode_lite':'mode_scary')}));
    set('icoHp',T('hud_hp'));set('icoSt',T('hud_st'));set('icoBt',T('hud_bt'));
    set('slotCrowbarL',T('hud_crowbar'));set('slotFlareL',T('hud_flare'));
    set('slotMedL',T('hud_med'));set('slotCardsL',T('hud_cards'));set('slotAmmoL',T('hud_ammo'));
    set('pauseTitle',T('pause_title'));
    $('btnPause').ariaLabel=T('pause_action');
    set('optSensL',T('opt_sens'));set('optVolL',T('opt_vol'));set('optFovL',T('opt_fov'));
    $('btnResume').innerHTML=T('btn_resume');$('btnQuit').innerHTML=T('btn_quit');
    const cl=$('ctrlList');if(cl)cl.innerHTML=T('ctrl');
    set('goalsTitle',T('goals_title'));
    set('missionTag',T('mis'));
    set('cctvHint',T('cctv_hint'));
    if(world.override){
      const map=world.override.sign.material.map;
      map.image=overrideSign();map.needsUpdate=true;
    }
    set('noteClose',T('note_close'));setP('chatIn',T('chat_ph'));
    set('lockHint',T('lock_hint'));
    set('lbTitle',T('lb_title'));set('lbHint1',T('lb_share'));set('lbHint2',T('lb_copy'));
    set('lbHostNote',T('lb_hostnote'));
    const hk=$('hintKey');if(hk)hk.innerHTML=T('hint')+(G.mp?T('hint_mp'):'');
    set('lblLang',T('lbl_lang'));
    for(const l of LANGS){
      const b=$('lang'+l[0].toUpperCase()+l.slice(1));
      b.classList.toggle('on',LANG===l);
      b.ariaPressed=String(LANG===l);
    }
    if(document.body)document.body.classList.toggle('zh',LANG==='zh');
    hudInv();
  }catch(e){if(typeof console!=='undefined')console.warn('applyLang:',e&&e.message);}
}

const G={
  mapId:resolveMapId(),
  mode:'menu',            // menu | lobby | playing
  mp:false, host:true, started:false, paused:false,
  time:0, dt:0,
  flags:{power:false,power2:false,shutter:false,finale:false,victory:false,cctvSeen:false,secFound:false,
    parkFound:false,parkTalked:false,parkTurned:false,parkDead:false,jieunDead:false,
    jieunTrusted:false,jieunKilled:false,jieunTimeout:false,safeBreached:false,
    jieunFound:false,jieunTalked:false,flareLit:false},
  cards:{red:false,blue:false,green:false,yellow:false},
  gatesOpen:new Set(), boardsBroken:new Set(), taken:new Set(), notesRead:new Set(),
  floorsSeen:new Set(), chaptersSeen:new Set(), mwDismissed:false,
  dangerFloor:-1,
  stats:{kills:0,deaths:0,start:0},
  chatOpen:false, uiLock:null,   // 'cctv' | 'note' | 'chapter' | null
  holdNear:false,                // a HOLD-[Q] job is in reach (Space always jumps)
};
function switchMap(id){
  if(ferry&&resolveMapId(id)!=='jiangshi')stopFerry();
  G.mapId=resolveMapId(id);
  if(!ancient())ROOF.HOLD=CAMPAIGNS[G.mapId].holdSeconds;
  if(IS_BROWSER){
    document.body.dataset.map=G.mapId;
    if($('lobby').style.display==='flex')primeLobbyFilm();
    window.dispatchEvent(new CustomEvent('nightfall:mapsync',{detail:{mapId:G.mapId}}));
  }
}
window.addEventListener('nightfall:mapchange',e=>{
  if(G.started&&!ferry)return;
  switchMap(e.detail?.mapId);
  if(G.host&&G.mp)netBroadcast({t:'lobby',mapId:G.mapId,names:lobbyNames()});
});
const INV={flashlight:false,crowbar:false,flare:0,medkit:0,battery:70,pistol:false,ammo:0};

const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const lerp=(a,b,t)=>a+(b-a)*t;
let gameRandom=Math.random;
const rand=(a,b)=>a+gameRandom()*(b-a);
const irand=(a,b)=>Math.floor(rand(a,b+1));
const pick=arr=>arr[Math.floor(gameRandom()*arr.length)];
const dist2=(ax,az,bx,bz)=>{const dx=ax-bx,dz=az-bz;return dx*dx+dz*dz;};
const TAU=Math.PI*2;
function angDiff(a,b){let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d;}
function fmtTime(s){s=Math.floor(s);const m=Math.floor(s/60);return m+'m '+(s%60)+'s';}

/* ---------------- settings (persisted) ---------------- */
const SET={sens:1.0,vol:0.8,fov:72};
try{Object.assign(SET,JSON.parse(localStorage.getItem('zf_set')||'{}'));}catch(e){}
function saveSet(){try{localStorage.setItem('zf_set',JSON.stringify(SET));}catch(e){}}
$('sensR').value=SET.sens*100; $('volR').value=SET.vol*100; $('fovR').value=SET.fov;

/* ---------------- input ---------------- */
const KEY={};
const mouse={dx:0,dy:0,lmb:false};
let pointerLocked=false;
addEventListener('keydown',e=>{
  if(filmKey(e)||film)return;
  if(ferry&&!G.uiLock){
    // The pinned ferry map owns focus traversal, activation and dismissal.
    if(e.target?.closest?.('#ferryChart.expanded')&&['Tab','Space','Enter','NumpadEnter','Escape'].includes(e.code))return;
    if(ferry.inCinema&&['Tab','Enter','NumpadEnter'].includes(e.code))return;
    if(e.code==='Escape'&&ferry.inCinema)return;
    if(e.code==='Escape'){if(!e.repeat)showPause(true);return;}
    e.preventDefault();
    ferry.key(e.code,e.repeat,e.isTrusted);
    return;
  }
  if(G.mode!=='playing')return;
  if(G.uiLock==='pause'){
    if(['Escape','KeyE','KeyX'].includes(e.code)){
      e.preventDefault();
      if(!e.repeat)onKey(e.code);
    }
    return;
  }
  if(e.repeat&&e.code==='KeyE'&&!KEY.KeyE)return; // never interact on a held resume key
  if(e.code==='Tab'){e.preventDefault();}
  if(G.chatOpen){
    if(e.code==='Enter'){sendChat();}
    if(e.code==='Escape'){toggleChat(false);}
    return;
  }
  const code=e.code==='NumpadEnter'?'Enter':e.code;
  KEY[code]=true;
  if(!e.repeat)onKey(code);   // held keys must not re-toggle the flashlight, crouch, camera…
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyZ','Enter'].includes(code))e.preventDefault();
},true);
addEventListener('blur',()=>{
  if(!ancient() && KEY.Tab){KEY.Tab=false;toggleGoals(false);}
  ferry?.release();if(holdAct?.quest==='q_shutter')cancelHold();filmHeld.clear();if(film)clearFilmInput();
});
addEventListener('keyup',e=>{filmHeld.delete(e.code);if(ferry){KEY[e.code]=false;ferry.up(e.code);return;}const code=e.code==='NumpadEnter'?'Enter':e.code;KEY[code]=false;if(code==='KeyQ'&&holdAct?.quest==='q_shutter')cancelHold();if(code==='Tab')toggleGoals(false);});
addEventListener('mousemove',e=>{
  // Pointer lock is preferred but never required: if the browser refused it we still rotate
  // from raw mouse deltas, so a player can never be stuck unable to look around.
  if(G.mode!=='playing'||G.paused||G.uiLock||G.chatOpen)return;
  mouse.dx+=clamp(e.movementX||0,-135,135);mouse.dy+=clamp(e.movementY||0,-135,135);
});
addEventListener('mousedown',e=>{if(e.isTrusted&&e.button===0)ferry?.activate();if(e.button===0&&!film&&!G.paused&&!G.uiLock&&e.target!==$('btnPause')&&performance.now()>=filmInputUntil)mouse.lmb=true;});
addEventListener('mouseup',e=>{if(e.button===0)mouse.lmb=false;});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerlockchange',()=>{
  pointerLocked=(document.pointerLockElement===$('c'));
  // Unlock events can arrive after a film or dialog has closed. Only input opens Pause.
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&G.mp&&G.mode==='playing')toast(T('t_hostfocus'));
});
function lockPointer(){
  const permitted=()=>!navigator.webdriver && !new URLSearchParams(location.search).has('qa') && !NOLOCK && !ferry?.inCinema;
  if (!permitted()) return;
  {
    const el=$('c');
    const fallback=()=>{try{if(permitted())el?.requestPointerLock?.()?.catch?.(()=>{});}catch{}};
    try{if(permitted())el?.requestPointerLock?.({unadjustedMovement:true})?.catch?.(fallback);}catch{fallback();}

  }
}

/* grain overlay */
if(IS_BROWSER){
  const grain=$('grain'),tile=document.createElement('canvas');
  tile.width=tile.height=160;
  const ctx=tile.getContext('2d'),pixels=ctx.createImageData(160,160);
  for(let i=0;i<pixels.data.length;i+=4){
    const value=gameRandom()*255;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;
    pixels.data[i+3]=26;
  }
  ctx.putImageData(pixels,0,0);
  grain.width=grain.height=1;
  grain.style.backgroundImage='url('+tile.toDataURL()+')';
  grain.style.backgroundRepeat='repeat';
  grain.animate([{backgroundPosition:'0px 0px'},{backgroundPosition:'137px 93px'}],{duration:1000,easing:'steps(8)',iterations:Infinity});
}

/* =====================================================================
   SECTION B · PROCEDURAL TEXTURES + AUDIO ENGINE
===================================================================== */
function makeCanvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x,w,h);return c;}
function grunge(x,w,h,n,alpha){for(let i=0;i<n;i++){x.fillStyle=`rgba(${irand(0,40)},${irand(0,35)},${irand(0,30)},${rand(0.02,alpha)})`;const r=rand(2,26);x.beginPath();x.arc(rand(0,w),rand(0,h),r,0,TAU);x.fill();}}
function texOf(canvas,rx,ry){const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t;}

const TEX={};
function buildTextures(){
  const LITE=MD.id==='lite';
  const soften=(x,w,h,a)=>{if(LITE){x.fillStyle='rgba(255,250,238,'+a+')';x.fillRect(0,0,w,h);}};
  // concrete wall (512) + bump
  TEX.wall=makeCanvas(512,512,(x,w,h)=>{
    x.fillStyle=LITE?'#c8c2b4':'#6f6d66';x.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){x.fillStyle=`rgba(${irand(85,150)},${irand(84,145)},${irand(78,135)},.1)`;x.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,4));}
    // panel seams + skirting
    x.strokeStyle='rgba(30,28,26,.4)';x.lineWidth=2;
    for(let px=128;px<w;px+=128){x.beginPath();x.moveTo(px,0);x.lineTo(px,h);x.stroke();}
    x.fillStyle=LITE?'#b8b2a2':'#57544d';x.fillRect(0,h-38,w,38);
    x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,h-40,w,3);
    if(!LITE){
      grunge(x,w,h,40,.12);
      x.strokeStyle='rgba(40,38,34,.35)';for(let i=0;i<5;i++){x.beginPath();let px=rand(0,w),py=0;x.moveTo(px,py);while(py<h){px+=rand(-14,14);py+=rand(10,40);x.lineTo(px,py);}x.stroke();}
    }
    soften(x,w,h,.08);
  });
  TEX.wallB=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle='#808080';x.fillRect(0,0,w,h);
    for(let i=0;i<3000;i++){const v=irand(96,160);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(rand(0,w),rand(0,h),rand(1,3),rand(1,6));}
    x.fillStyle='#5a5a5a';for(let px=64;px<w;px+=64)x.fillRect(px,0,2,h);
  });
  // floor tiles (512, 8x8 with grout) + bump
  TEX.floor=makeCanvas(512,512,(x,w,h)=>{
    x.fillStyle=LITE?'#b4aea2':'#5c5a53';x.fillRect(0,0,w,h);
    const n=8,s=w/n;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const b=LITE?58:0;
      x.fillStyle=`rgb(${irand(92,116)+b},${irand(90,110)+b},${irand(82,100)+b})`;x.fillRect(i*s+2,j*s+2,s-4,s-4);
      for(let k=0;k<40;k++){x.fillStyle=`rgba(${irand(60,120)+b},${irand(60,115)+b},${irand(55,105)+b},.15)`;x.fillRect(i*s+rand(3,s-3),j*s+rand(3,s-3),rand(1,3),rand(1,3));}
    }
    x.fillStyle='rgba(20,18,16,.55)';
    for(let i=0;i<=n;i++){x.fillRect(i*s-1,0,3,h);x.fillRect(0,i*s-1,w,3);}
    if(!LITE)grunge(x,w,h,26,.1);
  });
  TEX.floorB=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle='#b4b4b4';x.fillRect(0,0,w,h);
    const n=8,s=w/n;
    x.fillStyle='#4a4a4a';
    for(let i=0;i<=n;i++){x.fillRect(i*s-1,0,3,h);x.fillRect(0,i*s-1,w,3);}
    for(let i=0;i<1200;i++){const v=irand(150,200);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(rand(0,w),rand(0,h),2,2);}
  });
  // ceiling panels
  TEX.ceil=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle=LITE?'#d8d4ca':'#45443f';x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(18,18,16,.7)';x.lineWidth=3;
    for(let i=0;i<=2;i++){x.beginPath();x.moveTo(i*w/2,0);x.lineTo(i*w/2,h);x.stroke();x.beginPath();x.moveTo(0,i*h/2);x.lineTo(w,i*h/2);x.stroke();}
    if(!LITE)grunge(x,w,h,10,.2);
  });
  // wooden door (256x512): grain + recessed panels with bevel shading
  TEX.door=makeCanvas(256,512,(x,w,h)=>{
    x.fillStyle=LITE?'#8a6a42':'#54401f';x.fillRect(0,0,w,h);
    for(let i=0;i<140;i++){
      const y0=rand(0,h);
      x.strokeStyle=`rgba(${irand(60,110)},${irand(44,80)},${irand(22,44)},${rand(.25,.5)})`;
      x.lineWidth=rand(1,3);x.beginPath();
      for(let px=0;px<=w;px+=16)x.lineTo(px,y0+Math.sin(px*0.03+i)*3);
      x.stroke();
    }
    const panel=(py,ph)=>{
      x.strokeStyle='rgba(20,12,4,.8)';x.lineWidth=5;x.strokeRect(16,py,w-32,ph);
      x.strokeStyle='rgba(255,220,160,.18)';x.lineWidth=2;x.strokeRect(20,py+4,w-40,ph-8);
      x.fillStyle='rgba(0,0,0,.14)';x.fillRect(24,py+8,w-48,ph-16);
    };
    panel(26,h*0.36);panel(h*0.5,h*0.4);
    // kick plate
    x.fillStyle='rgba(200,200,200,.12)';x.fillRect(24,h-44,w-48,26);
    if(!LITE)grunge(x,w,h,10,.15);
  });
  TEX.doorB=makeCanvas(128,256,(x,w,h)=>{
    x.fillStyle='#8c8c8c';x.fillRect(0,0,w,h);
    for(let i=0;i<400;i++){const v=irand(90,150);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(rand(0,w),rand(0,h),rand(2,8),1);}
    x.strokeStyle='#404040';x.lineWidth=4;x.strokeRect(8,12,w-16,h*0.36);x.strokeRect(8,h*0.5,w-16,h*0.4);
  });
  // brushed metal
  TEX.metal=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle=LITE?'#a8adb4':'#565a60';x.fillRect(0,0,w,h);
    for(let i=0;i<h;i+=2){x.fillStyle=`rgba(255,255,255,${rand(0.015,0.06)})`;x.fillRect(0,i,w,1);}
    x.fillStyle='rgba(20,20,20,.5)';
    [[10,10],[w-14,10],[10,h-14],[w-14,h-14]].forEach(p=>{x.beginPath();x.arc(p[0]+2,p[1]+2,3,0,TAU);x.fill();});
    if(!LITE)grunge(x,w,h,8,.18);
  });
  // stairs concrete with nosing highlight
  TEX.stair=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle=LITE?'#b0aca2':'#64625c';x.fillRect(0,0,w,h);
    for(let i=0;i<2000;i++){const v=irand(70,130);x.fillStyle=`rgba(${v},${v},${v-4},.2)`;x.fillRect(rand(0,w),rand(0,h),rand(1,3),rand(1,3));}
    x.fillStyle='rgba(255,255,255,.16)';x.fillRect(0,4,w,5);
    x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,h-16,w,5);
    if(!LITE)grunge(x,w,h,20,.16);
  });
  // posters (cheerful in lite)
  TEX.posters=LITE?[
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#ffd9a8';x.fillRect(0,0,w,h);x.fillStyle='#e05555';x.font='bold 26px Arial';x.textAlign='center';x.fillText('SCIENCE',w/2,54);x.fillText('FAIR!',w/2,84);x.fillStyle='#333';x.font='12px Arial';x.fillText('EVERYONE WELCOME',w/2,130);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#a8e0ff';x.fillRect(0,0,w,h);x.fillStyle='#1a5c8a';x.font='bold 22px Arial';x.textAlign='center';x.fillText('ROBOT',w/2,60);x.fillText('CLUB',w/2,88);x.fillStyle='#333';x.font='12px Arial';x.fillText('BEEP BOOP ✨',w/2,132);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#c8f0c0';x.fillRect(0,0,w,h);x.fillStyle='#207030';x.font='bold 22px Arial';x.textAlign='center';x.fillText('SPORTS',w/2,60);x.fillText('DAY',w/2,88);x.fillStyle='#333';x.font='12px Arial';x.fillText('GO TEAM GO!',w/2,132);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#ffe8f0';x.fillRect(0,0,w,h);x.fillStyle='#a04868';x.font='bold 20px Arial';x.textAlign='center';x.fillText('FIELD',w/2,60);x.fillText('TRIP',w/2,86);x.fillStyle='#333';x.font='12px Arial';x.fillText('FRIDAY 🎒',w/2,130);}),
  ]:[
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#c9b98a';x.fillRect(0,0,w,h);x.fillStyle='#7a1c1c';x.font='bold 26px Arial';x.textAlign='center';x.fillText('SPORTS',w/2,54);x.fillText('FESTIVAL',w/2,84);x.fillStyle='#333';x.font='12px Arial';x.fillText('SEOWON HIGH',w/2,130);grunge(x,w,h,8,.15);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#9fb3a0';x.fillRect(0,0,w,h);x.fillStyle='#22301f';x.font='bold 20px Arial';x.textAlign='center';x.fillText('STUDY',w/2,60);x.fillText('HARD',w/2,88);x.fillStyle='#333';x.font='12px Arial';x.fillText('EXAM WEEK',w/2,132);grunge(x,w,h,8,.15);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#b3a08e';x.fillRect(0,0,w,h);x.fillStyle='#402218';x.font='bold 18px Arial';x.textAlign='center';x.fillText('SCIENCE',w/2,56);x.fillText('CLUB',w/2,82);x.fillStyle='#333';x.font='11px Arial';x.fillText('ROOM 3-1',w/2,128);grunge(x,w,h,8,.15);}),
    makeCanvas(128,180,(x,w,h)=>{x.fillStyle='#c7c3b4';x.fillRect(0,0,w,h);x.fillStyle='#7a1c1c';x.font='bold 22px Arial';x.textAlign='center';x.fillText('MISSING',w/2,50);x.fillStyle='#333';x.font='11px Arial';x.fillText('HAVE YOU SEEN',w/2,100);x.fillText('THIS STUDENT?',w/2,116);grunge(x,w,h,8,.15);}),
  ];
  // signs
  TEX.sign=(txt,bg='#1c1c1e',fg='#ffd34d')=>makeCanvas(512,96,(x,w,h)=>{
    x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=5;x.strokeRect(6,6,w-12,h-12);
    x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
    let fs=44;
    do{x.font='bold '+fs+'px Consolas,"Microsoft YaHei",monospace';fs-=2;}while(fs>14&&x.measureText(txt).width>w-36);
    x.fillText(txt,w/2,h/2+1);
  });
  TEX.destLabel=f=>makeCanvas(256,128,(x,w,h)=>{   // the level you reach at the top of this flight
    const dest=f+1;
    x.fillStyle='#0d2010';x.fillRect(0,0,w,h);x.strokeStyle='#59ff7a';x.lineWidth=5;x.strokeRect(6,6,w-12,h-12);
    x.fillStyle='#a8ffb8';x.font='bold 44px Consolas,monospace';x.textAlign='center';x.textBaseline='middle';
    x.fillText(dest>=CFG.FLOORS?T('fl_roof'):(dest===0?T('fl_ground'):T('fl_floor',{n:dest})),w/2,h/2);
  });
  TEX.floorLabel=f=>makeCanvas(256,128,(x,w,h)=>{
    x.fillStyle='#3a3a3c';x.fillRect(0,0,w,h);x.strokeStyle='#8a8a8a';x.lineWidth=4;x.strokeRect(5,5,w-10,h-10);
    x.fillStyle='#ffd9a0';x.font='bold 44px Consolas,monospace';x.textAlign='center';x.textBaseline='middle';
    x.fillText(f>=CFG.FLOORS?T('fl_roof'):(f===0?T('fl_ground'):T('fl_floor',{n:f})),w/2,h/2);
  });
  TEX.board=makeCanvas(128,128,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    for(let i=0;i<4;i++){x.save();x.translate(64,20+i*30);x.rotate(rand(-.08,.08));x.fillStyle=`rgb(${irand(110,140)},${irand(80,105)},${irand(50,66)})`;x.fillRect(-70,-11,140,22);x.fillStyle='rgba(40,25,10,.8)';for(let k=-50;k<60;k+=25)x.fillRect(k,-11,4,22);x.restore();}
  });
  // bookshelf spines
  TEX.books=makeCanvas(256,256,(x,w,h)=>{
    x.fillStyle='#241c12';x.fillRect(0,0,w,h);
    const cols=['#7a2020','#20507a','#3a6a30','#7a5a20','#5a2a6a','#8a6a3a','#3a3a3a','#803030','#2a5a55'];
    for(let row=0;row<4;row++){
      const ry=row*64;
      let bx=6;
      while(bx<w-8){
        const bw=irand(10,20),bh=irand(46,56);
        x.fillStyle=pick(cols);
        x.fillRect(bx,ry+64-bh-4,bw,bh);
        x.fillStyle='rgba(255,255,255,.15)';x.fillRect(bx+2,ry+64-bh,2,bh-6);
        bx+=bw+irand(1,4);
      }
      x.fillStyle='#0e0a06';x.fillRect(0,ry+60,w,5);
    }
  });
  /* ---- zombie flesh & cloth (procedural gore, shared across zombies) ---- */
  const splatter=(x,w,h,n,rmin,rmax,a0,a1)=>{for(let i=0;i<n;i++){
    x.fillStyle=`rgba(${irand(rmin,rmax)},8,10,${rand(a0,a1).toFixed(2)})`;
    const r=rand(3,16),bx=rand(0,w),by=rand(0,h);x.beginPath();x.arc(bx,by,r,0,TAU);x.fill();
    for(let k=0;k<5;k++){const a=rand(0,TAU),d=r+rand(2,14);x.beginPath();x.arc(bx+Math.cos(a)*d,by+Math.sin(a)*d,rand(1,4),0,TAU);x.fill();}}};
  TEX.zskin=makeCanvas(128,128,(x,w,h)=>{
    x.fillStyle='#7d786a';x.fillRect(0,0,w,h);   // dead grey-brown, not cartoon green
    for(let i=0;i<400;i++){const v=irand(90,140);x.fillStyle=`rgba(${v},${v-8},${v-22},.25)`;x.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,4));}
    // dark veins
    x.strokeStyle='rgba(70,60,80,.4)';x.lineWidth=1;
    for(let i=0;i<10;i++){x.beginPath();let px=rand(0,w),py=rand(0,h);x.moveTo(px,py);for(let k=0;k<5;k++){px+=rand(-14,14);py+=rand(-14,14);x.lineTo(px,py);}x.stroke();}
    splatter(x,w,h,5,80,120,0.25,0.6);
    // bruises
    for(let i=0;i<6;i++){x.fillStyle=`rgba(${irand(40,70)},${irand(50,80)},${irand(35,55)},${rand(.15,.3)})`;
      x.beginPath();x.arc(rand(0,w),rand(0,h),rand(6,18),0,TAU);x.fill();}
  });
  TEX.zclothA=makeCanvas(128,128,(x,w,h)=>{ // teacher clothes: dark suit + loose red tie
    x.fillStyle='#2c2f36';x.fillRect(0,0,w,h);
    for(let i=0;i<200;i++){x.fillStyle=`rgba(${irand(20,45)},${irand(22,48)},${irand(26,55)},.4)`;x.fillRect(rand(0,w),rand(0,h),rand(1,5),rand(1,5));}
    x.fillStyle='#fff';x.fillRect(w/2-9,0,18,h*0.5); // shirt strip
    x.fillStyle='#7a1418';x.fillRect(w/2-4,4,8,h*0.44); // the tie, pulled loose
    x.fillStyle='#7a1418';x.fillRect(w/2-7,0,14,8); // knot
    x.strokeStyle='rgba(5,5,6,.9)';x.lineWidth=2;
    for(let i=0;i<6;i++){x.beginPath();const px=rand(0,w);x.moveTo(px,rand(0,h*0.4));x.lineTo(px+rand(-10,10),rand(h*0.5,h));x.stroke();}
    splatter(x,w,h,7,90,130,0.3,0.7);
  });
  TEX.zclothB=makeCanvas(128,128,(x,w,h)=>{ // brute rags with exposed-rib shading
    x.fillStyle='#23281e';x.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){x.fillStyle=`rgba(${irand(15,35)},${irand(20,40)},${irand(12,28)},.5)`;x.fillRect(rand(0,w),rand(0,h),rand(2,6),rand(1,4));}
    x.fillStyle='rgba(190,180,160,.5)'; // ribs showing through the tear
    for(let i=0;i<4;i++)x.fillRect(w*0.3+i*10,h*0.3,5,h*0.34);
    x.fillStyle='rgba(0,0,0,.8)';x.fillRect(w*0.3-3,h*0.26,w*0.42,4);
    splatter(x,w,h,9,80,110,0.35,0.75);
  });
  TEX.zuniform=makeCanvas(128,128,(x,w,h)=>{ // school uniform: white shirt + GREEN VEST (freshly turned student)
    x.fillStyle='#e2ddd0';x.fillRect(0,0,w,h); // white shirt
    for(let i=0;i<80;i++){x.fillStyle=`rgba(${irand(190,222)},${irand(185,215)},${irand(170,200)},.3)`;x.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,4));}
    // green vest panels with a white V down the chest
    x.fillStyle='#3f7a44';
    x.fillRect(4,6,30,h-10);x.fillRect(w-34,6,30,h-10);
    x.beginPath();x.moveTo(4,4);x.lineTo(w/2-14,4);x.lineTo(w/2,h*0.34);x.lineTo(w/2+14,4);x.lineTo(w-4,4);x.lineTo(w-4,16);x.lineTo(w/2+20,h*0.3);x.lineTo(w/2,h*0.5);x.lineTo(w/2-20,h*0.3);x.lineTo(4,16);x.closePath();x.fill();
    x.fillStyle='#d8d3c6';x.fillRect(w/2-5,6,10,h-10); // shirt placket over the vest
    x.strokeStyle='#1c2a4a';x.lineWidth=2;x.beginPath();x.moveTo(w/2-14,4);x.lineTo(w/2,h*0.34);x.lineTo(w/2+14,4);x.stroke(); // collar
    splatter(x,w,h,7,110,150,0.45,0.85); // fresh blood across the uniform
  });
  TEX.zface=makeCanvas(128,128,(x,w,h)=>{ // a dead face: sunken sockets, dried blood, grey skin · no cartoon eyes
    x.fillStyle='#7a736a';x.fillRect(0,0,w,h);
    for(let i=0;i<300;i++){const v=irand(95,140);x.fillStyle=`rgba(${v},${v-6},${v-16},.16)`;x.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,3));}
    // cheekbones / temples: soft dark shading
    const shade=(cx,cy,r,al)=>{const gr=x.createRadialGradient(cx,cy,1,cx,cy,r);gr.addColorStop(0,`rgba(28,20,18,${al})`);gr.addColorStop(1,'rgba(28,20,18,0)');x.fillStyle=gr;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();};
    shade(20,60,26,.35);shade(108,60,26,.35);shade(64,96,22,.28);
    for(const ex of [42,86]){                       // sunken sockets, hollow · the glow comes from the eye meshes
      shade(ex,52,17,.85);shade(ex,50,9,.9);
      x.strokeStyle='rgba(50,30,28,.5)';x.lineWidth=1.5;x.beginPath();x.moveTo(ex-13,62);x.quadraticCurveTo(ex,68,ex+13,62);x.stroke();
    }
    x.strokeStyle='rgba(60,40,38,.45)';x.lineWidth=2;x.beginPath();x.moveTo(64,58);x.lineTo(60,84);x.stroke();  // nose shadow
    x.fillStyle='rgba(30,10,12,.75)';x.beginPath();x.ellipse(64,100,15,5,0,0,TAU);x.fill();                     // thin dead lips
    // veins under the skin
    x.strokeStyle='rgba(58,48,70,.35)';x.lineWidth=1;
    for(let i=0;i<10;i++){x.beginPath();let px=rand(10,118),py=rand(20,110);x.moveTo(px,py);for(let k=0;k<4;k++){px+=rand(-10,10);py+=rand(-9,9);x.lineTo(px,py);}x.stroke();}
    // dried blood from the mouth and one eye, plus grime
    for(let i=0;i<5;i++){const bx=52+i*5+rand(-3,3);x.fillStyle=`rgba(${irand(60,95)},6,8,${rand(.4,.75).toFixed(2)})`;x.fillRect(bx,102,rand(1.5,3),rand(8,24));}
    x.fillStyle='rgba(75,6,8,.6)';x.beginPath();x.moveTo(86,58);x.quadraticCurveTo(92,80,88,104);x.quadraticCurveTo(82,80,80,60);x.closePath();x.fill();
    for(let i=0;i<30;i++){x.fillStyle='rgba(38,30,24,.3)';x.fillRect(rand(0,w),rand(0,h),rand(1,3),rand(1,3));}
  });
  // the school's GREEN uniform shirt (every infected student wears it) · front is the texture centre
  const greenShirt=(x,w,h,blood,base)=>{
    x.fillStyle=base;x.fillRect(0,0,w,h);
    for(let i=0;i<260;i++){const g2=irand(80,120);x.fillStyle=`rgba(${g2-50},${g2},${g2-40},.16)`;x.fillRect(rand(0,w),rand(0,h),rand(1,5),rand(1,3));}
    x.strokeStyle='rgba(15,35,22,.35)';x.lineWidth=2;                          // fabric folds
    for(let i=0;i<8;i++){x.beginPath();const px=rand(0,w);x.moveTo(px,rand(0,h*.3));x.quadraticCurveTo(px+rand(-12,12),h*.5,px+rand(-8,8),h);x.stroke();}
    x.fillStyle='rgba(20,45,30,.9)';x.beginPath();x.moveTo(w/2-24,0);x.lineTo(w/2,18);x.lineTo(w/2+24,0);x.closePath();x.fill(); // open collar
    x.fillStyle='rgba(255,255,255,.08)';x.fillRect(w/2-3,14,6,h-14);           // placket
    x.fillStyle='#d8d2c0';for(let i=0;i<4;i++){x.beginPath();x.arc(w/2,26+i*22,1.8,0,TAU);x.fill();}
    x.strokeStyle='rgba(15,35,22,.7)';x.lineWidth=1.5;x.strokeRect(w/2+10,32,16,14); // chest pocket
    x.fillStyle='#e8e4d8';x.fillRect(w/2-28,32,14,5);                           // name tag
    if(!blood)return;
    x.fillStyle='rgba(70,5,7,.8)';                                              // collar soaked from the bite
    x.beginPath();x.ellipse(w/2+rand(-14,14),6,16+blood*4,8+blood*2,0,0,TAU);x.fill();
    for(let i=0;i<3+blood*2;i++){                                               // a few runs of blood down the front
      const bx=w/2+rand(-30,30),y0=rand(4,20),len=rand(12,40+blood*6);
      x.fillStyle=`rgba(${irand(60,90)},5,7,${rand(.45,.75).toFixed(2)})`;
      x.fillRect(bx,y0,rand(1.2,2.4),len);x.beginPath();x.arc(bx+1.5,y0+len,rand(1.5,3),0,TAU);x.fill();
    }
    splatter(x,w,h,3+blood*2,70,105,0.35,0.7);
    for(let i=0;i<3;i++){x.fillStyle='rgba(38,4,6,.55)';x.beginPath();x.ellipse(rand(0,w),rand(h*.4,h),rand(6,14),rand(4,9),rand(0,3),0,TAU);x.fill();} // old stains
    x.fillStyle='rgba(8,10,8,.9)';                                              // rips
    for(let i=0;i<1+blood;i++){const tx=rand(0,w),ty=rand(h*.3,h);x.beginPath();x.moveTo(tx,ty);x.lineTo(tx+rand(6,14),ty+rand(-3,3));x.lineTo(tx+rand(2,8),ty+rand(5,12));x.closePath();x.fill();}
  };
  for(let v=0;v<3;v++)TEX['zgreen'+v]=makeCanvas(128,128,(x,w,h)=>greenShirt(x,w,h,v+1,['#3d6a4c','#37634a','#436f50'][v]));
  TEX.ztrousers=makeCanvas(64,64,(x,w,h)=>{ // dark uniform trousers, blood run down one leg
    x.fillStyle='#2a302d';x.fillRect(0,0,w,h);
    for(let i=0;i<90;i++){x.fillStyle='rgba(15,18,16,.35)';x.fillRect(rand(0,w),rand(0,h),rand(1,3),rand(2,6));}
    for(let i=0;i<5;i++){const bx=rand(0,w);x.fillStyle=`rgba(${irand(70,100)},6,8,.75)`;x.fillRect(bx,0,rand(2,5),rand(20,64));}
    splatter(x,w,h,4,70,100,0.4,0.7);
  });
  // Ji-eun: green knit cardigan over a white blouse · a smear of someone else's blood on the sleeve side
  const cardigan=(x,w,h,heavy)=>{
    x.fillStyle='#2f5c48';x.fillRect(0,0,w,h);
    for(let yy=0;yy<h;yy+=3)for(let xx=0;xx<w;xx+=3){x.fillStyle=`rgba(${irand(30,60)},${irand(80,110)},${irand(60,85)},.25)`;x.fillRect(xx,yy,2,2);} // knit
    x.fillStyle='#e6e2d8';x.beginPath();x.moveTo(w/2-16,0);x.lineTo(w/2,h*0.42);x.lineTo(w/2+16,0);x.closePath();x.fill();  // blouse V
    x.fillStyle='#f2efe8';x.fillRect(w/2-22,0,14,8);x.fillRect(w/2+8,0,14,8);   // collar points
    x.fillStyle='#1c3a2c';x.fillRect(w/2-2,h*0.42,4,h);                          // button line
    x.fillStyle='#d8d2c0';for(let i=0;i<4;i++){x.beginPath();x.arc(w/2,h*0.48+i*16,2.2,0,TAU);x.fill();}
    x.fillStyle='rgba(95,8,10,.8)';x.beginPath();x.ellipse(w*0.12,h*0.55,10,22,0.2,0,TAU);x.fill(); // smear on the side
    splatter(x,w,h,heavy?10:3,80,120,heavy?0.5:0.35,heavy?0.9:0.6);
    if(heavy)for(let i=0;i<10;i++){const bx=w/2+rand(-30,30),len=rand(20,70);x.fillStyle='rgba(90,6,8,.8)';x.fillRect(bx,rand(0,20),rand(2,4),len);}
  };
  TEX.zcardigan=makeCanvas(128,128,(x,w,h)=>cardigan(x,w,h,true));
  TEX.cardigan=makeCanvas(128,128,(x,w,h)=>cardigan(x,w,h,false));
  TEX.plaid=makeCanvas(64,64,(x,w,h)=>{
    x.fillStyle='#6d7176';x.fillRect(0,0,w,h);
    x.fillStyle='rgba(40,44,50,.55)';for(let i=0;i<w;i+=16){x.fillRect(i,0,6,h);x.fillRect(0,i,w,6);}
    x.fillStyle='rgba(230,230,230,.35)';for(let i=8;i<w;i+=16){x.fillRect(i,0,1,h);x.fillRect(0,i,w,1);}
    x.fillStyle='rgba(90,8,10,.45)';x.beginPath();x.ellipse(w*0.3,h*0.7,6,9,0,0,TAU);x.fill();
  });
  TEX.sock=makeCanvas(32,64,(x,w,h)=>{ // white knee sock, two dark stripes at the top (uv.y=1 is the top)
    x.fillStyle='#e9e7e2';x.fillRect(0,0,w,h);
    x.fillStyle='#1d2a24';x.fillRect(0,4,w,3);x.fillRect(0,10,w,3);
    x.fillStyle='rgba(120,110,100,.25)';x.fillRect(0,h-10,w,10);
  });
  TEX.zgown=makeCanvas(128,128,(x,w,h)=>{ // hospital gown · patient that never checked out
    x.fillStyle='#b8bcb0';x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(120,124,116,.7)';x.lineWidth=1;
    for(let i=0;i<6;i++){x.beginPath();x.moveTo(0,i*h/6);x.lineTo(w,i*h/6);x.stroke();}
    splatter(x,w,h,5,90,125,0.25,0.6);
  });
}

/* ================= AUDIO ================= */
const HEART_ONLY=new URLSearchParams(location.search).has('heartonly'); // debug: mute everything except the heartbeat
/* AUD.B = synthesized effects · AUD.V = zombie voice recordings (js/vox.js)
   AUD.R = decoded samples. The V3 cues each have one owner, even during cold startup. */
const AUD={ctx:null,master:null,loops:{},B:{},V:{},R:{},ready:false,heartT:0,breathT:0.9,threat:0,
  radioAt:0,stingAt:0,park:new Set()};
const V4_AUDIO=['breath_quiet','breath_sprint','gunshot_upstairs_a','gunshot_upstairs_b',
  'victim_echo_a','victim_echo_b','door_pound_a','door_pound_b','wood_crack',
  'siren_far'];
const V3_AUDIO={radio:'radio_v3.flac',dread:'dread_v3.flac',sting:'sting_v3.flac',turn:'turn_v3.flac'};
const SFX_FILES=['alarm','breath','buzz','clang','click','clunk','creak','flare','heart',
  'paper','pickup','pstepRun','pstepSneak','pstepWalk','rumble','scream','shot','swing','win','zstep'];
function loadSample(url,cb){
  if(typeof fetch!=='function')return;
  try{
    fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))
      .then(ab=>AUD.ctx.decodeAudioData(ab)).then(cb).catch(()=>{});
  }catch(e){}
}
async function mingAudio(){
  if(!IS_BROWSER||!AUD.ready)return;
  await V2.loadMingSounds(AUD.ctx,AUD.R);
  if(openVillage()){
    if(ming&&!HEART_ONLY)for(const key of ['suona_wedding_drone','river_current_loop']){
      if(AUD.R[key]&&!AUD.loops[key])startLoop(key,AUD.R[key]);
    }
    return;
  }
  if(!ming||HEART_ONLY||!AUD.R.erhu_dread_loop)return;
  if(!AUD.loops.erhu)startLoop('erhu',AUD.R.erhu_dread_loop);
  setLoop('erhu',.27);
}
function ensureAudio(){
  if(AUD.ready){V2.loadFootsteps?.(AUD.ctx);return;}
  const ctx=AUD.ctx||new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended'&&ctx.resume)ctx.resume();
  AUD.ctx=ctx;
  AUD.master=ctx.createGain();AUD.master.gain.value=SET.vol;
  // Sum dry and reflected sound before volume and compression. Voice chat stays independent.
  AUD.body=ctx.createGain();AUD.body.connect(AUD.master);
  AUD.fx=ctx.createGain();AUD.fx.connect(AUD.master);
  AUD.comp=ctx.createDynamicsCompressor();
  AUD.comp.threshold.value=-16;AUD.comp.knee.value=20;AUD.comp.ratio.value=4;
  AUD.comp.attack.value=0.004;AUD.comp.release.value=0.22;
  const trim=ctx.createGain();trim.gain.value=0.63;
  AUD.master.connect(AUD.comp);AUD.comp.connect(trim);trim.connect(ctx.destination);
  AUD.radioBus=ctx.createBiquadFilter?.()||ctx.createGain();
  if(AUD.radioBus.frequency){
    AUD.radioBus.type='bandpass';AUD.radioBus.frequency.value=1200;AUD.radioBus.Q.value=0.48;
  }
  AUD.radioBus.connect(AUD.master);
  // "monster throat" bus for zombie voices: grit + muffled top, so no clip ever reads as a person
  if(ctx.createWaveShaper&&ctx.createBiquadFilter){
    const sh=ctx.createWaveShaper(),n=1024,curve=new Float32Array(n);
    for(let i=0;i<n;i++){const x=i/(n-1)*2-1;curve[i]=Math.tanh(x*3.2)/Math.tanh(3.2);}
    sh.curve=curve;
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2300;lp.Q.value=0.6;
    const low=ctx.createBiquadFilter();low.type='lowshelf';low.frequency.value=180;low.gain.value=5;
    const out=ctx.createGain();out.gain.value=0.8;
    sh.connect(lp);lp.connect(low);low.connect(out);out.connect(AUD.master); // No room tail after the distance cutoff.
    AUD.zbus=sh;
  }
  const SR=ctx.sampleRate;
  const mk=(dur,fn)=>{const b=ctx.createBuffer(1,Math.max(1,Math.floor(dur*SR)),SR),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=fn(i/SR,i/d.length);return b;};
  const noiseBuf=mk(2,()=>Math.random()*2-1);
  const ND=noiseBuf.getChannelData(0);
  const R=Math.random;
  const air=seededRandom(104);
  AUD.B={
    scream:mk(1.1,(t,p)=>{const f=lerp(900,1400,p)+(R()*80);return (Math.sin(t*f*Math.PI*2)*0.5+Math.sin(t*f*1.5*Math.PI*2)*0.3)*(1-p)*0.8+ (R()*2-1)*0.25*(1-p);}),
    /* player footsteps: heel-then-toe double transient, weight matches the gait */
    pstepRun:mk(0.2,(t,p)=>{const heel=p<0.3?Math.sin(t*88*Math.PI*2)*Math.pow(1-p/0.3,2)*0.8:0;
      const toe=(p>0.42&&p<0.85)?Math.sin(t*70*Math.PI*2)*Math.pow(1-(p-0.42)/0.43,2)*0.55:0;
      const sc=ND[Math.floor(t*SR*1.3)%ND.length]*0.28*Math.pow(1-p,2);return heel+toe+sc;}),
    pstepWalk:mk(0.18,(t,p)=>{const heel=p<0.3?Math.sin(t*80*Math.PI*2)*Math.pow(1-p/0.3,2)*0.5:0;
      const toe=(p>0.42&&p<0.85)?Math.sin(t*66*Math.PI*2)*Math.pow(1-(p-0.42)/0.43,2)*0.34:0;
      const sc=ND[Math.floor(t*SR*1.1)%ND.length]*0.18*Math.pow(1-p,2);return heel+toe+sc;}),
    pstepSneak:mk(0.13,(t,p)=>{const sc=ND[Math.floor(t*SR*0.9)%ND.length]*0.14*Math.pow(1-p,2.5);
      return sc*Math.sin(p*Math.PI)+Math.sin(t*70*Math.PI*2)*Math.pow(1-p,3)*0.1;}),
    /* infected footsteps: deep dragging thud with a wet shuffle tail */
    zstep:mk(0.24,(t,p)=>{const th=Math.sin(t*52*Math.PI*2)*Math.pow(1-p,2.4)*0.85;
      const dr=ND[Math.floor(t*SR*0.6)%ND.length]*0.3*Math.pow(1-p,1.3)*Math.sin(p*Math.PI);
      return th+dr;}),
    pstep:mk(0.09,(t,p)=>(R()*2-1)*Math.pow(1-p,3)*0.5),
    heart:mk(0.66,(t,p)=>{ // lub-dub, deep and close · the reference "you hear your own heart" feel
      const a=p<0.16?Math.sin(t*46*Math.PI*2)*Math.pow(1-p/0.16,1.4):0;
      const b=(p>0.27&&p<0.44)?Math.sin(t*40*Math.PI*2)*0.66*Math.pow(1-(p-0.27)/0.17,1.4):0;
      return (a+b)*Math.pow(1-p,0.55);
    }),
    sting:mk(1.4,(t,p)=>(Math.sin(TAU*220*t)+Math.sin(TAU*227*t)+Math.sin(TAU*671*t))*0.2*Math.min(1,t*60)*(1-p)**3),
    creak:mk(1.7,(t,p)=>{ // slow stick-slip door hinge: pitch sag + irregular catch
      const sag=1-p*0.45;
      const f=(150+Math.sin(t*9.3)*26+Math.sin(t*3.7)*18)*sag;
      const slip=Math.pow(Math.abs(Math.sin(t*5.1+Math.sin(t*1.7)*1.2)),0.6);
      return Math.sin(t*f*Math.PI*2)*0.3*slip*Math.sin(p*Math.PI)+(R()*2-1)*0.045*slip*Math.sin(p*Math.PI);
    }),
    clang:mk(1.6,(t,p)=>{const e=Math.pow(1-p,3);let s=0;[523,677,911,1244].forEach((f,i)=>s+=Math.sin(t*f*Math.PI*2)*Math.pow(1-p,1+i*0.7));return s*0.12*e+(R()*2-1)*0.2*e;}),
    whisper:mk(1.5,(t,p)=>{const bp=Math.abs(Math.sin(t*3.1))*600+900;const n=ND[Math.floor(t*SR)%noiseBuf.length];return n*Math.sin(p*Math.PI)*0.16;}),
    pickup:mk(0.22,(t,p)=>{const f=p<0.5?880:1320;return Math.sin(t*f*Math.PI*2)*Math.pow(1-p,2)*0.3;}),
    click:mk(0.04,(t,p)=>(R()*2-1)*(1-p)*0.4),
    paper:mk(0.35,(t,p)=>(R()*2-1)*Math.sin(p*Math.PI)*0.25),
    clunk:mk(0.3,(t,p)=>Math.sin(t*75*Math.PI*2)*Math.pow(1-p,2)*0.8+(R()*2-1)*Math.pow(1-p,3)*0.5),
    rumble:mk(1.6,(t,p)=>{let s=0;for(let i=0;i<4;i++)s+=Math.sin(t*(38+i*7)*Math.PI*2+R());return (s*0.2+(R()*2-1)*0.5)*Math.pow(1-p,0.8)*0.7;}),
    alarm:mk(2.0,(t,p)=>{ // low mournful siren whoop (was a 620/840 Hz beeper · read as "bee" beeps)
      const f=lerp(196,262,0.5+0.5*Math.sin(t*0.9*Math.PI*2));
      const w=Math.min(1,p*5)*Math.sin(Math.min(1,(1-p)*5)*Math.PI);
      return (Math.sin(t*f*Math.PI*2)*0.4+Math.sin(t*f*1.5*Math.PI*2)*0.18)*w*0.7;}),
    thunder:mk(2.8,(t,p)=>{const n=ND[Math.floor((t*0.6)*SR)%noiseBuf.length];return n*Math.pow(1-p,1.6)*0.8;}),
    flare:mk(1.2,(t,p)=>(R()*2-1)*Math.pow(1-p,1.5)*0.35),
    swing:mk(0.18,(t,p)=>(R()*2-1)*Math.sin(p*Math.PI)*0.3),
    /* short warning alert: two sharp tones, ~0.35 s · for "RUN" / ⚠ moments, never a long siren */
    alert:mk(0.36,(t,p)=>{
      const tone=(f0,t0,t1)=>t>=t0&&t<t1?Math.sign(Math.sin((t-t0)*f0*Math.PI*2))*0.35*Math.min(1,(t-t0)*200)*Math.min(1,(t1-t)*60):0;
      return tone(1046,0,0.13)+tone(784,0.18,0.33);}),
    /* zombie impacts · body hits, never a voice: crowbar = heavy blunt crunch, bullet = wet slap */
    hitMelee:mk(0.26,(t,p)=>{
      const body=Math.sin(t*lerp(95,48,p)*Math.PI*2)*Math.pow(1-p,2.2)*0.95;           // meat thump
      const crack=t<0.018?ND[Math.floor(t*SR*3)%ND.length]*(1-t/0.018)*0.9:0;           // bone crack
      const crunch=(t>0.012&&t<0.09)?ND[Math.floor(t*SR*1.7)%ND.length]*Math.pow(1-(t-0.012)/0.078,2)*0.35:0;
      return body+crack+crunch;}),
    hitBullet:mk(0.16,(t,p)=>{
      const slap=t<0.01?ND[Math.floor(t*SR*4)%ND.length]*(1-t/0.01):0;                  // entry snap
      const thud=Math.sin(t*lerp(140,70,p)*Math.PI*2)*Math.pow(1-p,3)*0.7;
      const wet=ND[Math.floor(t*SR*0.8)%ND.length]*Math.pow(1-p,4)*0.25;
      return slap*0.8+thud+wet;}),
    radio:mk(0.4,(t,p)=>{
      const contact=Math.sin(TAU*860*t)*0.28*Math.exp(-65*t);
      return (contact+(air()*2-1)*0.29)*Math.min(1,t/0.008)*(1-p)**2;
    }),
    win:mk(2.5,(t,p)=>{const ch=p<0.5?[262,330,392]:[330,392,523];let s=0;ch.forEach(f=>s+=Math.sin(t*f*Math.PI*2)*0.12);return s*Math.sin(Math.min(1,p*3)*Math.PI);}),
    /* --- friendly (lite mode) extras --- */
    servo:mk(0.34,(t,p)=>{const f=lerp(620,240,p);return (Math.sin(t*f*Math.PI*2)*0.5+ND[Math.floor(t*SR)%ND.length]*0.08)*Math.sin(p*Math.PI)*0.6;}),
    whir:mk(0.7,(t,p)=>{const f=lerp(90,150,p);const am=0.5+0.5*Math.sin(t*44*TAU);return Math.sin(t*f*Math.PI*2)*am*Math.sin(p*Math.PI)*0.4;}),
    beep:mk(0.16,(t,p)=>Math.sin(t*880*Math.PI*2)*(p<0.5?1:0.6)*(1-p)*0.4),
    boing:mk(0.6,(t,p)=>{const f=lerp(420,110,Math.pow(p,0.6))*(1+Math.sin(p*18)*0.18);return Math.sin(t*f*Math.PI*2)*Math.pow(1-p,1.3)*0.7;}),
    pop:mk(0.12,(t,p)=>Math.sin(t*lerp(300,90,p)*Math.PI*2)*Math.pow(1-p,2)*0.8),
    rstep:mk(0.11,(t,p)=>(ND[Math.floor(t*SR*2)%ND.length])*Math.pow(1-p,2.5)*0.35*Math.sin(p*Math.PI)),
    happyAlarm:mk(1.8,(t,p)=>{const notes=[523,659,784];const n=notes[Math.floor(t*3)%3];const on=(t*3%1)<0.55;return Math.sin(t*n*Math.PI*2)*on*0.28*Math.min(1,p*8)*(1-Math.pow(p,6)*0.7);}),
    ding:mk(0.9,(t,p)=>(Math.sin(t*1318*Math.PI*2)*0.4+Math.sin(t*2637*Math.PI*2)*0.15)*Math.pow(1-p,2.2)*0.5),
    shot:mk(0.3,(t,p)=>{const n=ND[Math.floor(t*SR*4)%ND.length];return (n*0.85+Math.sin(t*120*Math.PI*2)*0.5)*Math.pow(1-p,3)*0.9;}),
  };
  AUD.noise=noiseBuf;
  // A hit during cold startup waits for the first real decode, with no synthetic substitute.
  function flushHurt(){
    const hit=AUD.pendingHurt;
    AUD.pendingHurt=null;
    if(hit&&ctx.currentTime-hit.time<.5&&!G.paused&&MD.id!=='lite')play('hurt',hit.opts);
  }
  /* === real voice recordings (CC0, OpenGameArt) === */
  const VOX_B64=window.VOX_B64||{};
  for(const k in VOX_B64){const bin=atob(VOX_B64[k].split(',')[1]),u=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    ctx.decodeAudioData(u.buffer).then(ab=>{AUD.V[k]=ab;if(k==='hurt')flushHurt();(window.__voxOk=window.__voxOk||[]).push(k);})
      .catch(e=>{console.warn('vox decode failed:',k,e);(window.__voxFail=window.__voxFail||[]).push(String(e&&e.message||e));});}
  /* === end voice recordings === */
  // The menu can unlock audio before startWorld selects the mode.
  if(!HEART_ONLY){
    const ir=ctx.createBuffer(2,Math.floor(SR*1.1),SR);
    for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(R()*2-1)*Math.pow(1-i/d.length,2.6)*0.5;}
    const conv=ctx.createConvolver();conv.buffer=ir;
    const send=ctx.createGain();send.gain.value=0.12;
    AUD.radioBus.connect(send);send.connect(conv);
    AUD.wet=ctx.createGain();AUD.wet.gain.value=0;
    AUD.fx.connect(conv);conv.connect(AUD.wet);AUD.wet.connect(AUD.master);
  }
  const chop=mk(1.0,(t,p)=>{const rot=(Math.sin(t*13*TAU)*0.5+0.5);const n=ND[Math.floor(t*SR)%noiseBuf.length];
    return (n*rot*0.5+Math.sin(t*41*Math.PI*2)*0.15)*0.8;});
  AUD.B.chopper=chop;
  let gust=0;
  AUD.B.wind=mk(2.3,(t,p)=>{
    gust=.95*gust+.05*(2*R()-1);
    return gust*Math.sin(Math.PI*p)*(1+.4*Math.sin(7*t));
  });
  AUD.B.glass=mk(.85,(t,p)=>Math.pow(1-p,4)*(R()-.5+Math.sin(t*17000)*.25+Math.sin(t*25900)*.15));
  if(!HEART_ONLY)startLoop('chopper',chop);
  for(const [key,file] of Object.entries(V3_AUDIO)){
    loadSample('assets/v2/sfx/'+file,b=>{AUD.R[key]=b;});
  }
  for(const name of V4_AUDIO){
    const key=name+'_v4';
    loadSample('assets/v2/sfx/'+key+'.flac',b=>{AUD.R[key]=b;});
  }
  // recorded SFX + the real helicopter / thunder (assets/): swapped in as soon as they decode
  // The FLAC contains the decoded samples from hurt.mp3 for startup or an unavailable MP3 decoder.
  loadSample('assets/sfx/hurt.flac',b=>{AUD.hurtFallback=b;flushHurt();});
  for(const n of SFX_FILES)loadSample('assets/sfx/'+n+'.flac',b=>{AUD.R[n]=b;});
  loadSample('assets/chopper.flac',b=>{AUD.R.chopper=b;if(!HEART_ONLY)startLoop('chopper',b);});
  loadSample('assets/thunder.flac',b=>{AUD.R.thunder=b;});
  V2.loadFootsteps?.(AUD.ctx);
  AUD.ready=true;
}
function setLoop(name,v){if(!AUD.ready)return;const g=AUD.loops[name];if(g)g.gain.setTargetAtTime(v,AUD.ctx.currentTime,0.4);}
function startLoop(name,buf){
  const old=AUD.loops[name];
  const s=AUD.ctx.createBufferSource();s.buffer=buf;s.loop=true;
  const g=AUD.ctx.createGain();g.gain.value=old?.gain.value??0;
  s.connect(g);g.connect(name==='dread'?AUD.master:name.startsWith('breath_')?AUD.body:AUD.fx);s.start();
  old?._src.stop?.();
  g._src=s;AUD.loops[name]=g;
  return g;
}
// Local sound state belongs to the listener, never to a network snapshot.
const spatial={
  pending:new Map(),active:new Set(),last:new Map(),next:0,events:new Set(),
  shots:new Set(),floor:-1,settle:0,quiet:0,echo:null,poundSide:0
};
const voiceKeys={
  growl1:'z_idle',growl2:'z_idle',growl3:'z_idle',snarl:'z_chase',zroar:'z_chase',
  z_idle_v4:'z_idle',z_alert_v4:'z_alert',z_chase_v4:'z_chase',z_death_v4:'z_death',
  scream:'z_alert',screech:'z_alert',zdeath:'z_death',eat:'eat',zmouth:'zmouth',zbreath:'zbreath'
};
const ZVOX=new Set(Object.keys(voiceKeys));
const VOICE_GAP=.35,ACTOR_GAP=1.8,MAX_VOICES=4;
const voiceRight=new THREE.Vector3();
function spatialLevel(pos,cutoff,height=0,occlude=true,wallGain=.42){
  const ear=camera.position,y=pos.y+height;
  _sv.set(pos.x-ear.x,y-ear.y,pos.z-ear.z);
  const distance=_sv.length();
  if(distance>=cutoff)return null;
  const f=clamp(Math.floor(ear.y/CFG.FH),0,CFG.FLOORS);
  const floors=Math.abs(Math.floor(y/CFG.FH)-f);
  const loss=!occlude?1:floors?Math.pow(.32,floors):losClear(ear.x,ear.z,pos.x,pos.z,f,ear.y,y)?1:wallGain;
  const pan=_sv.normalize().dot(voiceRight.set(1,0,0).applyQuaternion(camera.quaternion))*.88;
  const gain=loss*(1-smooth01((distance-1.5)/(cutoff-1.5)));
  return {distance,pan,gain};
}
function queueVoice(name,opts){
  const actor=opts.actor;
  const pos=actor?.g.position||opts.pos;
  if(!pos||G.paused||film||G.flags.victory||player.dead&&!player.spec||G.uiLock==='pause')return;
  const id=actor?.id??opts.id??'ambient';
  const height=actor?(actor.type==='crawler'?.4:1.4*(actor.cfg?.scale||1)):0;
  const cutoff=name==='zbreath'?10:name==='eat'||name==='zmouth'?6:24;
  const key=opts.voice||voiceKeys[name];
  const priority=key==='z_death'?4:key==='z_alert'?3:key==='z_chase'?2:key==='z_idle'?1:0;
  // Keep one short-lived request per actor. A breath must never displace an alert.
  const now=AUD.ctx.currentTime,prev=spatial.pending.get(id);
  if(prev&&prev.expires>now&&prev.priority>priority)return;
  const expires=now+(priority?ACTOR_GAP+VOICE_GAP:.5);
  spatial.pending.set(id,{id,name,key,actor,pos,height,cutoff,priority,expires,
    vol:clamp(opts.vol??1,0,1),rate:opts.rate||1});
}
let _voiceGainT=0,_dreadT=0;
const _dreadPos=new THREE.Vector3(),_playFwd=new THREE.Vector3(),_playRight=new THREE.Vector3();
function updateVoices(){
  if(!AUD.ready)return;
  const ctx=AUD.ctx,now=ctx.currentTime;
  const panDue=now>=_voiceGainT;
  if(panDue)_voiceGainT=now+0.05;
  for(const v of spatial.active){
    if(now>=v.end){
      v.g.gain.cancelScheduledValues?.(now);
      v.g.gain.value=0;v.src.stop?.();spatial.active.delete(v);
      continue;
    }
    if(!panDue)continue;
    const level=spatialLevel(v.pos,v.cutoff,v.height,true,.58);
    if(!level){
      v.g.gain.cancelScheduledValues?.(now);
      v.g.gain.value=0;v.src.stop?.();spatial.active.delete(v);
    }else{
      v.g.gain.setTargetAtTime(v.vol*level.gain,now,.03);
      v.pan?.pan.setTargetAtTime?.(level.pan,now,.03);
    }
  }
  if(!spatial.pending.size||now<spatial.next||spatial.active.size>=MAX_VOICES)return;
  const lite=MD.id==='lite';
  let best=null;
  for(const v of spatial.pending.values()){
    if(now>=v.expires||(v.actor?.dead&&v.key!=='z_death')){
      spatial.pending.delete(v.id);continue;
    }
    if(now-(spatial.last.get(v.id)??-Infinity)<ACTOR_GAP)continue;
    const level=spatialLevel(v.pos,v.cutoff,v.height,true,.58);
    if(!level){spatial.pending.delete(v.id);continue;}
    const buffer=pickBuffer(lite?LMAP[v.name]||'servo':v.name);
    if(!buffer)continue; // Embedded recordings are decoded asynchronously.
    const score=level.gain*(1+.5*v.priority)/(1+.05*level.distance);
    if(!best||score>best.score)best=Object.assign(v,{score,level,buffer});
  }
  if(!best)return;
  const v=best;
  spatial.pending.delete(v.id);
  const src=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner?.();
  src.buffer=v.buffer;
  src.playbackRate.value=clamp(v.rate*rand(.96,1.04),.72,1.2)*(lite?1:.84);
  v.vol*=lite ? .42 : v.priority>=2 ? .88 : .68;
  g.gain.value=v.vol*v.level.gain;
  src.connect(g);
  if(pan){g.connect(pan);pan.pan.value=v.level.pan;}
  (pan||g).connect(lite?AUD.master:AUD.zbus||AUD.master);
  Object.assign(v,{src,g,pan,end:now+src.buffer.duration/src.playbackRate.value});
  src.onended=()=>spatial.active.delete(v);
  spatial.active.add(v);
  spatial.last.set(v.id,now);spatial.next=now+VOICE_GAP;
  src.start(now);
}

// These cues are audible only. Gameplay hearing belongs to the event owner.
function worldCue(key,pos,volume,range,occlude=true){
  if(!AUD.ready||!MD.jumpscares||HEART_ONLY||!AUD.R[key]||G.paused||film||G.uiLock==='pause')return;
  const level=spatialLevel(pos,range,0,occlude);
  if(!level)return;
  return play(key,{vol:volume*level.gain,pan:level.pan,group:spatial.events});
}
const spatialAudio={
  feeding:actor=>play('eat',{actor}),
  pound:pos=>worldCue(spatial.poundSide++%2?'door_pound_b_v4':'door_pound_a_v4',pos,.85,22),
  crack:pos=>worldCue('wood_crack_v4',pos,.95,26),
  siren:pos=>worldCue('siren_far_v4',pos,.85,160,false)
};
function speechActive(){
  if(subT>0||subQ.length||AUD.park.size||film||AUD.ctx.currentTime<AUD.radioAt||
     VOICE.on&&performance.now()-VOICE.talk<350)return true;
  if(VOICE.spk)for(const peer of VOICE.peers.values())if(peer.next>AUD.ctx.currentTime)return true;
  return false;
}
function aloneInHall(){
  if(companion())return false;
  for(const z of world.zombies)if(!z.dead&&z.g.position.distanceToSquared(player.pos)<144)return false;
  for(const r of net.remotes.values()){
    if(!r.dead&&!r.spec&&r.f===player.floor&&dist2(r.x,r.z,player.pos.x,player.pos.z)<144)return false;
  }
  return true;
}
function updateDread(chase,dt=0){
  if(HEART_ONLY||!AUD.ready||!MD.jumpscares)return;
  const now=AUD.ctx.currentTime;
  const alive=!player.dead&&!player.down&&!player.spec&&!G.flags.victory&&G.uiLock!=='pause'&&!film&&!G.paused;
  const corridor=player.floor<CFG.FLOORS&&player.pos.x<CFG.CORR.x1&&Math.abs(player.pos.z)<CFG.CORR.z1;
  const dark=player.floor>=4||!player.on;
  spatial.quiet=alive&&corridor&&dark&&!chase&&!player.running&&aloneInHall()?spatial.quiet+dt:0;
  const speech=speechActive(),duck=speech?.24:1;
  const quiet=smooth01((spatial.quiet-2.5)/2);
  if(!alive||dt===0||now>=_dreadT){
    _dreadT=now+0.08;
    AUD.body.gain.setTargetAtTime(alive?duck:0,now,speech||!alive?.05:.35);
    const dreadTarget=(.10+.30*AUD.threat+.22*chase+.04*quiet)*duck;
    for(let i=0;i<3;i++){
      const key=i===0?'dread':i===1?'breath_quiet_v4':'breath_sprint_v4';
      const target=i===0?dreadTarget:i===1?.24*quiet:(player.running?.36:0);
      const fade=i===0?(speech?.06:.4):i===1?(player.running?.12:.55):(player.running?.18:.42);
      if(!AUD.R[key])continue;
      const loop=AUD.loops[key]||(target>0&&startLoop(key,AUD.R[key]));
      if(loop)loop.gain.setTargetAtTime(alive?target:0,now,!alive?.04:fade);
    }
  }
  if(!alive||!dt||G.uiLock)return;
  const f=player.floor;
  if(spatial.floor!==f){spatial.floor=f;spatial.settle=0;}
  if(spatial.echo===null)spatial.echo=rand(45,90);
  spatial.echo-=dt;
  if(speech){spatial.settle=0;return;}
  spatial.settle+=dt;
  if((f===2||f===3)&&!spatial.shots.has(f)){
    if(spatial.settle<1.2)return;
    const near=f===3;
    _dreadPos.set(player.pos.x-4,(f+1)*CFG.FH+1.5,player.pos.z+(near?2:6));
    if(worldCue(near?'gunshot_upstairs_b_v4':'gunshot_upstairs_a_v4',_dreadPos,near?.66:.54,26,false)){
      spatial.shots.add(f);
      showSub(T(near?'sub_shots3':'sub_shots2'),near?2.7:3.8);
      saveGame();
    }
  }else if(spatial.echo<=0&&spatial.settle>2&&!chase&&f<CFG.FLOORS){
    const angle=rand(0,TAU);
    _dreadPos.set(player.pos.x+16*Math.cos(angle),player.pos.y+1.5,player.pos.z+16*Math.sin(angle));
    worldCue(pick(['victim_echo_a_v4','victim_echo_b_v4']),_dreadPos,.62,38,false);
    spatial.echo=rand(45,90);
  }
}
function hushSpatial(){
  AUD.pendingHurt=null;
  spatial.pending.clear();
  for(const v of spatial.active)v.src.stop?.();
  spatial.active.clear();
  stopCues(spatial.events);
  spatial.quiet=spatial.settle=0;
  if(player.stride){
    camera.rotation.z=0;camera.fov=SET.fov;camera.updateProjectionMatrix();
  }
  player.running=false;player.stride=0;
  if(!AUD.ready)return;
  for(const key of ['dread','breath_quiet_v4','breath_sprint_v4']){
    AUD.loops[key]?.gain.setTargetAtTime(0,AUD.ctx.currentTime,.04);
  }
  AUD.body.gain.setTargetAtTime(0,AUD.ctx.currentTime,.04);
}
let lastFootstep=null;
function onStairTread({x,y,z}){
  if(!inLane(x,z))return false;
  // The floor index rounds up halfway through a flight, including the last flight.
  const flight=Math.round((y-stairH(x,z,0))/CFG.FH);
  return flight>=0&&flight<CFG.FLOORS&&Math.abs(y-stairH(x,z,flight))<0.06;
}
function pickBuffer(key){
  const vox=AUD.V;
  if(key==='hurt')return vox.hurt||AUD.hurtFallback;
  if(key==='breath')return AUD.R.breath;
  if(key==='zdeath'||key==='z_death_v4')return vox.growl3||vox.snarl;
  if(key==='scream'||key==='screech'||key==='z_alert_v4')return vox.scream||vox.screech;
  if(key==='z_idle_v4')return vox.growl1||vox.growl2;
  if(key==='z_chase_v4')return vox.zroar||vox.snarl;
  if(ZVOX.has(key))return vox[key];
  if(key==='pstepWalk'||key==='pstepRun'||key==='pstepSneak'){
    const onStair=player&&onStairTread(player.pos);
    const pool=onStair?V2.sfx?.metal:V2.sfx?.tile;
    if(pool?.length){
      const skip=pool.length>1?pool.indexOf(lastFootstep):-1;
      let i=Math.floor(Math.random()*(pool.length-(skip>=0?1:0)));
      if(skip>=0&&i>=skip)i++;
      lastFootstep=pool[i];
      return lastFootstep;
    }
  }
  if(key==='pscream')return AUD.R.scream||AUD.V.scream||AUD.B.scream||AUD.noise;
  if(key==='turn')return AUD.R.turn||AUD.R.breath;
  if(key==='radio')return AUD.R.radio||AUD.B.radio;
  return AUD.R[key]||vox[key]||AUD.B[key]||AUD.noise;
}
function setVolume(v){SET.vol=v;saveSet();if(AUD.master)AUD.master.gain.value=v;}
function stopCues(group){
  for(const cue of group)cue.stop();
}
function setReverb(enabled){
  if(!AUD.wet)return;
  const gain=AUD.wet.gain,now=AUD.ctx.currentTime;
  gain.cancelScheduledValues?.(now);
  // Let the old room response expire silently after a skip.
  if(!enabled)AUD.wetUntil=now+1.1;
  gain.setTargetAtTime(enabled?0.22:0,enabled?Math.max(now,AUD.wetUntil||0):now,enabled?0.08:0.004);
}

/* spatial play: pan+attenuate by camera-relative position */
const _sv=new THREE.Vector3();
function play(name,opts={}){
  if(HEART_ONLY&&name!=='heart')return;
  if(!AUD.ready||G.mode!=='playing'&&!opts.force)return;
  const ctx=AUD.ctx,now=ctx.currentTime;
  if(ZVOX.has(name))return queueVoice(name,opts);
  if(name==='zstep'&&opts.pos){
    const level=spatialLevel(opts.pos,12,.12);
    if(!level)return;
    opts={pan:level.pan,rate:opts.rate,vol:(opts.vol??1)*level.gain*.45};
  }
  if((name==='sting'||name==='turn')&&(!MD.jumpscares||G.gameMode==='lite'))return;
  if((name==='radio'&&now<AUD.radioAt)||(name==='sting'&&now<AUD.stingAt))return;
  let vol=opts.vol??1,pan=0;
  if(opts.pan!==undefined){pan=clamp(opts.pan,-1,1);}          // fixed pan (L/R footfalls)
  else if(opts.pos&&camera){
    _sv.copy(opts.pos).sub(camera.position);
    const d=_sv.length();
    vol*=clamp(1/(1+d*d*0.012),0.02,1)*(opts.ref??30);
    _playFwd.set(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
    _playRight.set(-_playFwd.z,0,_playFwd.x);
    pan=clamp(_sv.normalize().dot(_playRight),-1,1)*0.85;
  }
  if(vol<0.015)return;
  const key=(MD.id==='lite'&&LMAP[name]&&AUD.B[LMAP[name]])?LMAP[name]:name;
  const buffer=pickBuffer(key);
  if(!buffer){
    if(key==='hurt')AUD.pendingHurt={time:now,opts};
    return;
  }
  const src=ctx.createBufferSource();
  src.buffer=buffer;
  // Some close positional effects have reference multipliers above 30.
  if(opts.pos)vol=Math.min(vol,1.25);
  if(key==='radio')AUD.radioAt=now+0.75;
  if(key==='sting')AUD.stingAt=now+16;
  src.playbackRate.value=key==='breath'?clamp(opts.rate??1,1,1.08):
    key==='radio'||key==='turn'?1:(opts.rate||1)*rand(0.94,1.06);
  const g=ctx.createGain();g.gain.value=vol;
  if(key==='radio'&&g.gain.linearRampToValueAtTime){
    const end=now+src.buffer.duration;
    g.gain.setValueAtTime(0,now);
    g.gain.linearRampToValueAtTime(vol,now+0.006);
    g.gain.setValueAtTime(vol,end-0.025);
    g.gain.linearRampToValueAtTime(0,end);
  }
  const body=MD.jumpscares&&!HEART_ONLY&&!opts.force&&!G.flags.victory&&(key==='heart'||key==='breath'||key.startsWith('victim_echo'));
  const bus=key==='radio'?AUD.radioBus:body?AUD.body:AUD.fx;
  const p=ctx.createStereoPanner?ctx.createStereoPanner():null;
  if(p){p.pan.value=pan;g.connect(p);p.connect(bus);}else g.connect(bus);
  src.connect(g);src.start(now);
  if(!opts.group)return;
  const rate=src.playbackRate.value;
  const cue={pause(b){src.playbackRate.value=b?0:rate;},stop(){
    if(!opts.group.delete(cue))return;
    const t=ctx.currentTime;
    if(g.gain.cancelAndHoldAtTime)g.gain.cancelAndHoldAtTime(t);
    else g.gain.cancelScheduledValues?.(t);
    g.gain.setTargetAtTime(0,t,0.003);
    src.stop?.(t+0.018);
  }};
  opts.group.add(cue);
  src.onended=()=>opts.group.delete(cue);
  return cue;
}
function roomAt(f,p){
  return world.layout[f]?.rooms.find(r=>p.x>r.x0&&p.x<r.x1&&p.z>r.z0&&p.z<r.z1);
}
function humans(visit){
  if(G.started&&!player.dead&&!player.down&&!player.spec)visit('local',player.pos,player.floor,flagsBits(),player);
  if(G.mp)for(const r of net.remotes.values()){
    if(!r.down&&!r.dead&&!r.spec)visit('r'+r.id,r,r.f,r.fl,r);
  }
  const je=companion();
  if(je)visit('jieun',je.parts.g.position,je.f,0,je);
}
function occupied(d,except=null){
  let found=false;
  humans((id,p,f,flags,owner)=>{if(owner!==except&&f===d.f&&roomAt(f,p)?.key===d.room)found=true;});
  return found;
}
function sightLine(a,b,f,crouch=false){
  const y=f*CFG.FH;
  const y0=world.terrain?(a.y??groundAt(a.x,a.z)):y,y1=world.terrain?(b.y??groundAt(b.x,b.z)):y;
  if(!losClear(a.x,a.z,b.x,b.z,f,y0+1.35,y1+(crouch?.85:1.35)))return false;
  // The collider moves to its resting position immediately. Test the swinging skin too.
  for(const d of NAV.floors[f]?.doors||[]){
    if(!d.open)continue;
    const h=d.g.position,dx=b.x-a.x,dz=b.z-a.z;
    if(Math.abs(h.x-b.x)>d.len+Math.abs(dx)||Math.abs(h.z-b.z)>d.len+Math.abs(dz))continue;
    const angle=d.g.rotation.y-(d.axis==='z'?Math.PI/2:0);
    const ux=Math.cos(angle),uz=-Math.sin(angle);
    const cross=dx*uz-dz*ux;
    if(Math.abs(cross)<1e-8)continue;
    const t=((h.x-a.x)*uz-(h.z-a.z)*ux)/cross;
    const along=((h.x-a.x)*dz-(h.z-a.z)*dx)/cross;
    if(world.terrain){
      const hitY=lerp(y0+1.35,y1+(crouch?.85:1.35),t);
      if(hitY<d.col.y0||hitY>d.col.y1)continue;
    }
    if(t>=0&&t<=1&&along>=0&&along<=d.len)return false;
  }
  return true;
}
// Memory belongs to one observer. Retain only the point actually seen or heard.
function remember(actor,target,p,reason,door=null){
  actor.evidence={observer:actor.id,target,room:door?.room,door,x:p.x,z:p.z,time:G.time,reason};
  actor.lastPX=p.x;actor.lastPZ=p.z;
  if(actor.patrol||actor.feedPhase===1)actor.interruptPatrol();
  if(actor.portal&&actor.portal.d!==door&&actor.portal.phase!=='cross')releasePortal(actor);
  actor.state='chase';actor.loseT=0;
}
function emitNoise(x,z,f,radius,target='local'){
  if(target==='local'&&radius>2)player.noiseAt=G.time;
  if(G.mp&&!G.host)return;
  if(ming&&radius>=9&&target){
    const owner=target==='local'?player:net.remotes.get(target.slice(1));
    if(owner)owner.loudAt=G.time;
  }
  const source={x,z},room=roomAt(f,source);
  for(const actor of world.zombies){
    if(actor.f!==f||actor.dead||actor.callUntil>G.time)continue;
    const p=actor.g.position,blocked=!sightLine(p,source,f);
    const range=radius*(blocked?.58:1)*(actor.feedPhase===1&&radius<10?.42:1);
    if(dist2(p.x,p.z,x,z)>=range*range||blocked&&radius<=5)continue;
    if(target&&radius>=9&&room&&doorNormal(room.door,p)*room.door.swing<0){
      // Localize loud sounds to a real entrance, never to a neighbouring room.
      const door=room.doors.reduce((best,d)=>{
        const q=doorPoint(d),b=doorPoint(best);
        return dist2(x,z,q.x,q.z)<dist2(x,z,b.x,b.z)?d:best;
      });
      if(door.canBreach()&&!(actor.evidence?.reason==='entry'&&actor.evidence.room===room.key&&actor.evidence.target===target)){
        remember(actor,target,source,'noise',door);
      }
    }else if(!actor.evidence?.door){
      actor.hear(x,z);
      if(target&&actor.state==='investigate')actor.suspicion={target,time:G.time};
    }
  }
}

/* =====================================================================
   SECTION C · WORLD GENERATION + PHYSICS
===================================================================== */
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x020204);
scene.fog=new THREE.FogExp2(0x040406,0.052);
const camera=new THREE.PerspectiveCamera(SET.fov,innerWidth/innerHeight,0.08,520);
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
renderer.setSize(innerWidth,innerHeight);
// Three r160 computes the BRDF even when a local light contributes zero.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll(
  'RE_Direct( directLight,', 'if (directLight.visible) RE_Direct( directLight,'
);
const BASE_DPR=IS_BROWSER?Math.min(window.devicePixelRatio||1,1.5):1;
let curDpr=BASE_DPR;
renderer.setPixelRatio(curDpr);
renderer.setOpaqueSort?.((a,b) => a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder ||
  a.z-b.z || a.material.id-b.material.id || a.id-b.id);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const world={cols:Array.from({length:CFG.FLOORS+1},()=>[]),levels:[],layout:[],items:[],doors:[],gates:[],zombies:[],npcs:[],
  terminal:null,override:null,breakers:{},extract:null,heli:null,roofGroup:null,burstDoor:null,moon:null,
  roomDoor:{}};
let MAT={};

function buildMaterials(){
  const LITE=MD.id==='lite';
  const pbr=(k,rx,ry,ns=0.85)=>V2.ready?V2.pbrMaps(k,rx,ry,ns):null;
  const wPbr=pbr('wall',8,2.2,0.9),fPbr=pbr('floor',20,8,0.8),cPbr=pbr('ceil',14,6,0.75),
        sPbr=pbr('stair',2,1,0.85),bPbr=pbr('board',1,1,0.9),rPbr=pbr('roof',16,8,0.95),
        blPbr=MD.blood&&pbr('blood',1,1,.85);
  // Bake the four atlas windows into UVs. All channels share a single transform.
  const wet=blPbr&&new THREE.MeshStandardMaterial({...blPbr,color:0x875858,roughness:1,metalness:0,
    alphaTest:.08,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const blood=[0,1,2,3].map(i=>{
    if(!wet)return null;
    const plane=new THREE.PlaneGeometry(2,2),uv=plane.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)+(i&1))*.5,(uv.getY(j)+(1-(i>>1)))*.5);
    return {plane,wet};
  });
  MAT={
    wall:wPbr?new THREE.MeshStandardMaterial({...wPbr,color:LITE?0xe4e0d8:0xc2bcb2,roughness:.88,metalness:.04})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.wall,6,2),bumpMap:texOf(TEX.wallB,6,2),bumpScale:0.6,roughness:.95}),
    wallDark:wPbr?new THREE.MeshStandardMaterial({...wPbr,color:LITE?0xb4b0a8:0x868078,roughness:.94,metalness:.04})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.wall,6,2),bumpMap:texOf(TEX.wallB,6,2),bumpScale:0.6,color:0x8a8a8a,roughness:1}),
    floor:fPbr?new THREE.MeshStandardMaterial({...fPbr,color:LITE?0xe6e2da:0xb8b2a8,roughness:.78,metalness:.05})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.floor,20,8),bumpMap:texOf(TEX.floorB,20,8),bumpScale:0.5,roughness:.9}),
    ceil:cPbr?new THREE.MeshStandardMaterial({...cPbr,color:LITE?0xdcd8d0:0xa8a298,roughness:.92,metalness:.02})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.ceil,14,6),roughness:1}),
    proxy:new THREE.MeshBasicMaterial({visible:false}),
    profiles:new Map(),
    leaves:['','_b','_c'].map(suffix=>{
      const key='door_outbreak'+(LITE?'_drill':'')+suffix;
      const maps=pbr(key,1,1,1)||pbr(key.slice(0,key.length-suffix.length),1,1,1);
      if(!maps)return null;
      const mat=new THREE.MeshStandardMaterial({...maps,side:THREE.DoubleSide,roughness:.91,metalness:.22});
      if(suffix)V2.defer(key,()=>Object.assign(mat,pbr(key,1,1,1),{needsUpdate:true}));
      return mat;
    }),
    door:new THREE.MeshStandardMaterial({map:texOf(TEX.door,1,1),bumpMap:texOf(TEX.doorB,1,1),bumpScale:0.8,roughness:.78}),
    metal:sPbr?new THREE.MeshStandardMaterial({...sPbr,color:0x8a9098,roughness:.52,metalness:.34})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.metal,2,1),roughness:.55,metalness:.36}),
    rail:new THREE.MeshStandardMaterial({color:0x3c4046,roughness:.48,metalness:.36}),
    stair:sPbr?new THREE.MeshStandardMaterial({...sPbr,color:LITE?0xb8bcc2:0x74787e,roughness:.86,metalness:.24})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.stair,1,1),roughness:.95}),
    desk:new THREE.MeshStandardMaterial({map:texOf(TEX.door,2,1),color:0xb08a5a,roughness:.85}),
    locker:new THREE.MeshStandardMaterial({map:texOf(TEX.metal,1,2),color:0x6a7f6a,roughness:.58,metalness:.32}),
    bed:new THREE.MeshStandardMaterial({color:0x7a7466,roughness:.95}),
    dark:new THREE.MeshStandardMaterial({color:0x17181c,roughness:.88}),
    roofAsphalt:rPbr?new THREE.MeshStandardMaterial({...rPbr,color:LITE?0x8c9098:0x4a4e56,roughness:.62,metalness:.12})
      :new THREE.MeshStandardMaterial({color:0x17181c,roughness:.85}),
    glass:new THREE.MeshStandardMaterial({color:0x0a1018,roughness:.18,metalness:.36,emissive:0x0a1420,emissiveIntensity:.6}),
    board:bPbr?new THREE.MeshStandardMaterial({...bPbr,color:0x967c5e,side:THREE.DoubleSide,roughness:.88})
      :new THREE.MeshStandardMaterial({map:texOf(TEX.board,1,1),transparent:true,alphaTest:0.3,side:THREE.DoubleSide,roughness:.9}),
    plank:bPbr?new THREE.MeshStandardMaterial({...bPbr,color:0x856848,roughness:.9})
      :new THREE.MeshStandardMaterial({color:0x7a5a38,roughness:.95}),
    arrow:new THREE.MeshBasicMaterial({color:0x2fbf5f,transparent:true,opacity:0.5,map:new THREE.CanvasTexture(makeCanvas(64,128,(x,w,h)=>{
      x.clearRect(0,0,w,h);x.fillStyle='#fff';
      x.beginPath();x.moveTo(w/2,4);x.lineTo(w-8,h*0.55);x.lineTo(w*0.68,h*0.55);x.lineTo(w*0.68,h-4);
      x.lineTo(w*0.32,h-4);x.lineTo(w*0.32,h*0.55);x.lineTo(8,h*0.55);x.closePath();x.fill();
    })),depthWrite:false}),
    blood,
    posters:TEX.posters.map(c=>new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.9})),
    lamp:new THREE.MeshStandardMaterial({color:0x222222,emissive:0xfff2cc,emissiveIntensity:LITE?2.4:1.6}),
    lampOff:new THREE.MeshStandardMaterial({color:0x1a1a1a,emissive:0x000000}),
    lampRed:new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff2211,emissiveIntensity:2.2}),
    screen:new THREE.MeshStandardMaterial({color:0x020a04,emissive:0x1fdd6a,emissiveIntensity:1.4}),
    gen:new THREE.MeshStandardMaterial({color:0x3a4046,roughness:.58,metalness:.34}),
    bloodPool:blood[0],
    flare:new THREE.MeshStandardMaterial({color:0x881100,emissive:0xff3300,emissiveIntensity:3}),
    card:{
      red:new THREE.MeshStandardMaterial({color:0x881111,emissive:0xff3333,emissiveIntensity:.7}),
      blue:new THREE.MeshStandardMaterial({color:0x114488,emissive:0x3388ff,emissiveIntensity:.7}),
      green:new THREE.MeshStandardMaterial({color:0x118844,emissive:0x33ff88,emissiveIntensity:.7}),
      yellow:new THREE.MeshStandardMaterial({color:0x887711,emissive:0xffdd33,emissiveIntensity:.7}),
    },
    heli:new THREE.MeshStandardMaterial({color:0x2e3a2e,roughness:.55,metalness:.35}),
    paper:new THREE.MeshStandardMaterial({color:0xcfcabb,roughness:1}),
  };
}
const _mergeInv=new THREE.Matrix4();
function markNoMerge(o){if(o)o.userData.noMerge=true;return o;}
function mergeStaticTree(root){
  if(!root)return;
  root.updateMatrixWorld(true);
  _mergeInv.copy(root.matrixWorld).invert();
  const buckets=new Map();
  const walk=node=>{
    if(!node||node.userData?.noMerge||node.isInstancedMesh||node.isSkinnedMesh||node.isLight||node.isSprite)return;
    if(node!==root&&node.isMesh&&node.visible!==false&&node.material&&!Array.isArray(node.material)&&node.material.visible!==false&&node.geometry&&node.geometry.attributes?.position){
      const geo=node.geometry;
      if(!geo.morphAttributes||Object.keys(geo.morphAttributes).length===0){
        const rel=new THREE.Matrix4().multiplyMatrices(_mergeInv,node.matrixWorld);
        if(rel.determinant()>0){
          const attrs=Object.keys(geo.attributes).sort().join(',');
          const key=`${node.material.id}|${node.layers.mask}|${node.receiveShadow?1:0}|${node.castShadow?1:0}|${node.renderOrder}|${attrs}|${geo.index?1:0}`;
          let b=buckets.get(key);
          if(!b){b={mat:node.material,mask:node.layers.mask,recv:node.receiveShadow,cast:node.castShadow,order:node.renderOrder,items:[]};buckets.set(key,b);}
          b.items.push({mesh:node,rel});
        }
      }
    }
    const ch=node.children;
    for(let i=0;i<ch.length;i++)walk(ch[i]);
  };
  walk(root);
  for(const b of buckets.values()){
    if(b.items.length<2)continue;
    const geos=[];
    for(const it of b.items){
      const g=it.mesh.geometry.clone();
      g.applyMatrix4(it.rel);
      geos.push(g);
    }
    const merged=mergeGeometries(geos,false);
    for(const g of geos)g.dispose();
    if(!merged)continue;
    merged.computeBoundingSphere();
    const m=new THREE.Mesh(merged,b.mat);
    m.layers.mask=b.mask;m.receiveShadow=b.recv;m.castShadow=b.cast;m.renderOrder=b.order;
    m.matrixAutoUpdate=false;m.updateMatrix();
    for(const it of b.items)it.mesh.removeFromParent();
    root.add(m);
  }
}

/* ---------- primitive helpers ---------- */
// A small chamfered profile shared by trim and procedural fallback parts.
function profile(w,h,d,mat){
  const key=[w,h,d].join('/');
  if(!MAT.profiles.has(key)){
    const r=Math.min(.025,w*.18,h*.18,d*.18),x=w/2-r,y=h/2-r;
    const path=new THREE.Shape();
    path.moveTo(-x,-y);path.lineTo(x,-y);path.lineTo(x,y);path.lineTo(-x,y);path.closePath();
    MAT.profiles.set(key,new THREE.ExtrudeGeometry(path,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:2}).center());
  }
  return new THREE.Mesh(MAT.profiles.get(key),mat);
}
function dress(proxy,model,height){
  model.position.y=-height/2;proxy.add(model);
  proxy.material=MAT.proxy;proxy.castShadow=proxy.receiveShadow=false;
}
function schoolProp(name,f,x,z,w,h,d,mat,los=false,yaw=0){
  const proxy=addBox(f,x,f*CFG.FH+h/2,z,w,h,d,mat,{los});
  const model=schoolShell(name,w,h,d,mat);
  model.rotation.y=yaw;dress(proxy,model,h);
}
function schoolShell(name,w,h,d,mat){
  const model=V2.kitPart('school_kit',name);
  if(model){
    const [a,b,c]=model.userData.size;
    model.scale.set(w/a,h/b,d/c);return model;
  }
  const group=new THREE.Group();
  const panel=(a,b,c,x,y,z,m=mat)=>{
    const part=profile(a,b,c,m);part.position.set(x,y,z);group.add(part);
  };
  if(['PortalTrim','WindowFrame','Blackboard'].includes(name)){
    for(const side of [-1,1])panel(.08,h,d,side*(w-.08)/2,h/2,0,MAT.rail);
    panel(w,.085,d,0,h-.043,0,MAT.rail);
    if(name!=='PortalTrim')panel(w,.08,d,0,.04,0,MAT.rail);
    if(name==='Blackboard')panel(w-.1,h-.1,d*.6,0,h/2,0);
  }else if(['StudentDesk','TeacherDesk','Chair','Reception','DormBed','LabBench'].includes(name)){
    const top=name==='Chair' ? 0.44:name==='LabBench' ? 0.9:h;
    for(const x of [-1,1])for(const z of [-1,1]){
      const leg=new THREE.Mesh(hgeo('school-leg',()=>new THREE.CylinderGeometry(.027,.021,1,8)),MAT.rail);
      leg.scale.y=top;leg.position.set(x*w*.43,top/2,z*d*.4);group.add(leg);
    }
    panel(w,.075,d,0,top-.0375,0);
    if(name==='Chair')panel(w,.38,.05,0,.61,-d*.45);
    if(name==='Reception'||name==='TeacherDesk')panel(w*.92,h*.72,.05,0,h*.51,d*.4);
    if(name==='LabBench')panel(.45,.055,.33,0,top,0,MAT.rail);
    if(name==='DormBed')panel(w*.98,.19,d*.98,0,top-.15,0,MAT.bed);
  }else if(name==='SupplyShelf'||name==='Bookcase'){
    for(const side of [-1,1])panel(.05,h,d,side*(w-.05)/2,h/2,0);
    for(let i=0;i<6;i++)panel(w,.045,d,0,.03+i*(h-.06)/5,0);
    for(let i=0;i<5;i++)for(let k=0;k<7;k++)panel(.09,.24+(k%3)*.024,d*.8,(k-3)*.12,.18+i*(h-.06)/5,0,[MAT.desk,MAT.bed,MAT.locker][k%3]);
  }else{
    panel(w,h,d,0,h/2,0);
    if(['Locker','Generator','ServerRack'].includes(name)){
      for(let i=0;i<8;i++)panel(w*.74,.025,.03,0,h*.6+i*.055,d/2,MAT.rail);
      panel(.05,.25,.05,w*.33,h*.38,d/2,MAT.metal);
    }
  }
  return group;
}
function addBox(f,x,y,z,sx,sy,sz,mat,opts={}){
  const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);
  m.position.set(x,y,z);
  if(opts.ry)m.rotation.y=opts.ry;
  m.castShadow=opts.cast===true;   // only explicit casters (perf)
  m.receiveShadow=true;
  world.levels[f].add(m);
  if(opts.col!==false){
    const collider={x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2,y0:y-sy/2,y1:y+sy/2,los:!!opts.los,off:false};
    world.cols[f].push(collider);m.userData.collider=collider;
  }
  return m;
}
function addWall(f,x0,z0,x1,z1,opts={}){
  const h=opts.h??CFG.FH,y=opts.y??f*CFG.FH;
  if(Math.abs(x1-x0)<0.06){x0-=0.12;x1+=0.12;}      // wall runs along Z
  if(Math.abs(z1-z0)<0.06){z0-=0.12;z1+=0.12;}      // wall runs along X
  const m=addBox(f,(x0+x1)/2,y+h/2,(z0+z1)/2,Math.abs(x1-x0),h,Math.abs(z1-z0),opts.mat||MAT.wall,{los:opts.los!==false,cast:opts.cast});
  m.userData.collider.wall=true;
  // Box faces are authored at unit UV scale. Normalize to the same metres per tile.
  const sx=Math.abs(x1-x0),sz=Math.abs(z1-z0),uv=m.geometry.attributes.uv;
  if(m.material.map)for(let i=0;i<uv.count;i++){
    const face=i>>2,w=face<2?sz:sx,depth=face===2||face===3?sz:h;
    uv.setXY(i,uv.getX(i)*w/(2*m.material.map.repeat.x),uv.getY(i)*depth/(2*m.material.map.repeat.y));
  }
  if(h<=1.1){
    const cap=profile(sx+.025,.045,sz+.025,MAT.rail);
    cap.position.y=h/2;m.add(cap);
  }
  return m;
}
function decal(f,x,z,r,cell,ry=rand(0,TAU)){
  if(!cell||!world.levels[f])return null;
  // Clip the footprint conservatively to the slab, including the stair cutout.
  const gap={x0:16.88,x1:23.16,z0:.44,z1:1.96};
  r=Math.min(r,Math.min(24-Math.abs(x),10-Math.abs(z),Math.sqrt(boxDist(x,z,gap)))*.707);
  if(r<.02)return null;
  const small=r<=.3;
  const m=small&&dripDecals.length>=160?dripDecals.shift():new THREE.Mesh(cell.plane,cell.wet);
  if(small){dripDecals.push(m);m.userData.noMerge=true;}
  m.geometry=cell.plane;
  m.rotation.set(-Math.PI/2,0,ry);m.scale.setScalar(r);m.position.set(x,f*CFG.FH+.003,z);
  world.levels[f].add(m);return m;
}
function posterOn(f,x,y,z,ry,i){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(0.85,1.2),MAT.posters[i%MAT.posters.length]);
  m.position.set(x,y,z);m.rotation.y=ry;world.levels[f].add(m);
}
let SIGN_GLOW=0.35;   // set per floor while building: room signs only glow where there is power
const EXIT_GLOW=0.4;  // stairwell / exit signs run on their own emergency batteries
function signOn(f,x,y,z,ry,canvas,w=1.6,h=0.4,glow=SIGN_GLOW){
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:glow}));
  m.position.set(x,y,z);m.rotation.y=ry;world.levels[f].add(m);return m;
}

// Mount a steel backplate and two clips directly on the supporting face.
function stairPanel(f,x,h,z,yaw,label,w,height){
  const m=signOn(f,x,f*CFG.FH+h,z,yaw,label,w,height,EXIT_GLOW);
  const backing=profile(w+.055,height+.05,.04,MAT.rail);
  backing.position.z=-.022;m.add(backing);
  for(const side of [-1,1]){
    const clip=profile(.05,height+.08,.06,MAT.metal);
    clip.position.set(side*(w/2+.025),0,-.019);m.add(clip);
  }
  return m;
}
function landingHeader(f){
  const roof=f===CFG.FLOORS,y=f*CFG.FH;
  // The opening from the final tread to the landing stays clear below 2.32 m.
  if(roof){
    addWall(f,22.04,1.8,22.25,2.06,{h:2.32});
    addWall(f,23.68,1.8,23.88,2.06,{h:2.32});
  }
  addWall(f,roof?22.04:22.25,roof?1.8:1.9,23.88,roof?2.06:2.02,{y:y+2.32,h:.98});
  const face=(roof?1.8:1.9)-.042;
  stairPanel(f,23,2.99,face,Math.PI,TEX.destLabel(f-1),1.24,.45);
  stairPanel(f,23,2.55,face,Math.PI,TEX.sign(T('sg_exit'),'#06180a','#59ff7a'),1.24,.24);
}
function boards(width){
  const group=new THREE.Group();
  const planks=V2.kitPart('door_kit','Barricade');
  if(planks){
    planks.scale.x=width/1.6;planks.position.set(-width/2,-1.1,0);group.add(planks);
  }else{
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,2.1),MAT.board);
    face.position.z=.145;group.add(face);
  }
  return group;
}
/* ---------- doors ---------- */
class DoorC{
  constructor(f,hx,hz,len,axis,opts={}){
    // axis 'x': wall runs along X, door gap in it (corridor walls). hinge at (hx,hz), leaf extends +len along axis
    this.f=f;this.axis=axis;this.open=false;this.boarded=!!opts.boarded;this.kick=!!opts.kick;this.swing=opts.swing??1;this.creaky=opts.creaky??(gameRandom()<.4);
    this.integrity=100;this.broken=false;this.rev=0;this.strikeT=0;this.shake=0;
    this.padlocked=false;
    this.id=opts.id||('d'+world.doors.length);
    const y=world.terrain?groundAt(hx,hz):f*CFG.FH;
    this.g=new THREE.Group();this.g.position.set(hx,y,hz);
    const registerDoor=o=>world.supportRegistry?.register(o,{type:'ground',role:'door',subtree:true,
      measure:()=>o.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(hx,groundAt(hx,hz),hz))});
    registerDoor(this.g);this.g.userData.noMerge=true;
    this.len=len;
    const yaw=axis==='x'?0:-Math.PI/2;
    const kit=ancient()?'lattice_door_kit':'door_kit';
    const frame=V2.kitPart(kit,'DoorFrame');
    if(frame){
      frame.position.copy(this.g.position);frame.rotation.y=yaw;
      frame.scale.x=len/1.6;world.levels[f].add(frame);registerDoor(frame);
    }
    const pivot=V2.kitPart(kit,'DoorPivot')||new THREE.Group();
    pivot.rotation.y=yaw;pivot.scale.x=(len-.06)/1.54;
    pivot.translateX(.03*(1-pivot.scale.x));
    pivot.getObjectByName('Barricade')?.removeFromParent();
    this.leaf=pivot.getObjectByName('DoorSkin');
    if(!this.leaf){
      this.leaf=profile(1.54,2.16,.09,MAT.door);
      this.leaf.position.set(.8,1.08,0);pivot.add(this.leaf);
      for(const side of [-1,1]){
        const knob=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),MAT.rail);
        knob.position.set(1.4,1,side*.075);pivot.add(knob);
        const kick=profile(1.38,.23,.016,MAT.metal);
        kick.position.set(.8,.17,side*.048);pivot.add(kick);
      }
    }else if(!ancient())this.leaf.material=MAT.leaves[world.doors.length%3]||MAT.door;
    this.leaf.castShadow=true;this.g.add(pivot);world.levels[f].add(this.g);
    if(ancient()&&!frame)V2.defer(kit,()=>{
      const next=V2.kitPart(kit,'DoorPivot'),jamb=V2.kitPart(kit,'DoorFrame');
      if(!next||!jamb||!this.g.parent)return;
      next.getObjectByName('Barricade')?.removeFromParent();
      next.scale.copy(pivot.scale);next.rotation.copy(pivot.rotation);next.position.copy(pivot.position);
      jamb.position.copy(this.g.position);jamb.rotation.y=yaw;jamb.scale.x=len/1.6;
      this.g.parent.add(jamb);registerDoor(jamb);this.g.remove(pivot);this.g.add(next);
      this.leaf=next.getObjectByName('DoorSkin')||next;
    });
    if(this.boarded)this.attachBoards(opts.boardSide??1);
    // collider: closed = doorway strip; open = thin strip where the leaf rests (never walk through the open leaf)
    const off=0.07,s=this.swing,l=len;
    this.colClosed={x0:hx-(axis==='x'?0:off),x1:hx+(axis==='x'?l:off),z0:hz-(axis==='x'?off:0),z1:hz+(axis==='x'?off:l),y0:y,y1:y+2.2,los:false,off:false};
    this.colOpen=axis==='x'
      ?{x0:hx-0.3,x1:hx+0.2,z0:Math.min(hz,hz+s*l),z1:Math.max(hz,hz+s*l),y0:y,y1:y+2.2,los:false,off:false}
      :{x0:Math.min(hx,hx+s*l),x1:Math.max(hx,hx+s*l),z0:hz-0.3,z1:hz+0.2,y0:y,y1:y+2.2,los:false,off:false};
    this.col={...this.colClosed};
    this.col.isDoor=true;this.col.doorOf=this;   // Nav uses both leaf positions.
    world.cols[f].push(this.col);
    // keep the doorway and its approach clear for the whole leaf swing
    if(axis==='x')addKeepClear(f,hx+len/2,hz,len+1.4,4.2);
    else addKeepClear(f,hx,hz+len/2,4.2,len+1.4);
    this.label=opts.label||'Open door';
    world.doors.push(this);
  }
  canBreach(){
    return !this.boarded&&!this.padlocked&&(!this.safe||G.flags.safeBreached);
  }
  attachLock(){
    this.padlocked=true;
    const lock=this.lockMesh=(ancient()?V2.kitPart('ancient_pickups_kit','AncientPadlock'):V2.cloneProp('safe_room_padlock',{ground:false}))||profile(.15,.18,.075,MAT.rail);
    // Mirror around the leaf plane so the staple always meets the right jamb.
    lock.position.set(this.len+.002,1.195,-this.swing*.049);
    lock.scale.z=-this.swing;
    this.g.add(lock);
    if(!ancient())V2.defer('safe_room_padlock',()=>{
      if(this.padlocked&&this.lockMesh===lock){
        lock.removeFromParent();this.attachLock();
      }
    });
  }
  inReach(p,f){
    const c=doorPoint(this);
    return this.padlocked&&f===this.f&&doorNormal(this,p)*this.swing<0&&
      dist2(p.x,p.z,c.x,c.z)<2.3**2&&losClear(p.x,p.z,c.x,c.z,f);
  }
  releaseLock(quiet=false){
    if(!this.padlocked)return;
    this.padlocked=false;
    this.lockMesh.removeFromParent();this.lockMesh=null;
    navInvalidate(this.f);
    if(quiet)return;
    play('clang',{pos:this.g.position,vol:.9,ref:14});
    if(!G.mp||G.host)emitNoise(this.g.position.x,this.g.position.z,this.f,12);
    if(G.mp&&G.host)netBroadcast({t:'ev',k:'unlock',id:this.id});
    toast(T('t_unlocked'));
  }
  attachBoards(side){
    const b=boards(this.len);
    b.position.set(this.axis==='x'?this.len/2:0,1.1,this.axis==='z'?this.len/2:0);
    b.rotation.y=(this.axis==='z'?Math.PI/2:0)+(side<0?Math.PI:0);
    b.userData.ry=b.rotation.y;this.g.add(b);this.boardMesh=b;
  }
  use(){
    if(this.padlocked)return 'locked';
    if(this.boarded){
      if(!INV.crowbar){toast(T('t_need_crowbar'));return'boarded';}
      return'board-break'; // handled by hold-interaction
    }
    if(this.broken)return;
    if(G.mp&&!G.host){
      sendPosition();
      const open=!this.open;
      this._optAt=performance.now();
      this.setOpen(open,true);
      netSend({t:'ev',k:'door',id:this.id,open,rev:this.rev,run:G.seed});
    }else this.setOpen(!this.open,true);
    return'done';
  }
  setOpen(o,sound){
    if(this.broken&&!o||o&&(this.padlocked||this.boarded))return;
    this.pendingClose=false;
    // Finish an occupied crossing before the leaf can sweep through a body.
    if(!o&&this.open&&this.queue?.some(a=>{
      if(a.dead||a.gone||a.portal?.phase!=='cross')return false;
      const n=doorNormal(this,(a.g||a.parts.g).position)*this.swing;
      const r=a.cfg?ZR*a.cfg.scale:.3;
      return n>-r-.1&&n<this.len+r;
    })){
      this.pendingClose=true;this.closeSound=sound;return;
    }
    if(this.open===o)return;
    this.strikeT=0;this.threat=false;
    _forceShadow=true;
    this.open=o;
    _stealthT=0;
    Object.assign(this.col,o?this.colOpen:this.colClosed);
    this.col.isDoor=true;this.col.doorOf=this;
    navInvalidate(this.f);
    this.col.off=false;
    const target=o?(this.axis==='x'?-this.swing*1.85:this.swing*1.85):0;
    this.targetRy=target;
    if(sound){
      play('creak',{pos:this.g.position,vol:.8,ref:14});
    }
    if(!RESTORING&&(!G.mp||G.host))this.publish(this.broken?'strike':'toggle');
  }
  packet(){
    return [this.id,this.rev,this.integrity,+this.open,+this.broken,+!!this.threat];
  }
  publish(action){
    this.rev++;
    if(G.mp&&G.host){
      netBroadcast({t:'ev',k:'leaf',run:G.seed,leaf:this.packet(),action});
      if(action==='toggle')netBroadcast({t:'ev',k:'door',id:this.id,open:this.open,rev:this.rev,run:G.seed});
    }
  }
  impact(){
    const p=this.g.position.clone();
    p[this.axis]+=this.len*.65;p.y+=1.25;
    if(this.broken){
      this.breachAt=G.time;this.shake=0;
      spatialAudio.crack(p);
    }else{
      this.shake=.26;
      spatialAudio.pound(p);
    }
  }
  tickAttack(dt){
    // Only the front of the queue can land a blow. Reinforcements take its place.
    const attacker=this.queue?.find(a=>a.portal?.phase==='knock'&&a.portal.tick===G.time&&
      a.evidence?.door===this&&!a.dead&&a.staggerT<=0&&a.f===this.f&&
      dist2(a.g.position.x,a.g.position.z,a.portal.entry.x,a.portal.entry.z)<.04);
    const active=!!attacker&&!this.open&&this.canBreach();
    const ended=this.threat&&!active;
    this.threat=active;
    if(ended)this.publish('stop');
    if(!this.threat){this.strikeT=0;return;}
    this.strikeT+=dt;
    if(this.strikeT+1e-8<.9)return;
    this.strikeT-=.9;
    this.integrity=Math.max(0,this.integrity-11*(ming&&attacker.type==='brute'?2.2:1));
    if(!this.integrity){
      this.broken=true;
      this.setOpen(true,false);
    }else this.publish('strike');
    this.impact();
  }
  update(dt){
    if(this.leaf){
      const wantShadow=this.f===player.floor&&dist2(this.g.position.x,this.g.position.z,player.pos.x,player.pos.z)<324;
      if(this.leaf.castShadow!==wantShadow)this.leaf.castShadow=wantShadow;
    }
    if(this.pendingClose)this.setOpen(false,this.closeSound);
    if((!G.mp||G.host)&&(this.queue?.length||this.threat))this.tickAttack(dt);
    if(this.targetRy===undefined){if(!this.shake)return;this.targetRy=0;}
    this.shake=Math.max(0,this.shake-dt);
    const cur=this.g.rotation.y;
    const wobble=lowMotion?.matches?0:this.shake*.38*Math.sin(this.shake*64);
    this.g.rotation.y=this.shake?wobble:lerp(cur,this.targetRy||0,Math.min(1,dt*(this.broken?19:6)));
  }
  breakBoards(quiet){
    if(!this.boarded)return;
    this.boarded=false;
    navInvalidate(this.f);
    if(this.boardMesh){
      if(!quiet)plankBurst(this.f,this.boardMesh.getWorldPosition(new THREE.Vector3()),this.boardMesh.userData.ry||0);
      if(this.boardMesh.parent)this.boardMesh.parent.remove(this.boardMesh);this.boardMesh=null;
    }
    G.boardsBroken.add(this.id);
    if(quiet)return;
    play('clang',{pos:this.g.position,vol:1,ref:18});
    emitNoise(this.g.position.x,this.g.position.z,this.f,16);
    toast(T('t_boards'));
    if(G.mp&&!G.host)netSend({t:'ev',k:'boards',id:this.id});
    if(G.host&&G.mp)netBroadcast({t:'ev',k:'boards',id:this.id});
  }
}

/* ---------- stairwell gates ---------- */
class GateC{
  constructor(f,type){
    this.f=f;this.type=type;this.open=false;this.anim=0;
    const y=f*CFG.FH,gx=(CFG.LANE.x0+0.6),z0=CFG.LANE.z0,z1=CFG.LANE.z1,zc=(z0+z1)/2;
    this.g=new THREE.Group();this.g.position.set(gx,y,zc);this.g.userData.noMerge=true;
    world.levels[f].add(this.g);
    const base=f*CFG.FH+(gx-CFG.LANE.x0)/(CFG.LANE.x1-CFG.LANE.x0)*CFG.FH;
    if(type==='board'){
      const b=boards(1.45);
      b.rotation.y=-Math.PI/2;b.position.set(0,1.15,0);this.g.add(b);
      b.userData.ry=Math.PI/2;this.mesh=b;
    }else{
      const shutter=type==='shutter';
      const panel=V2.kitPart('security_kit',shutter?'Shutter':'GateBars')||new THREE.Group();
      if(!panel.isMesh){
        V2.defer('security_kit',()=>{
          const mesh=V2.kitPart('security_kit',shutter?'Shutter':'GateBars');
          if(mesh){panel.clear();panel.add(mesh);}
        });
        if(!shutter)for(let i=-3;i<=3;i++){
          const tube=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.3,10),MAT.rail);
          tube.position.set(i*.21,1.15,0);panel.add(tube);
        }
        const n=shutter?16:2;
        for(let i=0;i<n;i++){
          const slat=profile(1.4,shutter ? 0.15:.06,.09,MAT.metal);
          slat.position.y=shutter ? 0.075+i*.15:.03+i*2.24;panel.add(slat);
        }
      }
      panel.scale.x=(z1-z0)/1.4;panel.rotation.y=-Math.PI/2;
      this.g.add(panel);this.mesh=panel;
      if(type.startsWith('card')){
        const col=type.split('-')[1];
        const reader=V2.kitPart('security_kit','Reader')||profile(.18,.28,.09,MAT.rail);
        (reader.getObjectByName('ReaderLens')||reader).material=MAT.card[col];
        reader.rotation.y=-Math.PI/2;reader.position.set(-.06,base-y+1.25,z1-zc-.075);this.g.add(reader);
        signOn(f,gx+0.12,y+base-f*CFG.FH+1.75,zc+0.97,-Math.PI/2,TEX.sign(T('sg_access',{c:colName(col)}),'#101020','#9fd0ff'),0.9,0.24,EXIT_GLOW);
      }
    }
    if(type!=='board'){   // roller housing: an opened gate rolls up into this
      const hs=V2.kitPart('security_kit','RollerHousing')||profile(1.5,.2,.24,MAT.dark);
      hs.rotation.y=-Math.PI/2;hs.scale.x=(z1-z0+.1)/1.5;
      hs.position.set(0,base-y+2.55,0);this.g.add(hs);
    }
    this.col={x0:gx-0.13,x1:gx+0.13,z0:z0,z1:z1,y0:y,y1:y+2.5,los:false,blocksMarker:true,off:false};
    world.cols[f].push(this.col);
    // lock status lamp: RED = sealed, GREEN = open. Readable from across the hall.
    this.lampMat=new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff2211,emissiveIntensity:1.8});
    if(type!=='board'){
      const lamp=V2.kitPart('security_kit','AlarmBeacon')||new THREE.Mesh(new THREE.SphereGeometry(.09,12,8));
      (lamp.getObjectByName('BeaconLens')||lamp).material=this.lampMat;
      lamp.rotation.y=-Math.PI/2;lamp.position.set(-.12,base-y+2.55,0);this.g.add(lamp);
    }
    this.baseY=base;
    this.locked=true;
    world.gates.push(this);
  }
  /* [E] at a gate. Every gate belongs to one step of the mission chain and refuses to open early. */
  tryOpen(){
    const g=this;
    if(g.open||g.type==='board')return;
    if(g.type.startsWith('card')){
      const col=g.type.split('-')[1];
      if(!G.cards[col]){toast(T('g_locked2',{c:colName(col),where:T('gw_'+col)}));play('click',{vol:.5});return;}
      if(col==='red'&&!G.flags.power){toast(T('g_nopower'));play('click',{vol:.5});return;}
      if(!questAt(GATE_QUEST[g.f])){notYet();return;}
      play('beep',{pos:g.g.position,vol:.6,ref:10});
      g.unlock();toast(T('g_accept',{c:colName(col)}));
      return;
    }
    if(g.type==='shutter'){
      if(G.flags.shutter)g.unlock();
      else toast(T(G.flags.power?'g_shutter2':'g_shutter1'));
      return;
    }
    if(g.type==='power'){
      if(!G.flags.power2){toast(T('g_power'));play('click',{vol:.5});return;}
      if(!questAt(GATE_QUEST[g.f])){notYet();return;}
      g.unlock();
    }
  }
  unlock(){
    this.locked=false;this.setOpen(true);
    if(G.mp&&!G.host)netSend({t:'ev',k:'gate',f:this.f});
  }
  refreshLamp(){
    if(!this.lampMat)return;
    const ready=this.open||(this.type==='power'&&G.flags.power2)||(this.type==='shutter'&&G.flags.shutter);
    this.lampMat.emissive.setHex(ready?0x22ff66:0xff2211);
  }
  /* restore an already-opened gate without sound, noise or broadcast (saves / late joins) */
  openQuiet(){
    this.locked=false;this.open=true;this.col.off=true;navInvalidate(this.f);G.gatesOpen.add(this.f);
    if(this.type==='board'){if(this.mesh){this.g.remove(this.mesh);this.mesh=null;}}
    else if(this.mesh){this.roll=1;this.update(0);}
    this.refreshLamp();
  }
  setOpen(o){
    this.open=o;this.col.off=o;navInvalidate(this.f);this.locked=!o&&this.type!=='board';
    this.refreshLamp();
    if(o){G.gatesOpen.add(this.f);play('rumble',{pos:this.g.position,vol:.9,ref:20});emitNoise(this.g.position.x,this.g.position.z,this.f,10);
      // the tower notices: nearby zombies drift toward the opening gate
      for(const z of world.zombies){if(z.dead)continue;if(z.f===this.f||z.f===this.f-1)z.hear(this.g.position.x,this.g.position.z);}
      if(G.host&&G.mp)netBroadcast({t:'ev',k:'gate',f:this.f});
      questCheck();}   // the objective updates the moment the gate opens
  }
  breakBoards(){
    if(this.mesh){
      plankBurst(this.f,this.mesh.getWorldPosition(new THREE.Vector3()),this.mesh.userData.ry||0);
      this.g.remove(this.mesh);this.mesh=null;
    }
    play('clang',{pos:this.g.position,vol:1,ref:18});
    toast(T('t_boards'));
    this.locked=false;this.setOpen(true);
    G.boardsBroken.add('gate'+this.f);
    if(G.mp&&!G.host)netSend({t:'ev',k:'gate',f:this.f});
  }
  update(dt){
    if(!this.mesh||this.type==='board')return;
    // roll up: the bars/shutter shrink into the housing at the top · an open gate leaves the stairs clear
    this.roll=lerp(this.roll??(this.open?1:0),this.open?1:0,Math.min(1,dt*1.6));
    const top=(this.baseY-this.f*CFG.FH)+2.45,s=1-0.93*this.roll;
    this.mesh.scale.y=s;
    this.mesh.position.y=top-(this.type==='shutter'?2.4:2.3)*s;
  }
}

/* gate plan: gate i blocks ascent from level i to i+1 (levels: 0=GROUND,1..6=FLOORS,7=ROOF) */
const GATE_PLAN={
  1:'board',2:'card-red',3:'shutter',4:'card-blue',5:'power',6:'card-yellow'
};
/* the mission step each gate belongs to (a gate refuses to open before its step) */
const GATE_QUEST={1:'q_boards',2:'q_gate2',3:'q_shutter',4:'q_gate4',5:'q_gate5',6:'q_gate6'};
function colName(c){return T('col_'+c);}

/* ---------- falling planks (pried / kicked boards) ---------- */
const debris=[];
function plankBurst(f,pos,ry){
  if(!world.levels[f])return;
  const dx=player.pos.x-pos.x,dz=player.pos.z-pos.z,dl=Math.hypot(dx,dz)||1;
  for(let i=0;i<4;i++){
    const m=new THREE.Group();
    const split=schoolShell('Splinter',.64,.03,.16,MAT.plank);
    split.rotation.x=-Math.PI/2;m.add(split);
    m.rotation.order='YXZ';
    m.position.set(pos.x+rand(-0.08,0.08),pos.y-0.75+i*0.45,pos.z+rand(-0.08,0.08));
    m.rotation.set(0,ry,rand(-0.15,0.15));
    m.castShadow=true;
    world.levels[f].add(m);
    debris.push({m,f,vx:dx/dl*rand(0.6,1.6)+rand(-0.4,0.4),vy:rand(0.4,1.4),vz:dz/dl*rand(0.6,1.6)+rand(-0.4,0.4),
      spin:rand(-5,5),floorY:f*CFG.FH+0.02+i*0.036,tip:rand(1.2,1.57),rest:false});
  }
  burst(pos,0x8a6a3a,16,2.8,0.07);
}
function updateDebris(dt){
  for(const d of debris){
    if(d.rest)continue;
    d.vy+=CFG.GRAV*dt;
    const m=d.m;
    m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt;
    m.rotation.z+=d.spin*dt;
    m.rotation.x=Math.min(Math.PI/2,m.rotation.x+dt*3.2);   // tips over as it falls
    if(m.position.y<=d.floorY){
      m.position.y=d.floorY;m.rotation.x=Math.PI/2;m.rotation.z=0;d.rest=true;
      play('clunk',{pos:m.position,vol:.35,ref:10,rate:rand(1.3,1.8)});
    }
  }
}

const CARD_COLORS={'card-red':0xff3727,'card-blue':0x389aff,'card-yellow':0xffca24};
/* ---------- items ---------- */
let ITEM_N=0;
let haloTexture,haloPlane;
function pickupHaloTex(){
  if(haloTexture)return haloTexture;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'white');gradient.addColorStop(.45,'rgba(255,255,255,.36)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  return haloTexture=new THREE.CanvasTexture(canvas);
}
function updatePickupLights(t){
  if(ming)return;
  const nearby=world.nearbyPickups;
  nearby.fill(null);
  for(const item of world.items){
    if(item.taken||item.f!==player.floor)continue;
    const dx=item.g.position.x-player.pos.x,dz=item.g.position.z-player.pos.z;
    item.distanceSq=dx*dx+dz*dz;
    if(item.mote)item.mote.material.opacity=.26+.05*Math.sin(t*2+item.g.position.x);
    if(item.distanceSq>=9.5**2)continue;
    for(let i=0;i<nearby.length;i++){
      if(nearby[i]&&nearby[i].distanceSq<=item.distanceSq)continue;
      for(let j=nearby.length-1;j>i;j--)nearby[j]=nearby[j-1];
      nearby[i]=item;
      break;
    }
  }
  world.pickupLights.forEach((light,i)=>{
    const item=nearby[i];
    if(!item){light.intensity=0;return;}
    const d=Math.sqrt(item.distanceSq);
    light.position.copy(item.g.position);light.position.y=item.surfaceY+.30;
    light.color.setHex(item.type==='medkit'?0xffc2ba:0xffe5b8);
    const strength=item.onTray?(item.type==='note' ? 0.16:.7):1.25;
    light.intensity=strength*clamp((9.5-d)/3.5,0,1);
  });
}
// Co-op trays already contain four separate copies. The host awards each slot once.
function traySupply(it){return it.onTray&&(it.type==='pistol'||it.type==='ammo');}
function sharedPickup(it){return it.type.startsWith('card')||traySupply(it);}
class Pickup{
  constructor(type,f,x,y,z,opts={}){
    this.id=opts.id||('it'+(ITEM_N++));
    this.type=type;this.f=f;this.taken=false;this.baseY=y;
    const g=new THREE.Group();g.position.set(x,y,z);
    const isCard=type.startsWith('card');
    const buildVisual=()=>{
      let mesh;
      if(type==='battery'){
        mesh=V2.ready&&V2.cloneProp('battery_pack',{ground:true,scale:1.12,emissiveBoost:0.14,emissiveColor:0x3b2a12});
        if(!mesh){
          mesh=new THREE.Group();
          const mat=new THREE.MeshStandardMaterial({color:0x67411e,roughness:0.72});
          for(const offset of [-0.043,0.043]){
            const cell=new THREE.Mesh(new THREE.CylinderGeometry(.042,.042,.16,12),mat);
            cell.rotation.x=Math.PI/2;cell.position.x=offset;mesh.add(cell);
          }
        }
        mesh.rotation.y=rand(0,TAU);
      }
      else if(type==='flare'){
        const yaw=rand(0,TAU);
        const v2f=V2.ready&&V2.cloneProp('signal_flare',{ground:false,scale:0.95,emissiveBoost:0.55,emissiveColor:0x882208});
        if(v2f){v2f.rotation.set(Math.PI*0.44,yaw,0.2);mesh=v2f;}
        else mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.035,0.26,8),MAT.flare);
      }
      else if(type==='medkit'){
        const v2m=V2.ready&&V2.cloneProp('medkit_box',{ground:true,scale:0.88,emissiveBoost:0.18,emissiveColor:0x3a1818});
        mesh=v2m||profile(.3,.14,.22,MAT.bed);
        if(!v2m)for(const [w,d] of [[.1,.028],[.028,.1]]){
          const stripe=profile(w,.008,d,MAT.card.red);stripe.position.y=.071;mesh.add(stripe);
        }
      }
      else if(type==='crowbar'){
        const v2c=V2.ready&&V2.cloneProp('crowbar_pickup',{ground:false,scale:0.95,emissiveBoost:0.28,emissiveColor:0x551616});
        if(v2c){
          // Lay the obliquely authored shaft on its broad side.
          const normal=new THREE.Vector3(0.684524,-0.225336,0.693290).normalize();
          v2c.quaternion.setFromUnitVectors(normal,new THREE.Vector3(0,1,0));
          v2c.rotateOnWorldAxis(new THREE.Vector3(0,1,0),0.35);
          mesh=v2c;
        }
        else{
          const cg=new THREE.Group();
          const bm=new THREE.MeshStandardMaterial({color:0x7d1f22,emissive:0x551515,emissiveIntensity:.3,metalness:.36,roughness:.32});
          const hook=new THREE.CatmullRomCurve3([[-.32,0,0],[.22,0,0],[.3,0,.01],[.34,0,.05],[.33,0,.1]].map(v=>new THREE.Vector3(...v)));
          cg.add(new THREE.Mesh(new THREE.TubeGeometry(hook,18,.016,8,false),bm));mesh=cg;
        }
      }
      else if(type==='flashlight'){
        const v2fl=V2.ready&&V2.cloneProp('flashlight_pickup',{ground:false,scale:1.05,emissiveBoost:0.32,emissiveColor:0x554422});
        if(v2fl){v2fl.rotation.set(0,0.4,0);mesh=v2fl;}
        else{mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.06,0.3,10),new THREE.MeshStandardMaterial({color:0x333333,emissive:0xffdd88,emissiveIntensity:.4,metalness:.36}));mesh.rotation.z=Math.PI/2;}
      }
      else if(type.startsWith('card')){
        const col=type.slice(5);
        mesh=V2.kitPart('keycard',opts.asset||'Card'+col[0].toUpperCase()+col.slice(1));
        if(mesh){
          const mat=mesh.material=mesh.material.clone();
          mat.emissiveMap=mat.map;mat.emissive.setHex(0xffffff);mat.emissiveIntensity=.72;
          mat.metalness=.08;
          mat.map.anisotropy=8;
          // Keep the print legible. Tint grazing angles with a narrow emissive rim.
          mat.onBeforeCompile=shader=>{
            shader.uniforms.cardRim={value:new THREE.Color(CARD_COLORS[type])};
            shader.fragmentShader='uniform vec3 cardRim;\n'+shader.fragmentShader.replace(
              '#include <opaque_fragment>',`
              float edge = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
              outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.45 + 0.012)
                + cardRim * 1.4 * pow(edge, 3.0);
              #include <opaque_fragment>`);
          };
        }else{
          mesh=new THREE.Group();
          const id=profile(.112,.165,.012,MAT.card[col]),stripe=profile(.104,.02,.013,MAT.rail);
          id.position.y=.0825;stripe.position.y=.135;mesh.add(id,stripe);
          if(IS_BROWSER){
            const print=new THREE.CanvasTexture(makeCanvas(224,200,ctx=>{
              ctx.fillStyle='#eee6ce';ctx.fillRect(0,0,224,200);
              ctx.textAlign='center';ctx.fillStyle='#192326';ctx.font='bold 26px monospace';
              ctx.fillText('ACCESS',112,35);ctx.font='bold 102px monospace';
              ctx.fillText(({red:'01',blue:'02',yellow:'03'})[col],112,137);
              ctx.font='bold 25px monospace';ctx.fillText(col.toUpperCase(),112,177);
            }));
            print.colorSpace=THREE.SRGBColorSpace;
            const label=new THREE.Mesh(new THREE.PlaneGeometry(.101,.09),new THREE.MeshBasicMaterial({map:print}));
            label.position.set(0,.067,.0065);mesh.add(label);
          }
        }
        if(!opts.onTray){mesh.rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ');mesh.scale.setScalar(1.65);}
      }
      else if(type==='pistol'){
        const v2s=V2.cloneProp(opts.asset||'smg_pickup',{ground:false,scale:opts.scale ?? 0.98,emissiveBoost:.32,emissiveColor:0x484f62});
        if(v2s){v2s.rotation.set(0,0.35,Math.PI/2*0.92);mesh=v2s;}
        else{
          const pg=new THREE.Group();
          const gm=new THREE.MeshStandardMaterial({color:0x23262b,metalness:.36,roughness:.3,emissive:0x15191e});
          const slide=profile(.05,.075,.38,gm);
          const grip=profile(.045,.11,.06,gm);
          grip.position.set(0,-0.07,0.07);grip.rotation.x=0.25;
          const stock=profile(.035,.056,.11,MAT.rail);stock.position.set(0,-.013,.228);
          const mag=profile(.035,.145,.049,MAT.rail);mag.position.set(0,-.095,-.054);
          pg.add(slide,grip,stock,mag);pg.rotation.z=Math.PI/2*.9;pg.rotation.y=.3;mesh=pg;
        }
      }
      else if(type==='ammo'){
        const v2a=V2.cloneProp(opts.asset||'ammo_crate',{ground:true,scale:opts.scale ?? 0.44,emissiveBoost:.26,emissiveColor:0x584522});
        if(v2a){mesh=v2a;}
        else{
          const ag=new THREE.Group();
          const bx=profile(.16,.09,.105,MAT.locker);
          const tip=profile(.16,.02,.108,MAT.card.yellow);
          tip.position.y=.055;ag.add(bx,tip);
          const handle=profile(.085,.012,.016,MAT.rail);handle.position.y=.077;ag.add(handle);
          for(const x of [-.04,.04]){
            const latch=profile(.012,.04,.014,MAT.rail);
            latch.position.set(x,.026,.049);ag.add(latch);
          }
          mesh=ag;
        }
      }
      else if(type==='note'){mesh=new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.4),new THREE.MeshStandardMaterial({color:0xd8d2b8,emissive:0x8a8870,emissiveIntensity:.45,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.rotation.z=rand(-0.6,0.6);}
      if(type==='note'&&opts.onTray&&IS_BROWSER){
        const ink=new THREE.CanvasTexture(makeCanvas(384,512,(ctx,w,h)=>{
          ctx.fillStyle='#ded6b9';ctx.fillRect(0,0,w,h);
          ctx.fillStyle='#263534';ctx.fillRect(20,21,344,53);
          ctx.font='bold 25px monospace';ctx.fillStyle='#e1dabe';ctx.fillText('CCTV   /   02',34,57);
          ctx.fillStyle='#263534';ctx.font='bold 18px monospace';
          ctx.fillText('CAM   04  05  06',29,118);
          ctx.fillStyle='#992e23';ctx.fillText('OFFLINE',267,118);
          ctx.fillRect(22,136,340,3);
          ctx.fillStyle='#454538';
          for(let i=0;i<11;i++)ctx.fillRect(30,170+i*19,285-(i*71)%134,5);
          ctx.translate(240,421);ctx.rotate(-.14);
          ctx.strokeStyle=ctx.fillStyle='#992e23';ctx.lineWidth=5;
          ctx.strokeRect(-12,-36,115,53);ctx.font='bold 25px monospace';ctx.fillText('RED 01',0,0);
        }));
        ink.colorSpace=THREE.SRGBColorSpace;ink.anisotropy=8;
        mesh.material.map=mesh.material.emissiveMap=ink;
        mesh.material.color.setHex(0x736e60);mesh.material.emissive.setHex(0xffffff);
      }
      this.onTray=!!opts.onTray;
      if(opts.rotationXYZ)mesh.rotation.set(...opts.rotationXYZ);
      if(!mesh.userData.raw&&!isCard&&(!this.onTray||type==='note'))mesh.scale.multiplyScalar(1.3);
      const bounds=new THREE.Box3().setFromObject(mesh,true);
      this.surfaceY=f*CFG.FH+(opts.surfaceHeight||0);
      if(isCard&&this.onTray){
        // SocketRed is the bottom-center origin inside the angled clip.
        mesh.position.y+=this.surfaceY-y;
      }else{
        const center=bounds.getCenter(new THREE.Vector3());
        mesh.position.x-=center.x;mesh.position.z-=center.z;
        mesh.position.y+=this.surfaceY-y-bounds.min.y+(type==='note' ? 0.001:0);
      }
      return mesh;
    };
    const mesh=this.visual=buildVisual();
    const key=isCard?'keycard':opts.asset||({pistol:'smg_pickup',ammo:'ammo_crate',flare:'signal_flare',
      battery:'battery_pack',flashlight:'flashlight_pickup',crowbar:'crowbar_pickup',medkit:'medkit_box'})[type];
    V2.defer(key,()=>{
      if(this.taken)return;
      const next=buildVisual();
      g.remove(mesh);g.add(next);this.visual=next;
    });
    if(IS_BROWSER){
      const palette={battery:0xffcb74,flashlight:0xffcb74,medkit:0xff7a7a,flare:0xff7844,note:0xe6dfc4};
      const color=isCard?CARD_COLORS[type]:(palette[type]??0xf2d194);
      const opts={map:pickupHaloTex(),color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false};
      haloPlane??=new THREE.PlaneGeometry(.46,.46);
      const halo=new THREE.Mesh(haloPlane,new THREE.MeshBasicMaterial({...opts,opacity:.34}));
      halo.rotation.x=-Math.PI/2;halo.position.y=this.surfaceY-y+.008;
      this.mote=new THREE.Sprite(new THREE.SpriteMaterial({...opts,opacity:.26}));
      this.mote.position.y=this.surfaceY-y+(isCard ? 0.15:.12);
      this.mote.scale.set(isCard ? 0.34:.19,isCard ? 0.39:.19,1);
      g.add(halo,this.mote);
    }
    g.add(mesh);world.levels[f].add(g);
    g.userData.noMerge=true;
    this.g=g;
    world.items.push(this);
  }
  take(){
    if(this.taken)return;
    this.taken=true;this.g.visible=false;
    G.taken.add(this.id);
    play('pickup',{vol:.7});
    if(!sharedPickup(this))return;
    if(G.mp&&!G.host)netSend({t:'ev',k:'take',id:this.id});
    if(G.host&&G.mp)netBroadcast({t:'ev',k:'take',id:this.id});
  }
}
function notesList(){return [
  {id:'n1',f:0,x:-21.5,z:-1.1,y:0.03,title:T('n1t'),body:T('n1b')},
  {id:'n2',f:2,x:world.noteMount.x,z:world.noteMount.z,y:world.noteMount.surfaceHeight,mount:world.noteMount,fixed:true,title:T('n2t'),body:T('n2b')},
  {id:'phone',f:2,x:-8.6,z:-8.8,y:0.03,title:T('ph1t'),body:T('ph1b')},
  {id:'n4',f:3,x:-6,z:6,y:0.03,title:T('n4t'),body:T('n4b')},
  {id:'n3',f:4,x:-22.6,z:-7.0,y:0.03,fixed:true,title:T('n3t'),body:T('n3b')},  // inside the boarded prep room
  {id:'n5',f:4,x:7.9,z:-8.2,y:0.03,fixed:true,title:T('n5t'),body:T('n5b')},    // at the utility breaker
  {id:'n6',f:5,x:12,z:5,y:0.03,title:T('n6t'),body:T('n6b')},
  {id:'n7',f:6,x:-6,z:-5,y:0.03,title:T('n7t'),body:T('n7b')},
  {id:'bcast',f:6,x:2,z:-8.2,y:0.03,title:T('bc_t'),body:T('bc_b')},
  {id:'n8',f:7,x:12,z:-3.5,y:0.03,fixed:true,title:T('n8t'),body:T('n8b')},     // roof, on the way to the helipad
];}
/* is (x,z) open floor on level f? (no wall, furniture, door or stair lane within r) */
function freeSpot(f,x,z,r=0.35){
  if(x<-23.5||x>23.5||z<-9.5||z>9.5||inLane(x,z))return false;
  const y=f*CFG.FH;
  for(const c of world.cols[f]){
    if(c.off||c.y1<y+0.05||c.y0>y+1.4)continue;
    if(x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return false;
  }
  return true;
}
/* a random open spot inside a box · never inside a desk, bed, locker or wall */
function randSpot(f,x0,x1,z0,z1,tries=40){
  for(let i=0;i<tries;i++){const x=rand(x0,x1),z=rand(z0,z1);if(freeSpot(f,x,z))return [x,z];}
  return null;
}
/* the nearest open spot to (x,z), searched in rings (same side of the corridor) */
function nearFree(f,x,z){
  if(freeSpot(f,x,z))return [x,z];
  for(let r=0.3;r<=3;r+=0.3)for(let a=0;a<12;a++){
    const px=x+Math.cos(a/12*TAU)*r,pz=z+Math.sin(a/12*TAU)*r;
    if(Math.sign(pz-1.6*Math.sign(z))!==Math.sign(z)&&Math.abs(z)>1.6)continue;
    if(freeSpot(f,px,pz))return [px,pz];
  }
  return [x,z];
}
function spawnSupply(type,f,x0,x1,z0,z1,opts){
  let s=randSpot(f,x0,x1,z0,z1);
  // Keep random loot away from story drops without consuming additional seeded draws.
  const reserved=(x,z)=>(f===3&&dist2(x,z,11.7,.2)<1)||(f===5&&dist2(x,z,-22.2,-8.4)<1.5)||
    (f===0&&x>12&&z<-6.8)||(f===2&&dist2(x,z,-5,-3.35)<2.2);
  if(s&&reserved(...s)){
    s=null;
    for(let i=0;i<16&&!s;i++){
      const x=lerp(x0,x1,(i*.618+.23)%1),z=lerp(z0,z1,(i*.414+.57)%1);
      if(!reserved(x,z)&&freeSpot(f,x,z)&&!world.items.some(it=>it.f===f&&dist2(x,z,it.g.position.x,it.g.position.z)<.36))s=[x,z];
    }
  }
  if(!s)return null;
  return new Pickup(type,f,s[0],f*CFG.FH+0.09,s[1],opts);
}
/* Ji-eun's hiding room: nothing hostile ever gets inside */
function sealedRoom(f,x,z){
  if(Math.abs(z)<1.6)return false;
  const r=world.layout[f]?.rooms.find(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1);
  return r&&world.doors.every(d=>d.f!==f||d.room!==r.key||d.padlocked||d.boarded);
}
function inSafeRoom(f,x,z){const s=world.safe;return !!s&&!G.flags.safeBreached&&s.f===f&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1;}

/* ---------- room themes ---------- */
const ROOM_NAMES=()=>[
  [T('rn00'),T('rn01'),T('rn02'),T('rn03'),T('rn04'),T('rn05')],
  [T('rn10'),T('rn11'),T('rn12'),T('rn13'),T('rn14'),T('rn15')],
  [T('rn20'),T('rn21'),T('rn22'),T('rn23'),T('rn24'),T('rn25')],
  [T('rn30'),T('rn31'),T('rn32'),T('rn33'),T('rn34'),T('rn35')],
];
function themeOf(f){return f<2?0:(f<3?1:(f<5?2:3));} // classrooms G-1, offices 2, labs 3-4, dorms 5-6

/* ---------- furniture ---------- */
/* Every door gets a keep-clear box (corridor side + room side) so random furniture
   placement or a parked door leaf can never seal a room off. */
function addKeepClear(f,x,z,sx,sz){
  world.keep=world.keep||[];
  world.keep.push({f,x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2});
}
function boxHitsKeepClear(f,x,z,sx,sz){
  if(!world.keep)return false;
  for(const k of world.keep){
    if(k.f!==f)continue;
    if(x+sx/2>k.x0&&x-sx/2<k.x1&&z+sz/2>k.z0&&z-sz/2<k.z1)return true;
  }
  return false;
}
/* Corridor/room dressing is built before some doors exist, so sweep at the end of each floor:
   anything that crowds a doorway approach is evicted (it would seal the room off). */
function pruneDoorBlockers(f){
  if(!world.keep)return;
  let removed=0;
  for(const c of world.cols[f]){
    if(!c.deco||c.off)continue;
    for(const k of world.keep){
      if(k.f!==f)continue;
      if(c.x1>k.x0-0.45&&c.x0<k.x1+0.45&&c.z1>k.z0-0.45&&c.z0<k.z1+0.45){
        c.off=true;removed++;
        if(c.mesh&&c.mesh.parent)c.mesh.parent.remove(c.mesh);
        break;
      }
    }
  }
  return removed;
}
/* remove any furniture that ended up intersecting a wall (special rooms add walls late) */
function pruneFurniture(){
  if(!world.furn)return;
  world.furn=world.furn.filter(b=>{
    let bad=false;
    for(const c of world.cols[b.f]){
      if(c.off||c===b.col)continue;
      if(c.y1<b.y0+0.05||c.y0>b.y1-0.05)continue;
      if(b.x0<c.x1-0.05&&b.x1>c.x0+0.05&&b.z0<c.z1-0.05&&b.z1>c.z0+0.05){bad=true;break;}
    }
    if(bad){
      if(b.mesh&&b.mesh.parent)b.mesh.parent.remove(b.mesh);
      if(b.col)b.col.off=true;
      return false;
    }
    return true;
  });
}
/* carve out a small furniture-free spot (for NPC placements in already-furnished rooms) */
function clearArea(f,x,z,r){
  if(!world.furn)return;
  const hit=[];
  for(const b of world.furn){
    if(b.f!==f)continue;
    const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1);
    if(dist2(cx,cz,x,z)<r*r){
      if(b.mesh&&b.mesh.parent)b.mesh.parent.remove(b.mesh);
      if(b.col)b.col.off=true;
      hit.push(b);
    }
  }
  world.furn=world.furn.filter(b=>!hit.includes(b));
}
function boxHitsWall(f,x,z,sx,sz){ // does a furniture footprint overlap any wall/partition?
  for(const c of world.cols[f]){
    if(!c.los||c.off)continue;
    if(x+sx/2>c.x0+0.04&&x-sx/2<c.x1-0.04&&z+sz/2>c.z0+0.04&&z-sz/2<c.z1-0.04)return true;
  }
  return false;
}
function furnishRoom(f,r,name){
  const th=themeOf(f);
  const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;
  const y=f*CFG.FH;
  const w=r.x1-r.x0-1.6,d=r.z1-r.z0-1.6;
  const put=(x,z,sx,sy,sz,mat,opts,v2Prop=null,v2Scale=1,v2RotY=0)=>{
    if(boxHitsKeepClear(f,x,z,sx,sz))return null;
    world.furn=world.furn||[];
    const m=addBox(f,x,y+sy/2,z,sx,sy,sz,mat,opts);
    m.userData.noMerge=true;
    const col=m.userData.collider;
    const fallback={desk_chair_kr:'StudentDesk',teacher_desk_kr:'TeacherDesk',locker_bank:'Locker',office_bookshelf:'Bookcase'};
    const furnish=()=>{
      let pm=V2.cloneProp(v2Prop,{ground:true,scale:v2Scale});
      if(v2Prop==='LabBench'){
        const count=Math.max(1,Math.round(sx/1.55)),span=sx/count;
        pm=new THREE.Group();m.name='LabBench';
        for(let k=0;k<count;k++){
          const model=V2.cloneProp('lab_bench_jars',{ground:true,scale:1.05});
          if(model)V2.fitQuarterTurn(model,span-.012,sz-.02);
          const segment=model||schoolShell('LabBench',span,1.21,sz,mat);
          segment.position.x+=(k-(count-1)/2)*span;pm.add(segment);
        }
      }
      if(!pm){
        const name=fallback[v2Prop]||v2Prop;
        const turn=name==='Locker'&&Math.abs(Math.sin(v2RotY))>.99;
        pm=schoolShell(name,turn?sz:sx,name==='DormBed' ? 0.75:sy,turn?sx:sz,mat);
        if(name==='StudentDesk'){
          const pair=new THREE.Group(),chair=schoolShell('Chair',.42,.81,.44,MAT.rail);
          chair.position.z=-.48;pair.add(pm,chair);pm=pair;
        }
      }
      pm.rotation.y=v2RotY;
      dress(m,pm,sy);
      delete m.userData.noMerge;
      mergeStaticTree(m);
      m.userData.noMerge=true;
    };
    furnish();
    const asset=v2Prop==='LabBench'?'lab_bench_jars':v2Prop;
    if(['lab_bench_jars','office_bookshelf','teacher_desk_kr','locker_bank','desk_chair_kr'].includes(asset)){
      V2.defer(asset,()=>{if(m.parent){m.clear();furnish();}});
    }
    world.furn.push({f,x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2,y0:y,y1:y+sy,mesh:m,col});
    return m;
  };
  if(th===0){ // classroom (Korean desk_chair_kr + locker_bank)
    const rows=Math.max(2,Math.floor(d/2.2)),cols=Math.max(2,Math.floor(w/2.0));
    const north=r.z0>0, inward=north?-1:1;
    const wallZ=north?r.z1:r.z0;
    const bbX=r.x0+0.12+1.3+0.02,bbZ=wallZ+inward*(0.12+0.05+0.01);
    const deskZ=wallZ+inward*1.1;
    const faceRot=north?0:Math.PI;
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      if(gameRandom()<0.14)continue;
      const x=r.x0+1.4+j*(w-0.6)/Math.max(1,cols-1||1),z=r.z0+1.6+i*(d-0.8)/Math.max(1,rows-1||1);
      // Reserve the teacher's footprint including clearance behind student chairs.
      if(Math.abs(x-bbX)<1.6&&Math.abs(z-deskZ)<1.3)continue;
      if(boxHitsWall(f,x,z,1.1,1.5)||boxHitsKeepClear(f,x,z,1.1,1.5))continue; // never block a door
      put(x,z,1.05,.76,.62,MAT.desk,{},'desk_chair_kr',1.12,faceRot);
    }
    if(!boxHitsWall(f,bbX,deskZ,1.8,0.7)){
      put(bbX,deskZ,1.8,0.85,0.7,MAT.desk,{},'teacher_desk_kr',1,north?Math.PI:0);
    }
    const lockerBounds=V2.ready&&V2.propGltf.locker_bank?.userData.bbox;
    const lockerScale=lockerBounds?1.72/(lockerBounds.max.y-lockerBounds.min.y):1;
    const lockerWidth=lockerBounds?(lockerBounds.max.z-lockerBounds.min.z)*lockerScale:1.08;
    const lockerDepth=lockerBounds?(lockerBounds.max.x-lockerBounds.min.x)*lockerScale:0.48;
    // The classroom exterior wall extends 0.12 m inward from its centerline.
    const backWallZ=wallZ+(north?-1:1)*(lockerBounds?0.122+lockerDepth/2:0.4);
    if(!boxHitsWall(f,r.x1-1.3,backWallZ,lockerWidth,lockerDepth)){
      put(r.x1-1.3,backWallZ,lockerWidth,1.72,lockerDepth,MAT.locker,{col:false},'locker_bank',lockerScale,north?Math.PI/2:-Math.PI/2);
    }
    const bbMesh=V2.ready?V2.cloneProp('blackboard_kr',{ground:false}):null;
    if(bbMesh){
      bbMesh.position.set(bbX,y+0.9,bbZ);
      bbMesh.rotation.y=r.z0>0?Math.PI:0;
      world.levels[f].add(bbMesh);
    }else{
      const board=schoolShell('Blackboard',2.6,1.1,.1645,MAT.dark);
      markNoMerge(board);
      V2.defer('blackboard_kr',()=>{
        const model=V2.cloneProp('blackboard_kr',{ground:false});
        model.position.copy(board.position);model.rotation.copy(board.rotation);
        board.parent?.add(model);board.removeFromParent();
      });
      board.position.set(bbX,y+.9,bbZ);board.rotation.y=north?Math.PI:0;world.levels[f].add(board);
    }
  }else if(th===1){ // office
    const n=irand(3,5);
    for(let i=0;i<n;i++){
      const x=rand(r.x0+1.4,r.x1-1.4),z=rand(r.z0+1.6,r.z1-1.2);
      if(boxHitsWall(f,x,z,1.35,0.7)||boxHitsKeepClear(f,x,z,1.35,0.7))continue;
      const desk=put(x,z,1.3,.75,.65,MAT.desk,{},'desk_chair_kr',1.18,(i*1.9)%TAU);
      if(gameRandom()<.5){
        const yaw=rand(0,TAU);
        if(desk){
          const divider=schoolShell('Divider',1.25,.4,.105,MAT.wallDark);
          divider.position.y=.375;divider.rotation.y=yaw;desk.add(divider);
        }
      }
    }
    for(let i=0;i<irand(1,3);i++){
      for(let t=0;t<4;t++){
        const x=rand(r.x0+1.2,r.x1-1.2);
        if(!boxHitsWall(f,x,r.z0+0.8,0.55,1.15)&&!boxHitsKeepClear(f,x,r.z0+0.8,0.55,1.15)){put(x,r.z0+0.8,0.5,1.9,1.1,MAT.locker,{los:true},'locker_bank',1.05,Math.PI/2);break;}
      }
    }
    // bookshelf with books
    for(let t=0;t<4;t++){
      const bx=rand(r.x0+1.5,r.x1-1.5);
      if(boxHitsWall(f,bx,r.z1-0.35,1.45,0.48)||boxHitsKeepClear(f,bx,r.z1-0.35,1.45,0.48))continue;
      put(bx,r.z1-.35,1.4,2,.42,MAT.wallDark,{los:true},'office_bookshelf',1,Math.PI);
      break;
    }
  }else if(th===2){ // biology & chemistry labs (lab_bench_jars + locker_bank)
    // Reserve the full swing, the inside queue and a cross aisle for the largest regular body.
    const length=w*.62,pad=ZR*ZTYPES.brute.scale+.08;
    for(let i=0;i<irand(2,4);i++){
      const row=r.z0>0?r.z1-1.85-i*2.4:r.z0+1.85+i*2.4;
      if(row<r.z0+1.5||row>r.z1-1.5)break;
      if(boxHitsWall(f,cx,row,length+2*pad,.8+2*pad)||boxHitsKeepClear(f,cx,row,length+2*pad,.8+2*pad))continue;
      put(cx,row,length,.9,.8,MAT.dark,{},'LabBench');
    }
    if(!boxHitsWall(f,r.x0+1,r.z1-1,0.65,0.95)&&!boxHitsKeepClear(f,r.x0+1,r.z1-1,0.65,0.95))put(r.x0+1,r.z1-1,0.6,1.9,0.9,MAT.locker,{los:true},'locker_bank',0.95,Math.PI/2);
    if(!boxHitsWall(f,r.x1-1,r.z0+1,0.65,0.95)&&!boxHitsKeepClear(f,r.x1-1,r.z0+1,0.65,0.95))put(r.x1-1,r.z0+1,0.6,1.9,0.9,MAT.locker,{los:true},'locker_bank',0.95,-Math.PI/2);
  }else{ // dorm
    for(let i=0;i<irand(2,4);i++){
      for(let t=0;t<4;t++){
        const x=rand(r.x0+1.8,r.x1-1.8),z=rand(r.z0+1.4,r.z1-1.2);
        if(!boxHitsWall(f,x,z,2.05,1.0)&&!boxHitsKeepClear(f,x,z,2.05,1.0)){put(x,z,2,.55,.95,MAT.bed,{},'DormBed');break;}
      }
    }
    for(let i=0;i<irand(1,3);i++){
      for(let t=0;t<4;t++){
        const x=rand(r.x0+1.2,r.x1-1.2);
        if(!boxHitsWall(f,x,r.z1-0.7,0.55,1.15)&&!boxHitsKeepClear(f,x,r.z1-0.7,0.55,1.15)){put(x,r.z1-0.7,0.5,1.9,1.1,MAT.locker,{los:true},'locker_bank',1.0,Math.PI/2);break;}
      }
    }
  }
  // scattered debris + blood
  for(let i=0;i<3;i++)if(gameRandom()<.5){
    const x=rand(r.x0+1,r.x1-1),z=rand(r.z0+1,r.z1-1),w=rand(.2,.5),d=rand(.2,.5),yaw=rand(0,TAU);
    const reserved=(f===5&&x<-20&&z<-7)||(f===2&&x>-6.6&&x<-3.4&&z>-6.6&&z<-3.2)||(f===0&&x>12&&z<-6.8);
    if(!reserved&&!boxHitsKeepClear(f,x,z,w,d)&&freeSpot(f,x,z,.25)){
      const litter=schoolShell('Debris',w,.07,d,MAT.dark);
      litter.position.set(x,y,z);litter.rotation.y=yaw;world.levels[f].add(litter);
    }
  }
  const stain=gameRandom()<.6;
  r.bloody=stain&&MD.blood;
  if(stain){
    let x=rand(r.x0+1.5,r.x1-1.5),z=rand(r.z0+1.5,r.z1-1.5);
    // Keep both authored board puzzles clean even before their inner walls are built.
    if(f===0&&x>11&&z<-5.6)x=10;
    if(f===4&&x<-17.7&&z<-4.7)x=-16;
    decal(f,x,z,rand(.4,.9),pick(MAT.blood));
  }
  if(gameRandom()<0.5)posterOn(f,gameRandom()<0.5?r.x0+0.13:r.x1-0.13,y+1.6,rand(r.z0+1.5,r.z1-1.5),gameRandom()<0.5?Math.PI/2:-Math.PI/2,irand(0,3));
}

/* ---------- per-floor power ----------
   The school was shut down at 23:36: only battery emergency lighting survives on the lower
   floors, and nothing at all above Floor 3 (Floor 5 keeps its battery alarm strobes). */
function floorPower(f){
  if(MD.id==='lite')return {lamps:1,white:9.5,red:0,flicker:0,win:1,signs:0.35,exit:1};
  if(f===0)return {lamps:0.45,white:5.2,red:3,flicker:0.3,win:1,signs:0.25,exit:1};
  if(f===1)return {lamps:0.4,white:4.8,red:0,flicker:0.55,win:1,signs:0.2,exit:1};
  if(f===2)return {lamps:0.35,white:4.4,red:3,flicker:0.35,win:1,signs:0.2,exit:1};
  if(f===3)return {lamps:0.25,white:3.8,red:2.5,flicker:0.6,win:0.9,signs:0.12,exit:0.9};
  if(f===5)return {lamps:0,white:0,red:4.5,flicker:0,win:0.55,signs:0,exit:0.7,alarm:true};
  return {lamps:0,white:0,red:0,flicker:0,win:f>=6?0.4:0.55,signs:0,exit:0.6};   // 4 = the dark floor, 6 = dead
}
function batchKit(level,name){
  const parts=level.children.filter(o=>o.name===name&&o.isMesh);
  if(parts.length<2)return;
  const first=parts[0],batch=new THREE.InstancedMesh(first.geometry,first.material,parts.length);
  batch.name=name;batch.receiveShadow=first.receiveShadow;
  parts.forEach((part,i)=>{
    part.updateMatrix();batch.setMatrixAt(i,part.matrix);level.remove(part);
  });
  level.add(batch);
}
/* ---------- one floor ---------- */
let legacySchool=false;
function buildFloor(f){
  const L=new THREE.Group();world.levels.push(L);scene.add(L);
  const y=f*CFG.FH;
  const FH=CFG.FH,TOW=CFG.TOWER,LA=CFG.LANE;
  const PW=floorPower(f);
  SIGN_GLOW=PW.signs;
  // plate (4 boxes, leaving lane hole) · the hole is cut WIDER than the stairs so the
  // slab above can never read like a "roof" blocking the climb
  const SHAFT={x0:LA.x0-0.12,x1:LA.x1+0.16,z0:LA.z0-0.16,z1:LA.z1+0.16};
  const pf=(x0,z0,x1,z1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,0.22,z1-z0),MAT.floor);m.position.set((x0+x1)/2,y-0.11+(f>0&&x0>=TOW.x0?.003:0),(z0+z1)/2);m.receiveShadow=true;L.add(m);};
  pf(-24,-10,SHAFT.x0,10);pf(SHAFT.x0,-10,SHAFT.x1,SHAFT.z0);pf(SHAFT.x0,SHAFT.z1,SHAFT.x1,10);pf(SHAFT.x1,-10,24,10);
  // glowing rim around the shaft opening + a light inside the stairwell
  const rimM=new THREE.MeshStandardMaterial({color:0x0d2010,emissive:0x2fbf5f,emissiveIntensity:1.1});
  const rim=(x,z,sx,sz)=>{
    const trim=profile(sx,.045,sz,MAT.rail);trim.position.set(x,y+.023,z);L.add(trim);
    const strip=profile(sx-.04,.008,sz*.35,rimM);strip.position.set(x,y+.047,z);L.add(strip);
  };
  rim((SHAFT.x0+SHAFT.x1)/2,SHAFT.z0-0.07,SHAFT.x1-SHAFT.x0+0.26,0.14);
  rim((SHAFT.x0+SHAFT.x1)/2,SHAFT.z1+0.07,SHAFT.x1-SHAFT.x0+0.26,0.14);
  const shaftL=new THREE.PointLight(0xbfe8b0,5*PW.exit,9,1.8);shaftL.position.set(20.5,y+FH-0.5,1.2);L.add(shaftL);
  // ---- outer walls
  addWall(f,-24,-10,-24,10);            // west
  addWall(f,-24,10,16,10);              // north
  addWall(f,-24,-10,16,-10);            // south
  addWall(f,16,-10,16,TOW.z0);            // east main lower
  addWall(f,16,TOW.z1,16,10);             // east main upper
  addWall(f,TOW.x0,TOW.z0,24,TOW.z0);         // tower south
  addWall(f,TOW.x0,TOW.z1,24,TOW.z1);         // tower north
  addWall(f,24,TOW.z0,24,TOW.z1);           // tower east
  // tower west wall with arch gap z[-1.4,1.8]
  addWall(f,16,TOW.z0,16,-1.4);
  addWall(f,16,1.8,16,TOW.z1);
  addWall(f,16,-1.4,16,1.8,{y:y+2.3,h:FH-2.3});
  // stairs (steps + analytic ground). Steps are THIN TREADS (0.22 slabs at walking height):
  // full-height boxes from the flight above used to wedge down to zero headroom over the
  // flight below · the "invisible rooftop" that blocked the way to the next floor.
  const nSteps=Math.round((LA.x1-LA.x0)/CFG.STEP);
  for(let i=0;i<nSteps;i++){
    const h=(i+1)*FH/nSteps;
    const m=new THREE.Mesh(new THREE.BoxGeometry(CFG.STEP+0.01,0.22,LA.z1-LA.z0),MAT.stair);
    m.position.set(LA.x0+i*CFG.STEP+CFG.STEP/2,y+h-0.11,(LA.z0+LA.z1)/2);
    m.receiveShadow=true;L.add(m);
    const edge=schoolShell('StairTrim',LA.z1-LA.z0,.029,.061,MAT.rail);
    edge.rotation.y=Math.PI/2;edge.position.set(LA.x0+i*CFG.STEP+.023,y+h-.025,m.position.z);L.add(edge);
  }
  batchKit(L,'StairTrim');
  // stair shaft: visible full-height side walls.
  // They stop at x=22.25, leaving a 1.6 m opening at the top so the landing is easy to walk out of.
  for(const zEdge of [SHAFT.z0,SHAFT.z1]){
    addWall(f,17,zEdge-0.06,22.25,zEdge+0.06,{mat:MAT.wall,los:false});
    // Ground only: close the gap under the top of the first flight. On higher floors this gap IS the
    // landing of the flight below (the way down); at Ground there is no flight below, it was a void.
    if(f===0)addWall(f,22.25,zEdge-0.06,SHAFT.x1,zEdge+0.06,{mat:MAT.wall,los:false,h:FH-0.06});
  }
  if(f===0)addWall(f,SHAFT.x1,SHAFT.z0,SHAFT.x1,SHAFT.z1,{mat:MAT.wall,los:false,h:FH-0.06});
  // the way DOWN, painted on the shaft wall end at each landing (the top of the flight below)
  if(f>0)stairPanel(f,22.292,2.55,SHAFT.z0,Math.PI/2,TEX.sign(T('sg_down',{f:floorName(f-1)}),'#06180a','#59ff7a'),.9,.22);
  // EXIT signs on the shaft-wall end faces · visible while you climb; the landing is sideways
  const exitSign=zz=>stairPanel(f,22.292,2,zz,Math.PI/2,TEX.sign(T('sg_exit'),'#06180a','#59ff7a'),.9,.26);
  exitSign(SHAFT.z0);exitSign(SHAFT.z1);
  // glowing arrow on the landing plate pointing out of the shaft
  const landArrow=new THREE.Mesh(new THREE.PlaneGeometry(0.8,1.2),MAT.arrow);
  landArrow.rotation.x=-Math.PI/2;landArrow.rotation.z=0; // point north, out of the shaft
  landArrow.position.set(22.7,y+CFG.FH+0.02,1.2);L.add(landArrow);
  // bottom: "up" arrow. Top landing: which floor you reached + which way to walk out.
  addWall(f,17,.5,17.18,1.9,{y:y+2.35,h:.55});
  stairPanel(f,16.958,2.62,1.2,-Math.PI/2,TEX.sign(T('sg_up'),'#06180a','#59ff7a'),1.1,.3);
  if(f>0)landingHeader(f);
  stairPanel(f,15.838,2.85,-.65,-Math.PI/2,TEX.floorLabel(f),1.1,.5);
  if(f!==CFG.FLOORS-1)stairPanel(f,15.838,2.85,.86,-Math.PI/2,TEX.sign(T('sg_stairs'),'#06180a','#59ff7a'),1.48,.36);
  const interiorStart=L.children.length;
  // ---- corridor lights · FIXED INVENTORY. three.js bakes the visible light counts into every
  // material's shader program: a floor with a different light count than its neighbours forces a
  // full program recompile on each stairwell crossing (multi-second stalls). So every floor
  // carries the SAME slots · a light that is "off" is intensity 0, never omitted.
  const LITE=MD.id==='lite';
  for(let lx=-21,lidx=0;lx<16;lx+=6,lidx++){
    const slot=(lidx===1||lidx===3||lidx===5);   // the 3 real-light slots among the 7 lamp fixtures
    const lit=gameRandom()<(slot?Math.min(1,PW.lamps*1.6):PW.lamps);
    const li=schoolShell('StripLight',1.4,.09,.24,MAT.rail);
    li.position.set(lx,y+FH-.2,0);L.add(li);
    const diffuser=profile(1.15,.018,.13,lit?MAT.lamp:MAT.lampOff);
    diffuser.position.set(lx,y+FH-.208,0);L.add(diffuser);
    if(slot){
      const pl=new THREE.PointLight(0xffe6b8,lit?PW.white:0,12,1.9);
      pl.position.set(lx,y+FH-0.5,0);L.add(pl);
      if(lit&&gameRandom()<PW.flicker){pl.userData.flicker=true;pl.userData.base=pl.intensity;world.flicker=world.flicker||[];world.flicker.push(pl);}
    }
  }
  // red emergency slot · always present (a fixed light inventory), lit by the power profile
  const er=new THREE.PointLight(0xff2211,PW.red,PW.alarm?11:8,2);
  er.position.set(PW.alarm?-4:rand(-20,10),y+FH-0.7,PW.alarm?0:rand(-1,1));L.add(er);
  if(PW.alarm){er.userData.base=PW.red;(world.alarms=world.alarms||[]).push(er);}
  // room slot (green): the CCTV terminal on F2 claims it; extraction beacon on the roof; 0 elsewhere
  const room=new THREE.PointLight(0x59ff7a,f===2?3:0,7,2);room.position.set(-5,y+2.2,-4.2);L.add(room);
  // spot + directional slots: the roof's helicopter beam and moon/sun claim them; 0 elsewhere
  const slotSpot=new THREE.SpotLight(0xfff2cc,0,60,0.32,0.5,1.2);
  slotSpot.position.set(20,y+FH-0.3,1.2);L.add(slotSpot,slotSpot.target);slotSpot.target.position.set(0,y,0);
  const slotDir=new THREE.DirectionalLight(0x8fa8ff,0);
  slotDir.position.set(-40,y+60,-60);L.add(slotDir,slotDir.target);slotDir.target.position.set(0,y,0);
  (world.slotLights=world.slotLights||[]).push({floor:f,room,spot:slotSpot,dir:slotDir});
  // ---- corridor dressing: ceiling pipes, scattered papers
  for(const pz of [-1.02,1.02]){
    const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,39,8),MAT.metal);
    pipe.rotation.z=Math.PI/2;pipe.position.set(-4,y+FH-0.34,pz);L.add(pipe);
  }
  if(!LITE){
    const paperGeo=hgeo('paper',()=>new THREE.PlaneGeometry(0.24,0.34));
    for(let i=0;i<irand(3,6);i++){
      const pp=new THREE.Mesh(paperGeo,MAT.paper);
      pp.rotation.x=-Math.PI/2;pp.rotation.z=rand(0,TAU);
      pp.position.set(rand(-22,14),y+0.015,rand(-1.4,1.4));L.add(pp);
    }
  }
  // wayfinding: a BRIGHT painted arrow trail leading to the stairwell arch
  for(const ax of [-21,-16,-11,-6,-1,4,9,13]){
    const ar=new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.6),MAT.arrow);
    ar.rotation.x=-Math.PI/2;ar.rotation.z=-Math.PI/2;   // tip (+Y of the texture) turned to point EAST (+x), toward the stairwell
    ar.position.set(ax,y+0.02,0);L.add(ar);
  }
  // glowing portal frame around the tower archway · the way up is impossible to miss
  const archM=new THREE.MeshStandardMaterial({color:0x0d2010,emissive:0x2fbf5f,emissiveIntensity:1.3*PW.exit});
  const arch=schoolShell('PortalTrim',3.6,2.4,.158,archM);
  arch.rotation.y=-Math.PI/2;arch.position.set(16.06,y,.2);L.add(arch);
  const archL=new THREE.PointLight(0x59ff7a,6*PW.exit,8,1.8);archL.position.set(15.4,y+2.1,0.2);L.add(archL);
  signOn(f,16.13,y+2.85,0.2,-Math.PI/2,TEX.sign(T('sg_allfloors'),'#06180a','#59ff7a'),2.4,0.5,EXIT_GLOW);
  // the elevator: in the stair tower, on its south wall, facing you as you come through the arch
  {
    const EX=ELEV.x,EZ=TOW.z0+0.12;   // the wall's inner face (walls are 0.24 m thick)
    const frame=schoolShell('PortalTrim',1.9,2.45,.158,MAT.dark);
    frame.position.set(EX,y,EZ+.095);L.add(frame);
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.2),MAT.metal);panel.position.set(EX,y+1.1,EZ+0.13);L.add(panel);
    const seam=new THREE.Mesh(new THREE.PlaneGeometry(0.04,2.2),MAT.dark);seam.position.set(EX,y+1.1,EZ+0.16);L.add(seam);
    const btn=schoolShell('CallPlate',.12,.26,.035,MAT.dark);
    btn.position.set(EX+1.15,y+1.07,EZ+.015);L.add(btn);
    signOn(f,EX,y+2.68,EZ+0.04,0,TEX.sign(T('sg_elev'),'#200','#ff5050'),1.5,0.28);
    signOn(f,EX,y+2.3,EZ+0.19,0,TEX.sign(T('sg_ooo'),'#200','#ff5050'),1.15,0.22);
  }
  // ---- rooms
  const dN=8.4,dS=8.4;
  const rooms=[
    {key:'N1',x0:-24,x1:-9,z0:1.6,z1:1.6+dN},
    {key:'N2',x0:-9,x1:3,z0:1.6,z1:1.6+dN},
    {key:'N3',x0:3,x1:16,z0:1.6,z1:1.6+dN},
    {key:'S1',x0:-24,x1:-10,z0:-1.6-dS,z1:-1.6},
    {key:'S2',x0:-10,x1:2,z0:-1.6-dS,z1:-1.6},
    {key:'S3',x0:2,x1:16,z0:-1.6-dS,z1:-1.6},
  ];
  const names=[...ROOM_NAMES()[themeOf(f)]];
  const layout={rooms:[],corridor:{x0:-24,z0:-1.6,x1:16,z1:1.6},tower:{x0:TOW.x0,z0:TOW.z0,x1:TOW.x1,z1:TOW.z1}};
  const winM=new THREE.MeshStandardMaterial({color:0x0c1420,emissive:MD.winE,emissiveIntensity:MD.winI*PW.win});
  const northDoorXs=[];   // door-label signs live on the same wall/z as the stairs wayfinding signs below · track them so the two never overlap
  for(const r of rooms){
    // front wall with 1-2 doors
    const frontZ=r.z0>0?r.z0:r.z1;
    // Keep the security room's first entrance aligned with the CCTV approach.
    // An open leaf across the tray can otherwise isolate the terminal.
    const dx1=f===2&&r.key==='S2'?rand(-5.8,-4.8):rand(r.x0+2.5,r.x1-2.5);
    const doorXs=[dx1];
    if(r.x1-r.x0>11&&gameRandom()<0.7){
      const dx2=dx1>=(r.x0+r.x1)/2?rand(r.x0+2,r.x0+4.5):rand(r.x1-4.5,r.x1-2);
      if(Math.abs(dx2-dx1)>2.2)doorXs.push(dx2);
    }
    // front wall: always built · full-height pieces between the doorways + a lintel over each gap.
    // (Before, a second door rolled too close to the first skipped the WHOLE wall: an open room.)
    const stairLibrary=!!world.stairRun&&f===0&&r.key==='S3';
    const extraExit=stairLibrary&&doorXs.length===1;
    if(stairLibrary)doorXs.splice(0,doorXs.length,exits.west,exits.east);
    doorXs.sort((p,q)=>p-q);
    let wx=r.x0;
    for(const dx of doorXs){
      if(dx-0.85-wx>0.05)addWall(f,wx,frontZ,dx-0.85,frontZ);
      addWall(f,dx-0.85,frontZ,dx+0.85,frontZ,{y:y+2.25,h:FH-2.25});
      wx=dx+0.85;
    }
    if(r.x1-wx>0.05)addWall(f,wx,frontZ,r.x1,frontZ);
    (world.frontWalls=world.frontWalls||[]).push({f,key:r.key,x0:r.x0,x1:r.x1,z:frontZ,doors:doorXs.slice()});
    // side divider walls between rooms
    addWall(f,r.x0,frontZ,r.x0,r.z0>0?r.z1:r.z0);
    // doors (1.6m leaf in a 1.7m gap · comfortable to walk through; swing into the room)
    for(const dx of doorXs){
      const d=new DoorC(f,dx-0.8,frontZ,1.6,'x',{label:'Open door',swing:r.z0>0?1:-1,creaky:extraExit&&dx===exits.east?true:undefined});
      d.room=r.key;(r.doors??=[]).push(d);
      if(f===5&&r.key==='S1')d.safe=true;
      r.door=d;
      const sz=r.z0>0?frontZ-0.14:frontZ+0.14;
      signOn(f,dx,y+2.5,sz,r.z0>0?Math.PI:0,TEX.sign(names[layout.rooms.length%names.length],'#15151a','#b9b1a4'),1.7,0.34);
      if(r.z0>0)northDoorXs.push(dx);
    }
    if(r.x1-r.x0>10&&gameRandom()<0.5){ // internal partition for maze feel
      // never let the partition land in a doorway (it would split the gap and seal the room)
      const zBack=r.z0>0?r.z1:r.z0;
      let px=null;
      for(let t=0;t<12;t++){
        const cand=rand(r.x0+4,r.x1-4);
        if(doorXs.every(dx=>Math.abs(cand-dx)>1.5)){px=cand;break;}
      }
      if(px!==null&&!stairLibrary){
        const zEnd=(r.z0+zBack)/2+(r.z0>0?rand(0,2):-rand(0,2));
        addWall(f,px,r.z0,px,zEnd);
      }
    }
    // windows on the outer wall (night glow / daylight)
    const outerZ=r.z0>0?10:-10;
    for(let wx of [lerp(r.x0,r.x1,0.3),lerp(r.x0,r.x1,0.7)]){
      const win=new THREE.Mesh(new THREE.PlaneGeometry(2.0,1.3),winM);
      win.position.set(wx,y+1.9,outerZ+(r.z0>0?-0.22:0.22));
      win.rotation.y=r.z0>0?Math.PI:0;
      L.add(win);
      const frame=schoolShell('WindowFrame',2.2,1.5,.094,MAT.rail);
      frame.position.set(wx,y+1.15,outerZ+(r.z0>0?-.24:.24));L.add(frame);
    }
    furnishRoom(f,r,names[0]);
    layout.rooms.push({key:r.key,doors:r.doors,door:r.door,bloody:r.bloody,x0:r.x0,z0:r.z0,x1:r.x1,z1:r.z1,name:names[layout.rooms.length%names.length]});
    world.roomDoor[f+':'+r.key]=r.door;
  }
  world.layout.push(layout);
  // stairs wayfinding signs: same wall/z as the room door labels above, so skip any anchor that would overlap one
  for(const sx of [-20,-12,-4,4,11]){
    if(northDoorXs.some(dx=>Math.abs(dx-sx)<1.7))continue;
    signOn(f,sx,y+2.15,1.46,Math.PI,TEX.sign(T('sg_stairs_to'),'#06180a','#59ff7a'),1.7,0.34,EXIT_GLOW);
  }
  if(f===5){const s=rooms.find(r=>r.key==='S1');world.safe={f,x0:s.x0,x1:s.x1,z0:s.z0,z1:s.z1};}
  // special rooms go in BEFORE loot, so nothing spawns inside their desks and machines
  if(f===0)specialEntrance(L,y);
  if(f===2)specialCCTV(L,y);
  if(f===4){specialServer(L,y);specialElectrical(L,y);}
  if(f===5)specialHideout(L,y);
  if(f===3)supplyRoom(f,rooms.find(r=>r.key==='N1'),'sg_storage',5);
  if(f===5)supplyRoom(f,rooms.find(r=>r.key==='N3'),'sg_armory',6);
  if(f===3)signOn(3,-9,y+2.5,1.46,Math.PI,TEX.sign(T('sg_wentup'),'#0a1a0d','#59ff7a'),2.2,0.5);
  if(f===4)signOn(4,-9,y+2.5,1.46,Math.PI,TEX.sign(T('sg_notsame'),'#200','#ff5050'),2.6,0.42);
  if(f===5)signOn(5,12,y+2.5,1.46,Math.PI,TEX.sign(T('sg_infir'),'#101020','#59ff7a'),2,0.44);
  if(f===CFG.FLOORS-1)specialTop(L,y);
  pruneFurniture();
  // Choose closures per room so a second entrance cannot bypass a locked refuge.
  const questRoom=r=>(f===2&&r.key==='S2')||(f===4&&['S1','S3'].includes(r.key))||(f===5&&r.key==='S1')||(f===3&&r.key==='N1')||(f===5&&r.key==='N3');
  let boardedN=0;
  for(const r of rooms){
    if(boardedN>=2)break;
    if(!questRoom(r)&&gameRandom()<.25&&f>0){
      r.sealed=true;boardedN++;
      for(const d of r.doors){
        if(r.bloody)d.attachLock();
        else{d.boarded=true;d.attachBoards(-d.swing);}
      }
      // Optional supplies are generated once, never on release.
      if(gameRandom()<0.6)spawnSupply(pick(['battery','flare']),f,r.x0+1,r.x1-1,Math.min(r.z0,r.z1)+1,Math.max(r.z0,r.z1)-1);
    }
  }
  // ---- regular pickups (more supplies in lite) · resting on open floor
  const X0=-22.5,X1=14.5,Z0=-9,Z1=9;
  const nB=Math.max(2,Math.round(irand(2,4)*MD.loot));
  for(let i=0;i<nB;i++)spawnSupply('battery',f,X0,X1,Z0,Z1);
  spawnSupply('medkit',f,X0,X1,Z0,Z1);
  if(gameRandom()<MD.loot-0.9)spawnSupply('medkit',f,X0,X1,Z0,Z1);
  if(f>=3)for(let i=0;i<Math.round(irand(1,2)*MD.loot);i++)spawnSupply('flare',f,X0,X1,Z0,Z1);
  if(f>=2)for(let i=0;i<irand(1,2);i++)spawnSupply('ammo',f,X0,X1,Z0,Z1);
  // The concrete slabs occlude adjacent interiors away from the stairwell.
  // Debris and fixed trim share geometry. Keep batches per floor for layer culling.
  batchKit(L,'Debris');
  batchKit(L,'WindowFrame');
  // Keep slabs, stairs, all lights and mobile actors on the default layer.
  for(let i=interiorStart;i<L.children.length;i++){
    const root=L.children[i];
    if(root.position.x>=CFG.TOWER.x0)continue;
    root.traverse(o=>{if(o.isMesh||o.isSprite)o.layers.set(f+1);});
  }
  mergeStaticTree(L);
  // ---- zombies · encounter escalation: floors 1-2 keep a lone drifter each (plus the
  // scripted first contact), then density climbs with height. Ji-eun's room stays empty.
  let zCount;
  if(MD.jumpscares){
    if(f<=1)zCount=1;
    else if(f<=3)zCount=irand(2,3)+Math.floor(f*0.4);
    else if(f===6)zCount=irand(1,2);            // Floor 6: unnaturally quiet. On purpose.
    else zCount=irand(3,4)+Math.floor(f*0.6);
  }else zCount=irand(3,4)+Math.floor(f*0.55);
  const sceneSpot=MD.blood&&f===4?feedingSpot(f,rooms.filter(r=>!r.sealed&&!questRoom(r))):null;
  const zRooms=rooms.filter(r=>!r.sealed&&!(f===5&&r.key==='S1'));
  for(let i=0;i<zCount;i++){
    const r=pick(zRooms);
    let type='shambler';
    const roll=gameRandom();
    if(f>=2&&roll<0.22)type='runner';
    else if(f>=5&&roll<0.38)type='brute';
    else if(f>=4&&roll<0.54)type='crawler';
    else if(f>=3&&roll<0.66)type='screamer';
    const s=randSpot(f,r.x0+1.3,r.x1-1.3,Math.min(r.z0,r.z1)+1.3,Math.max(r.z0,r.z1)-1.3,20)||[(r.x0+r.x1)/2,(r.z0+r.z1)/2];
    if(i===0&&sceneSpot){
      const {x,z,room}=sceneSpot,scale=ZTYPES.crawler.scale;
      const feeder=spawnZombie(f,x-.81*scale,z+.2127*scale,'crawler',room);
      const victim=V2.cloneProp('fallen_student',{ground:false,scale});
      V2.defer('fallen_student',()=>{
        if(feeder.dead||feeder.state==='chase')return;
        const body=V2.cloneProp('fallen_student',{ground:false,scale});
        body.position.set(x,y,z);L.add(body);
        if(feeder.body.charKey==='crawler'){
          feeder.feedPhase=1;feeder.feedStart=G.time;
          feeder.yaw=feeder.g.rotation.y=-Math.PI/2;
          V2.feedPose(feeder.body,0,0);
        }
      });
      if(victim){
        victim.position.set(x,y,z);L.add(victim);
        decal(f,x-.08,z+.24,.51,MAT.bloodPool,1.8);
      }
      if(victim&&feeder.body.charKey==='crawler'||!IS_BROWSER){
        feeder.feedPhase=1;feeder.feedStart=0;
        feeder.yaw=feeder.g.rotation.y=-Math.PI/2;
        V2.feedPose(feeder.body,0,0);
      }
      continue;
    }
    // Keep a drifter in the hall even while the classroom doors are shut.
    const radius=ZR*ZTYPES[type].scale+.04;
    const valid=(x,z)=>freeSpot(f,x,z,radius)&&!inSafeRoom(f,x,z)&&!sealedRoom(f,x,z)&&
      !(f===0&&x>12&&z<-6.7||f===4&&x<-19&&z<-6)&&
      !(sceneSpot&&dist2(x,z,sceneSpot.x-.5,sceneSpot.z)<4);
    if((i===zCount-1&&f>=2&&f<=5)||!valid(...s)){
      for(let j=0;j<36;j++){
        const x=-22+((G.seed+i*7+f*11+j)%30);
        if(valid(x,0)){s[0]=x;s[1]=0;break;}
      }
    }
    if(world.stairRun&&f===0&&i===0){
      // Use the existing drifter. No extra attacker is spawned at the player's exit.
      world.stairRun.assign(spawnZombie(0,15.24,0,'shambler',null));
    }else if(world.stairRun&&f<2&&s[0]>2){
      const side=zRooms.find(q=>q.key==='N1')||zRooms.find(q=>q.key==='S1');
      const [x,z]=nearFree(f,-17+i,side.z0>0?6:-6);
      spawnZombie(f,x,z,type,side);
    }else spawnZombie(f,s[0],s[1],type,r);
  }
  pruneDoorBlockers(f);
}

function feedingSpot(f,rooms){
  // Look just past a door swing in an unsealed dark lab. No props or pickups in the footprint.
  for(const reserve of [false,true])for(let i=0;i<rooms.length;i++){
    const room=rooms[(i+(G.seed>>>0))%rooms.length];
    for(const d of room.doors)for(const offset of [0,1.5,-1.5,3,-3,4.5,-4.5]){
      const x=doorPoint(d).x+offset+.5,z=d.swing*4.24;
      if(x-2<room.x0||x+1>room.x1)continue;
      if(world.items.some(it=>it.f===f&&dist2(x-.55,z,it.g.position.x,it.g.position.z)<2.4))continue;
      if(reserve&&!boxHitsWall(f,x-.55,z,2.7,2.7))clearArea(f,x-.55,z,1.85);
      if(!freeSpot(f,x-.55,z,1.28))continue;
      return {room,x,z};
    }
  }
}

/* ---------- special rooms ---------- */
/* an ammo room: steel shelving on the back wall, a green sign, ammo boxes (+ a medkit) on the floor */
function supplyRoom(f,r,signKey,nAmmo){
  if(!r)return;
  const y=f*CFG.FH,north=r.z0>0;
  const backZ=north?r.z1:r.z0,frontZ=north?r.z0:r.z1;
  const cx=(r.x0+r.x1)/2;
  clearArea(f,cx,backZ+(north?-0.8:0.8),2.2);
  schoolProp('SupplyShelf',f,cx,backZ+(north?-.36:.36),3.2,1.8,.45,MAT.locker,true,north?Math.PI:0);
  for(const d of world.doors){
    if(d.f!==f||d.room!==r.key)continue;
    const dx=d.g.position.x+0.8;
    signOn(f,dx,y+2.5,north?frontZ-0.16:frontZ+0.16,north?Math.PI:0,TEX.sign(T(signKey),'#0a1a0d','#59ff7a'),1.8,0.36,EXIT_GLOW);
  }
  const zA=Math.min(r.z0,r.z1)+1,zB=Math.max(r.z0,r.z1)-1;
  for(let i=0;i<nAmmo;i++)spawnSupply('ammo',f,r.x0+1,r.x1-1,zA,zB);
  spawnSupply('medkit',f,r.x0+1,r.x1-1,zA,zB);
  spawnSupply('battery',f,r.x0+1,r.x1-1,zA,zB);
}
function specialEntrance(L,y){
  // sealed main entrance + reception + janitor closet in S3
  signOn(0,-23.84,2.2,0,Math.PI/2,TEX.sign(T('sg_entrance'),'#200','#ff5050'),2.2,0.55);
  schoolProp('Reception',0,-22.6,1.15,1.6,.9,.7,MAT.desk);
  // co-op: one flashlight per survivor, so nobody is left in the dark
  const copies=G.mp?4:1;
  for(let i=0;i<copies;i++)new Pickup('flashlight',0,-23.17+i*.38,y+.9,1.15,{surfaceHeight:.9,id:i===0?'story-flashlight':'story-flashlight'+(i+1)});
  // janitor closet: x[12.2,16] z[-10,-6.8], doorway in the west wall, boarded from the hall side
  addWall(0,12.2,-10,12.2,-9.3);
  addWall(0,12.2,-7.9,12.2,-6.8);
  addWall(0,12.2,-9.3,12.2,-7.9,{y:y+2.25,h:CFG.FH-2.25});
  addWall(0,12.2,-6.8,16,-6.8);   // north wall: the closet used to be open from the room behind it
  new DoorC(0,12.2,-9.35,1.5,'z',{boarded:true,kick:true,swing:1,boardSide:-1,id:'jan-door'});
  clearArea(0,14.1,-8.4,2.4);   // classroom desks must not end up inside the closet
  for(let i=0;i<(G.mp?4:1);i++)new Pickup('crowbar',0,14.05+i%2*.96,y+.12,-8.6+Math.floor(i/2)*.68,{id:i===0?'story-crowbar':'story-crowbar'+(i+1)});
  schoolProp('Locker',0,15.4,-9.4,.6,1.8,.5,MAT.locker,true);
  decal(0,11.3,-8.5,.65,pick(MAT.blood));
  world.f0door=world.roomDoor['0:S2'];
  if(world.stairRun){
    // Keep the choice visible from the store room and preserve both door swings.
    for(let z=-8.6;z< -3.3;z+=.75)clearArea(0,10.84,z,.71);
    for(let x=5.15;x<14;x+=.55)clearArea(0,x,-4.52,.97);
    for(const x of [exits.west,exits.panel,exits.east])clearArea(0,x,-2.82,1.16);
    world.stairRun.addSigns();
  }
}
function backupTray(){
  const tray=new THREE.Group();
  const surface=profile(2.34,.06,.87,MAT.rail);
  surface.position.set(0,.85,1.135);tray.add(surface);
  for(const x of [-1.08,1.08]){
    const leg=new THREE.Mesh(new THREE.CylinderGeometry(.036,.045,.82,10),MAT.metal);
    leg.position.set(x,.41,1.39);tray.add(leg);
  }
  const socket=(name,x,y,z,rotationXYZ)=>{
    const node=new THREE.Group();node.name='Socket'+name;
    node.position.set(x,y,z);node.userData.rotationXYZ=rotationXYZ;tray.add(node);
  };
  for(let i=0;i<4;i++){
    socket('Pickup'+(i+1),.329+i%2*.54,.88,i<2 ? 0.925:1.331,[0,Math.PI/2,Math.PI/2]);
    socket('Ammo'+(i+1),-.981+i%2*.259,.88,i<2 ? 0.974:1.246);
  }
  socket('Note',-.345,.88,1.152,[-Math.PI/2,0,0]);
  const clip=profile(.14,.027,.19,MAT.dark);
  clip.position.set(0,.8935,.905);tray.add(clip);
  socket('Red',0,.907,.919,[-Math.PI/12,0,0]);
  return tray;
}
function mountSwitch(proxy,prefix,f,x,z,depth){
  const rig=V2.kitPart('security_kit',prefix+'Switch')||new THREE.Group();
  rig.userData.noMerge=true;
  const [,height,offset]=rig.userData.floorOffset||[0,prefix==='Sub' ? 0.85:1.25,prefix==='Main' ? 0.365:.369];
  rig.position.set(0,height-.8,depth??offset);proxy.add(rig);
  let mesh=rig.getObjectByName(prefix+'Lever'),indicator=rig.getObjectByName(prefix+'Indicator');
  if(!mesh){
    const housing=profile(.39,.66,.15,MAT.dark);housing.position.z=.075;
    mesh=new THREE.Group();mesh.position.z=.15;mesh.userData={off:.68,on:-.68};
    const arm=profile(.05,.04,.22,MAT.rail);arm.position.z=.11;
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.25,12),MAT.metal);
    grip.rotation.z=Math.PI/2;grip.position.z=.22;mesh.add(arm,grip);
    indicator=new THREE.Mesh(new THREE.SphereGeometry(.03,10,6),MAT.rail);
    indicator.position.set(.1,.22,.15);rig.add(housing,mesh,indicator);
  }
  indicator.material=new THREE.MeshStandardMaterial({color:0x333333,emissiveIntensity:1.8});
  mesh.matrixAutoUpdate=true;
  const bk={mesh,indicator:indicator.material,f,x,z};
  V2.defer('security_kit',()=>{
    const model=V2.kitPart('security_kit',prefix+'Switch');
    const lever=model?.getObjectByName(prefix+'Lever'),lens=model?.getObjectByName(prefix+'Indicator');
    if(!lever||!lens||!rig.parent||holdAct?.mesh===mesh)return;
    lens.material=bk.indicator;
    lever.matrixAutoUpdate=true;
    lever.rotation.x=mesh.rotation.x;
    rig.clear();rig.add(model);
    bk.mesh=lever;
  });
  setSwitch(bk,false);return bk;
}
function setSwitch(bk,on){
  bk.mesh.rotation.x=on?bk.mesh.userData.on:bk.mesh.userData.off;
  bk.indicator.emissive.setHex(on?0x22ff66:bk===world.override?0xff9900:0xff3021);
}
function overrideSign(){return TEX.sign(T('sg_override'),'#1b1914','#ffcd5a');}
// The wall return faces the aisle. Reserve a standing spot beyond the handle
// and outside every generated S2 door swing. Recess it if both ends are busy.
function mountOverride(y){
  const doors=world.doors.filter(d=>d.f===2&&d.room==='S2');
  const furniture=new Set(world.furn?.map(b=>b.col));
  const clear=(x,z)=>doors.every(d=>Math.hypot(x-d.g.position.x,z+1.22-d.g.position.z)>d.len+.48)
    &&!world.cols[2].some(c=>!c.off&&!furniture.has(c)&&c.y0<y+2.2&&c.y1>y+.05&&
      x+.49>c.x0&&x-.49<c.x1&&z+1.65>c.z0&&z-.24<c.z1);
  for(const face of [-4.15,-5.25])for(const x of [-3.28,-6.72,-2.32,-7.68]){
    if(!clear(x,face))continue;
    clearArea(2,x,face+.7,1.22);
    addKeepClear(2,x,face+.7,1,2);
    const wall=addBox(2,x,y+CFG.FH/2,face-.11,.94,CFG.FH,.22,MAT.wall,{los:true});
    const back=profile(.84,1.22,.05,MAT.rail);
    back.position.set(0,1.41-CFG.FH/2,.135);wall.add(back);
    for(const dx of [-.37,.37])for(const dy of [-.55,.55]){
      const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.021,.021,.018,6),MAT.metal);
      bolt.rotation.x=Math.PI/2;bolt.position.set(dx,dy,.03);back.add(bolt);
    }
    const mount=new THREE.Group();
    mount.position.set(0,.9-CFG.FH/2,.16);wall.add(mount);
    const panel=world.override=mountSwitch(mount,'Override',2,x,face+.44,0);
    panel.sign=signOn(2,x,y+1.84,face+.06,0,overrideSign(),.8,.19,EXIT_GLOW);
    // Keep the lens color readable under a point-blank flashlight.
    panel.indicator.color.setHex(0x020202);
    panel.indicator.metalness=1;
    setSwitch(panel,false);
    return;
  }
  throw new Error('No clear Floor 2 shutter override mount');
}
function specialCCTV(L,y){
  // S2 = CCTV & POWER (x[-10,2] z[-10,-1.6]) - FLOOR 2
  world.roomDoor['2:S2'].label='CCTV & POWER';
  // diesel generator
  const gen=addBox(2,0.8,y+0.8,-8.8,1.4,1.6,1.0,MAT.gen,{los:true});
  gen.userData.noMerge=true;
  const dg=V2.cloneProp('diesel_generator',{ground:true,scale:1.15});
  if(dg)V2.fitQuarterTurn(dg,1.4,1);
  dress(gen,dg||schoolShell('Generator',1.4,1.6,1,MAT.gen),1.6);
  V2.defer('diesel_generator',()=>{
    const model=V2.cloneProp('diesel_generator',{ground:true,scale:1.15});
    V2.fitQuarterTurn(model,1.4,1);
    gen.remove(gen.children[0]);dress(gen,model,1.6);
  });
  world.breakers.main=mountSwitch(gen,'Main',2,.8,-8.25,dg?undefined:.5);
  clearArea(2,.8,-7.2,1.4);clearArea(2,-5,-3.4,1.9);
  // Three CRTs carry four CCTV feeds.
  world.termMons=[];
  const deskBox=addBox(2,-5,y+.4,-5.5,2.4,.8,1.36,MAT.desk);
  deskBox.userData.noMerge=true;
  // A separate low collider follows the tray without changing the console origin.
  addBox(2,-5,y+.44,-4.365,2.34,.88,.87,MAT.proxy);
  const feedPlane=(parent,floor,x,y,z,w,h,yaw=0)=>{
    const geo=new THREE.PlaneGeometry(w,h);
    // Four atlas quadrants. Keep the sampler inside each tile at the edges.
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,((floor%2)+.004+.992*uv.getX(i))/2,
      ((floor>>1)+.007+.986*uv.getY(i))/2);
    const screen=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x121b19,toneMapped:false}));
    screen.position.set(x,y,z);screen.rotation.y=yaw;
    screen.userData.cctv={floor};
    parent.add(screen);world.termMons.push(screen);
  };
  const mountConsole=()=>{
    const cc=V2.cloneProp('cctv_console',{ground:true,scale:1.25});
    if(cc){
      // The console bezel faces raw +X. Stack two channels in the middle CRT.
      cc.rotation.y=-Math.PI/2;dress(deskBox,cc,.8);
      for(const [floor,z,y,h] of [[0,.48,1.425,.27],[1,-.04,1.495,.13],[2,-.04,1.355,.13],[3,-.535,1.425,.27]]){
        feedPlane(cc,floor,-.012,y,z,.35,h,Math.PI/2);
      }
    }else{
      dress(deskBox,schoolShell('TeacherDesk',2.4,.9,1.3,MAT.desk),.8);
      for(let i=-1;i<=1;i++){
        const mon=V2.kitPart('security_kit','TerminalCRT')||profile(.62,.5,.4,MAT.dark);
        mon.position.set(i*.72,.75,-.18);deskBox.add(mon);
        const [x,cy,z,w,h]=mon.userData.screen||[0,.02,.202,.5,.338];
        if(i)feedPlane(mon,i<0?0:3,x,cy,z,w,h);
        else for(const floor of [1,2])feedPlane(mon,floor,x,cy+(1.5-floor)*h/2,z,w,h*.48);
      }
    }
  };
  mountConsole();
  V2.defer('cctv_console',()=>{
    const map=world.termMons[0]?.material.map;
    deskBox.clear();world.termMons=[];
    mountConsole();
    if(map)for(const screen of world.termMons)screen.material.map=map;
  });
  world.terminal={f:2,x:-5,z:-4.1};
  mountOverride(y);
  const tray=V2.kitPart('security_kit','DisplayTray')||backupTray();
  markNoMerge(tray);
  V2.defer('security_kit',()=>{
    const model=V2.kitPart('security_kit','DisplayTray');
    if(model){model.position.copy(tray.position);tray.removeFromParent();L.add(model);}
  });
  tray.position.set(-5,y,-5.5);L.add(tray);
  tray.updateWorldMatrix(true,true);
  const socket=name=>{
    const node=tray.getObjectByName('Socket'+name);
    const {x,y:height,z}=node.getWorldPosition(new THREE.Vector3());
    return {x,z,surfaceHeight:height-y,onTray:true,...node.userData};
  };
  world.noteMount=socket('Note');
  const place=(type,name,id)=>{
    const mount=socket(name);
    new Pickup(type,2,mount.x,y+mount.surfaceHeight,mount.z,{...mount,id});
  };
  place('card-red','Red','story-card-red');
  for(let i=1;i<=(G.mp?4:1);i++)place('pistol','Pickup'+i,i===1?'story-pistol':'story-pistol'+i);
  for(let i=1;i<=(G.mp?4:1);i++)place('ammo','Ammo'+i,'story-ammo'+i);
  signOn(2,-5,y+2.6,-1.44,0,TEX.sign(T('sg_cctv'),'#101020','#59ff7a'),2.4,0.5,EXIT_GLOW);
}
function specialElectrical(L,y){
  // S3 = ELECTRICAL (x[2,16] z[-10,-1.6]) - utility breaker, FLOOR 4
  const box=addBox(4,9,y+0.8,-9.2,1.2,1.6,0.6,MAT.gen,{los:true});
  box.userData.noMerge=true;
  const eb=V2.cloneProp('electrical_breaker',{ground:true,scale:1.45});
  dress(box,eb||schoolShell('ServerRack',1.2,1.6,.6,MAT.gen),1.6);
  V2.defer('electrical_breaker',()=>{
    box.remove(box.children[0]);
    dress(box,V2.cloneProp('electrical_breaker',{ground:true,scale:1.45}),1.6);
  });
  world.breakers.sub=mountSwitch(box,'Sub',4,9,-8.9,eb?undefined:.31);
  clearArea(4,9,-8.0,1.5);
  signOn(4,9,y+2.5,-1.44,0,TEX.sign(T('sg_elec'),'#101020','#59ff7a'),2,0.44);
}
function specialServer(L,y){
  // S1 inner boarded rack room x[-24,-19] z[-10,-6], doorway in z=-6 wall · FLOOR 4
  addWall(4,-19,-10,-19,-6);
  addWall(4,-24,-6,-21.3,-6);
  addWall(4,-19.9,-6,-19,-6);
  addWall(4,-21.3,-6,-19.9,-6,{y:y+2.25,h:CFG.FH-2.25});
  clearArea(4,-21.5,-8,2.9);
  new DoorC(4,-21.3,-6,1.4,'x',{boarded:true,swing:-1,id:'rack-door'});
  for(let i=0;i<3;i++)schoolProp('ServerRack',4,-23+i*1.3,-9,.8,2.2,.8,MAT.dark,true);
  new Pickup('ammo',4,-21.2,y+0.09,-7.2,{id:'prep-ammo'});   // the blue card itself comes from Mr. Park
  new Pickup('medkit',4,-20.2,y+0.09,-7.3,{id:'prep-med'});
  signOn(4,-17,y+2.5,-1.44,0,TEX.sign(T('sg_server'),'#101020','#59ff7a'),2,0.44);
}
/* Floor 5, room S1: Ji-eun's hiding place · a shelf screens her corner from the doorway */
function specialHideout(L,y){
  clearArea(5,-22.6,-8.4,2.4);
  schoolProp('Bookcase',5,-22.35,-7.35,1.5,1.9,.4,MAT.wallDark,true);
  schoolProp('Locker',5,-19.6,-9.5,.5,1.9,.9,MAT.locker,true);
}
function specialTop(L,y){
  const topF=CFG.FLOORS-1;
  stairPanel(topF,15.838,2.85,.86,-Math.PI/2,TEX.sign(T('sg_roof'),'#06180a','#59ff7a'),1.48,.36);
}

/* ---------- rooftop ---------- */
// A separate, deterministic scenery stream keeps the school and encounter seeds unchanged.
// A block is 64 x 44 m. Its outer five metres form half of each shared street.
function buildCity(parent){
  const night=MD.sky==='night',random=seededRandom(124),clock={value:0};
  const city=new THREE.Group();city.name='Seowon';city.userData.noMerge=true;parent.add(city);
  world.cityClock=clock;
  const road=makeCanvas(1024,704,(c,w,h)=>{
    const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
    rect(night?'#232837':'#757f8c',0,0,w,h);
    rect(night?'#666677':'#c2c3bd',80,80,w-160,h-160);
    rect(night?'#303746':'#95a59e',84,84,w-168,h-168);
    rect(night?'#141b27':'#718880',114,114,w-228,h-228);
    for(let i=0;i<4;i++){
      c.save();
      c.translate(i===1||i===2?w:0,i>=2?h:0);c.rotate(i*Math.PI/2);
      const len=i%2?h:w;
      rect('#c19142',126,2,len-252,3);
      rect(night?'#88858b':'#d9d6cd',125,74,len-250,2);
      for(let x=144;x<len-130;x+=64)rect('#878590',x,39,29,2);
      for(const x of [95,len-122])for(let y=4;y<74;y+=13)rect('#aba9a1',x,y,27,7);
      if(night)for(let x=0;x<len;x+=len/(i%2?2:4)){
        const y=x?76:0,r=x?120:175,glow=c.createRadialGradient(x,y,0,x,y,r);
        glow.addColorStop(0,'#ffdb92df');glow.addColorStop(.27,'#f6994466');glow.addColorStop(1,'#e16a2200');
        rect(glow,x-r,y-r,2*r,2*r);
      }
      c.restore();
    }
    for(let i=0;i<18000;i++)rect(i%2?'#ffffff0c':'#00000019',random()*w,random()*h,1+random()*4,1);
  });
  // One facade sheet. Tile 0 is a roof, 1 is the school, 2-3 are shop houses,
  // 4-7 are numbered gables, 8-11 are apartment fronts and 12-15 are curtain walls.
  const atlas=makeCanvas(1024,1024,c=>{
    const fill=(color,...args)=>{c.fillStyle=color;c.fillRect(...args);};
    for(let k=0;k<16;k++){
      c.save();c.translate(k%4*256,Math.floor(k/4)*256);
      const office=k>=12,apt=k>=8&&!office,shop=k===2||k===3;
      fill(night?(office?'#101929':shop?'#332e3a':'#30394a'):(office?'#476782':'#cbc8bf'),0,0,256,256);
      if(!k){
        fill(night?'#141d28':'#929fa6',6,6,244,244);
        for(let j=16;j<256;j+=32)fill('#00000025',8,j,240,2);
      }else if(k>=4&&k<8){
        fill(night?'#202737':'#6c839b',32,0,22,256);
        c.fillStyle=night?'#a2acba':'#26344a';c.textAlign='center';
        c.scale(1,.43);c.font='bold 31px sans-serif';c.fillText('서원',152,110);
        c.font='bold 59px sans-serif';c.fillText(97+k,152,173);
      }else{
        const rows=office?21:apt?13:shop?4:7,cols=office?11:apt?8:shop?5:16;
        const dx=248/cols,dy=248/rows;
        for(let j=0;j<rows;j++){
          const band=office&&random()<.22;
          fill('#00000055',3,4+(j+1)*dy-2,250,2);
          for(let i=0;i<cols;i++){
            const x=4+i*dx,y=4+j*dy;
            const lit=random()<(band?.8:k===1?.09:office?.22:.32);
            const light=['#ffca80','#fae2ac','#fc9754','#91d4f6','#b8cbd7'][Math.floor(random()*5)];
            fill(night?(lit?light:'#0c1321'):'#486079',x+2,y+2,dx-4,dy*.64);
            fill('#10192b88',x+dx*.56,y+2,1,dy*.64);
            if(apt&&(i+j%2)%3!==1){
              fill('#1c243399',x,y+dy*.51,dx,dy*.38);
              fill(night?'#52617a':'#dededa',x,y+dy*.78,dx,2);
            }
          }
        }
        if(shop||k===1){
          fill(k===1?'#17263b':k===2?'#a53727':'#106474',12,shop?177:8,232,shop?36:23);
          c.fillStyle='#ffecc4';c.textAlign='center';c.font='bold '+(shop?29:20)+'px sans-serif';
          c.fillText(k===1?'서 원 고 등 학 교':k===2?'서원 약국':'편의점 24',128,shop?205:27);
        }
        if(office)fill(k%2?'#6da8be':'#c28a67',5,5,246,2);
      }
      c.restore();
    }
  });
  const haze=night?'vec3(.205,.282,.424)':'vec3(.74,.85,.95)';
  // Sample painted sRGB colours directly in display space, independent of indoor fog and lights.
  function surface(canvas,ground){
    const map=new THREE.CanvasTexture(canvas);
    if(ground)map.wrapS=map.wrapT=THREE.RepeatWrapping;
    if(!ground)map.anisotropy=2;
    const material=new THREE.ShaderMaterial({
      uniforms:{sheet:{value:map}},
      vertexShader:`
        varying vec2 st;
        varying float mist, shade;
        #ifdef USE_INSTANCING
          attribute vec3 facade;
        #endif
        void main(){
          vec4 p=vec4(position,1.);
          #ifdef USE_INSTANCING
            p=instanceMatrix*p;
            float tile=abs(normal.y)>.5?0.:(abs(normal.x)>.5?facade.y:facade.x);
            st=(vec2(mod(tile,4.),3.-floor(tile/4.))+.01+uv*.98)*.25;
            shade=facade.z*(1.-.3*abs(normal.x)+.12*normal.z+.22*normal.y);
          #else
            st=uv*17.;
            shade=1.;
          #endif
          vec4 eye=modelViewMatrix*p;
          mist=smoothstep(24.,255.,length(eye.xyz));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        varying vec2 st;
        varying float mist, shade;
        uniform sampler2D sheet;
        void main(){
          gl_FragColor=vec4(mix(texture2D(sheet,st).rgb*shade,${haze},mist),1.);
        }`
    });
    material.map=map; // texture upload and reset disposal use the same registry as built-in materials
    return material;
  }
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(64*17,44*17,34,34),surface(road,true));
  ground.renderOrder=1;ground.rotation.x=-Math.PI/2;ground.position.y=-.08;city.add(ground);
  const blocks=[],effects=[];
  const box=(x,z,y,w,d,h,front=0,end=front,tint=1)=>blocks.push([x,y+h*.5,z,w,h,d,front,end,tint]);
  const fx=(x,y,z,w,h,type,offset=0)=>effects.push([x,y,z,w,h,1,type,random()*12,offset]);
  // Outward-facing perimeter walls skirt the real plates without spanning the stair cutout.
  for(const side of [-1,1]){
    box(0,side*10.15,-.08,48.45,.15,CFG.ROOF_Y-.21,1,1);
    box(side*24.15,0,-.08,.15,20.15,CFG.ROOF_Y-.21,1,1);
  }
  // A solid belt spans the stair cutout. Its top would hide the whole
  // descending flight whenever the roof group enters the render set.
  for(let j=1;j<CFG.FLOORS;j++){
    const y=j*CFG.FH-.28;
    for(const side of [-1,1]){
      box(0,side*10.25,y,48.65,.15,.26,0,0,1.8);
      box(side*24.25,0,y,.15,20.35,.26,0,0,1.8);
    }
  }
  for(let i=-4;i<=4;i++)for(let j=-6;j<=6;j++){
    const cx=i*64,cz=j*44,r=Math.hypot(cx,cz);
    if(r<112){
      // Sodium lamps on the kerb, directly over the painted pools.
      for(const side of [-1,1])for(const offset of [-16,0,16]){
        const x=cx+offset,z=cz+side*17;
        box(x,z,-.08,.13,.13,4.55);
        box(x,z,4.47,.18,1.5,.14,0,0,1.5);
        box(x,z+side*.58,4.5,.49,.6,.22,0,0,night?7:1);
        if(night)fx(x,4.65,z+side*.58,2.7,2.7,9);
      }
    }
    if(!r||r>249)continue;
    for(const side of [-1,1]){
      const x=cx+side*12.8,z=cz+random()*6-3;
      const shop=r<80||r<155&&random()<.3,office=!shop&&r>123&&random()<.62;
      const front=(shop?2:office?12:8)+Math.floor(random()*(shop?2:4));
      const end=shop||office?front:front-4;
      const h=shop?8+random()*8:office?37+random()*52:25+random()*22;
      const w=shop?20+2*Math.sin(z):office?13+random()*7:22,d=shop?19+4*Math.cos(x):office?16+random()*6:13;
      const tint=.72+random()*.46;
      box(x,z,-.08,w,d,h+.08,front,end,tint);
      box(x,z,h,w+.28,d+.28,.38,0,0,1.4);
      box(x-w*.17,z+2,h+.38,w*.42,d*.38,1.6+random()*2);
      if(r<160){
        box(x+w*.32,z-3,h+.38,3.8,4,1.6,0,0,1.7);
        if(!shop&&!office){
          for(const s of [-1,1])box(x+s*5,z,h*.03,4,d+1.3,h*.96,front,0,tint);
        }
      }
      if(!shop&&random()<.66){
        const mast=4+random()*8;
        box(x+3,z,h+.38,.25,.25,mast,0,0,.6);
        box(x+3,z,h+mast*.8,2.1,.22,.19);
        if(night)fx(x+3,h+mast+.4,z,3.8,3.8,0);
      }
    }
  }
  if(night){
    for(const [x,z,size] of [[-16,-22,1],[32,6,1.3],[-32,15,.8],[8,22,1],[-56,22,1.3],
      [32,-61,1.4],[73,-22,1.2],[-32,-81,1.2],[18,66,1.7],[96,46,2],[-96,-26,2],[-63,110,2],[60,-110,2]]){
      fx(x,.03,z,27*size,23*size,1);
      fx(x+3,16*size,z,19*size,33*size,2);
      for(let i=0;i<5;i++)fx(x+(random()-.5)*5,0,z+(random()-.5)*3,5*size,(5+random()*7)*size,3);
    }
    for(const [x,z] of [[13,-21],[-13,23],[31,-10],[-33,-6],[70,21],[-62,-23],[29,65]]){
      const across=Math.abs(z)%44>16;
      box(x,z,.18,across?4.6:2,across?2:4.6,.85,0,0,3.5);
      box(x,z,1.03,across?2.8:1.9,across?1.9:2.8,.74,0,0,.72);
      box(x,z,1.77,across?2.3:1.85,across?1.85:2.3,.1,0,0,4);
      for(const dx of [-1,1])for(const dz of [-1,1]){
        box(x+dx*(across?1.46:.91),z+dz*(across?.91:1.46),0,.54,.54,.63,0,0,.35);
      }
      const offset=Math.sin(z*.13);
      for(let k=0;k<2;k++){
        fx(x,k*.01+.02,z,16,11,4+k,offset);
        fx(x+(across?0:k-.5),2,z+(across?k-.5:0),5,5,6+k,offset);
      }
    }
    // Wrecks and blockades share the existing facade and effects batches.
    for(const [x,z] of [[-16,-22],[32,6],[8,22],[32,-61],[73,-22],[-56,22],[20,-24]]){
      box(x,z,.15,4.4,1.94,.74,0,0,1.75);
      box(x-.32,z,.89,2.4,1.75,.64,0,0,.72);
      for(const side of [-1,1]){
        box(x+1.97,z+.6*side,.59,.26,.36,.24,0,0,5);
        box(x+1.39*side,z,0,.61,2.05,.58,0,0,.32);
      }
    }
    for(const z of [-26,-22,-18]){
      box(30,z,0,.46,3.6,.76,0,0,4);
      for(let i=-1;i<=1;i++)box(30,z+i,.76,.48,.52,.17,0,0,7);
      fx(30,.97,z,3,3,z===-22?6:7);
    }
    for(const z of [-66,-22,22,66])for(let n=0;n<66;n++)fx(random()*32-16,0,z+random()*6-3,1.35,1.55+random()*.4,8);
  }
  function batch(data,geometry,attribute,material){
    geometry.setAttribute(attribute,new THREE.InstancedBufferAttribute(new Float32Array(data.flatMap(a=>a.slice(6))),3));
    const mesh=new THREE.InstancedMesh(geometry,material,data.length),matrix=new THREE.Matrix4();
    data.forEach(([x,y,z,w,h,d],i)=>mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z)));
    city.add(mesh);
  }
  // Submit the nearest walls first to reject hidden fragments on the roof.
  blocks.sort((a,b)=>(a[0]**2+a[2]**2)-(b[0]**2+b[2]**2));
  batch(blocks,new THREE.BoxGeometry(),'facade',surface(atlas,false));
  if(!night)return;
  batch(effects,new THREE.PlaneGeometry(),'cue',cityEffects(clock));
}
// One transparent batch for lamps, street reflections, smoke, flames and moving silhouettes.
function cityEffects(clock){
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    uniforms:{time:clock},
    vertexShader:`
      uniform float time;
      attribute vec3 cue;
      varying vec2 st;
      varying float kind,phase,alpha,strobe;
      void main(){
        kind=cue.x;phase=cue.y;st=uv;strobe=cue.z;
        vec3 center=instanceMatrix[3].xyz;
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        vec2 offset=position.xy*size;
        bool flatPool=kind==1.||kind==4.||kind==5.;
        if(kind==8.){
          center.x=mod(center.x+(1.35+.55*sin(phase))*time+29.,58.)-29.;
          center.z+=.38*sin(time+phase);
          offset.y+=size.y*.5+.09*abs(sin(time*6.+phase));
        }
        if(kind==3.)offset.y+=size.y*.5;
        if(flatPool)center.xz+=offset;
        vec4 eye=modelViewMatrix*vec4(center,1.);
        alpha=1.-smoothstep(95.,245.,length(eye.xyz));
        if(!flatPool)eye.xy+=offset;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 st;
      varying float kind,phase,alpha,strobe;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,79.1)))*6743.7);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=st*2.-1.;
        float d=length(p),y=st.y,t=time+phase;
        vec3 color=vec3(1.,.08,.04);
        float a=0.;
        float id=floor(kind+.5);
        if(id==9.){
          a=2.*exp(-d*5.);color=vec3(1.,.78,.47);
        }else if(id==0.){
          a=(.18+.82*pow(.5+.5*sin(t*3.8),4.))*exp(-d*5.)*3.;
        }else if(id==1.){
          a=pow(max(0.,1.-d),2.)*(1.1+.14*sin(t*13.));
          color=vec3(1.,.37,.07);
        }else if(id==2.||id==3.){
          bool fire=id==3.;
          vec2 q=st*vec2(4.,6.)-vec2(t*.16,t*(fire?2.8:.59));
          float n=noise(q)*.56+noise(q*2.1)*.28+noise(q*4.3)*.16;
          if(fire){
            float heat=1.-length(vec2(p.x+(n-.5)*.7,y*1.23))+(n-.55)*1.24;
            a=smoothstep(0.,.1,y+n*.09)*smoothstep(.05,.38,heat)*(1.-smoothstep(.73,1.,y))*(1.-smoothstep(.7,1.,abs(p.x)));
            color=vec3(1.,.18+.92*heat,.06+.56*heat*heat);
          }else{
            float w=abs(p.x+.32-y*.8);
            a=smoothstep(.14,.57,n-w*.75/(.4+y))*(1.-smoothstep(.43,.98,y))*.9;
            color=mix(vec3(.58,.19,.065),vec3(.055,.06,.085),smoothstep(0.,.32,y));
          }
        }else if(id<8.){
          float blue=mod(id,2.);
          color=mix(color,vec3(.04,.36,1.),blue);
          a=step(.5,fract(time*2.1+blue*.5+strobe));
          a*=id<6.?max(0.,1.-d)*.78:exp(-5.*d)*4.;
          color+=vec3(id>=6.&&d<.14?.7:0.);
        }else{
          float stride=sin(t*6.);
          float x=p.x+(y-.5)*.21;
          float head=length(vec2(x,y*1.5-1.33));
          if(head<.17||(y>.36&&y<.79&&abs(x)<.26)||
             (y<.46&&abs(abs(x)-(.12+(.46-y)*abs(stride)*.64))<.085)||
             (y>.47&&y<.72&&abs(abs(x)-.26-(.7-y)*1.45)<.1))a=1.;
          color=vec3(.025,.021,.04);
        }
        gl_FragColor=vec4(color,clamp(a,0.,1.)*alpha);
      }`
  });
}

function buildRoof(){
  const L=new THREE.Group();world.levels.push(L);world.roofGroup=L;scene.add(L);
  const y=CFG.ROOF_Y,LA=CFG.LANE;
  V2.defer('roof',()=>Object.assign(MAT.roofAsphalt,V2.pbrMaps('roof',16,8,.95),{needsUpdate:true}));
  // same fixed light slots as every other floor (see buildFloor) · the roof's extraction
  // beacon, helicopter beam and moon/sun sunlight CLAIM the room/spot/dir slots instead of
  // adding extra lights, so the renderer's light counts never change at the top of the tower
  const {x:px,z:pz}=ROOF.PAD;
  const roomSlot=new THREE.PointLight(0xff5122,0,18,1.45);
  roomSlot.position.set(px,y+1.65,pz);L.add(roomSlot);
  world.roofLight=roomSlot;
  const spotSlot=new THREE.SpotLight(0xc4e2ff,0,60,.32,.58,1.2);
  // The target stays in roof space even when the lens banks with the helicopter.
  spotSlot.target.position.set(px,y,pz);L.add(spotSlot.target);
  const dirSlot=new THREE.DirectionalLight(MD.sky==='night'?0x8fa8ff:0xfff0d8,0);
  dirSlot.position.set(-40,y+60,-60);L.add(dirSlot,dirSlot.target);dirSlot.target.position.set(0,y,0);
  (world.slotLights=world.slotLights||[]).push({floor:CFG.FLOORS,room:roomSlot,spot:spotSlot,dir:dirSlot});
  const pf=(x0,z0,x1,z1)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,0.3,z1-z0),MAT.roofAsphalt||MAT.dark);m.position.set((x0+x1)/2,y-0.15,(z0+z1)/2);m.receiveShadow=true;L.add(m);};
  pf(-24,-10,LA.x0,10);pf(LA.x0,-10,LA.x1,LA.z0);pf(LA.x0,LA.z1,LA.x1,10);pf(LA.x1,-10,24,10);
  // parapet
  addWall(CFG.FLOORS,-24,-10,-24,10,{h:1.05,mat:MAT.wallDark});
  addWall(CFG.FLOORS,-24,10,24,10,{h:1.05,mat:MAT.wallDark});
  addWall(CFG.FLOORS,-24,-10,24,-10,{h:1.05,mat:MAT.wallDark});
  addWall(CFG.FLOORS,24,-10,24,10,{h:1.05,mat:MAT.wallDark});
  // lane guard walls on roof
  addWall(CFG.FLOORS,LA.x0,LA.z0-0.05,22.25,LA.z0+0.05,{h:1.0,mat:MAT.rail,los:false});
  addWall(CFG.FLOORS,LA.x0,LA.z1-0.05,22.25,LA.z1+0.05,{h:1.0,mat:MAT.rail,los:false});
  // helipad
  const padRadius=4.4,paintRadius=padRadius*100/128;
  const padC=makeCanvas(512,512,(ctx,w,h)=>{
    ctx.translate(w/2,h/2);
    ctx.fillStyle='rgba(53,59,67,0.75)';ctx.fillRect(-256,-256,w,h);
    ctx.strokeStyle=ctx.fillStyle='#dedbd1';ctx.lineWidth=20;
    ctx.beginPath();ctx.arc(0,0,200,0,TAU);ctx.stroke();
    // Symmetric strokes keep the H centered independently of font metrics.
    for(const dx of [-90,50])ctx.fillRect(dx,-112,40,224);
    ctx.fillRect(-50,-19,100,38);
  });
  const padT=new THREE.CanvasTexture(padC);padT.colorSpace=THREE.SRGBColorSpace;
  const pad=new THREE.Mesh(new THREE.CircleGeometry(padRadius,64),new THREE.MeshStandardMaterial({map:padT,transparent:true,roughness:.84}));
  pad.rotation.x=-Math.PI/2;pad.position.set(px,y+.02,pz);L.add(pad);
  // Recessed amber lenses and their spill share two draws around the painted rim.
  const lenses=new THREE.InstancedMesh(new THREE.CylinderGeometry(.085,.11,.075,12),
    new THREE.MeshStandardMaterial({color:0x603110,emissive:0xff820e,emissiveIntensity:3}),16);
  const halos=new THREE.InstancedMesh(new THREE.PlaneGeometry(.98,.98).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:dotTex(),color:0xff6716,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false}),lenses.count);
  halos.renderOrder=1;
  const matrix=new THREE.Matrix4();
  for(let i=0;i<lenses.count;i++){
    const a=i*TAU/lenses.count,r=paintRadius+.36,x=px+r*Math.cos(a),z=pz+r*Math.sin(a);
    lenses.setMatrixAt(i,matrix.makeTranslation(x,y+.06,z));
    halos.setMatrixAt(i,matrix.makeTranslation(x,y+.028,z));
  }
  L.add(lenses,halos);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(ROOF.RADIUS,.04,8,64),new THREE.MeshStandardMaterial({color:0x113311,emissive:0x33ff66,emissiveIntensity:.7}));
  ring.rotation.x=Math.PI/2;ring.position.set(px,y+.07,pz);L.add(ring);
  const beam=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xff4812,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  beam.position.set(px,y+.42,pz);beam.scale.set(1.45,1.75,1);beam.renderOrder=2;L.add(beam);
  const core=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xffeba8,depthWrite:false,blending:THREE.AdditiveBlending}));
  core.scale.set(.16,.27,1);core.visible=false;core.renderOrder=3;beam.add(core);
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,.34,8),new THREE.MeshStandardMaterial({color:0x5a1a10,emissive:0xff3300,emissiveIntensity:0}));
  stand.position.set(px,y+.17,pz);
  V2.defer('signal_flare',()=>stand.add(V2.cloneProp('signal_flare',{ground:false,scale:1.45})));
  if(V2.ready&&V2.propGltf.signal_flare){
    const sf=V2.cloneProp('signal_flare',{ground:false,scale:1.45});
    if(sf)stand.add(sf);
  }
  L.add(stand);
  markNoMerge(pad);markNoMerge(ring);markNoMerge(beam);markNoMerge(stand);markNoMerge(lenses);markNoMerge(halos);
  world.extract={...ROOF.PAD,y,pad,ring,beam,core,stand,smoke:[],smokeT:0,burn:0};
  // a military drop by the roof door: ammo for the last stand
  const dropBox=addBox(CFG.FLOORS,12.6,y+0.3,-5.2,1.2,0.6,0.7,MAT.gen,{los:true});
  markNoMerge(dropBox);
  const fillCrate=()=>{
    dropBox.material=new THREE.MeshBasicMaterial({visible:false});
    for(const ox of [-0.28,0.28]){
      const ac=V2.cloneProp('ammo_crate',{ground:true,scale:1.15});
      if(ac){ac.position.set(ox,-0.3,0);dropBox.add(ac);}
    }
  }
  if(V2.propGltf.ammo_crate)fillCrate();else V2.defer('ammo_crate',fillCrate);
  for(let i=0;i<5;i++)spawnSupply('ammo',CFG.FLOORS,10.5,14.5,-4.3,-2.8);
  // Rooftop HVAC & diesel backup unit along outer edge (keeps center helipad clear)
  {
    const hvac=addBox(CFG.FLOORS,-18.5,y+0.8,-7.8,1.5,1.6,1.1,MAT.gen,{los:true});
    markNoMerge(hvac);
    const mountDiesel=()=>{
      const dg=V2.cloneProp('diesel_generator',{ground:true,scale:1.18});
      if(dg){hvac.material=new THREE.MeshBasicMaterial({visible:false});V2.fitQuarterTurn(dg,1.5,1.1);dg.position.y=-0.8;hvac.add(dg);}
    };
    mountDiesel();V2.defer('diesel_generator',mountDiesel);
  }
  buildCity(L);
  // moon + city glow
  const moon=new THREE.Mesh(new THREE.CircleGeometry(9.52,24),new THREE.MeshBasicMaterial({color:0xd8dcff,fog:false}));
  moon.position.set(-168,y+117.6,-252);moon.lookAt(2,y,-8);L.add(moon);world.moon=moon;
  // moonlight (night) / sunlight (day) = the roof's directional slot
  dirSlot.intensity=MD.sky==='night'?1.35:1.0;
  dirSlot.position.set(MD.sky==='night'?-40:-30,y+(MD.sky==='night'?60:40),MD.sky==='night'?-60:-40);
  // UH-60 Extraction Helicopter (GLB in browser, procedural fallback in Node _sim)
  let heli=new THREE.Group();heli.position.set(px,y+9,pz);
  let rotor=null,tailRotor=null;
  const v2Heli=V2.ready&&V2.buildHelicopter();
  if(v2Heli){
    heli.add(v2Heli.root);
    rotor=v2Heli.mainRotor||new THREE.Group();
    tailRotor=v2Heli.tailRotor||null;
  }else{
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(1.5,2.6,6,12),MAT.heli);body.rotation.z=Math.PI/2;body.position.y=-1;heli.add(body);
    const nose=new THREE.Mesh(new THREE.SphereGeometry(1.1,12,10),new THREE.MeshStandardMaterial({color:0x182028,roughness:.2,metalness:.36}));nose.position.set(2.4,-1.1,0);heli.add(nose);
    const tail=new THREE.Mesh(new THREE.CylinderGeometry(.12,.38,4.4,10),MAT.heli);
    tail.rotation.z=Math.PI/2;tail.position.set(-3.6,-.8,0);heli.add(tail);
    const fin=new THREE.Mesh(new THREE.CylinderGeometry(.13,.36,1.5,6),MAT.heli);
    fin.scale.z=.22;fin.rotation.z=.26;fin.position.set(-5.6,-.35,0);heli.add(fin);
    rotor=new THREE.Group();rotor.position.y=.7;heli.add(rotor);
    const foil=new THREE.CylinderGeometry(.095,.24,5.5,8).scale(1,1,.15).rotateX(Math.PI/2).translate(0,0,2.75);
    for(let i=0;i<4;i++){
      const blade=new THREE.Mesh(foil,MAT.dark);blade.rotation.y=i*Math.PI/2;rotor.add(blade);
    }
    const skid=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8,.14,0),new THREE.Vector3(-1.35,0,0),new THREE.Vector3(1.35,0,0),new THREE.Vector3(1.85,.25,0)
    ]),16,.065,8);
    for(const side of [-1,1]){
      const rail=new THREE.Mesh(skid,MAT.rail);rail.position.set(0,-2.35,side*.9);heli.add(rail);
      const glass=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),new THREE.MeshStandardMaterial({color:0x24303b,emissive:0x704523}));
      glass.scale.set(1,.38,.17);glass.position.set(.65,-.6,side*1.39);heli.add(glass);
    }
  }
  const fallbackHull=heli.children.slice();
  V2.defer('helicopter_uh60',()=>{
    if(ending)return;
    const model=V2.buildHelicopter(),h=world.heli;
    if(!model)return;
    heli.remove(...fallbackHull,h.searchLens,h.beamCone);
    heli.add(model.root);
    Object.assign(h,V2.attachSearchlight(heli,true),{rotor:model.mainRotor,tailRotor:model.tailRotor,loaded:true});
    h.searchLens.add(spotSlot);
  });
  const {searchLens,beamCone}=V2.attachSearchlight(heli,!!v2Heli);
  spotSlot.position.set(0,0,0);searchLens.add(spotSlot);
  L.add(heli);
  markNoMerge(heli);markNoMerge(moon);
  world.heli={g:heli,rotor,tailRotor,spot:spotSlot,searchLens,beamCone,loaded:!!v2Heli};
  // ---- sky per mode
  if(MD.sky==='night'){
    // Cool city haze behind the silhouettes, falling away to a near-black zenith.
    const dome=new THREE.SphereGeometry(360,48,32),tints=[];
    const horizon=new THREE.Color(0x34486c),zenith=new THREE.Color(0x060814);
    for(let i=0;i<dome.attributes.position.count;i++){
      const tint=horizon.clone().lerp(zenith,clamp(dome.attributes.position.getY(i)/176,0,1));
      tints.push(tint.r,tint.g,tint.b);
    }
    dome.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    const haze=new THREE.Mesh(dome,new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true,fog:false,toneMapped:false}));
    haze.position.y=y;L.add(haze);
    const starGeo=new THREE.BufferGeometry();
    const sp=new Float32Array(600*3);
    for(let i=0;i<600;i++){
      const a=rand(0,TAU),e=rand(0.12,1.4),rr=330;
      sp[i*3]=Math.cos(a)*Math.cos(e)*rr;sp[i*3+1]=Math.sin(e)*rr;sp[i*3+2]=Math.sin(a)*Math.cos(e)*rr;
    }
    starGeo.setAttribute('position',new THREE.BufferAttribute(sp,3));
    const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfd8ff,size:1.35,fog:false,transparent:true,opacity:0.9,map:dotTex(),depthWrite:false}));
    stars.position.set(0,y,0);L.add(stars);
  }else{
    const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xfff0c8,fog:false,transparent:true}));
    sun.scale.setScalar(16);sun.position.set(-38,y+32,-55);L.add(sun);
    // sunlight = the roof's directional slot (lit in the moon/sun section above)
    world.clouds=[];
    for(let i=0;i<6;i++){
      const cl=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xffffff,fog:false,transparent:true,opacity:0.85}));
      cl.scale.set(rand(14,26),rand(6,10),1);
      cl.position.set(rand(-60,60),y+rand(16,30),rand(-70,-30));
      L.add(cl);world.clouds.push(cl);
    }
    // rooftop AC units for the sunny look
    const condenser=(x,z,w,h,d)=>{
      const box=addBox(CFG.FLOORS,x,y+h/2+.05,z,w,h,d,MAT.metal,{los:true});
      const shell=profile(w,h,d,MAT.metal);
      box.material=MAT.proxy;box.add(shell);
      const grille=new THREE.InstancedMesh(new THREE.BoxGeometry(w*.86,.045,.055),MAT.dark,9);
      for(let i=0;i<9;i++)grille.setMatrixAt(i,matrix.makeTranslation(0,(i-4)*h*.092,d/2));
      const fan=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.05,24),MAT.dark);
      fan.scale.set(d,1,d);fan.position.y=h/2;
      const blades=new THREE.InstancedMesh(new THREE.CylinderGeometry(.064,.13,.31,8).scale(1,1,.16).rotateX(Math.PI/2).translate(0,.035,.16),MAT.rail,6);
      for(let i=0;i<6;i++)blades.setMatrixAt(i,matrix.makeRotationY(i*TAU/6));
      fan.add(blades);
      const pipe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(w/2,.23,0),new THREE.Vector3(w/2+.15,.18,0),new THREE.Vector3(w/2+.16,-h/2-.05,0)
      ]),10,.042,8),MAT.rail);
      box.add(grille,fan,pipe);
    };
    for(let i=0;i<3;i++)condenser(rand(-16,-4),rand(-6,-3),1.6,1.2,1.4);
    condenser(-10,6,.9,1,.9);
  }
  // Concrete end wall ties both guard rails together over the blind end of the shaft.
  const roof=CFG.FLOORS;
  addWall(roof,16.8,.5,17,1.9,{h:2.48});
  addBox(roof,16.9,y+2.51,1.2,.27,.06,1.5,MAT.rail,{col:false});
  stairPanel(roof,16.758,1.87,1.2,-Math.PI/2,TEX.floorLabel(roof),1.1,.55);
  landingHeader(roof);
  mergeStaticTree(L);
}

/* ---------- build all ---------- */
function buildWorld(){
  // Synchronous entry point for custom builders and the simulation.
  for(const _ of buildSchoolSteps()){}
}
function* buildSchoolSteps(){
  buildMaterials();
  world.stairRun=G.mapId==='seowon'&&!legacySchool?createStairRun({
    G,world,player,T,THREE,play,saveGame,CFG,INV,hudInv,doorPoint,
    radio:txt=>showSub('<b>'+T('radio_name')+':</b> '+txt,4.8,true),
    current:()=>questKey(qi),send:netSend,profile,signOn,markNoMerge,TEX,MAT,releasePortal,
  }):null;
  for(let f=0;f<CFG.FLOORS;f++){
    buildFloor(f);
    yield f+1;
  }
  world.stairRun?.addRelay();
  buildRoof();
  yield CFG.FLOORS+1;
  // gates
  for(const[k,type]of Object.entries(GATE_PLAN))new GateC(+k,type);
  // notes · always on open floor (never inside a desk, bed or locker)
  for(const n of notesList()){
    const p=n.fixed?[n.x,n.z]:nearFree(n.f,n.x,n.z);
    new Pickup('note',n.f,p[0],n.f*CFG.FH+n.y,p[1],{...n.mount,id:n.id});
  }
  // MR. PARK · already bitten, lying in the Floor 3 hall right outside the stairwell arch:
  // the first thing you see on that floor. Talk, take his card… then he turns.
  new SurvivorNPC('park',3,10.9,0.95,{pose:'lying',yaw:Math.PI/2,skin:0xa89684,cloth:0x2c2f36,pants:0x2c2f36,hair:0x8e8a84,
    nameKey:'npc1_name',nameKeyL:'npc1l_name',
    lines:['npc1_1','npc1_2','npc1_3'],linesL:['npc1l_1','npc1l_2','npc1l_3'],
    talkQuest:'q_parktalk',onDone:()=>{G.flags.parkTalked=true;netFlag('parkTalked');spawnParkItems();questCheck();}});
  decal(3,11.9,0.95,0.75,MAT.bloodPool);
  // JI-EUN · hiding on Floor 5, in the south-west room, behind a shelf. She stays there.
  new SurvivorNPC('jieun',5,-22.95,-8.95,{pose:'sit',yaw:-Math.PI*0.8,skin:0xc9a88e,cloth:0x2e3a5a,hair:0x120e0c,hp:160,
    nameKey:'npc2_name',lines:['npc2_1','npc2_2','npc2_3','npc2_4'],linesL:['npc2l_1','npc2l_2','npc2l_3','npc2l_4'],
    talkQuest:'q_jtalk',onDone:()=>startJieunChoice()});
  // Resolve against static geometry before Ji-eun moves. Seeded peers, saves and
  // late joins use the same anchor, even when the companion is on another floor.
  const clearDrop=([x,z])=>freeSpot(5,x,z,.34)&&freeSpot(5,x+.55,z,.32)&&
    losClear(x+.55,z,x,z,5)&&!world.items.some(i=>i.f===5&&dist2(x,z,i.g.position.x,i.g.position.z)<.42**2);
  world.yellowDrop=[[-22.2,-8.4],[-21.95,-8.94],[-21.6,-8.15],[-21.4,-8.7]].find(clearDrop)
    ||nearFree(5,-22.2,-8.4);
}

/* ---------- physics queries ---------- */
function inLane(x,z){if(openVillage())return false;const LA=CFG.LANE;return x>LA.x0&&x<LA.x1&&z>LA.z0&&z<LA.z1;}
/* Floor fields use the same body radius as the movement sweep. Door planes
   separate grid components. Only a validated portal can connect the two. */
const ZR=.46;
const NAV={c:.5,x0:-25,z0:-11,w:100,h:44,floors:[],fields:new Map(),pool:[],stats:{hits:0,builds:0,replans:0,fallbacks:0}};
const laneBox=CFG.LANE;
const binKey=(i,j)=>`${i},${j}`;
let cells=NAV.w*NAV.h,navQueue=new Int32Array(cells);
function navReset(){
  NAV.floors=[];NAV.fields.clear();NAV.frame=null;
  for(const a of [...world.zombies,...world.npcs]){
    a.route=a.portal=a.flight=a.prevPlayer=null;a.doorT=0;a.trail=[];
  }
  for(const d of world.doors)d.queue=[];
}
function navIndex(){
  navReset();
  for(let f=0;f<=CFG.FLOORS;f++){
    const floor=NAV.floors[f]={rev:0,bins:new Map(),base:new Map(),graphs:new Map(),
      doors:world.doors.filter(d=>d.f===f),solids:[],gate:world.gates.find(g=>g.f===f)};
    const y=f*CFG.FH;
    floor.gates=world.gates.filter(g=>g.f===f);
    for(const c of world.cols[f]){
      if(world.terrain){
        if(!c.isDoor&&!floor.gates.some(g=>g.col===c))floor.solids.push(c);
      }else{
        if(c.y1<y+.35||c.y0>y+1.5||c.off&&c!==floor.gate?.col)continue;
        if(!c.isDoor&&c!==floor.gate?.col)floor.solids.push(c);
      }
      const b=c.isDoor?c.doorOf.colOpen:c;
      for(let j=Math.floor(Math.min(b.z0,c.z0)/4);j<=Math.floor(Math.max(b.z1,c.z1)/4);j++)
        for(let i=Math.floor(Math.min(b.x0,c.x0)/4);i<=Math.floor(Math.max(b.x1,c.x1)/4);i++){
          const k=binKey(i,j);
          if(!floor.bins.has(k))floor.bins.set(k,[]);
          floor.bins.get(k).push(c);
        }
    }
  }
}
function navInvalidate(f){
  const floor=NAV.floors[f];if(!floor)return;
  floor.rev++;floor.graphs.clear();
  if(world.terrain)floor.base.clear();
  for(const [key,fl] of NAV.fields)if(fl.f===f){NAV.fields.delete(key);NAV.pool.push(fl);}
}
function navIdx(x,z){
  const i=Math.floor((x-NAV.x0)/NAV.c),j=Math.floor((z-NAV.z0)/NAV.c);
  return (i<0||j<0||i>=NAV.w||j>=NAV.h)?-1:j*NAV.w+i;
}
function navCellPos(id){return {x:NAV.x0+(id%NAV.w+.5)*NAV.c,z:NAV.z0+(Math.floor(id/NAV.w)+.5)*NAV.c};}
let gridPoints=Array.from({length:cells},(_,i)=>navCellPos(i));
const schoolPad=ROOF.PAD;
function configurePlate(mapId=G.mapId){
  const m=mapId==='jiangshi',v=mapId===G.mapId&&openVillage();
  world.terrain=v?createVillageTerrain(THREE):null;
  world.supportRegistry=world.terrain?.registry;
  if(v){
    world.terrain.onChange=()=>navInvalidate(0);
    world.terrain.sweep=villageSweep;
  }
  CFG.FLOORS=v?0:m?5:7;CFG.FH=m?5.5:3.4;CFG.ROOF_Y=CFG.FLOORS*CFG.FH;
  Object.assign(CFG.PLATE,v?{x0:-64,x1:64,z0:-64,z1:64}:m?{x0:-32,x1:30,z0:-16,z1:16}:{x0:-24,x1:24,z0:-11,z1:11});
  Object.assign(CFG.LANE,m?{z0:.2,z1:2.2}:{z0:.6,z1:1.8});
  ROOF.PAD=v?{x:0,z:0,f:0}:m?{x:2,z:0,f:5}:schoolPad;ROOF.RADIUS=m?4:2;
  Object.assign(NAV,v?{c:.5,x0:-64,z0:-64,w:256,h:256}:m?{x0:-32,z0:-16,w:124,h:64}:{x0:-25,z0:-11,w:100,h:44});
  cells=NAV.w*NAV.h;navQueue=new Int32Array(cells);NAV.pool.length=0;
  offsets[2]=NAV.w;offsets[3]=-NAV.w;
  gridPoints=Array.from({length:cells},(_,i)=>navCellPos(i));
  world.cols=Array.from({length:CFG.FLOORS+1},()=>[]);
  spot.color.setHex(m?0xffb866:0xfff2d6);
  camFill.color.setHex(m?0xffa553:0xffe8c0);
}
function boxDist(x,z,b){
  const dx=x-clamp(x,b.x0,b.x1),dz=z-clamp(z,b.z0,b.z1);
  return dx*dx+dz*dz;
}
// Segment against a rounded rectangle. Test end caps, face crossings and
// the nearest point on the segment to each corner (including grazing turns).
function sweptBox(x,z,u,v,b,r){
  if(Math.max(x,u)<b.x0-r||Math.min(x,u)>b.x1+r||Math.max(z,v)<b.z0-r||Math.min(z,v)>b.z1+r)return false;
  const r2=r*r,dx=u-x,dz=v-z,len=dx*dx+dz*dz;
  if(boxDist(u,v,b)<r2||boxDist(x,z,b)<r2)return true;
  if(!len)return false;
  for(let i=0;i<2;i++){
    const cx=i?b.x1:b.x0,t=dx?(cx-x)/dx:-1;
    if(t>=0&&t<=1&&z+t*dz>=b.z0-r&&z+t*dz<=b.z1+r)return true;
    for(let j=0;j<2;j++){
      const cz=j?b.z1:b.z0,s=dz?(cz-z)/dz:-1;
      if(s>=0&&s<=1&&x+s*dx>=b.x0-r&&x+s*dx<=b.x1+r)return true;
      const k=((cx-x)*dx+(cz-z)*dz)/len;
      if(k>0&&k<1&&(x+k*dx-cx)**2+(z+k*dz-cz)**2<r2)return true;
    }
  }
  return false;
}
// Village colliders carry world-space height limits. The broad phase stores
// world AABBs, while diagonal walls and capsules have an extra local frame.
function villageCollider({x,z,width,depth,y0,y1,yaw=0,segment,radius=0,los=true}){
  if(segment){
    const [a,b]=segment;
    x=(a.x+b.x)/2;z=(a.z+b.z)/2;
    width=Math.hypot(b.x-a.x,b.z-a.z);depth=0;
    yaw=Math.atan2(a.z-b.z,b.x-a.x);
  }
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const hx=(Math.abs(c)*width+Math.abs(s)*depth)/2+radius;
  const hz=(Math.abs(s)*width+Math.abs(c)*depth)/2+radius;
  const frame={x,z,c,s,radius,x0:-width/2,x1:width/2,z0:-depth/2,z1:depth/2};
  return {x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz,y0,y1,los,frame};
}
function villageLocal(p,b){
  if(!b.frame)return p;
  const {x,z,c,s}=b.frame;
  return {x:(p.x-x)*c-(p.z-z)*s,z:(p.x-x)*s+(p.z-z)*c};
}
function villageHit(b,p,q,r){
  const a=villageLocal(p,b),d=villageLocal(q,b);
  return sweptBox(a.x,a.z,d.x,d.z,b.frame||b,r+(b.frame?.radius||0));
}
function villageBins(p,q,r){
  const bins=NAV.floors[0]?.bins;
  if(!bins||!world.built)return world.cols[0];
  const hits=new Set();
  for(let j=Math.floor((Math.min(p.z,q.z)-r)/4);j<=Math.floor((Math.max(p.z,q.z)+r)/4);j++)
    for(let i=Math.floor((Math.min(p.x,q.x)-r)/4);i<=Math.floor((Math.max(p.x,q.x)+r)/4);i++){
      const list=bins.get(binKey(i,j));
      if(list)for(const c of list)hits.add(c);
    }
  return hits;
}
const bodyOverlap=(c,y)=>c.y1>y+.18&&c.y0<y+1.8;
function villageClear(p,q,r,options={}){
  return world.terrain.canTraverse(p,q,r,options.actor,options);
}
function villageSweep(p,q,r,actor,{through,contact,portal}={}){
  for(const c of villageBins(p,q,r)){
    if(c.off)continue;
    const door=c.doorOf;
    const b=door&&door===through?door.colOpen:c;
    const plane=portal&&door&&door!==through&&villageHit(door.colClosed,p,q,door.open?.002:r);
    if(!plane&&!villageHit(b,p,q,r))continue;
    if(contact&&boxDist(q.x,q.z,b)>boxDist(p.x,p.z,b))continue;
    const n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.1));
    let a=p;
    for(let i=1;i<=n;i++){
      const d={x:lerp(p.x,q.x,i/n),z:lerp(p.z,q.z,i/n)};
      if((bodyOverlap(c,groundAt(a.x,a.z))||bodyOverlap(c,groundAt(d.x,d.z)))&&
        (villageHit(b,a,d,r)||plane&&villageHit(door.colClosed,a,d,door.open?.002:r)))return false;
      a=d;
    }
  }
  return true;
}
function villageCorrect(x,z,y,r){
  const p={x,z};
  for(const c of villageBins(p,p,r)){
    if(c.off||!bodyOverlap(c,y))continue;
    const b=c.frame||c,a=villageLocal(p,c),limit=r+(c.frame?.radius||0);
    const dx=a.x-clamp(a.x,b.x0,b.x1),dz=a.z-clamp(a.z,b.z0,b.z1),len=Math.hypot(dx,dz);
    if(len>=limit)continue;
    let u,v;
    if(len>1e-8){u=dx*(limit/len-1);v=dz*(limit/len-1);}
    else{
      const sides=[a.x-b.x0,b.x1-a.x,a.z-b.z0,b.z1-a.z],min=Math.min(...sides),d=min+limit;
      [u,v]=[[-d,0],[d,0],[0,-d],[0,d]][sides.indexOf(min)];
    }
    p.x+=c.frame?u*b.c+v*b.s:u;
    p.z+=c.frame?v*b.c-u*b.s:v;
  }
  return [p.x,p.z];
}
function villageRay(x,z,u,v,y0,y1,reach){
  const p={x,z},q={x:u,z:v},explicit=y0!==undefined;
  y0??=groundAt(x,z)+1.35;y1??=groundAt(u,v)+1.35;
  if(!Number.isFinite(y0+y1))return false;
  const n=Math.ceil(Math.hypot(u-x,v-z)/.1);
  for(let i=1;i<n;i++){
    const t=i/n;
    if(groundAt(lerp(x,u,t),lerp(z,v,t))>lerp(y0,y1,t))return false;
  }
  for(const c of villageBins(p,q,0)){
    if(c.off||(!reach&&!c.los&&!(explicit&&(c.isDoor||c.blocksMarker))))continue;
    // Clip to the collider's vertical interval before testing its horizontal footprint.
    const dy=y1-y0;
    if(Math.max(y0,y1)<c.y0||Math.min(y0,y1)>c.y1)continue;
    const lo=dy?clamp(((dy>0?c.y0:c.y1)-y0)/dy,0,1):0;
    const hi=dy?clamp(((dy>0?c.y1:c.y0)-y0)/dy,0,1):1;
    const at=t=>({x:lerp(x,u,t),z:lerp(z,v,t)});
    if(villageHit(c,at(lo),at(hi),.00001))return false;
  }
  return true;
}
function villageEdges(mask,r,friend){
  const t=world.terrain,actor=friend?'friend':'walker',floor=NAV.floors[0];
  // Doors and rituals change often. Raw terrain connections survive those revisions.
  floor.terrainMasks??=new Map();
  if(!floor.terrainMasks.has(r)){
    const blocked=new Uint8Array(cells),edges=new Uint8Array(cells);
    for(let i=0;i<cells;i++){
      const p=gridPoints[i];
      if(!t.surfaceClear(p,p,r))blocked[i]=1;
    }
    for(let i=0;i<cells;i++){
      if(blocked[i])continue;
      for(let dir=0;dir<4;dir++){
        const k=i+offsets[dir];
        if(k<0||k>=cells||blocked[k]||Math.abs(i%NAV.w-k%NAV.w)>1)continue;
        if(t.surfaceClear(gridPoints[i],gridPoints[k],r))edges[i]|=1<<dir;
      }
    }
    floor.terrainMasks.set(r,{blocked,edges});
  }
  const {blocked,edges}=floor.terrainMasks.get(r),bits=edges.slice();
  for(let i=0;i<cells;i++){
    const p=gridPoints[i];
    if(blocked[i]||!t.barriersClear(p,p,r,actor))mask[i]=1;
  }
  for(let i=0;i<cells;i++){
    if(mask[i])continue;
    const p=gridPoints[i];
    for(const dir of [0,2]){
      const k=i+offsets[dir];
      if(k>=cells||mask[k]||(!dir&&k%NAV.w===0))continue;
      const q=gridPoints[k];
      // Half-metre cells can straddle a narrow wall even if both centres are free.
      if(!t.barriersClear(p,q,r,actor)||!villageSweep(p,q,r,actor)){
        bits[i]&=~(1<<dir);
        bits[k]&=~(1<<(dir+1));
      }
    }
  }
  return bits;
}
function plantVillage(a,p,q){
  const s=world.terrain.resolveGround(q.x,q.z,p.y);
  if(!s.valid||!s.walkable)return false;
  p.x=q.x;p.z=q.z;p.y=s.y;
  a.lastSafePosition={x:p.x,y:p.y,z:p.z};
  a.lastSafeSurface=s.surfaceId;
  return true;
}
function villageSpawn(origin,r,actor){
  const ok=p=>(actor!=='player'||Math.max(Math.abs(p.x),Math.abs(p.z))<=63.5)
    &&villageClear(p,p,r,{actor})&&ming?.allowSpawn?.(p,actor)!==false;
  if(origin&&ok(origin))return origin;
  const x=Number.isFinite(origin?.x)?clamp(origin.x,-63,63):0;
  const z=Number.isFinite(origin?.z)?clamp(origin.z,-63,63):0;
  for(let i=0;i<=32;i++)for(let j=0;j<16;j++){
    const angle=j*Math.PI/8,q={x:x+i*.5*Math.cos(angle),z:z+i*.5*Math.sin(angle)};
    if(ok(q))return q;
  }
  throw Error('NO_VALID_VILLAGE_SPAWN');
}
function recoverVillage(a,p,r){
  const actor=a===player?'player':a.setFloor?'friend':'walker';
  const t=world.terrain;
  if(t.surfaceClear(p,p,r)&&t.barriersClear(p,p,r,actor)&&plantVillage(a,p,p))return;
  plantVillage(a,p,villageSpawn(a.lastSafePosition||p,r,actor));
}
function villagePush(a,p,x,z,r){
  const actor=a===player?'player':'walker';
  recoverVillage(a,p,r);
  if(!Number.isFinite(x+z))return;
  x=clamp(x,-63.5,63.5);z=clamp(z,-63.5,63.5);
  const n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.1));
  const dx=(x-p.x)/n,dz=(z-p.z)/n;
  for(let i=0;i<n;i++){
    const u=clamp(p.x+dx,-63.5,63.5),v=clamp(p.z+dz,-63.5,63.5);
    const [cx,cz]=villageCorrect(u,v,groundAt(u,v),r);
    const q={x:clamp(cx,-63.5,63.5),z:clamp(cz,-63.5,63.5)};
    if(villageClear(p,q,r,{actor,contact:true}))plantVillage(a,p,q);
    else if(dx&&dz){
      for(const side of [{x:u,z:p.z},{x:p.x,z:v}]){
        if(villageClear(p,side,r,{actor})){plantVillage(a,p,side);break;}
      }
    }
  }
}
function villageStart(resume){
  const slot=net.mySlot||0;
  const origin=ming.spawnPoint?.({resume,slot})||(resume&&ming.state?.checkpoint)||{x:slot*.8,z:0};
  const q=villageSpawn(origin,CFG.R,'player');
  plantVillage(player,player.pos,q);
  player.floor=CHECK.floor=0;player.grounded=true;player.vy=0;
  player.yaw=origin.yaw??0;player.pitch=0;
}
function clearPath(f,p,q,r,through=null,stairs=false,contact=false,actor='walker'){
  if(world.terrain)return villageClear(p,q,r,{through,contact,portal:true,actor});
  if(!stairs&&sweptBox(p.x,p.z,q.x,q.z,laneBox,.001))return false;
  const bins=NAV.floors[f].bins;
  for(let j=Math.floor((Math.min(p.z,q.z)-r)/4);j<=Math.floor((Math.max(p.z,q.z)+r)/4);j++)
    for(let i=Math.floor((Math.min(p.x,q.x)-r)/4);i<=Math.floor((Math.max(p.x,q.x)+r)/4);i++){
      const bin=bins.get(binKey(i,j));if(!bin)continue;
      for(const c of bin){
        if(c.off)continue;
        const d=c.doorOf;
        if(contact&&boxDist(p.x,p.z,c)<r*r){
          // A newly opened leaf can cover the centre itself. Only accept outward steps.
          const depth=v=>Math.min(v.x-c.x0,c.x1-v.x,v.z-c.z0,c.z1-v.z);
          if(boxDist(q.x,q.z,c)>boxDist(p.x,p.z,c)||depth(p)>=0&&depth(q)<depth(p))continue;
        }
        if(d&&d!==through&&sweptBox(p.x,p.z,q.x,q.z,d.colClosed,d.open ? .002 : r))return false;
        const b=d&&(d.open||d===through)?d.colOpen:c;
        if(sweptBox(p.x,p.z,q.x,q.z,b,r))return false;
      }
    }
  return true;
}
function doorNormal(d,p){return d.axis==='x'?p.z-d.g.position.z:p.x-d.g.position.x;}
function doorOffset(d,p,n){return d.axis==='x'?{x:p.x,z:d.g.position.z+n}:{x:d.g.position.x+n,z:p.z};}
function navPortal(d,r,friend){
  if((friend?d.boarded||d.padlocked:!d.canBreach()))return null;
  const h=d.g.position,t=d.axis,n=t==='x'?'z':'x',pad=r+.015;
  let lo=d.colOpen[t+'1']+pad,hi=h[t]+d.len+.05-pad;
  const outsideDepth=Math.max(.65,r+.15),insideDepth=d.len+pad+.04;
  // Project nearby jambs and furniture onto the doorway tangent.
  for(const b of NAV.floors[d.f].solids){
    if(world.terrain&&!bodyOverlap(b,h.y))continue;
    if(b.off||b[n+'0']>h[n]+(d.swing>0?insideDepth:outsideDepth)+pad||
       b[n+'1']<h[n]-(d.swing>0?outsideDepth:insideDepth)-pad)continue;
    if(b[t+'1']<=h[t]+d.len/2)lo=Math.max(lo,b[t+'1']+pad);
    if(b[t+'0']>=h[t]+d.len/2)hi=Math.min(hi,b[t+'0']-pad);
  }
  if(hi<lo)return null;
  const mid={x:h.x,z:h.z};mid[t]=(lo+hi)/2;
  const outside=doorOffset(d,mid,-d.swing*outsideDepth);
  const inside=doorOffset(d,mid,d.swing*insideDepth);
  if(!clearPath(d.f,outside,inside,r+.01,d))return null;
  return {d,mid,inside,outside};
}
function stamp(m,b,r){
  const first=Math.max(0,Math.floor((b.x0-r-NAV.x0)/NAV.c)),last=Math.min(NAV.w-1,Math.floor((b.x1+r-NAV.x0)/NAV.c));
  const end=Math.min(NAV.h-1,Math.floor((b.z1+r-NAV.z0)/NAV.c));
  for(let j=Math.max(0,Math.floor((b.z0-r-NAV.z0)/NAV.c));j<=end;j++)
    for(let i=first;i<=last;i++){
      const id=j*NAV.w+i,p=gridPoints[id];
      if(world.terrain&&(!bodyOverlap(b,NAV.floors[0].heights[id])||!villageHit(b,p,p,r)))continue;
      if(boxDist(p.x,p.z,b)<r*r)m[id]=1;
    }
}
function nearbyCell(f,p,r,m,dist,range=3){
  const id=navIdx(p.x,p.z);if(id<0)return -1;
  let best=-1,cost=Infinity;
  for(let j=-range;j<=range;j++)for(let i=-range;i<=range;i++){
    const k=id+j*NAV.w+i;
    if(k<0||k>=cells||m[k]||dist&&dist[k]<0)continue;
    const q=gridPoints[k],s=dist2(p.x,p.z,q.x,q.z);
    if(s<cost&&clearPath(f,p,q,r)){cost=s;best=k;}
  }
  return best;
}
function navGraph(f,r,friend){
  const floor=NAV.floors[f],key=r+':'+friend;
  if(floor.graphs.has(key))return floor.graphs.get(key);
  if(world.terrain&&!floor.heights){
    floor.heights=new Float32Array(cells);
    floor.surfaces=new Array(cells);
    for(let i=0;i<cells;i++){
      const p=gridPoints[i],s=world.terrain.sample(p.x,p.z);
      floor.heights[i]=s.y;floor.surfaces[i]=s.surfaceId;
    }
  }
  let base=floor.base.get(r);
  if(!base){
    base=new Uint8Array(cells);
    for(const c of floor.solids)if(!c.off)stamp(base,c,r+.012);
    if(!world.terrain)stamp(base,laneBox,.01);
    floor.base.set(r,base);
  }
  const m=base.slice(),edges=new Map(),portals=[];
  if(world.terrain){
    for(const g of floor.gates)if(!g.open)stamp(m,g.col,r);
  }else if(floor.gate&&!floor.gate.open)stamp(m,floor.gate.col,r);
  for(const d of floor.doors){
    stamp(m,d.colClosed,r+.01);stamp(m,d.colOpen,r+.01);
  }
  for(const d of floor.doors){
    // Prefer an already open exit over disturbing a second closed leaf in the same room.
    if(!d.open&&(!friend||d.room&&floor.doors.some(other=>other.room===d.room&&other.open)))continue;
    const portal=navPortal(d,r,friend);if(!portal)continue;
    portals.push(portal);
    const a=nearbyCell(f,portal.inside,r,m),b=nearbyCell(f,portal.outside,r,m);
    if(a<0||b<0)continue;
    for(const [from,to,entry,exit] of [[a,b,portal.inside,portal.outside],[b,a,portal.outside,portal.inside]]){
      if(!edges.has(from))edges.set(from,[]);
      edges.get(from).push({to,portal,entry,exit});
    }
  }
  const cardinal=world.terrain?villageEdges(m,r,friend):null;
  const graph={m,edges,portals,key,cardinal};floor.graphs.set(key,graph);return graph;
}
function navMask(f){return navGraph(f,ZR,false).m;}
const offsets=[1,-1,NAV.w,-NAV.w];
function navField(f,tx,tz,r=ZR,friend=false){
  const floor=NAV.floors[f],graph=navGraph(f,r,friend),{m,edges}=graph;
  const key=[f,floor.rev,graph.key,navIdx(tx,tz)].join(':');
  if(NAV.fields.has(key)){NAV.stats.hits++;return NAV.fields.get(key);}
  if(NAV.frame!==G.time){NAV.frame=G.time;NAV.cold=0;}
  if(NAV.cold>=3)return null;
  const goal={x:tx,z:tz};
  let start=nearbyCell(f,goal,r,m);
  // A smaller target can hug a desk or wall. Anchor its field on the
  // nearest visible body-sized cell, without projecting through the wall.
  if(start<0)start=nearbyCell(f,goal,.045,m);
  if(start<0)return null;
  NAV.cold++;NAV.stats.builds++;
  if(NAV.fields.size>=16){
    const oldest=NAV.fields.keys().next().value;
    NAV.pool.push(NAV.fields.get(oldest));NAV.fields.delete(oldest);
  }
  const fl=NAV.pool.pop()||{dist:new Int32Array(cells),next:new Int32Array(cells)};
  const {dist,next}=fl;dist.fill(-1);fl.f=f;
  let head=0,tail=0;
  dist[start]=0;next[start]=-1;navQueue[tail++]=start;
  while(head<tail){
    const cur=navQueue[head++];
    for(const step of offsets){
      const k=cur+step;
      if(k<0||k>=cells||m[k]||dist[k]>=0||Math.abs(k%NAV.w-cur%NAV.w)>1)continue;
      // Reverse BFS: the walker moves from k to cur.
      if(graph.cardinal&&!(graph.cardinal[k]&(1<<offsets.indexOf(-step))))continue;
      dist[k]=dist[cur]+1;next[k]=cur;navQueue[tail++]=k;
    }
    const links=edges.get(cur);
    if(links)for(const {to} of links)if(dist[to]<0){
      dist[to]=dist[cur]+1;next[to]=cur;navQueue[tail++]=to;
    }
  }
  NAV.fields.set(key,fl);return fl;
}
function releasePortal(a){
  if(a.portal){
    const d=a.portal.d;
    d.queue=d.queue.filter(b=>b!==a);
  }
  a.portal=null;a.doorT=0;a.route=null;
}
function takePortal(a,link){
  const {portal,entry,exit}=link;
  a.portal={...portal,entry,exit,phase:'align'};
  portal.d.queue.push(a);a.route=null;
}
function portalStep(a,p,r,dt,friend){
  const s=a.portal,{d,entry,exit}=s;
  s.tick=G.time;
  // Ji-eun may leave her own refuge after the choice. Its protection against attacks stays intact.
  const leaving=friend&&d.safe&&a.follow&&doorNormal(d,p)*d.swing>0;
  const blocked=friend?d.boarded||d.padlocked||!d.open&&(
    occupied(d,a)||d.threat||d.safe&&!G.flags.safeBreached&&!leaving):
    !d.canBreach()||!d.open&&a.evidence?.door!==d;
  if(a.f!==d.f||blocked){
    releasePortal(a);return null;
  }
  const side=Math.sign(doorNormal(d,entry)),depth=side*doorNormal(d,p);
  if(!d.open&&s.phase==='cross'){
    // A door shut before entry. Return to the same approach before knocking.
    if(depth<0){releasePortal(a);return null;}
    s.phase='align';a.doorT=0;
  }
  let rank=0,ahead=null;
  for(const b of d.queue){
    if(b===a)break;
    if(b.dead||b.portal?.d!==d||G.time-b.portal.tick>=.6)continue;
    // Once the leader has cleared the centre, let the next body line up.
    if(b.portal.phase==='cross'&&side*doorNormal(d,b.portal.entry)>0&&side*doorNormal(d,(b.g||b.parts.g).position)<-.42)continue;
    rank++;ahead=b;
  }
  if(rank>0){
    s.phase='queue';
    const q=ahead&&(ahead.g||ahead.parts.g).position;
    if(q&&dist2(p.x,p.z,q.x,q.z)<(r+.62)**2)return null;
    if(dist2(p.x,p.z,entry.x,entry.z)<(r+.55)**2)return null;
    return entry;
  }
  if(s.phase==='queue')s.phase='align';
  if(s.phase==='align'){
    const tangent=d.axis==='x'?p.x-entry.x:p.z-entry.z;
    const ready=d.open&&Math.abs(d.g.rotation.y)>=1.55;
    if(ready&&depth<Math.abs(doorNormal(d,entry))&&Math.abs(tangent)<.055&&clearPath(a.f,p,exit,r,d))s.phase='cross';
    else if(dist2(p.x,p.z,entry.x,entry.z)>.0016)return entry;
    else s.phase=d.open?'swing':'knock';
  }
  if(!d.open){
    s.phase='knock';
    if(!friend){
      a.yaw=Math.atan2(entry.x-exit.x,entry.z-exit.z);
      return null;
    }
    d.setOpen(true,true);
  }
  a.doorT=0;
  if(Math.abs(d.g.rotation.y)<1.55){s.phase='swing';return null;}
  s.phase='cross';
  if(dist2(p.x,p.z,exit.x,exit.z)<.0016){releasePortal(a);return null;}
  return exit;
}
function planRoute(a,p,goal,r,friend){
  const f=a.f,floor=NAV.floors[f];
  NAV.stats.replans++;
  const route=a.route={goal,f,rev:floor.rev};
  if(clearPath(f,p,goal,r)){route.direct=true;return goal;}
  const graph=navGraph(f,r,friend);
  let nearest=null,cost=Infinity;
  // Short approaches need no cell at all, including a spawn in the throat.
  for(const portal of graph.portals){
    const {d,inside,outside}=portal,n=doorNormal(d,p);
    if(n*doorNormal(d,goal)>0)continue;
    const entry=n*d.swing>0?inside:outside,exit=entry===inside?outside:inside;
    const len=Math.hypot(entry.x-p.x,entry.z-p.z)+Math.hypot(exit.x-goal.x,exit.z-goal.z);
    if(len>=cost||!clearPath(f,p,entry,r,d)||!clearPath(f,exit,goal,r,d))continue;
    nearest={portal,entry,exit};cost=len;
  }
  if(nearest){
    if(!friend&&a.state==='idle'&&!nearest.portal.d.open){route.retry=G.time+.5;return null;}
    takePortal(a,nearest);return null;
  }
  const fl=navField(f,goal.x,goal.z,r,friend);
  if(!fl){route.retry=G.time+.08+(a.id%5||0)*.01;return null;}
  let id=nearbyCell(f,p,r,graph.m,fl.dist);
  if(id<0){
    NAV.stats.fallbacks++;id=nearbyCell(f,p,r,graph.m,fl.dist,8);
    if(id<0){route.retry=G.time+.35;return null;}
  }
  let point=gridPoints[id];
  // String-pull only as far as the next portal. Never smooth a corner through a jamb.
  while(fl.next[id]>=0){
    const next=fl.next[id],link=graph.edges.get(id)?.find(e=>e.to===next);
    if(link){
      if(clearPath(f,p,link.entry,r)){takePortal(a,link);return null;}
      break;
    }
    if(!clearPath(f,p,gridPoints[next],r))break;
    point=gridPoints[next];id=next;
  }
  if(dist2(p.x,p.z,point.x,point.z)<.0001){route.retry=G.time+.25;return null;}
  route.point=point;return point;
}
function routeStep(a,p,goal,r,dt,friend=false){
  if(a.portal){
    const target=portalStep(a,p,r,dt,friend);
    if(a.portal)return target;
  }
  const route=a.route;
  if(route&&route.f===a.f&&route.rev===NAV.floors[a.f].rev){
    if(route.direct&&dist2(goal.x,goal.z,route.goal.x,route.goal.z)<.0001)return route.goal;
    if(!route.direct&&dist2(goal.x,goal.z,route.goal.x,route.goal.z)<.64){
      if(route.retry>G.time)return null;
      if(route.point&&dist2(p.x,p.z,route.point.x,route.point.z)>.0001)return route.point;
    }
  }
  const point=planRoute(a,p,goal,r,friend);
  return a.portal?portalStep(a,p,r,dt,friend):point;
}
function stairLanding(up){
  return {x:up?16.56:23.08,z:1.15};
}
function navigate(a,p,goal,f,r,dt,friend=false){
  // Some patrol spawns and knockbacks start slightly inside a solid.
  // Walk out along the contact normal before testing an outward sweep.
  if(!a.flight&&!a.portal&&!a.route){
    const [x,z]=collideCircle(p.x,p.z,p.y,a.f,r+.002);
    if(dist2(x,z,p.x,p.z)>.000001)return {x,z,contact:true};
  }
  if(world.terrain)return routeStep(a,p,goal,r,dt,friend);
  if(!a.flight&&a.f!==f&&!a.portal){
    const up=f>a.f,entry=stairLanding(up),lower=up?a.f:a.f-1;
    if(dist2(p.x,p.z,entry.x,entry.z)>.0016)return routeStep(a,p,entry,r,dt,friend);
    if(NAV.floors[lower].gate&&!NAV.floors[lower].gate.open)return null;
    a.flight={lower,up,exit:stairLanding(!up)};a.route=null;
  }
  if(a.flight){
    const {lower,up,exit}=a.flight;
    if(NAV.floors[lower].gate&&!NAV.floors[lower].gate.open)return null;
    if(dist2(p.x,p.z,exit.x,exit.z)>.0016||Math.abs(p.y-(lower+Number(up))*CFG.FH)>.06)return exit;
    a.flight=null;a.route=null;
    return navigate(a,p,goal,f,r,dt,friend);
  }
  return routeStep(a,p,goal,r,dt,friend);
}
function moveActor(a,p,target,r,speed,dt,friend=false){
  if(world.terrain)recoverVillage(a,p,r);
  const dx=target.x-p.x,dz=target.z-p.z,len=Math.hypot(dx,dz);
  const travel=Math.min(len,speed*dt),steps=Math.max(1,Math.ceil(travel/.1));
  let moved=0;
  for(let i=0;i<steps;i++){
    const k=travel/(len||1)/steps,q={x:p.x+dx*k,z:p.z+dz*k};
    if(!clearPath(a.f,p,q,r,a.portal?.phase==='cross'?a.portal.d:null,!!a.flight,target.contact,friend?'friend':'walker')||
       !friend&&inSafeRoom(a.f,q.x,q.z)&&!inSafeRoom(a.f,p.x,p.z))break;
    if(world.terrain){
      plantVillage(a,p,q);
      moved+=travel/steps;
      continue;
    }
    const ref=a.flight&&inLane(q.x,q.z)?stairH(q.x,q.z,a.flight.lower):p.y;
    const ground=groundAt(q.x,q.z,ref);
    if(!Number.isFinite(ground)||Math.abs(ground-p.y)>.75)break;
    p.x=q.x;p.z=q.z;p.y+=clamp(ground-p.y,-4*dt/steps,4*dt/steps);
    const floor=clamp(Math.round(p.y/CFG.FH),0,CFG.FLOORS);
    if(friend)a.setFloor(floor);else a.f=floor;
    moved+=travel/steps;
  }
  // Only count time with a movement budget. Knocking and queueing are intentional.
  if(travel>0){
    a.progress=(a.progress||0)+moved;a.stuckT=(a.stuckT||0)+dt;
    if(a.progress>=.06){a.progress=0;a.stuckT=0;}
    else if(a.stuckT>.36){releasePortal(a);a.stuckT=0;}
  }
  return moved;
}
function stairH(x,z,f){
  const LA=CFG.LANE;
  const t=clamp((x-LA.x0)/(LA.x1-LA.x0),0,1);
  const nSteps=Math.round((LA.x1-LA.x0)/CFG.STEP);
  const step=Math.min(nSteps-0.001,Math.floor((x-LA.x0)/CFG.STEP));
  return f*CFG.FH+(Math.floor(step)+1)*CFG.FH/nSteps;
}
function groundAt(x,z,yRef){
  if(world.terrain)return world.terrain.resolveGround(x,z,yRef).y;
  let g=-Infinity;
  const band=6;
  for(let f=Math.max(0,Math.floor(yRef/CFG.FH)-1);f<=Math.min(CFG.FLOORS,Math.ceil(yRef/CFG.FH)+1);f++){
    const y=f*CFG.FH;
    if(y>yRef+0.7)continue;
    if((ming?x>=-32&&x<=30&&Math.abs(z)<=16:x>=-24&&x<=24&&z>=-10&&z<=10)&&!inLane(x,z))g=Math.max(g,y);
  }
  if(inLane(x,z)){
    if(yRef>-0.5)g=Math.max(g,0);   // the Ground slab under the first flight: never a bottomless shaft
    const f=Math.max(0,Math.floor((yRef+0.7)/CFG.FH));
    const cand=stairH(x,z,f);
    if(cand<=yRef+0.7)g=Math.max(g,cand);
    const f2=f-1;
    if(f2>=0){const c2=stairH(x,z,f2);if(c2<=yRef+0.7)g=Math.max(g,c2);}
  }
  return g;
}
function collideCircle(px,pz,py,f,r=CFG.R){
  if(world.terrain)return villageCorrect(px,pz,py,r);
  for(let ff=Math.max(0,f-1);ff<=Math.min(CFG.FLOORS,f+1);ff++){
    const arr=world.cols[ff];
    for(let i=0;i<arr.length;i++){
      const c=arr[i];
      if(c.off)continue;
      if(c.y1<py+0.35||c.y0>py+1.5)continue;
      const nx=clamp(px,c.x0,c.x1),nz=clamp(pz,c.z0,c.z1);
      let dx=px-nx,dz=pz-nz;const d2=dx*dx+dz*dz;
      if(d2<r*r){
        if(d2>1e-9){const d=Math.sqrt(d2);px=nx+dx/d*r;pz=nz+dz/d*r;}
        else{
          const l=px-c.x0,rt=c.x1-px,b=pz-c.z0,t=c.z1-pz;
          const m=Math.min(l,rt,b,t);
          if(m===l)px=c.x0-r;else if(m===rt)px=c.x1+r;else if(m===b)pz=c.z0-r;else pz=c.z1+r;
        }
      }
    }
  }
  return [px,pz];
}
/* Can this thing physically touch that spot? Same slab test as losClear, but a SHUT DOOR counts:
   sight passes through a door gap (and through glass), an arm does not. Used for every attack. */
function reachClear(x0,z0,x1,z1,f,y0,y1){
  if(world.terrain)return villageRay(x0,z0,x1,z1,y0,y1,true);
  const dx=x1-x0,dz=z1-z0,ey=f*CFG.FH;
  const arr=world.cols[f]||[];
  for(let i=0;i<arr.length;i++){
    const c=arr[i];
    if(c.off)continue;
    if(c.y1<ey+0.4||c.y0>ey+1.6)continue;
    let tmin=0,tmax=1;
    if(Math.abs(dx)<1e-9){if(x0<c.x0||x0>c.x1)continue;}
    else{
      let t1=(c.x0-x0)/dx,t2=(c.x1-x0)/dx;if(t1>t2){const tt=t1;t1=t2;t2=tt;}
      tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);if(tmin>tmax)continue;
    }
    if(Math.abs(dz)<1e-9){if(z0<c.z0||z0>c.z1)continue;}
    else{
      let t1=(c.z0-z0)/dz,t2=(c.z1-z0)/dz;if(t1>t2){const tt=t1;t1=t2;t2=tt;}
      tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);if(tmin>tmax)continue;
    }
    return false;
  }
  return true;
}
function losClear(x0,z0,x1,z1,f,y0,y1){
  if(world.terrain)return villageRay(x0,z0,x1,z1,y0,y1,false);
  const dx=x1-x0,dz=z1-z0,ey=f*CFG.FH;
  for(let ff=Math.max(0,f-1);ff<=Math.min(CFG.FLOORS,f+1);ff++){
    const arr=world.cols[ff];
    for(let i=0;i<arr.length;i++){
      const c=arr[i];
      // Gameplay LOS deliberately allows doors. Labels also respect leaves and gates.
      if(c.off||(!c.los&&!(y0!==undefined&&(c.isDoor||c.blocksMarker))))continue;
      if(y0===undefined&&(c.y1<ey+0.5||c.y0>ey+1.6))continue;   // a wall on the floor above/below does not block this floor
      // slab test
      let tmin=0,tmax=1;
      if(Math.abs(dx)<1e-9){if(x0<c.x0||x0>c.x1)continue;}
      else{
        let t1=(c.x0-x0)/dx,t2=(c.x1-x0)/dx;if(t1>t2){const tt=t1;t1=t2;t2=tt;}
        tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);if(tmin>tmax)continue;
      }
      if(Math.abs(dz)<1e-9){if(z0<c.z0||z0>c.z1)continue;}
      else{
        let t1=(c.z0-z0)/dz,t2=(c.z1-z0)/dz;if(t1>t2){const tt=t1;t1=t2;t2=tt;}
        tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);if(tmin>tmax)continue;
      }
      if(y0!==undefined){
        const a=lerp(y0,y1,tmin),b=lerp(y0,y1,tmax);
        if(Math.max(a,b)<c.y0||Math.min(a,b)>c.y1)continue;
      }
      return false;
    }
  }
  return true;
}

/* =====================================================================
   SECTION D · PLAYER · ZOMBIES · COMBAT · FLARES
===================================================================== */
const player={
  pos:new THREE.Vector3(-21.5,0.1,0),vy:0,yaw:Math.PI/2,pitch:0,
  hp:100,st:100,battery:70,flash:false,on:false,crouch:false,third:false,weapon:'melee',
  floor:0,grounded:true,down:false,dead:false,respawnT:0,bleedT:0,invulnT:0,
  bob:0,bobT:0,stepAcc:0,stride:0,running:false,exhausted:false,attackT:0,medkitT:0,swingT:0,shakeT:0,dmgFlash:0,speed:0,
};
const CHECK={floor:0};
let spot,camFill,camShake=0,muzzle=null,muzzleT=0;

function setupCameraRig(){
  spot=new THREE.SpotLight(0xfff2d6,0,36,0.80,0.92,1.20);
  const cookie=V2.getFlashlightCookie();
  if(cookie)spot.map=cookie;
  spot.castShadow=true;spot.shadow.mapSize.set(512,512);spot.shadow.camera.near=0.2;spot.shadow.camera.far=22;spot.shadow.bias=-0.004;
  spot.position.set(0.16,-0.12,0);
  camera.add(spot);
  spot.target.position.set(0.16,-0.12,-1);camera.add(spot.target);
  camFill=new THREE.PointLight(0xffe8c0,0,4,1.8);camera.add(camFill);
  muzzle=new THREE.PointLight(0xffc888,0,9,1.8);scene.add(muzzle);
  scene.add(camera);
}

/* ---------- humanoid builder (zombies, players, remote players) ---------- */
/* Rounded, proportioned people (and infected).
   Conventions the animation code relies on:
   - the model faces -Z; legs hang from the hips on the root group (rotation.x > 0 swings a leg forward)
   - the TORSO pivots at the waist and is turned 180° (order YXZ), so torso.rotation.x > 0 leans FORWARD;
     head and arms are children of the torso: arm.rotation.x < 0 raises an arm forward, head.rotation.x > 0 nods
   - torso and head are single-material meshes (zombies clone them for the hit flash) */
const _HGEO={};
const hgeo=(k,f)=>_HGEO[k]||(_HGEO[k]=f());
const _HMAT={};
const hmat=(k,f)=>_HMAT[k]||(_HMAT[k]=f());
// Preserve the scene root so navigation, labels, hitboxes and network ids
// survive a mesh upgrade. Only replace children that belong to the old model.
function upgradeRig(parts,opts,onReady){
  const key=ancient()?V2.mingRig(opts):opts.robot?'bot':opts.appearance||(['jieun','park'].includes(opts.ztype)?opts.ztype+'_infected':opts.ztype||opts.look);
  if(!IS_BROWSER||!key||parts.charKey===key)return;
  const root=parts.g,visuals=root.children.slice();
  V2.defer(key,()=>{
    const next=V2.spawnCharacter(opts);
    if(!next||!root.parent)return;
    root.remove(...visuals);
    root.add(next.model);
    Object.assign(parts,next,{g:root});
    onReady?.(parts);
  });
}
function buildHumanoid(opts={}){
  if(V2.ready){
    const v2p=V2.spawnCharacter(opts);
    if(v2p)return v2p;
  }
  // Procedural wounds consume randomness. A slow peer must still roll
  // exactly the same room and pickup layout as a fully streamed peer.
  const previous=gameRandom;
  if(IS_BROWSER||ancient())gameRandom=seededRandom((G.seed||1)+ZID);
  try{return proceduralHumanoid(opts);}finally{gameRandom=previous;}
}
function proceduralHumanoid(opts){
  const g=new THREE.Group();
  const Z=!!opts.zombie,RB=!!opts.robot;
  const ztype=opts.ztype||'shambler';
  const look=opts.look||(Z?ztype:(RB?'robot':'player'));
  const lkBase=Z?(ZLOOK[ztype]||ZLOOK.shambler):null;
  const lk=Z?{...lkBase,cloth:lkBase.cloth==='zgreen'?'zgreen'+(opts.variant??irand(0,2)):lkBase.cloth}:null;
  const zm=Z&&TEX.zskin?zMats(lk):null;
  // infected students: some are girls (skirt, long hair); Park and the big ones are not
  const girl=(!Z&&!RB&&!!opts.girl)||Z&&!RB&&(ztype==='jieun'||(opts.girl&&!['brute','watcher','park'].includes(ztype)));
  const std=(c,r=.9,extra={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,...extra});
  const shared=(k,c,r,extra)=>hmat(k,()=>std(c,r,extra));
  // ---- materials
  const skin=Z?(zm?zm.skin:shared('zsk',0x8a9078,.92)):(RB?std(opts.skin||0xd8dde2,.35,{metalness:.4}):std(opts.skin||0xb08a6a,.72));
  const top=Z?(zm?zm.cloth:shared('zcl',0x3a3a3a,1)):(RB?std(opts.cloth||0x3a86ff,.45,{metalness:.25}):std(opts.cloth||0x35404e,.95));
  let pants=RB?top:shared('pants'+(opts.pants??(Z?0x22242a:0x26282e)),opts.pants??(Z?0x22242a:0x26282e),1);
  const shoe=shared('shoe',0x18150f,.6);
  const dark=shared('dark',0x0b0808,1);
  const blood=shared('blood',0x4a0306,.35);
  const hairM=shared('hair'+(Z?lk.hair:(opts.hair??0x1b1612)),Z?lk.hair:(opts.hair??0x1b1612),.95);
  const texMat=(k,rough=1,rep)=>hmat('tex_'+k+(rep||''),()=>{const t=new THREE.CanvasTexture(TEX[k]);t.colorSpace=THREE.SRGBColorSpace;
    if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,1);}return new THREE.MeshStandardMaterial({map:t,color:0xb0b0b0,roughness:rough});});
  if(Z&&!RB&&ztype!=='park'&&TEX.ztrousers)pants=texMat('ztrousers',1,2);
  let thighM=pants,shinM=pants,armTop=top,foreM=RB?top:(Z?skin:top);
  const sockM=TEX.sock?texMat('sock',1,3):shared('sock',0xe8e6e0,1);
  if(look==='jieun'||girl){thighM=skin;shinM=sockM;}
  // Ji-eun (alive): knit cardigan with a bloody smear, rolled sleeves
  let topM=top;
  if(look==='jieun'&&TEX.cardigan){topM=hmat('cardiganM',()=>{const t=new THREE.CanvasTexture(TEX.cardigan);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,roughness:1});});armTop=topM;foreM=topM;}
  const skirtM=TEX.plaid?texMat('plaid',1,3):shared('skirt',0x5a5e64,1);
  // ---- geometry (shared across every body)
  const cap=(r,l)=>hgeo('cap'+r+'_'+l,()=>new THREE.CapsuleGeometry(r,l,4,12));
  const cyl=(a,b,h,s=10)=>hgeo('cyl'+a+'_'+b+'_'+h+'_'+s,()=>new THREE.CylinderGeometry(a,b,h,s));
  const sph=(r,w=12,hh=9)=>hgeo('sph'+r+'_'+w+'_'+hh,()=>new THREE.SphereGeometry(r,w,hh));
  // Rounded shells are shared across local, remote and fallback bodies.
  const shell=(w,h,d)=>hgeo('shell'+w+'_'+h+'_'+d,()=>{
    const geo=new THREE.SphereGeometry(1,16,12),p=geo.attributes.position;
    const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.46);
    for(let i=0;i<p.count;i++)p.setXYZ(i,w*.5*round(p.getX(i)),h*.5*round(p.getY(i)),d*.5*round(p.getZ(i)));
    geo.computeVertexNormals();
    return geo;
  });
  const put=(geo,mat,x,y,z,parent,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(sx!==1||sy!==1||sz!==1)m.scale.set(sx,sy,sz);(parent||g).add(m);return m;};
  const parts={};
  const brute=Z&&ztype==='brute';
  // ---- torso: pivots at the waist, faces +Z locally (turned 180°)
  const torsoGeo=RB?hgeo('torsoR',()=>shell(.44,.6,.26).clone().translate(0,.32,0))
    :hgeo(brute?'torsoB':'torso',()=>{const q=new THREE.CapsuleGeometry(0.17,0.28,5,16);q.rotateY(Math.PI);q.scale(brute?1.42:1.16,1,brute?0.82:0.66);q.translate(0,0.33,0);return q;});
  parts.torso=new THREE.Mesh(torsoGeo,topM);
  parts.torso.position.set(0,0.94,0);
  parts.torso.rotation.order='YXZ';parts.torso.rotation.y=Math.PI;
  g.add(parts.torso);
  const T0=parts.torso;
  // pelvis (on the root, so the legs stay attached)
  if(!RB)put(cap(0.14,0.08),pants,0,0.93,0,g,brute?1.4:1.18,0.85,brute?1.0:0.8);
  else put(shell(0.36,0.18,0.24),pants,0,0.9,0);
  // neck + head
  put(cyl(0.048,0.056,0.14),skin,0,0.69,0.005,T0);
  const headGeo=RB?shell(0.26,0.26,0.26):sph(0.112,20,16);
  parts.head=new THREE.Mesh(headGeo,Z&&zm&&zm.face?zm.face:skin);
  parts.head.position.set(0,0.83,0.01);
  if(!RB)parts.head.scale.set(0.9,1.08,1);
  T0.add(parts.head);
  const H=parts.head;
  if(RB){
    put(shell(0.22,0.16,0.02),shared('rbface',0x101418,.3),0,0.01,0.126,H);
    const em=std(0x081018,.5,{emissive:0x19c8ff,emissiveIntensity:2.8});
    parts.eyeL=put(sph(0.028),em,0.055,0.03,0.145,H);
    parts.eyeR=put(sph(0.028),em,-0.055,0.03,0.145,H);
    put(cyl(0.01,0.01,0.18),shared('rail',0x666a70,.5),0,0.22,0,H);
    put(sph(0.035),std(0x112233,.5,{emissive:0xffd23f,emissiveIntensity:2.2}),0,0.32,0,H);
    put(shell(0.2,0.12,0.02),std(0x0a0e12,.4,{emissive:0x19c8ff,emissiveIntensity:.9}),0,0.38,0.126,T0);
  }else if(Z){
    // sunken sockets, ember pupils, a slack jaw, teeth and blood
    for(const sx of [1,-1]){
      put(sph(0.022,8,6),shared('ear',0x6a6a58,.9),0.104*sx,0,0,H,0.45,1,0.8);
    }
    const em=hmat('zeye'+lk.eye,()=>std(0x220000,.5,{emissive:lk.eye,emissiveIntensity:2.8}));
    parts.eyeL=put(sph(0.011,8,6),em,0.041,0.018,0.104,H);
    parts.eyeR=put(sph(0.011,8,6),em,-0.041,0.018,0.104,H);
    put(shell(0.045,0.024,0.025),shared('zmouth',0x140002,1),0,-0.052,0.097,H);  // open mouth
    const tooth=shared('tooth',0xa89d80,.6);
    for(let i=0;i<4;i++)put(cyl(.004,.0008,.012,6),tooth,-0.017+i*0.011,-0.046,0.1,H);   // teeth inside the mouth, not a white grid
    put(sph(0.03,8,6),blood,0.062,-0.018,0.08,H,0.6,1,0.4);                 // torn cheek
    if(ztype!=='screamer'){                                                  // matted, patchy hair
      put(hgeo('hairZ',()=>new THREE.SphereGeometry(0.118,14,8,0,Math.PI*2,0,Math.PI*0.42)),hairM,0,0.012,-0.006,H);
    }
    if(ztype==='park'){                                                      // his glasses, cracked
      const rim=shared('rim',0x202020,.4,{metalness:.6});
      for(const sx of [1,-1])put(hgeo('lens',()=>new THREE.TorusGeometry(0.02,0.004,6,14)),rim,0.041*sx,0.018,0.112,H);
    }
    // wounds / stains on the clothes
    put(sph(0.03,8,6),blood,0.07,0.26,0.112*(brute?1.23:1),T0,1,1.3,0.12);

    if(brute){ // ribs through the rags
      const rib=shared('rib',0xcfc4a8,.8);
      for(let i=0;i<4;i++)put(shell(0.22,0.022,0.02),rib,-0.02,0.2+i*0.06,0.15,T0);
    }
    if(ztype==='park'){
      put(shell(0.1,0.22,0.01),shared('shirt',0xcfcac0,1),0,0.47,0.111,T0);
      put(shell(0.03,0.2,0.012),shared('ptie',0x5a1a1a,.8),0,0.45,0.118,T0);
    }
    if(girl){
      put(shell(0.21,0.28,0.06),hairM,0,-0.07,-0.095,H);                       // long, matted hair
      put(cyl(.026,.005,.22,8),hairM,0.1,-0.06,0.02,H);put(cyl(.026,.005,.22,8),hairM,-0.1,-0.06,0.02,H);
      put(cyl(0.17,0.25,0.3,14),skirtM,0,0.8,0);
    }
    // ---- wounds: a few, different on every body, still wet and running
    const raw=shared('woundRaw',0x3a0507,.55),crater=shared('woundDark',0x120102,.8),drip=shared('drip',0x5a0407,.18,{metalness:.15});
    const bone=shared('bone',0xd9d0b4,.6);
    parts.wounds=[];
    const wound=(parent,x,y,z,size,dripLen,dirZ=1)=>{
      const w=new THREE.Group();w.position.set(x,y,z);parent.add(w);
      put(sph(size*1.15,10,8),raw,0,0,-0.006*dirZ,w,1,0.8,0.18);          // wet torn edge, flush with the skin
      put(sph(size*0.7,8,6),crater,size*0.1,0,0.002*dirZ,w,1,0.75,0.15);   // the dark hole
      if(dripLen>0)put(cyl(.002,.004,dripLen,6),drip,size*0.25,-dripLen/2-size*0.5,0.004*dirZ,w);
      parts.wounds.push(w);return w;
    };
    const pool=['neck','shoulder','arm','chest','thigh','scalp','side'];
    for(let i=pool.length-1;i>0;i--){const j=irand(0,i);[pool[i],pool[j]]=[pool[j],pool[i]];}
    const nW=ztype==='brute'||ztype==='watcher'?4:irand(2,3);
    parts._woundKinds=pool.slice(0,nW);
    parts._needLimbWounds=[];
    for(const k of parts._woundKinds){
      if(k==='neck'){wound(T0,rand(0.03,0.05)*(gameRandom()<0.5?1:-1),0.68,0.05,0.03,0.18);}   // THE bite
      else if(k==='chest')wound(T0,rand(-0.1,0.1),rand(0.3,0.45),0.113*(brute?1.23:1),0.035,rand(0.1,0.2));
      else if(k==='side')wound(T0,0.09*(brute?1.3:1),rand(0.12,0.25),0.105*(brute?1.23:1),0.03,0.12);
      else if(k==='scalp')wound(H,rand(-0.03,0.03),0.06,0.108,0.018,0.06);   // forehead gash
      else parts._needLimbWounds.push(k);                                     // limbs exist further down
    }
    parts._woundMats={raw,crater,drip,bone};parts._wound=wound;
  }else{
    // ---- a person: eyes, brows, nose, mouth, ears, hair
    const white=shared('eyew',0xeeeae4,.4),iris=shared('iris',0x2a1c14,.3);
    for(const sx of [1,-1]){
      put(sph(0.016,10,8),white,0.04*sx,0.014,0.097,H,1,0.8,0.6);
      put(sph(0.008,8,6),iris,0.04*sx,0.014,0.106,H);
      put(shell(0.036,0.007,0.008),hairM,0.04*sx,0.042,0.104,H);
      put(sph(0.022,8,6),skin,0.104*sx,0,0,H,0.45,1,0.8);
    }
    put(sph(.015),skin,0,-.008,.11,H,.73,1.34,1);
    parts.face=put(shell(0.04,0.008,0.008),shared('lip',0x7a4a44,.7),0,-0.05,0.104,H);
    const bald=look==='park';
    put(hgeo(bald?'hairP':'hairT',()=>new THREE.SphereGeometry(0.119,16,9,0,Math.PI*2,bald?Math.PI*0.28:0,bald?Math.PI*0.3:Math.PI*0.48)),hairM,0,0.01,-0.008,H);
    if(!bald)put(shell(0.19,0.05,0.04),hairM,0,0.07,0.085,H);                 // fringe
    if(look==='jieun'){
      put(shell(0.21,0.26,0.06),hairM,0,-0.06,-0.095,H);                       // long hair down the back
      put(shell(0.035,0.2,0.05),hairM,0.1,-0.05,0.02,H);put(shell(0.035,0.2,0.05),hairM,-0.1,-0.05,0.02,H);
      put(shell(0.16,0.05,0.02),shared('collar',0xd8d4c8,1),0,0.6,0.1,T0);    // uniform collar + ribbon
      put(shell(0.06,0.04,0.012),shared('ribbon',0x8a1a24,.8),0,0.56,0.115,T0);
      put(cyl(0.17,0.25,0.3,14),skirtM,0,0.8,0);                                // plaid skirt
    }
    if(look==='park'){
      const rim=shared('rim',0x202020,.4,{metalness:.6});
      for(const sx of [1,-1])put(hgeo('lens',()=>new THREE.TorusGeometry(0.02,0.004,6,14)),rim,0.041*sx,0.014,0.112,H);
      put(shell(0.1,0.24,0.01),shared('shirt',0xe8e4dc,1),0,0.46,0.111,T0);    // shirt + tie under the jacket
      put(shell(0.03,0.22,0.012),shared('ptie',0x5a1a1a,.8),0,0.44,0.118,T0);
    }
    if(look==='player'){                                                     // hoodie + backpack
      put(sph(0.12,12,8),top,0,0.72,-0.06,T0,1.1,0.55,0.9);
      put(shell(0.3,0.36,0.14),shared('pack',0x4a3d2e,1),0,0.36,-0.17,T0);
      for(const sx of [1,-1]){
        const strap=hgeo('strap',()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(0,.17,-.16),new THREE.Vector3(0,.3,.113),
          new THREE.Vector3(0,.57,.098),new THREE.Vector3(0,.63,-.026),new THREE.Vector3(0,.51,-.16)
        ]),14,.018,6,false));
        put(strap,shared('strap',0x2a2218,1),.11*sx,0,0,T0);
      }
    }
  }
  // ---- arms: children of the torso, shoulder pivots (local +x is the body's LEFT after the 180° turn)
  parts.armL=new THREE.Group();parts.armL.position.set(brute?0.3:0.235,0.52,0);T0.add(parts.armL);
  parts.armR=new THREE.Group();parts.armR.position.set(brute?-0.3:-0.235,0.52,0);T0.add(parts.armR);
  for(const [side,arm] of [['L',parts.armL],['R',parts.armR]]){
    const torn=Z&&side==='L';                                               // one sleeve ripped away
    put(sph(0.064,10,8),torn?skin:armTop,0,0,0,arm);
    put(cyl(0.052,0.043,0.28),torn?skin:armTop,0,-0.15,0,arm);
    const elbow=new THREE.Group();elbow.position.set(0,-0.29,0);elbow.rotation.x=-0.22;arm.add(elbow);
    put(sph(0.043,8,6),torn?skin:foreM,0,0,0,elbow);
    put(cyl(0.043,0.034,0.26),foreM,0,-0.13,0,elbow);
    const hand=new THREE.Group();hand.position.set(0,-0.29,0);elbow.add(hand);
    put(sph(0.04,10,8),RB?top:skin,0,0,0,hand,0.72,1.15,0.5);
    put(cap(0.012,0.03),RB?top:skin,side==='L'?-0.028:0.028,0.012,0.018,hand).rotation.z=side==='L'?0.5:-0.5;
    if(Z){for(let i=0;i<3;i++)put(cyl(.006,.001,.052,6),skin,-0.016+i*0.016,-0.05,0.004,hand).rotation.x=0.3;} // clawed fingers
    parts['elbow'+side]=elbow;parts['hand'+side]=hand;
  }
  // ---- legs: root children, hip pivots (face -Z)
  parts.legL=new THREE.Group();parts.legL.position.set(-(brute?0.13:0.098),0.9,0);g.add(parts.legL);
  parts.legR=new THREE.Group();parts.legR.position.set(brute?0.13:0.098,0.9,0);g.add(parts.legR);
  for(const [side,leg] of [['L',parts.legL],['R',parts.legR]]){
    const rip=Z&&side==='R';                                                // a torn trouser leg
    put(cyl(0.074,0.057,0.44),thighM,0,-0.22,0,leg);
    const knee=new THREE.Group();knee.position.set(0,-0.44,0);leg.add(knee);
    put(sph(0.056,8,6),rip?skin:shinM,0,0,0,knee);
    put(cyl(0.056,0.042,0.4),rip?skin:shinM,0,-0.2,0,knee);
    const sh=put(cap(0.046,0.13),RB?top:shoe,0,-0.43,-0.045,knee,1,0.72,1);sh.rotation.x=Math.PI/2;
    parts['knee'+side]=knee;
  }
  if(opts.look==='player'||(!Z&&!RB&&!opts.look)){
    const lightM=put(hgeo('torch',()=>cyl(.032,.021,.16).clone().rotateX(Math.PI/2)),std(0x333333,.5,{metalness:.6,emissive:0xffdd88,emissiveIntensity:.4}),0,-0.02,0.07,parts.handR);
    parts.light=lightM;
  }
  if(parts._needLimbWounds){
    for(const k of parts._needLimbWounds){
      if(k==='shoulder')parts._wound(gameRandom()<0.5?parts.armL:parts.armR,0,-0.02,0.058,0.028,0.1);
      else if(k==='arm'){const el=gameRandom()<0.5?parts.elbowL:parts.elbowR;parts._wound(el,0,-0.12,0.04,0.024,0.1);
        if(gameRandom()<0.5)put(cyl(.004,.008,.09),parts._woundMats.bone,0.01,-0.13,0.045,el);}  // bone showing
      else if(k==='thigh')parts._wound(gameRandom()<0.5?parts.legL:parts.legR,0,-0.22,-0.066,0.028,0.25,-1);
    }
    delete parts._needLimbWounds;delete parts._wound;delete parts._woundMats;
  }
  if(look==='jieun'){ // a torn strip of blouse tied round her left forearm, soaked through. Hers? Someone else's?
    put(cyl(0.047,0.047,0.07,10),shared('bandage',0xd8cfc4,1),0,-0.14,0,parts.elbowL);
    put(sph(0.03,8,6),shared('bandBlood2',0x4a0306,.85),0,-0.14,0.043,parts.elbowL,1,1.5,0.3);
    const jb=shared('jBlood',0x3a0305,.9);
    put(sph(0.05,10,8),jb,0.06,0.42,0.095,parts.torso,1,1.5,0.14);        // soaked patches down the front
    put(sph(0.035,10,8),jb,-0.08,0.22,0.095,parts.torso,1,1.8,0.14);
    put(sph(0.03,8,6),jb,0.1,0.52,0.08,parts.torso,1,1,0.18);
    const sc=shared('jScratch',0x5a0507,.8);                            // fresh scratches down the right forearm
    for(let i=0;i<3;i++){const m=put(sph(.004),sc,-0.02+i*0.017,-0.13,0.043,parts.elbowR,1,14,.46);m.rotation.z=0.25;}
    if(parts.handL)put(sph(0.024,8,6),jb,0,-0.02,0.02,parts.handL,1,1,0.4);   // blood on her hands
    if(parts.handR)put(sph(0.024,8,6),jb,0,-0.02,0.02,parts.handR,1,1,0.4);
  }
  parts.g=g;
  parts.torso.castShadow=true;   // only torso/head cast shadows (perf)
  parts.head.castShadow=true;
  return parts;
}
// Derive eligibility from actor state, throttling expensive LOS checks across frames.
const markerAnchor=new THREE.Vector3(),markerNdc=new THREE.Vector3();
let _markerTick=0;
function gateMarker(marker,owner,f,wanted,idx=0){
  if(!marker)return;
  if(!wanted||G.uiLock==='cctv'||f!==player.floor||!camera.layers.test(marker.layers)){marker.visible=false;return;}
  for(let o=owner;o;o=o.parent)if(!o.visible){marker.visible=false;return;}
  const a=marker.getWorldPosition(markerAnchor),eye=camera.position;
  if(a.y<f*CFG.FH||(f<CFG.FLOORS&&a.y>=(f+1)*CFG.FH)||a.distanceToSquared(eye)>24*24){marker.visible=false;return;}
  const ndc=markerNdc.copy(a).project(camera);
  if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||Math.abs(ndc.z)>1){marker.visible=false;return;}
  if(marker.userData._losVis===undefined||((_markerTick+idx)%3===0)){
    marker.userData._losVis=losClear(eye.x,eye.z,a.x,a.z,f,eye.y,a.y);
  }
  marker.visible=marker.userData._losVis;
}
function updateWorldMarkers(){
  if(!world.built)return;
  _markerTick++;
  camera.updateMatrixWorld();
  let idx=0;
  if(playerBody)gateMarker(playerBody.name,playerBody.g,player.floor,player.third&&!player.dead&&!player.spec,idx++);
  for(const r of net.remotes.values()){
    const p=r.vis?.parts;
    if(p)gateMarker(p.name,p.g,r.f,!r.dead&&!r.spec,idx++);
  }
  for(const n of world.npcs){
    const alive=!n.gone&&!n.corpse&&n.hp>0;
    gateMarker(n.label,n.parts.g,n.f,alive,idx++);
    gateMarker(n.bar,n.parts.g,n.f,alive&&n.follow,idx++);
  }
  for(const z of world.zombies){
    gateMarker(z.body.tag,z.g,z.f,!z.dead,idx++);
    gateMarker(z.bar,z.g,z.f,!z.dead&&(z.barAlways||z.barT>0),idx++);
  }
  for(const p of pings)gateMarker(p.m,p.m.parent,p.f,p.t>0,idx++);
}
function nameSprite(txt,color='#8fd0ff'){
  const c=makeCanvas(256,64,(x,w,h)=>{x.fillStyle='rgba(0,0,0,0)';x.clearRect(0,0,w,h);x.font='bold 30px Segoe UI,Arial';x.textAlign='center';x.fillStyle=color;x.strokeStyle='rgba(0,0,0,.9)';x.lineWidth=6;x.strokeText(txt,w/2,42);x.fillText(txt,w/2,42);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:true,depthWrite:false,transparent:true}));
  s.scale.set(1.5,0.38,1);return s;
}

/* ---------- blood drops falling from wounds (pooled) ---------- */
const drips=[],freeDrips=[],_dripV=new THREE.Vector3();
let _dripMat=null,_particleGroup=null;
function ensureParticleGroup(){
  if(!_particleGroup){_particleGroup=new THREE.Group();_particleGroup.name='Particles';_particleGroup.userData.noMerge=true;}
  if(!_particleGroup.parent)scene.add(_particleGroup);
  return _particleGroup;
}
function spawnDrip(pos,f){
  if(drips.length>=40||!MD.blood)return;
  _dripMat=_dripMat||new THREE.SpriteMaterial({map:dotTex(),color:0x6a0508,transparent:true,depthWrite:false});
  const sp=freeDrips.pop()||(()=>{const s=new THREE.Sprite(_dripMat);ensureParticleGroup().add(s);return s;})();
  if(!sp.parent)ensureParticleGroup().add(sp);
  sp.scale.set(0.025,0.04,1);sp.position.copy(pos);sp.visible=true;
  drips.push({sp,vy:0,floorY:f*CFG.FH+0.02,f});
}
const dripDecals=[];
function updateDrips(dt){
  for(let i=drips.length-1;i>=0;i--){
    const d=drips[i];
    d.vy-=9.8*dt;d.sp.position.y+=d.vy*dt;
    if(d.sp.position.y<=d.floorY){
      d.sp.visible=false;freeDrips.push(d.sp);drips.splice(i,1);
      if(gameRandom()<0.35&&world.levels[d.f]){ // a small spot stays behind
        decal(d.f,d.sp.position.x,d.sp.position.z,rand(.04,.09),MAT.blood[2]);
      }
    }
  }
}
/* ---------- particles: pooled hit bursts (zero per-shot GC or shader compile) ---------- */
const bursts=[],freeBursts=[];
const MAX_BURSTS=96;
let _dotTex=null;
function dotTex(){
  if(_dotTex)return _dotTex;
  _dotTex=new THREE.CanvasTexture(makeCanvas(32,32,(x,w,h)=>{
    const g2=x.createRadialGradient(16,16,1,16,16,15);
    g2.addColorStop(0,'rgba(255,255,255,1)');g2.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g2;x.fillRect(0,0,w,h);
  }));
  return _dotTex;
}
function allocBurstSprite(){
  const mat=new THREE.SpriteMaterial({map:dotTex(),color:0xffffff,transparent:true,depthWrite:false});
  const sp=new THREE.Sprite(mat);
  sp.visible=false;
  ensureParticleGroup().add(sp);
  return {sp,mat,v:new THREE.Vector3(),life:0};
}
function warmParticlePools(){
  ensureParticleGroup();
  while(freeBursts.length+bursts.length<MAX_BURSTS)freeBursts.push(allocBurstSprite());
  _dripMat=_dripMat||new THREE.SpriteMaterial({map:dotTex(),color:0x6a0508,transparent:true,depthWrite:false});
  while(freeDrips.length+drips.length<24){
    const s=new THREE.Sprite(_dripMat);s.visible=false;_particleGroup.add(s);freeDrips.push(s);
  }
}
function burst(pos,colorHex,n=10,spd=2.4,size=0.07){
  for(let i=0;i<n;i++){
    if(bursts.length>=MAX_BURSTS){
      const oldest=bursts.shift();
      oldest.sp.visible=false;freeBursts.push(oldest);
    }
    const b=freeBursts.pop()||allocBurstSprite();
    if(!b.sp.parent)ensureParticleGroup().add(b.sp);
    b.mat.color.setHex(colorHex);
    b.mat.opacity=1;
    b.sp.scale.setScalar(size*rand(0.6,1.4));
    b.sp.position.set(pos.x+rand(-.12,.12),pos.y+rand(-.06,.12),pos.z+rand(-.12,.12));
    b.v.set(rand(-1,1),rand(0.3,1.4),rand(-1,1)).normalize().multiplyScalar(spd*rand(0.5,1.2));
    b.life=rand(0.3,0.6);
    b.sp.visible=true;
    bursts.push(b);
  }
}
function updateBursts(dt){
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i];
    b.life-=dt;
    if(b.life<=0){b.sp.visible=false;freeBursts.push(b);bursts.splice(i,1);continue;}
    b.v.y-=6.5*dt;
    b.sp.position.addScaledVector(b.v,dt);
    b.mat.opacity=clamp(b.life*2.4,0,1);
  }
}

/* ---------- first-person view model (arms + crowbar / flashlight) ---------- */
let vm=null;
function fallbackSMG(){
  const prop=new THREE.Group();   // compact SMG: receiver, barrel, magazine, grip, folding stock
  const pgm=new THREE.MeshStandardMaterial({color:0x23262b,metalness:.8,roughness:.35});
  const pdark=new THREE.MeshStandardMaterial({color:0x121416,metalness:.5,roughness:.6});
  const precv=profile(0.06,0.08,0.3,pgm);precv.position.z=-0.08;
  const pbarrel=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.14,8),pdark);pbarrel.rotation.x=Math.PI/2;pbarrel.position.set(0,0.012,-0.29);
  const pmag=profile(0.035,0.15,0.05,pdark);pmag.position.set(0,-0.1,-0.13);pmag.rotation.x=-0.15;
  const pgrip=profile(0.045,0.12,0.06,pgm);pgrip.position.set(0,-0.09,0.04);pgrip.rotation.x=0.28;
  const pstock=profile(0.02,0.05,0.18,pdark);pstock.position.set(0,-0.005,0.16);
  const psight=profile(0.012,0.025,0.02,pgm);psight.position.set(0,0.052,-0.2);
  prop.add(precv,pbarrel,pmag,pgrip,pstock,psight);
  return prop;
}
function fallbackCrowbar(){
  // crowbar · shaft + bent steel claw, looks like the real thing
  const prop=new THREE.Group();
  const cbMat=new THREE.MeshStandardMaterial({color:0x7d1f22,metalness:.75,roughness:.32});
  const cbSteel=new THREE.MeshStandardMaterial({color:0x9aa2ad,metalness:.85,roughness:.28});
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.017,0.017,0.46,8),cbMat);
  shaft.rotation.x=Math.PI/2;
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.014,0.1,8),cbMat);
  neck.rotation.x=Math.PI/2;neck.rotation.z=0.45;neck.position.set(0.012,-0.004,-0.26);
  const claw=profile(0.075,0.02,0.05,cbSteel);
  claw.position.set(0.03,0.012,-0.3);claw.rotation.y=0.35;
  const tip=profile(0.05,0.018,0.02,cbSteel);
  tip.position.set(0.055,0.012,-0.315);tip.rotation.y=0.6;
  const butt=profile(0.06,0.02,0.045,cbSteel);
  butt.position.set(0.012,-0.006,0.235);butt.rotation.y=-0.3;
  prop.add(shaft,neck,claw,tip,butt);
  prop.rotation.set(0.22,0.14,0.18);
  return prop;
}
function setupViewModel(){
  if(vm)camera.remove(vm);
  if(ming){vm=ming.view?.()||new THREE.Group();return;}
  if(V2.ready){
    const v2vm=V2.buildSlimViewModel();
    if(v2vm){
      // A late join or saved game can equip gear before its streamed mesh.
      for(const [slot,key,make] of [['pistol','smg_fp',fallbackSMG],['crowbar','crowbar_fp',fallbackCrowbar]]){
        if(V2.vmGltf[key])continue;
        const proxy=make();
        if(slot==='pistol')proxy.position.set(.04,.03,-.22);
        else proxy.position.set(.1,-.02,-.25);
        v2vm[slot].add(proxy);
        V2.defer(key,()=>proxy.removeFromParent());
      }
      vm=v2vm;camera.add(vm);return;
    }
  }
  vm=new THREE.Group();
  const skinM=new THREE.MeshStandardMaterial({color:0xb08a6a,roughness:.9});
  const sleeve=new THREE.MeshStandardMaterial({color:0x35404e,roughness:1});
  vm.grip=new THREE.Group();
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.062,.045,.36,12),sleeve);
  arm.rotation.x=Math.PI/2;arm.position.set(.01,0,.16);
  const hand=new THREE.Mesh(new THREE.CapsuleGeometry(.044,.035,5,12),skinM);
  hand.rotation.x=Math.PI/2;hand.position.z=-.06;
  vm.grip.add(arm,hand);vm.add(vm.grip);
  vm.crowbar=fallbackCrowbar();
  // pistol
  vm.pistol=fallbackSMG();
  vm.pistol.rotation.set(0.06,0,0);
  // flashlight
  vm.torch=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.033,0.22,10),new THREE.MeshStandardMaterial({color:0x2c2c30,metalness:.6,roughness:.4}));
  body.rotation.x=Math.PI/2;
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(0.027,0.027,0.02,10),new THREE.MeshStandardMaterial({color:0xfff1c0,emissive:0xffe9a8,emissiveIntensity:2}));
  lens.rotation.x=Math.PI/2;lens.position.z=-0.115;
  vm.torch.add(body,lens);
  vm.torch.rotation.set(0.1,0,0);
  vm.lens=lens;
  // bare hands: a fist and forearm, the only weapon you always have
  vm.fist=new THREE.Group();
  const fistSkin=new THREE.MeshStandardMaterial({color:0xc9a184,roughness:.85,emissive:0x2a1d14,emissiveIntensity:.55});   // a little self-lit: your own hands read in the dark
  const fistSleeve=new THREE.MeshStandardMaterial({color:0x3d4a5c,roughness:.9,emissive:0x141c26,emissiveIntensity:.8});
  const palm=new THREE.Mesh(new THREE.SphereGeometry(.055,16,10),fistSkin);
  palm.scale.set(1,.88,1.05);
  const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.019,.043,4,10),fistSkin);
  thumb.position.set(-.046,-.008,-.018);thumb.rotation.x=1.2;
  const wrist=new THREE.Mesh(new THREE.CylinderGeometry(.078,.044,.72,14),fistSleeve);
  wrist.rotation.x=Math.PI/2;wrist.position.z=.385;
  vm.fist.add(palm,thumb,wrist);
  for(let i=0;i<4;i++){
    const knuckle=new THREE.Mesh(new THREE.CapsuleGeometry(.015,.034,4,8),fistSkin);
    knuckle.position.set((i-1.5)*.025,.004,-.043+i*.003);
    vm.fist.add(knuckle);
  }
  vm.add(vm.crowbar,vm.torch,vm.pistol,vm.fist);
  vm.position.set(0.3,-0.29,-0.5);
  vm.rotation.y=-0.14;
  camera.add(vm);
}
function updateViewModel(dt,t){
  if(ming)return vm.update?.(dt,t);
  if(!vm)return;
  const isV2=!!(vm.userData&&vm.userData.isV2);
  vm.visible=!player.third&&!player.dead&&!player.down;
  const usePistol=player.weapon==='pistol'&&INV.pistol;
  player.medkitT=Math.max(0,player.medkitT-dt);
  const heal=!!(isV2&&vm.medkit&&player.medkitT>0);
  const holdFlare=!heal&&isV2&&vm.flare&&holdAct?.kind==='flare';
  if(isV2&&vm.medkit){
    vm.medkit.visible=heal;
    vm.medkit.position.y=heal?Math.sin(Math.PI*player.medkitT/0.85)*0.095:0;
  }
  if(isV2&&vm.flare){
    vm.flare.visible=!!holdFlare;
    vm.flare.position.y=holdFlare?0.044:0;
  }
  vm.crowbar.visible=!heal&&!holdFlare&&!usePistol&&INV.crowbar;
  vm.pistol.visible=!heal&&!holdFlare&&usePistol;
  vm.torch.visible=!heal&&!holdFlare&&INV.flashlight&&!INV.crowbar&&!usePistol;
  player.punchT=Math.max(0,(player.punchT||0)-dt);
  const punch=!heal&&!holdFlare&&!usePistol&&!INV.crowbar&&player.punchT>0;
  if(punch)vm.torch.visible=false;
  const strike=punch?Math.sin(Math.PI*player.punchT/.24):0;
  if(isV2){
    const pose=heal?'medkit':holdFlare?'flare':usePistol?'smg':INV.crowbar?'crowbar':INV.flashlight?'torch':'guard';
    if(vm.userData.pose && vm.userData.pose!==pose)vm.userData.equipDip=.035;
    vm.userData.pose=pose;
    vm.userData.equipDip=(vm.userData.equipDip||0)*Math.exp(-dt*18);
    const grip=vm.handGripR,left=vm.handFistL,right=vm.handFistR;
    grip.visible=!!(heal||holdFlare||vm.crowbar.visible||vm.pistol.visible||vm.torch.visible);
    right.visible=!grip.visible;
    left.visible=!!(vm.torch.visible||vm.pistol.visible);
    if(vm.crowbar.visible){grip.position.set(.10763908,-.01766476,-.26314164);grip.rotation.set(.40444866,.2376699,.87466829);}
    else if(vm.pistol.visible){grip.position.set(.03988779,-.04471273,-.21513267);grip.rotation.set(.30560053,.17069306,-.07076354);}
    else{grip.position.set(.03010163,-.00826372+(heal?vm.medkit.position.y:holdFlare ? .044 : 0),heal||holdFlare?-.20:-.14437933);grip.rotation.set(1.4935771,.03873126,-.16659209);}
    if(vm.pistol.visible){left.position.set(-.04866278,.02801794,-.27561119);left.rotation.set(.96,-.34,-.55);}
    else if(vm.torch.visible){left.position.set(-.3875,-.175,-.255);left.rotation.set(.40,-.30,-.0875);}
  }else{
    vm.grip.visible=!!(vm.crowbar.visible||vm.pistol.visible||vm.torch.visible);
    vm.fist.visible=!vm.grip.visible;
  }
  const fist=isV2?vm.handFistR:vm.fist;
  if(fist.visible){
    fist.position.set(.005-.205*strike,.025+.117*strike,-.09-.27*strike);
    fist.rotation.set(.28+.38*strike,.14+.43*strike,-.19-.48*strike);
  }
  vm.lens.material.emissiveIntensity=player.on?2.6:0.15;
  const baseX=isV2?0.28:0.3,baseY=isV2?-0.28:-0.29,baseZ=isV2?-0.48:-0.5;
  const bob=player.speed>0.5&&player.grounded?Math.sin(player.bobT)*0.012:0;
  const sway=Math.sin(t*1.3)*0.004;
  vm.position.y=baseY+bob+sway+(usePistol?0.012:0)-(vm.userData.equipDip||0);
  player.fireKick=Math.max(0,(player.fireKick||0)-dt*14);
  const kick=usePistol?player.fireKick:0;
  vm.rotation.z=lerp(vm.rotation.z,0,Math.min(1,dt*8));
  if(holdAct&&!usePistol){
    const ht=holdAct.t;
    if(holdAct.kind==='pry'){           // levering the planks: short hard pulls
      vm.rotation.x=-0.5+Math.sin(ht*9)*0.35;vm.rotation.z=Math.sin(ht*4.5)*0.14;
      vm.position.z=baseZ-0.1+Math.sin(ht*9)*0.05;vm.position.y-=0.04;
    }else if(holdAct.kind==='lever'){   // hauling a breaker handle down
      const k2=Math.min(1,ht/holdAct.dur);
      vm.rotation.x=-0.2-k2*0.9;vm.position.y-=k2*0.12;vm.position.z=baseZ-0.05;
    }else{                               // striking the flare / helping a friend
      vm.rotation.x=-0.45+Math.sin(ht*18)*0.06;vm.position.z=baseZ-0.06;
    }
    return;
  }
  vm.rotation.y=isV2?-.13:-.14;
  if(camKick>0){vm.position.y-=Math.sin(camKick/0.28*Math.PI)*0.08;vm.rotation.x=-0.3*Math.sin(camKick/0.28*Math.PI);return;}
  if(player.swingT>0){
    const p=1-player.swingT/.3,dir=player.swingSide?1:-1;
    const wind=clamp(p/.20,0,1),slash=clamp((p-.20)/.36,0,1);
    const recovery=(1-clamp((p-.56)/.44,0,1))**3;
    const a=wind*(1-slash),b=slash*recovery;
    vm.position.x=baseX+dir*(.04*a-.13*b);vm.position.y+=.055*a-.08*b;vm.position.z=baseZ-.16*b;
    vm.rotation.set(.32*a-1.05*b,-.13+dir*(-.22*a+.48*b),dir*(-.35*a+.52*b));
    camera.rotation.z+=dir*.018*b;
  }else if(usePistol){
    vm.rotation.x=kick*0.12;
    vm.position.z=baseZ+kick*0.035;
    vm.position.x=baseX+(kick>0?rand(-0.004,0.004):0);
  }else{
    vm.position.x=lerp(vm.position.x,baseX,Math.min(1,dt*10));
    vm.rotation.x=lerp(vm.rotation.x,0,Math.min(1,dt*10));
    vm.position.z=lerp(vm.position.z,baseZ,Math.min(1,dt*10));
  }
}

/* ---------- floating dust motes (scary mode, near player) ---------- */
let dust=null,dustPos=null,dustPh=null;
function setupDust(){
  if(MD.id!=='scary')return;
  const N=220;
  dustPos=new Float32Array(N*3);dustPh=new Float32Array(N);
  for(let i=0;i<N;i++){dustPos[i*3]=rand(-5,5);dustPos[i*3+1]=rand(0.1,3.1);dustPos[i*3+2]=rand(-5,5);dustPh[i]=rand(0,TAU);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const mat=new THREE.PointsMaterial({color:0xffe8c0,size:0.028,transparent:true,opacity:0.5,map:dotTex(),depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
  dust=new THREE.Points(geo,mat);
  scene.add(dust);
}
function updateDust(dt,t){
  if(!dust)return;
  dust.position.set(player.pos.x,player.floor*CFG.FH,player.pos.z);
  for(let i=0;i<dustPh.length;i++){
    dustPos[i*3+1]-=dt*0.05;
    dustPos[i*3]+=Math.sin(t*0.6+dustPh[i])*dt*0.04;
    if(dustPos[i*3+1]<0.05)dustPos[i*3+1]=3.1;
    if(dustPos[i*3]>5)dustPos[i*3]=-5;if(dustPos[i*3]<-5)dustPos[i*3]=5;
  }
  dust.geometry.attributes.position.needsUpdate=true;
}

/* ---------- player body (3rd person) ---------- */
let playerBody=null;
function setupPlayerBody(){
  playerBody=survivorBody(G.myId);
  playerBody.name=nameSprite(G.myName||'You');
  playerBody.name.position.y=2.2;
  playerBody.g.add(playerBody.name);
  playerBody.g.visible=false;
  scene.add(playerBody.g);
}

/* ---------- zombies ---------- */
const ELEV={x:19.8};   // the dead elevator, in the stair tower
/* Weapon damage vs. zombie health · the whole fight is tuned here.
   fists 2 · crowbar 4 (6 from behind) · SMG body 6, head 10  →  a shambler (7 hp) takes
   4 punches, 2 crowbar swings or 2 bullets; a brute 8 / 4 / 3; the rooftop boss 30 / 15 / 10. */
const MELEE={FIST:2,CROWBAR:4,BACK:1.5,R_FIST:1.95,R_BAR:2.4};
const ZTYPES={
  lin:{speed:1.55,chase:4,hp:11,dmg:18,scale:1,sight:14,aimH:1.15},
  shambler:{speed:1.0,chase:2.8,hp:7,dmg:14,scale:1.0,sight:7,aimH:1.15},
  runner:{speed:2.0,chase:4.3,hp:6,dmg:18,scale:0.95,sight:8,aimH:1.1},   // freshly turned · still wears the school uniform
  brute:{speed:0.85,chase:2.4,hp:16,dmg:30,scale:1.28,sight:7,aimH:1.4},
  screamer:{speed:1.2,chase:3.0,hp:5,dmg:10,scale:0.98,sight:9,aimH:1.15}, // screams in the whole floor
  crawler:{speed:0.8,chase:1.9,hp:5,dmg:12,scale:0.92,sight:6,aimH:0.35},  // drags itself on its belly, lunges at your ankles
  watcher:{speed:2.6,chase:5.1,hp:30,dmg:26,scale:1.14,sight:14,aimH:1.25},// THE WATCHER · predator; scripted states
  park:{speed:1.4,chase:3.8,hp:12,dmg:16,scale:1.0,sight:16,aimH:1.15},    // Mr. Park, freshly turned
  jieun:{speed:1.5,chase:3.9,hp:10,dmg:14,scale:1,sight:16,aimH:1.1},   // Ji-eun, if she dies
  turned:{speed:1.3,chase:3.4,hp:10,dmg:16,scale:1.0,sight:14,aimH:1.15},  // co-op: a friend who didn't make it
  boss:{speed:0.8,chase:2.6,hp:60,dmg:34,scale:1.75,sight:12,aimH:1.9},    // the rooftop boss: 10-15 hits, and it never loses you
};
/* per-type look: flesh/cloth textures + eye + hair colour */
const ZLOOK={
  lin:{cloth:'zgreen',eye:0xff4321,hair:0x171011},
  shambler:{cloth:'zgreen',eye:0xff2a1a,hair:0x1a1814},
  runner:{cloth:'zgreen',eye:0xff6a3a,hair:0x241c14},
  brute:{cloth:'zgreen',eye:0xff1a10,hair:0x111008},
  screamer:{cloth:'zgreen',eye:0xcfe8ff,hair:0x201808},
  crawler:{cloth:'zgreen',eye:0xff2a1a,hair:0x141210},
  watcher:{cloth:'zgreen',eye:0xd8d8d8,hair:0x060606}, // pale cold eyes. it watches.
  park:{cloth:'zclothA',eye:0xff3a1a,hair:0x8e8a84},    // the biology teacher: suit and tie, not a uniform
  jieun:{cloth:'zcardigan',eye:0xff3a1a,hair:0x151010}, // her cardigan, soaked now
  turned:{cloth:'zgreen',eye:0xff2a1a,hair:0x1a1410},
  boss:{cloth:'zclothA',eye:0xffb020,hair:0x090806},   // burnt-orange eyes you can see across the roof
};
const ZTYPE_LIST=['shambler','runner','brute','screamer','crawler','watcher','park','jieun','turned','boss','lin'];
const _ZMAT={};
function zMats(lk){
  if(_ZMAT[lk.cloth])return _ZMAT[lk.cloth];
  if(!TEX[lk.cloth])return zMats({...lk,cloth:'zgreen0'});
  const mkTex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
  _ZMAT[lk.cloth]={
    skin:new THREE.MeshStandardMaterial({map:mkTex(TEX.zskin),color:0x8f897e,roughness:.95}),   // tinted down: no glowing-white skin under the flashlight
    cloth:new THREE.MeshStandardMaterial({map:mkTex(TEX[lk.cloth]),color:0x9a9a9a,roughness:1}),
    // the painted face covers the FRONT of the head sphere only (clamped: the rest is plain skin tone)
    face:TEX.zface?new THREE.MeshStandardMaterial({map:(()=>{const t=mkTex(TEX.zface);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.repeat.set(2.78,2);t.offset.set(-0.194,-0.56);return t;})(),color:0x7a756c,roughness:.95}):null,
  };
  return _ZMAT[lk.cloth];
}
// Cosmetic rotation only. Each six-ID block includes both students and four staff/uniform looks.
const INFECTED_LOOKS=['student_m','prefect','guard','student_f','janitor','nurse'];
function infectedLook(id,seed){
  const hash=Math.imul((seed>>>0)^Math.floor(id/6),0x9e3779b1)>>>0;
  const slot=(hash>>>16)+(hash&1?5:1)*id;
  return INFECTED_LOOKS[slot%INFECTED_LOOKS.length];
}
let ZID=0;
class Zombie{
  constructor(f,x,z,type,room,hostId,prepared){
    this.id=hostId??ZID++;this.f=f;this.type=type;
    this.robot=MD.id==='lite';
    this.cfg={...ZTYPES[type],speed:ZTYPES[type].speed*MD.zSpeed,chase:ZTYPES[type].chase*MD.zSpeed};
    // no two move alike: most drag themselves along, some keep pace, a few are fast
    this.pace=1;
    if(!['watcher','park','jieun','brute','turned','boss'].includes(type)){const r=gameRandom();this.pace=r<0.4?0.8:(r<0.83?1:1.18);}
    this.cfg.speed*=this.pace;this.cfg.chase*=this.pace;
    if(type!=='boss')this.cfg.hp=Math.max(1,Math.round(this.cfg.hp*(MD.zHp??1)));   // the boss is the boss in both modes
    this.hp=this.cfg.hp;this.dead=false;this.state='idle';
    if(prepared){
      this.body=prepared;
    }else if(this.robot){
      const tints=[{skin:0xd8dde2,cloth:0x3a86ff},{skin:0xe2e0d8,cloth:0xff8a3a},{skin:0xd4dce4,cloth:0x3ad488},{skin:0xe4e4dc,cloth:0xb43ad4}];
      const tint=tints[this.id%tints.length];
      this.body=buildHumanoid(this.rigOptions={robot:true,skin:tint.skin,cloth:tint.cloth});
    }else{
      // Keep both legacy draws in place so cosmetics cannot move later doors, loot or enemies.
      const variant=irand(0,2),girl=gameRandom()<0.35;
      const appearance=type==='shambler'||type==='runner'?infectedLook(this.id,G.seed):null;
      this.body=buildHumanoid(this.rigOptions={zombie:true,ztype:type,skin:this.cfg.skin,cloth:this.cfg.cloth,
        variant:appearance?this.id%3:variant,girl:appearance?appearance==='student_f':girl,appearance});
    }
    if(this.rigOptions)upgradeRig(this.body,this.rigOptions,parts=>{
      this._casters=[];
      parts.model.traverse(o=>{if(o.isMesh){this._casters.push(o);o.castShadow=this._shadowOn;}});
      this.flash=parts.flashMats.filter(m=>m.emissive).map(m=>({
        m,color:m.color.clone(),emission:m.emissive.clone(),intensity:m.emissiveIntensity
      }));
    });
    // clone torso/head materials so hit-flash is per-zombie (V2 rigged GLBs already clone per-instance in spawnCharacter)
    if(!this.body.isV2Rig){
      const cl=m=>Array.isArray(m)?m.map(x=>x.clone()):m.clone();
      this.body.torso.material=cl(this.body.torso.material);
      this.body.head.material=cl(this.body.head.material);
    }
    // Snapshot linear values after skin variation, including robot emission and fallback meshes.
    const materials=new Set([this.body.torso.material,this.body.head.material].flat());
    this.flash=[...materials].filter(m=>m?.emissive).map(m=>({
      m,color:m.color.clone(),emission:m.emissive.clone(),intensity:m.emissiveIntensity
    }));
    this.g=this.body.g;this.g.scale.setScalar(this.cfg.scale);this.g.userData.noMerge=true;
    // a crawler lies on its belly: V1 procedural mesh shifts down; V2 crawler GLB animates prone natively
    if(type==='crawler'&&!this.robot&&!this.body.isV2Rig)for(const ch of this.g.children)ch.position.y-=0.6;
    this.g.rotation.order='YXZ';   // lie down / get up / fall along the facing direction
    // the tower gets meaner the higher you climb
    const diff=world.terrain?1:1+Math.max(0,Math.min(f,CFG.FLOORS-1)-2)*0.05;
    this.cfg.speed*=diff;this.cfg.chase*=Math.min(diff,1.05);   // meaner = more of them, not faster ones
    if(type==='park'&&!prepared){
      const tag=this.body.tag=nameSprite(T('park_tag'),'#ff6b6b');tag.position.y=2.2;this.g.add(tag);
    }
    if(type==='boss'){
      const tag=this.body.tag=nameSprite(T('boss_tag'),'#ffb020');tag.position.y=2.35;this.g.add(tag);
      this.barAlways=true;   // the boss wears its health where everyone can see it
    }
    this.g.position.set(x,f*CFG.FH,z);
    if(world.terrain){
      plantVillage(this,this.g.position,{x,z});
      world.supportRegistry.register(this.g,{type:'animated',subtree:true,role:'actor',measure:()=>{
        const p=this.g.position,s=world.terrain.sample(p.x,p.z);
        return s.valid&&s.walkable?p.y-s.y-(this.lift||0):Infinity;
      }});
    }
    this.patrolIndex=this.id;this.waitT=rand(0,1.25);
    this.yaw=rand(0,TAU);this.phase=rand(0,TAU);
    this.growlT=rand(3.5,9);this.stepT=0;this.attackCd=0;this.windup=-1;
    this.invest=null;this.investT=0;this.loseT=0;this.staggerT=0;this.stuckT=0;
    this.hurtT=0;this.corpseT=0;this.doorT=0;this.trailAcc=0;this.hpMax=this.cfg.hp;
    this.headTilt=rand(-0.3,0.3);this.twitchT=0;this.screamed=false;
    // a ruined body: every one limps on a different side, some have an arm that no longer works
    this.gait={limp:type==='watcher'?0:rand(0.35,0.85),side:gameRandom()<0.5?1:-1,
      deadArm:(type!=='watcher'&&gameRandom()<0.55)?(gameRandom()<0.5?'L':'R'):null,
      loll:type==='watcher'?0.35:rand(0.12,0.5),twist:rand(-0.28,0.28),lean:rand(-0.14,0.14),
      armOff:{L:rand(-0.3,0.2),R:rand(-0.3,0.2)},jerkT:rand(1,4),jd:0,jx:0,jz:0,jy:0};
    this.dripT=rand(0.5,2);
    this.lungeT=0;this.lungeCd=0;this.aggroCd=0;this.breathT=rand(0.5,2);
    this.riseT=0;this.riseDur=1;
    this.visibleTargets=new Map();
    this._casters=[];this._shadowOn=true;
    this.g.traverse(o=>{if(o.isMesh&&o.castShadow)this._casters.push(o);});
    world.zombies.push(this);world.levels[f].add(this.g);this.lvF=f;
  }
  setShadowCast(on){
    if(this._shadowOn===on)return;
    this._shadowOn=on;
    for(let i=0;i<this._casters.length;i++)this._casters[i].castShadow=on;
  }
  syncLevel(){   // keep the mesh in its CURRENT floor's group (floor groups far from you are hidden)
    if(this.lvF!==this.f&&world.levels[this.f]){world.levels[this.f].add(this.g);this.lvF=this.f;}
  }
  /* a small bar over the head: it appears when you hurt something and fades a few seconds later,
     so you can tell "one more swing" from "run" (the boss keeps its bar up the whole time) */
  showBar(){
    this.barT=4;
    if(!this.bar){
      const c=document.createElement('canvas');c.width=96;c.height=12;
      this.bar=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false,transparent:true}));   // walls hide it: no seeing through the building
      // The parent already applies the actor scale, including the rooftop boss.
      this.bar.scale.set(0.72,0.085,1);
      this.bar.position.y=this.type==='crawler'?0.75:2.06;
      this.bar.renderOrder=6;
      this.bar.userData.c=c;
      this.g.add(this.bar);
    }
    const c=this.bar.userData.c,x=c.getContext('2d'),k=clamp(this.hp/this.cfg.hp,0,1);
    x.clearRect(0,0,c.width,c.height);
    x.fillStyle='rgba(0,0,0,.72)';x.fillRect(0,0,c.width,c.height);
    x.fillStyle=k>0.6?'#7ad46a':(k>0.3?'#ffcf4d':'#e2452f');
    x.fillRect(2,2,(c.width-4)*k,c.height-4);
    x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1;x.strokeRect(0.5,0.5,c.width-1,c.height-1);
    this.bar.material.map.needsUpdate=true;
    this.bar.visible=true;
  }
  tickBar(dt){
    if(!this.bar)return;
    if(this.barAlways&&!this.dead){this.bar.visible=true;return;}
    this.barT=(this.barT||0)-dt;
    this.bar.visible=this.barT>0&&!this.dead;
  }
  navTo(tx,tz,f,dt){
    const d=this.evidence?.door,p=this.g.position,r=ZR*this.cfg.scale;
    if(d&&!d.open&&d.f===this.f&&d.canBreach()&&doorNormal(d,p)*d.swing<0&&!this.portal){
      const portal=navPortal(d,r,false);
      if(portal){
        const {outside,inside}=portal;
        if(clearPath(f,p,outside,r,d))takePortal(this,{portal,entry:outside,exit:inside});
        else return navigate(this,p,outside,f,r,dt);
      }
    }
    return navigate(this,p,{x:tx,z:tz},f,r,dt);
  }
  /* Collision keeps the BODY out of the wall, but a swinging arm is longer than the body is wide,
     so a limb used to poke through thin plaster and give the thing away. If the camera cannot see
     the body or either shoulder, the whole zombie stops being drawn (corpses too). */
  visTick(dt){
    this.visT=(this.visT||0)-dt;
    if(this.visT>0)return;
    this.visT=rand(0.1,0.18);
    const g=this.g.position;
    const cx=player.third?player.pos.x:camera.position.x,cz=player.third?player.pos.z:camera.position.z;   // third person: judge it from the body, not the trailing camera
    const cf=player.spec?clamp(Math.floor((camera.position.y-0.2)/CFG.FH),0,CFG.FLOORS):player.floor;
    const d=Math.hypot(g.x-cx,g.z-cz);
    if(cf!==this.f||d>11||d<0.9){this.g.visible=true;return;}   // other floors are hidden anyway; up close you can see it
    const r=0.42*this.cfg.scale,ox=-(g.z-cz)/d*r,oz=(g.x-cx)/d*r;   // the two shoulders
    this.g.visible=losClear(cx,cz,g.x,g.z,this.f)
      ||losClear(cx,cz,g.x+ox,g.z+oz,this.f)
      ||losClear(cx,cz,g.x-ox,g.z-oz,this.f);
  }
  patrolGoal(dt){
    const p=this.g.position,f=this.f,r=ZR*this.cfg.scale;
    if(world.terrain){
      const route=ming?.patrolRoute?.(this)||this.districtRoute;
      if(!route?.length)return null;
      const q=route[this.patrolIndex%route.length];
      if(dist2(p.x,p.z,q.x,q.z)<.16){this.patrolIndex++;this.waitT=.6;return null;}
      return q;
    }
    const w=this.patrol;
    if(w){
      if(!this.portal&&dist2(p.x,p.z,w.x,w.z)<.04){
        this.interruptPatrol();this.waitT=.45+(this.patrolIndex%4)*.22;
        return null;
      }
      if(dist2(p.x,p.z,w.px,w.pz)>.01){
        w.px=p.x;w.pz=p.z;w.stall=0;
      }else w.stall+=dt;
      w.left-=dt;
      if(w.left>0&&w.stall<1.2&&(!w.d||w.d.open))return w;
      // Never abandon an occupied threshold to replan from the middle of a leaf.
      if(this.portal?.phase==='cross')return w;
      this.avoid={x:w.x,z:w.z,until:G.time+6};
      releasePortal(this);this.patrol=null;
    }
    const graph=navGraph(f,r,false);
    const valid=q=>!this.avoid||this.avoid.until<G.time||dist2(q.x,q.z,this.avoid.x,this.avoid.z)>.64;
    const set=(q,d)=>this.patrol={x:q.x,z:q.z,d,px:p.x,pz:p.z,stall:0,
      left:4+(Math.hypot(p.x-q.x,p.z-q.z)+2)/this.cfg.speed};
    const turn=++this.patrolIndex;
    if(turn%3!==0){
      for(let i=0;i<graph.portals.length;i++){
        const {d,inside,outside}=graph.portals[(i+turn)%graph.portals.length];
        if(!d.open||!d.room||d===this.lastDoor&&turn%3===1)continue;
        const enter=doorNormal(d,p)*d.swing<0;
        const entry=enter?outside:inside,exit=enter?inside:outside;
        if(!valid(exit)||dist2(p.x,p.z,entry.x,entry.z)>49||!clearPath(f,p,entry,r,d))continue;
        this.lastDoor=d;
        return set(exit,d);
      }
    }
    // Rotate the scan after each leg. A direct body sweep proves connectivity even in tight aisles.
    const angle=turn*2.4+this.id*.81;
    for(const length of [5,3,1.5,.75])for(let i=0;i<16;i++){
      const a=angle+i*Math.PI/8;
      const id=navIdx(p.x+Math.cos(a)*length,p.z+Math.sin(a)*length);
      if(id<0||graph.m[id])continue;
      const q=gridPoints[id];
      if(valid(q)&&!inSafeRoom(f,q.x,q.z)&&clearPath(f,p,q,r))return set(q);
    }
    const [x,z]=collideCircle(p.x,p.z,p.y,f,r+.03);
    if(dist2(x,z,p.x,p.z)>.0001)return set({x,z});
    this.waitT=.35;return null;
  }
  interruptPatrol(){
    this.patrol=null;this.route=null;
    if(this.feedPhase===1){this.feedPhase=2;this.feedStart=G.time;}
  }
  endFeed(){
    if(!this.feedPhase)return;
    this.feedPhase=0;V2.clearFeed(this.body);
  }
  tickFeed(){
    if(!this.feedPhase)return false;
    if(this.staggerT>0||this.dead){this.endFeed();return false;}
    const age=Math.max(0,G.time-this.feedStart);
    if(this.feedPhase===2&&age>=.36){this.endFeed();return false;}
    if(this.feedPhase===1&&G.time>=(this.nextBite||0)){
      spatialAudio.feeding(this);this.nextBite=G.time+5.2;
    }
    if(this.rigStep){
      const rising=this.feedPhase===2;
      V2.feedPose(this.body,age,rising?Math.min(1,age/.13):0,rising?clamp((age-.17)/.19,0,1):0);
    }
    return true;
  }
  hear(x,z){if(this.dead||this.portal)return;if(this.state!=='chase'){
    this.interruptPatrol();this.state='investigate';this.invest={x,z};this.investT=8;
    if(Math.random()<0.5)play('snarl',{actor:this,voice:'z_alert'});}}
  hit(dmg,byRemote,kind='melee'){
    if(this.dead)return;
    this.interruptPatrol();this.endFeed();
    this.hp-=dmg;this.hurtT=0.25;
    this.showBar();
    if(G.host&&G.mp&&this.hp>0)netBroadcast({t:'ev',k:'zhp',id:this.id,hp:this.hp});
    play(kind==='bullet'?'hitBullet':'hitMelee',{pos:this.g.position,vol:kind==='bullet'?.75:.95,ref:16});
    _fxPos.set(this.g.position.x,this.g.position.y+1.25*this.cfg.scale,this.g.position.z);
    burst(_fxPos,this.robot?0xffd23f:0x8a0a0f,8,2.2,0.06);
    if(this.hp<=0){this.die(byRemote);return;}
    this.state='chase';this.loseT=0;this.staggerT=0.35;
  }
  setFlash(on){
    if(this.flashing===on&&!this.dead)return;
    this.flashing=on;
    for(const {m,color,emission,intensity} of this.flash){
      if(on){m.emissive.setHex(this.robot?0x5a4400:0x661212);m.emissiveIntensity=.95;}
      else{m.color.copy(color);m.emissive.copy(emission);m.emissiveIntensity=intensity;}
    }
  }
  die(byRemote){
    if(this.dead)return;
    this.dead=true;this.state='dead';this.corpseT=0;
    this.endFeed();this.hurtT=0;this.setFlash(false);
    releasePortal(this);
    if(this.bar){this.bar.visible=false;this.barAlways=false;}
    if(this.type==='boss')showSub(T('boss_down'),3.5,true);
    play('zdeath',{actor:this,rate:this.type==='boss'?.75:1});
    const p=this.g.position;
    _fxPos.set(p.x,p.y+1.3*this.cfg.scale,p.z);
    burst(_fxPos,this.robot?0x59d7ff:0x8a0a0f,this.robot?18:14,3.2,0.08);
    decal(this.f,p.x,p.z,rand(0.6,1.0),pick(MAT.blood));
    if(!byRemote){G.stats.kills++;hudStats();}
    if(G.host&&G.mp)netBroadcast({t:'ev',k:'zdie',id:this.id});
    if(this.type==='jieun'){showSub(T('jieun_zdead'),4,true);}
    if(this.type==='park'&&!G.flags.parkDead){
      G.flags.parkDead=true;netFlag('parkDead');
      showSub(T(MD.id==='lite'?'park_dead_l':'park_dead'),4,true);
      questCheck();
    }
  }
  nearestHuman(roof=false){
    const a=this.g.position,previous=this.visibleTargets;
    // Snapshot previous entries we need without allocating a brand new Map every frame
    let prevEntry=null;
    if(previous.size){
      for(const v of previous.values()){prevEntry=v;break;}
      previous.clear();
    }
    const visible=this.visibleTargets;
    let best=null,nearest=null;
    humans((id,p,f,flags,owner)=>{
      if(f!==this.f||ming&&owner.holding)return;
      const d2=dist2(a.x,a.z,p.x,p.z),d=Math.sqrt(d2);
      const sight=this.cfg.sight*(flags&2?.55:1)+(flags&1?4:0);
      const facing=-Math.sin(this.yaw)*(p.x-a.x)-Math.cos(this.yaw)*(p.z-a.z);
      const canSee=(this.lureT>0?d<1.2:d<1.9||d<sight&&facing>.55*d||
        this.feedPhase===1&&d<3.8)&&sightLine(a,p,f,flags&2);
      if(!canSee&&!roof)return;
      const h={x:p.x,z:p.z,floor:f,p:id,d2,time:G.time};
      if(!nearest||nearest.d2>d2)nearest=h;
      if(!canSee)return;
      const prev=(prevEntry&&prevEntry.p===id)?prevEntry:null,room=roomAt(f,p);
      if(room&&prev&&prev.floor===f&&G.time-prev.time<.25&&dist2(prev.x,prev.z,p.x,p.z)<2.25){
        h.entry=room.doors.find(d=>{
          if(!d.open||!d.canBreach()||doorNormal(d,a)*d.swing>=0)return false;
          const before=doorNormal(d,prev)*d.swing,now=doorNormal(d,p)*d.swing;
          if(before>0||now<=0)return false;
          const x=lerp(prev.x,p.x,-before/(now-before));
          return Math.abs(x-doorPoint(d).x)<d.len/2;
        })||prev.entry;
      }
      visible.set(id,h);
      if(!best||d2<best.d2)best=h;
    });
    return best||nearest;
  }
  update(dt,t){
    const g=this.g;
    if(ming&&this.lift){g.position.y-=this.lift;this.lift=0;}
    this.syncLevel();
    this.tickBar(dt);
    this.visTick(dt);
    this.hurtT=Math.max(0,this.hurtT-dt);
    if(!this.dead)this.setFlash(this.hurtT>0);
    if(!this.dead&&this.turnAge!=null){
      const end=G.mp&&!G.host?Math.min(JE_RISE,this.hostAge+.2):JE_RISE;
      const age=Math.min(end,this.turnAge+dt);
      V2.jieunRise(this.body,age);
      if(age>=JE_RISE){
        this.turnAge=null;this.state='chase';this.loseT=0;
      }else this.turnAge=age;
      return;
    }
    const fDist=Math.abs(this.f-player.floor);
    const watched=selectedCamera()===this.f;
    const d2Cam=dist2(g.position.x,g.position.z,player.pos.x,player.pos.z);
    this.setShadowCast(fDist===0&&!this.dead&&g.visible&&d2Cam<225);
    if(fDist>1&&!G.mp&&!watched){
      this.attackCd=Math.max(0,this.attackCd-dt);
      this.staggerT=Math.max(0,this.staggerT-dt);
      this.animDt=0;
      return;
    }
    this.animDt=(this.animDt||0)+dt;
    this.animFrame=(this.animFrame||0)+1;
    const nearVis=fDist===0&&g.visible&&d2Cam<256;
    const animate=watched?this.animDt>=1/12:(nearVis||(this.animFrame%3===0));
    const animDt=animate?this.animDt:0;
    this.rigStep=animDt;
    if(animDt||(fDist>1&&!watched))this.animDt=0;
    if(this.dead){
      if(this.body.isV2Rig){
        g.rotation.x=0;g.rotation.z=0;
        if(animDt)V2.animateRiggedZombie(this,animDt,false,false,false);
        return;
      }
      if(this.type==='crawler'&&!this.robot){g.rotation.z=0;return;}
      if(this.corpseT<1){
        this.corpseT+=dt*2.4;
        g.rotation.x=-Math.PI/2*Math.min(1,this.corpseT);
        if(!world.terrain)g.position.y=this.f*CFG.FH+Math.min(0.25,this.corpseT*0.3);
      }
      return;
    }
    if(G.mp&&!G.host){this.applyNet(dt);return;}
    if(this.riseT>0){ // Other fallen actors still use the procedural rise.
      this.riseT-=dt;
      const k=Math.max(0,this.riseT/this.riseDur);
      g.rotation.x=k*Math.PI/2;g.rotation.y=this.yaw;
      if(!world.terrain)g.position.y=this.f*CFG.FH+k*0.16;
      this.body.armL.rotation.x=-1.4*(1-k)+Math.sin(G.time*30)*0.2*k;
      this.body.armR.rotation.x=-1.4*(1-k)-Math.sin(G.time*27)*0.2*k;
      if(this.riseT<=0){g.rotation.x=0;this.state='chase';this.loseT=0;}
      return;
    }
    const pf=player.floor;
    const active=world.terrain?(ming?.activeThreat?.(this)??(d2Cam<36*36||
      [...net.remotes.values()].some(r=>!r.dead&&!r.spec&&dist2(r.x,r.z,g.position.x,g.position.z)<1296))):
      Math.abs(this.f-pf)<=1||watched||hostObserves(this.f)||
      G.mp&&[...net.remotes.values()].some(r=>r.f===this.f&&!r.spec&&!r.dead);
    const roof=!world.terrain&&this.f===CFG.FLOORS&&G.flags.finale&&this.type!=='watcher'; // rooftop rage
    if(!active&&this.state!=='chase')return; // frozen offscreen
    this.staggerT=Math.max(0,this.staggerT-dt);
    this.attackCd=Math.max(0,this.attackCd-dt);
    this.aggroCd=Math.max(0,this.aggroCd-dt);
    this.lureT=Math.max(0,(this.lureT||0)-dt);
    const skipFarIdleLos=this.state==='idle'&&!roof&&fDist===0&&d2Cam>121&&((this.id+this.animFrame)&1)===1;
    const ward=ming?.warded?.(this);
    if(ward)ming.repel?.(this,ward);
    const hum=ward||skipFarIdleLos?null:this.nearestHuman(roof&&this.lureT<=0);
    const sameFloor=!!hum,d=hum?Math.sqrt(hum.d2):Infinity;
    if(hum){
      remember(this,hum.p,hum,hum.entry?'entry':'sight',hum.entry);
    }else if(this.state==='chase'){
      const e=this.evidence;
      this.loseT=(this.loseT||0)+dt;
      if((e?G.time-e.time:this.loseT)>(e?.door?22:5)){
        this.state='investigate';
        this.invest={x:this.lastPX??g.position.x,z:this.lastPZ??g.position.z};
        this.investT=6;this.evidence=null;
        if(this.portal?.phase!=='cross')releasePortal(this);
      }
    }
    if(this.feedPhase){
      if(this.state!=='idle')this.interruptPatrol();
      if(this.tickFeed())return;
    }
    if(hum){
      if(this.aggroCd<=0){ // aggro shriek when it first locks on
        this.aggroCd=5;
        const sc=this.type==='screamer';
        play(Math.random()<0.65?'scream':'screech',{actor:this,rate:sc?1.2:1});
      }
      if(this.type==='screamer'&&!this.screamed){ // the screamer summons the whole floor
        this.screamed=true;this.screamAnimT=1.5;
        for(const z2 of world.zombies){
          if(z2===this||z2.dead||z2.f!==this.f)continue;
          if(dist2(z2.g.position.x,z2.g.position.z,g.position.x,g.position.z)<30*30)z2.hear(hum.x,hum.z);
        }
        if(d<12)player.shakeT=Math.max(player.shakeT,0.4);
        if(ming)ming.scream?.(this);else showSub(T(MD.jumpscares?'sub_scream':'sub_scream_l'),3);
      }
    }
    // flare attraction · on the roof a FRESH flare even pulls a hunting zombie off you for a few seconds
    for(const fl of flares){
      if(fl.life<=0||fl.f!==this.f)continue;
      const d2f=dist2(g.position.x,g.position.z,fl.x,fl.z);
      if(this.state!=='chase'&&d2f<22*22){this.state='investigate';this.invest={x:fl.x,z:fl.z};this.investT=Math.max(this.investT,1.5);}
      else if((roof||ming)&&this.type!=='brute'&&fl.life>10&&d2f<11*11){
        fl.lured=fl.lured||new Set();
        if(!fl.lured.has(this.id)){fl.lured.add(this.id);this.lureT=4.5;this.state='investigate';this.invest={x:fl.x,z:fl.z};this.investT=4.5;}
      }
    }
    if(this.patrol&&this.state!=='idle')this.interruptPatrol();
    if(active){
      this.tickVocals(dt,this.state==='chase');
      if(Math.random()<dt*0.3)this.twitchT=0.16;
    }
    this.twitchT=Math.max(0,this.twitchT-dt);
    // ---- movement
    let tx=null,tz=null,spd=0;
    if(this.state==='chase'){
      tx=this.lastPX??g.position.x;tz=this.lastPZ??g.position.z;spd=this.cfg.chase*(roof?(G.flags.flareLit?ROOF.SPEED_FLARE:ROOF.SPEED):1);
      if(this.flight)spd*=.8;
      if(this.type==='crawler'){ // lunges at ankles when close
        this.lungeCd=Math.max(0,this.lungeCd-dt);this.lungeT=Math.max(0,this.lungeT-dt);
        if(sameFloor&&d<3&&this.lungeCd<=0){this.lungeT=0.5;this.lungeCd=3.6;play('snarl',{actor:this,vol:.9,rate:1.2});}
        if(this.lungeT>0)spd*=1.7;
      }
      if(d<1.25*this.cfg.scale&&sameFloor&&this.attackCd<=0&&this.windup<0&&reachClear(g.position.x,g.position.z,hum.x,hum.z,this.f)){
        this.attackTarget=hum.p;
        this.windup=(this.type==='crawler'?0.28:0.5)*(roof?ROOF.WINDUP:1);
        if(this.type==='boss')this._bossMove=pick(['cleave','slam','attack']);
      }
    }else if(this.state==='investigate'&&this.invest){
      tx=this.invest.x;tz=this.invest.z;spd=this.cfg.speed*1.4;this.investT-=dt;
      if(!this.portal&&(dist2(g.position.x,g.position.z,tx,tz)<1||this.investT<=0)){this.state='idle';this.waitT=rand(1,4);this.invest=null;}
    }else if(this.waitT>0){
      this.waitT-=dt;
      if(this.type!=='watcher')this.yaw+=dt*.85*(this.patrolIndex%2?1:-1);
      if(this.type==='runner'&&Math.random()<dt*.1)play('whisper',{pos:g.position,vol:.4,ref:10,rate:.72});
    }else{
      const w=this.patrolGoal(dt);
      if(w){tx=w.x;tz=w.z;spd=this.cfg.speed;}
    }
    let contact=false;
    if(tx!==null&&this.staggerT<=0){
      const chase=this.state==='chase'&&hum;
      const floor=chase?hum.floor:this.f;
      if(chase&&inLane(tx,tz)&&!this.flight&&floor===this.f){
        const entry=stairLanding(g.position.x<20);tx=entry.x;tz=entry.z;
      }
      const point=this.navTo(tx,tz,floor,dt);
      if(point){tx=point.x;tz=point.z;contact=point.contact;}
      else tx=null;
    }else if(this.portal&&this.staggerT<=0)releasePortal(this);
    if(this.staggerT>0){tx=null;}
    if(this.windup>=0){
      this.windup-=dt;
      spd=0;
      if(this.windup<=0){
        this.windup=-1;this.attackCd=roof?ROOF.COOLDOWN:1.5;
        if(hum&&hum.p===this.attackTarget&&d<1.45*this.cfg.scale){
          dealZombieDamage(this,hum);
        }else play('swing',{pos:g.position,vol:.5,ref:10});
      }
    }
    if(tx!==null){
      const ox0=g.position.x,oz0=g.position.z;
      let dx=tx-g.position.x,dz=tz-g.position.z;
      const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
      if(ming&&spd>0)spd*=ming.hop?.(this,dt)??1;
      const moved=moveActor(this,g.position,{x:tx,z:tz,contact},ZR*this.cfg.scale,spd,dt);
      if(!moved)spd=0;
      // wounded enemies drip (blood / paint)
      if(this.hp<this.hpMax){
        this.trailAcc+=spd*dt;
        if(this.trailAcc>0.85){
          this.trailAcc=0;
          decal(this.f,g.position.x+rand(-.15,.15),g.position.z+rand(-.15,.15),rand(.14,.3),MAT.blood[3],this.yaw);
        }
      }
      const targetYaw=Math.atan2(dx,dz)+Math.PI;
      this.yaw+=angDiff(this.yaw,targetYaw)*Math.min(1,dt*7);
      this.stepFx(Math.hypot(g.position.x-ox0,g.position.z-oz0),active&&sameFloor?d:1e9);
    }
    g.rotation.y=this.yaw;
    this.animateBody(dt,tx!==null&&spd>0.05,this.state==='chase'||this.windup>=0,sameFloor&&d<3);
    if(this.lift)g.position.y+=this.lift;
    this.bleed(dt,sameFloor?d:1e9);
  }
  /* legs move with the ground actually covered and a footstep sounds when a foot lands  - 
     nothing while it is blocked, knocking on a door or winding up a swing */
  stepFx(moved,d){
    const crawl=this.type==='crawler';
    const stride=(crawl?0.5:(this.type==='runner'?0.9:(this.type==='brute'?0.8:0.68)))*this.cfg.scale;
    const before=Math.floor(this.phase/Math.PI-0.5);
    this.phase+=Math.min(moved,0.3)/stride*Math.PI;
    if(Math.floor(this.phase/Math.PI-0.5)!==before&&d<22){
      play('zstep',{pos:this.g.position,vol:crawl?0.45:(this.state==='chase'?1:0.7),
        rate:(crawl?0.62:(this.type==='runner'?1.2:(this.type==='brute'?0.7:0.9)))*rand(0.94,1.06)});
    }
  }
  // Local listener proximity is independent of AI visibility and the host's target.
  tickVocals(dt,chase,alert=false){
    const g=this.g;
    const earFloor=player.spec?clamp(Math.floor((camera.position.y-.2)/CFG.FH),0,CFG.FLOORS):player.floor;
    if(Math.abs(this.f-earFloor)>1)return;
    const earSameFloor=this.f===earFloor;
    const earDist=Math.hypot(g.position.x-camera.position.x,g.position.z-camera.position.z);
    this.growlT-=dt;
    if(alert||this.growlT<=0){
      const rate=this.type==='brute'?.75:this.type==='runner'?1.15:1;
      this.growlT=chase?rand(1.3,2.8):rand(3.5,9);
      if(alert)play('scream',{actor:this,rate});
      else if(chase&&earDist<24){
        const name=earDist<7&&Math.random()<.6?'zroar':pick(['growl3','snarl','screech']);
        play(name,{actor:this,voice:'z_chase',rate});
      }else if(!chase&&earDist<22)play(pick(['growl1','growl2','growl3']),{actor:this,rate});
    }
    this.mouthT=(this.mouthT??rand(3,8))-dt;
    if(this.mouthT<=0){
      this.mouthT=rand(6,13);
      if(earDist<4.5)play(Math.random()<.5?'zmouth':'eat',{actor:this,rate:this.type==='brute'?.8:1});
    }
    this.breathT-=dt;
    if(this.breathT<=0){
      this.breathT=rand(1.4,2.6);
      if(earSameFloor&&earDist<8)play('zbreath',{actor:this,rate:this.type==='brute'?.7:1});
    }
  }
  applyNet(dt){
    if(this.netX===undefined)return;
    const g=this.g;
    const ox=g.position.x,oz=g.position.z;
    g.position.x=lerp(g.position.x,this.netX,Math.min(1,dt*10));
    g.position.y=lerp(g.position.y,this.netY,Math.min(1,dt*10));
    g.position.z=lerp(g.position.z,this.netZ,Math.min(1,dt*10));
    if(world.terrain&&this.netGrounded){
      if(!plantVillage(this,g.position,g.position))plantVillage(this,g.position,{x:this.netX,z:this.netZ});
    }
    if(this.netYaw!==undefined)g.rotation.y=this.yaw+=angDiff(this.yaw,this.netYaw)*Math.min(1,dt*18);
    this.f=this.netF??this.f;
    if(this.netDead&&!this.dead){this.die(true);return;}
    if(this.tickFeed())return;
    const chase=this.netState===2;
    this.tickVocals(dt,chase,chase&&this.state!=='chase');
    this.stepFx(Math.hypot(g.position.x-ox,g.position.z-oz),this.f===player.floor?Math.hypot(g.position.x-player.pos.x,g.position.z-player.pos.z):1e9);
    this.state=chase?'chase':this.netState===1?'investigate':'idle';
    const travel=Math.hypot(g.position.x-ox,g.position.z-oz);
    this.phase+=travel*4;
    this.animateBody(dt,travel>.001,chase,false);
  }
  /* ---- how a ruined body moves: uneven stride, a dragging pigeon-toed leg, a dead arm,
     a lolling head, and sudden snaps of the spine and neck ---- */
  animateBody(dt,moving,chase,reach){
    if(this.body&&this.body.isV2Rig){
      if(this.rigStep)V2.animateRiggedZombie(this,this.rigStep,moving,chase,reach);
      return;
    }
    const b=this.body,gt=this.gait,t=G.time,g=this.g;
    if(!b.kneeL){ // (robots in Daylight mode keep the simple walk)
      const sw=moving?Math.sin(this.phase):0;
      b.legL.rotation.x=sw*0.55;b.legR.rotation.x=-sw*0.55;
      b.armL.rotation.x=chase?-1.3+sw*0.2:sw*0.3;b.armR.rotation.x=chase?-1.3-sw*0.2:-sw*0.3;
      return;
    }
    const type=this.type,runner=type==='runner',brute=type==='brute',watcher=type==='watcher';
    const wph=this.phase+gt.limp*0.65*Math.sin(this.phase);        // warped phase: hurry on the good leg, stall on the bad
    const sw=moving?Math.sin(wph):0;
    const bad=gt.side>0?'R':'L',good=bad==='R'?'L':'R';
    const sgn=bad==='R'?1:-1;
    // sudden jerks
    gt.jerkT-=dt;
    if(gt.jerkT<=0){gt.jerkT=chase?rand(0.7,2.2):rand(1.8,5.5);gt.jd=rand(0.08,0.2)*(brute?0.6:1);gt.jx=rand(-0.35,0.35);gt.jz=rand(-0.45,0.45);gt.jy=rand(-0.5,0.5);}
    const jk=gt.jd>0?1:0;gt.jd=Math.max(0,gt.jd-dt);
    const tw=this.twitchT>0?1:0;
    if(type==='crawler'){ // flat on its belly, hauling itself forward on its forearms, legs trailing
      const pull=moving?sw:Math.sin(t*0.9+this.id)*0.15;
      b.torso.rotation.x=1.5+jk*gt.jx*0.12;b.torso.rotation.y=Math.PI+pull*0.12;b.torso.rotation.z=pull*0.07;
      b.head.rotation.x=-1.2+jk*gt.jx*0.5+tw*0.3;b.head.rotation.z=gt.loll*0.4+jk*gt.jz*0.6;b.head.rotation.y=0;
      b.armL.rotation.x=-2.95+pull*0.3;b.armR.rotation.x=-2.95-pull*0.3;
      b.armL.rotation.z=0.22;b.armR.rotation.z=-0.22;
      b.elbowL.rotation.x=-0.2-Math.max(0,pull)*0.5;b.elbowR.rotation.x=-0.2-Math.max(0,-pull)*0.5;
      b['leg'+good].rotation.x=-1.45+Math.max(0,sw)*0.1;b['knee'+good].rotation.x=-0.2-Math.max(0,-sw)*0.35;
      b['leg'+bad].rotation.x=-1.52;b['knee'+bad].rotation.x=-0.02;b['leg'+bad].rotation.y=0.35*sgn;b['leg'+bad].rotation.z=0;   // a dead leg dragged behind
      g.rotation.z=0;
      return;
    }
    // ---- legs
    const amp=runner?0.85:(brute?0.4:0.58);
    const gS=good==='L'?1:-1;                                            // legL swings with +sw
    b['leg'+good].rotation.x=gS*sw*amp;
    b['knee'+good].rotation.x=-(0.12+0.6*Math.max(0,gS*sw))*(moving?1:0.3);
    b['leg'+bad].rotation.x=-gS*sw*amp*(1-gt.limp*0.7);
    b['knee'+bad].rotation.x=-0.04;                                     // locked knee
    b['leg'+bad].rotation.y=0.38*sgn*gt.limp;                           // turned-in, broken ankle
    b['leg'+bad].rotation.z=0.06*sgn;
    // ---- body: dips onto the bad leg, rolls, twists
    const plant=Math.max(0,-gS*sw);                                     // weight on the bad leg
    b.torso.position.y=0.94-(moving?gt.limp*0.07*plant:0);
    g.rotation.z=(moving?gt.limp*0.13*sgn*plant:0)+gt.lean*0.4+jk*gt.jz*0.15;
    const hunch=watcher?0.06:(runner?0.55:(chase?0.4:0.24))+(brute?0.1:0);
    const idle=Math.sin(t*1.2+this.id)*(moving?0:1);
    b.torso.rotation.x=hunch+0.05*Math.sin(2*wph)+jk*gt.jx+tw*0.2+(this.windup>=0?-0.18:0);
    b.torso.rotation.z=gt.lean+0.08*sw+idle*0.05+jk*gt.jz*0.5;
    b.torso.rotation.y=Math.PI+gt.twist+0.14*sw+jk*gt.jy*0.3;
    // ---- head: lolls to one side, drifts, snaps
    b.head.rotation.z=gt.side*gt.loll+this.headTilt*0.5+0.1*Math.sin(wph*0.5)+jk*gt.jz+tw*0.3;
    b.head.rotation.x=-hunch*0.55+0.14*Math.sin(t*0.7+this.id)+jk*gt.jx+tw*0.4;
    b.head.rotation.y=(chase?0.12:0.35)*Math.sin(t*0.8+this.id*2)+jk*gt.jy;
    // ---- arms
    const tremble=Math.sin(t*23+this.id)*0.04;
    for(const s2 of ['L','R']){
      const arm=b['arm'+s2],el=b['elbow'+s2],off=gt.armOff[s2],sd=s2==='L'?1:-1;
      if(gt.deadArm===s2){                                              // limp: swings like a pendulum
        arm.rotation.x=0.12+(moving?-sw*0.3*sd:Math.sin(t*1.1+this.id)*0.05);
        arm.rotation.z=0.05*sd;el.rotation.x=-0.04;
        continue;
      }
      if(this.windup>=0){arm.rotation.x=-2.25+off*0.3;arm.rotation.z=0.25*sd;el.rotation.x=-0.5;continue;}
      if(runner&&!reach){                                               // flailing
        arm.rotation.x=-0.9+Math.sin(wph*(s2==='L'?1:-1))*0.9+off;arm.rotation.z=0.35*sd;el.rotation.x=-0.7;continue;
      }
      if(chase){
        arm.rotation.x=(reach?-1.65:-1.3)+off*0.5+sw*0.15*sd+tremble;
        arm.rotation.z=(reach?0.28:0.12)*sd;
        el.rotation.x=reach?-0.08:-0.3+off*0.3;
      }else{
        arm.rotation.x=-0.18+off*0.4+(moving?sw*0.22*sd:idle*0.04);
        arm.rotation.z=0.08*sd;
        el.rotation.x=-0.35+off*0.5;                                    // stiff, half-bent
      }
    }
  }
  /* open wounds keep running: drops fall to the floor near you */
  bleed(dt,d){
    if(!this.body.wounds||!this.body.wounds.length||d>14||this.robot)return;
    this.dripT-=dt;
    if(this.dripT>0)return;
    this.dripT=rand(0.5,1.6);
    const w=this.body.wounds[irand(0,this.body.wounds.length-1)];
    w.getWorldPosition(_dripV);
    spawnDrip(_dripV,this.f);
  }
}
let NET_SPAWN=false;   // true while a guest builds its (seeded) world or mirrors a host zombie
function spawnZombie(f,x,zz,type,room,hostId,prepared){
  if(world.terrain){
    const q=villageSpawn({x,z:zz},ZR*ZTYPES[type].scale,'walker');
    x=q.x;zz=q.z;f=0;
  }
  if(G.mp&&!G.host&&!NET_SPAWN&&world.built){
    // a local-only zombie would be a statue nobody else sees: ask the host, who spawns the real one for everybody
    const stub={g:{position:new THREE.Vector3(x,world.terrain?groundAt(x,zz):f*CFG.FH,zz),rotation:new THREE.Euler()},f,type,state:'idle',dead:false,hit(){},die(){}};
    const r=room?{x0:room.x0,x1:room.x1,z0:room.z0,z1:room.z1}:null;
    setTimeout(()=>netSend({t:'ev',k:'zspawn',f,x:+x.toFixed(2),z:+zz.toFixed(2),ty:type,r,st:stub.state,
      ix:stub.invest?+stub.invest.x.toFixed(2):null,iz:stub.invest?+stub.invest.z.toFixed(2):null,iT:stub.investT||0}),0);
    return stub;
  }
  if(!world.terrain&&type!=='jieun'&&(sealedRoom(f,x,zz)||inSafeRoom(f,x,zz))){x=clamp(x,-8,14);zz=rand(-1,1);room=null;} // nothing ever appears in Ji-eun's room
  const z=new Zombie(f,x,zz,type,room||{x0:x-5,x1:x+5,z0:zz-5,z1:zz+5,door:null},hostId,prepared);
  world.zmap=world.zmap||new Map();
  world.zmap.set(z.id,z);
  return z;
}

/* ---------- survivors you find and talk to ([E]) ----------
   They never wander after you: Mr. Park lies where he fell, Ji-eun stays hidden. */
class SurvivorNPC{
  constructor(key,f,x,z,opts={}){
    this.key=key;this.f=f;this.opts=opts;
    this.lines=opts.lines;this.linesL=opts.linesL||opts.lines;
    this.talkQuest=opts.talkQuest;this.onDone=opts.onDone||null;
    this.pose=opts.pose||'stand';
    this.li=-1;this.gone=false;this.convulse=false;
    this.ammo=0;this.reloadT=0;
    this.follow=false;this.fireT=1;this.stuckT=0;this.walkPh=0;
    this.hpMax=opts.hp||100;this.hp=this.hpMax;this.hurtT=0;this.warned=false;
    this.name=T(MD.id==='lite'?(opts.nameKeyL||opts.nameKey):opts.nameKey);
    this.parts=buildHumanoid({skin:opts.skin||0xb59a86,cloth:opts.cloth||0x3a4a5c,look:key,hair:opts.hair,pants:opts.pants});
    const g=this.parts.g;
    g.rotation.order='YXZ';
    upgradeRig(this.parts,{look:key},parts=>{
      this.baseY=this.f*CFG.FH;
      g.rotation.x=0;
      if(!this.follow)g.position.y=this.baseY;
      if(key==='park'){
        this.skin=parts.flashMats.map(m=>m.color.clone());
        parts.playClip('wounded_floor',0);
      }else parts.playClip(this.follow?'idle':'cower_sit',0);
      parts.mixer.update(0);
      this.placeLabel();
    });
    this.yaw=opts.yaw||0;this.ph=rand(0,TAU);
    this.baseY=f*CFG.FH;
    if(!this.parts.isV2Rig){
      if(this.pose==='lying'){g.rotation.x=Math.PI/2;this.baseY+=0.16;}           // on his back, head toward the arch
      if(this.pose==='sit'){                                                      // on the floor, knees up
        this.baseY-=0.72;
        this.parts.legL.rotation.x=this.parts.legR.rotation.x=1.35;
        this.parts.armL.rotation.x=this.parts.armR.rotation.x=-1.05;
        this.parts.torso.rotation.x=0.18;
      }
    }
    if(this.parts.light)this.parts.light.visible=false;
    g.position.set(x,this.baseY,z);g.rotation.y=this.yaw;g.userData.noMerge=true;
    world.levels[f].add(g);
    // the name tag lives in the level (not the rotated body) so it always floats upright
    this.label=nameSprite(this.name,'#ffd9a0');
    world.levels[f].add(this.label);
    this.placeLabel();
    if(this.pose!=='lying')clearArea(f,x,z,1.0); // never let a desk overlap a survivor
    world.npcs.push(this);
  }
  /* the point you talk to / look at (the chest), in world space */
  center(){
    const p=this.parts.g.position;
    if(this.pose==='lying')return {x:p.x+Math.sin(this.yaw)*0.95,z:p.z+Math.cos(this.yaw)*0.95};
    return {x:p.x,z:p.z};
  }
  placeLabel(){
    const c=this.center();
    const sitOff=(!this.parts.isV2Rig&&this.pose==='sit')?-0.72:0;
    this.label.position.set(c.x,this.parts.g.position.y+(this.pose==='stand'?2.18:1.25)-sitOff,c.z);
    if(this.bar)this.bar.position.set(c.x,this.label.position.y-0.2,c.z);
  }
  update(dt,t){
    if(this.turn){updateParkTurn(this,dt);return;}
    if(this.fallAge!=null){
      this.fallAge=Math.min(JE_SWAP,this.fallAge+dt);
      V2.animateRiggedNPC(this,dt,t);
      if(this.fallAge>=JE_SWAP&&(!G.mp||G.host))swapJieun(this);
      return;
    }
    const g=this.parts.g;
    g.visible=!this.gone;
    if(this.gone)return;
    this.talkAnimT=Math.max(0,(this.talkAnimT||0)-dt);
    if(this.corpse){
      this.label.visible=false;
      if(this.parts.isV2Rig)V2.animateRiggedNPC(this,dt,t,{fh:CFG.FH});
      return;
    }
    if(this.follow){
      if(this.reloadT>0){
        const before=this.reloadT;
        this.reloadT=Math.max(0,before-dt);
        if(before>.55&&this.reloadT<=.55)play('clunk',{pos:g.position,rate:1.6,vol:.6});
        if(!this.reloadT)showJieunAmmo(this);
      }
      if(!G.mp||G.host)this.followUpdate(dt,t);
      else{
        const q=this.netTarget,p=g.position;
        let spd=0;
        if(q){
          const d=Math.hypot(q[0]-p.x,q[1]-p.y,q[2]-p.z),k=Math.min(1,dt*18);
          p.x+=k*(q[0]-p.x);p.y+=k*(q[1]-p.y);p.z+=k*(q[2]-p.z);
          this.setFloor(clamp(Math.round(p.y/CFG.FH),0,CFG.FLOORS));
          this.yaw+=angDiff(this.yaw,q[3])*Math.min(1,dt*15);g.rotation.y=this.yaw;
          spd=dt>0?d*k/dt:0;
        }
        const fired=!!this.pendingShot;this.pendingShot=0;
        if(q)this.shotSeq=q[7]||0;
        const shooting=!!q?.[6]||fired;
        if(fired)g.rotation.y=this.yaw=q[3];
        if(this.parts.isV2Rig)V2.animateRiggedNPC(this,dt,t,{reloadProgress:this.reloadT/JE_RELOAD,moving:spd>.05,spd,weak:this.hp<this.hpMax*.6,shooting,fired,fh:CFG.FH});
        else this.parts.armR.rotation.x=shooting?-1.5:0;
        this.poseGun(dt,shooting,fired);
        this.placeLabel();
      }
      return;
    }
    if(this.parts.isV2Rig){
      if(this.pose==='sit'&&player.floor===this.f&&dist2(g.position.x,g.position.z,player.pos.x,player.pos.z)<6*6){
        const ty=Math.atan2(g.position.x-player.pos.x,g.position.z-player.pos.z);
        this.yaw+=angDiff(this.yaw,ty)*Math.min(1,dt*1.5);
        g.rotation.y=this.yaw;
      }
      V2.animateRiggedNPC(this,dt,t,{talking:this.talkAnimT>0,fh:CFG.FH});
      return;
    }
    const br=Math.sin(t*1.6+this.ph)*0.03; // breathing
    if(this.pose==='lying'){
      g.position.y=this.baseY+(this.convulse?Math.abs(Math.sin(t*38))*0.06:0);
      this.parts.torso.scale.z=1+br*0.8;
      this.parts.head.rotation.y=this.convulse?Math.sin(t*31)*0.5:Math.sin(t*0.6)*0.25;
      this.parts.armL.rotation.x=this.convulse?Math.sin(t*25)*0.6:-0.15+br;
      this.parts.armR.rotation.x=this.convulse?Math.cos(t*23)*0.6:-0.3-br;
    }else if(this.pose==='sit'){
      this.parts.torso.rotation.x=0.18+Math.sin(t*1.1+this.ph)*0.04;   // rocking, arms around the knees
      this.parts.head.rotation.x=0.25+br;
      if(player.floor===this.f&&dist2(g.position.x,g.position.z,player.pos.x,player.pos.z)<6*6){
        const ty=Math.atan2(g.position.x-player.pos.x,g.position.z-player.pos.z);
        this.yaw+=angDiff(this.yaw,ty)*Math.min(1,dt*1.5);   // turns toward you (faces -Z at yaw 0)
        g.rotation.y=this.yaw;
      }
    }else{
      this.parts.torso.rotation.x=0.05+br*0.5;
      this.parts.armL.rotation.x=br;this.parts.armR.rotation.x=-br;
    }
  }
  canTalk(){return !this.gone&&questAt(this.talkQuest);}
  /* ---- companion health: zombies hit her; at 0 she dies (and, in Nightmare, turns) ---- */
  damage(dmg){
    if(this.gone||!this.follow||this.hp<=0)return;
    this.hp=Math.max(0,this.hp-dmg);this.hurtT=0.3;this.regenWait=4;
    play('hitMelee',{pos:this.parts.g.position,vol:.8,ref:16});
    burst(this.parts.g.position.clone().add(new THREE.Vector3(0,1.2,0)),MD.blood?0x8a0a0f:0xffd23f,8,2.2,0.06);
    this.drawBar();
    if(this.hp>0&&this.hp<this.hpMax*0.35&&!this.warned){this.warned=true;toast(T('t_jieun_hurt'));jieunBark('hurt');}
    if(this.hp<=0)jieunDies(false);
  }
  drawBar(){
    if(!this.bar){
      const c=document.createElement('canvas');c.width=128;c.height=16;
      const t=new THREE.CanvasTexture(c);
      this.bar=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:true,depthWrite:false,transparent:true}));
      this.bar.scale.set(0.9,0.11,1);this.bar.userData.c=c;
      world.levels[this.f].add(this.bar);
    }
    const c=this.bar.userData.c,x=c.getContext('2d'),k=clamp(this.hp/this.hpMax,0,1);
    if(x&&x.fillRect){
      x.clearRect(0,0,128,16);x.fillStyle='rgba(0,0,0,.75)';x.fillRect(0,0,128,16);
      x.fillStyle=k>0.5?'#5fd35f':(k>0.25?'#e0b030':'#e03030');x.fillRect(2,2,124*k,12);
    }
    this.bar.material.map.needsUpdate=true;
  }
  /* ---- companion (Ji-eun after the talk): follows you floor to floor and shoots what gets close ---- */
  startFollow(){
    if(this.follow)return;
    this.follow=true;this.pose='stand';
    const p=this.parts;
    p.legL.rotation.x=p.legR.rotation.x=0;p.armL.rotation.x=p.armR.rotation.x=0;p.torso.rotation.x=0.05;
    p.g.position.y=this.f*CFG.FH;
    this.drawBar();
    // Only the socket is animated. The original skinned pieces stay hidden.
    const gun=this.gun=new THREE.Group();
    gun.name='JieunSMG';
    (p.bones?.Weapon||p.handR).add(gun);
    const model=V2.cloneProp('smg_pickup',{ground:false,scale:.84,emissiveColor:0x495663,emissiveBoost:.48});
    if(model){
      model.rotation.y=Math.PI;
      model.position.set(0,-.034,-.069);
      gun.add(model);
    }else{
      const fallback=fallbackSMG();
      fallback.position.set(0,.07,-.04);
      gun.add(fallback);
    }
    this.flashPoint=new THREE.Group();
    this.flashPoint.name='JieunFlashPoint';
    this.flashPoint.position.set(0,model ? .042 : .082,model ? -.282 : -.40);
    gun.add(this.flashPoint);
    this.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xffcf71,
      blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,transparent:true}));
    this.flash.visible=false;
    this.flashPoint.add(this.flash);
    this.shotSeq=0;this.flashT=0;
    this.poseGun(0,false,false);
  }
  poseGun(dt,aiming,fired){
    const p=this.parts,gun=this.gun;
    this.aiming=aiming;
    // Keep the grip on the animated hand, correcting the export's reversed facing.
    gun.parent.getWorldQuaternion(gun.quaternion).invert().multiply(p.g.quaternion);
    if(!aiming)gun.rotateX(-.65);
    if(this.reloadT>0){
      const lift=Math.sin(Math.PI*this.reloadT/JE_RELOAD);
      gun.rotateX(.9*lift);gun.rotateZ(-.65*lift);
    }
    if(fired){
      this.flashT=.095;
      const pos=this.flashPoint.getWorldPosition(new THREE.Vector3());
      play('shot',{pos,vol:.75,ref:22,rate:rand(1.2,1.35)});
      burst(pos,0xffd27a,4,2.4,.04);
    }else this.flashT=Math.max(0,this.flashT-dt);
    this.flash.visible=this.flashT>0;
    if(this.flash.visible){
      const k=this.flashT/.095;
      this.flash.scale.setScalar(.12+.3*k);
      this.flash.material.opacity=k;
    }
  }
  setFloor(f){
    if(f===this.f)return;
    this.f=f;world.levels[f].add(this.parts.g);world.levels[f].add(this.label);
    if(this.bar)world.levels[f].add(this.bar);
  }
  // Keep only crossings actually walked by the host. A discontinuity (respawn,
  // restore or a scripted move) starts a fresh trail, never a relocation.
  trackPlayer(){
    const p=player.pos,last=this.prevPlayer,f=player.floor;
    this.prevPlayer={x:p.x,y:p.y,z:p.z,f};
    const trail=this.trail??=[];
    if(!last||dist2(p.x,p.z,last.x,last.z)>1||Math.abs(p.y-last.y)>.8){trail.length=0;return;}
    if(last.f===f){
      for(const d of NAV.floors[f].doors){
        if(!d.open||d.boarded||d.padlocked||doorNormal(d,p)*doorNormal(d,last)>0||doorNormal(d,p)===0)continue;
        const along=d.axis==='x'?p.x-d.g.position.x:p.z-d.g.position.z;
        if(along<0||along>d.len)continue;
        const portal=navPortal(d,.3,true);
        if(!portal||!clearPath(f,last,p,.3,d))continue;
        const exit=doorNormal(d,p)*d.swing>0?portal.inside:portal.outside;
        const tail=trail.at(-1);
        if(tail?.d===d)trail.pop();
        else trail.push({d,f,...exit});
      }
    }else if(inLane(p.x,p.z)&&inLane(last.x,last.z)){
      const gate=NAV.floors[Math.min(f,last.f)].gate;
      if(!gate||gate.open)trail.push({f,...stairLanding(f<last.f)});
    }
    if(trail.length>24)trail.shift();
  }
  /* Ji-eun with you: she is her own person. She picks a spot near you (beside or behind, never in
     your way), waits there looking around, walks or runs to keep up, backs off from anything that gets
     too close while she shoots · and never lets you out of her sight for long. */
  followUpdate(dt,t){
    const g=this.parts.g,p=g.position;
    if(player.dead){this.flashT=0;this.flash.visible=false;return;}
    const pf=player.floor;
    const d=Math.hypot(player.pos.x-p.x,player.pos.z-p.z);
    this.trackPlayer();
    const weakNow0=this.hp<this.hpMax*.6;
    let seen=null,sd=9;
    for(const z of world.zombies){
      if(z.dead||z.f!==this.f||z.type==='watcher'&&WATCHER.state==='lurk')continue;
      const zd=Math.hypot(z.g.position.x-p.x,z.g.position.z-p.z);
      if(zd<sd&&(z.state==='chase'||zd<6)&&sightLine(p,z.g.position,this.f)){sd=zd;seen=z;}
    }
    const direct=this.f===pf&&!this.flight&&!this.portal&&clearPath(pf,p,player.pos,.3);
    if(direct)this.trail.length=0;
    while(this.trail.length){
      const b=this.trail[0];
      if(b.d?.padlocked||b.d?.boarded||b.f===this.f&&(!b.d||doorNormal(b.d,p)*doorNormal(b.d,b)>0))this.trail.shift();
      else break;
    }
    let goal=this.trail[0]||{x:player.pos.x,z:player.pos.z,f:pf};
    if(inLane(goal.x,goal.z))goal={...stairLanding(player.pos.y>=pf*CFG.FH),f:pf};
    let run=!direct||d>5;
    if(direct&&seen&&sd<2.6){
      const ax=p.x-seen.g.position.x,az=p.z-seen.g.position.z,al=Math.hypot(ax,az)||1;
      const retreat={x:p.x+ax/al*2+(player.pos.x-p.x)*.25,z:p.z+az/al*2+(player.pos.z-p.z)*.25,f:pf};
      if(clearPath(pf,p,retreat,.3)){goal=retreat;run=true;}
    }
    if(direct&&goal.x===player.pos.x&&goal.z===player.pos.z){
      // Maintain a following distance without picking a new random spot every few seconds.
      const space=Math.min(d,2.05);
      goal={x:goal.x+(p.x-goal.x)*space/(d||1),z:goal.z+(p.z-goal.z)*space/(d||1),f:pf};
    }
    const point=navigate(this,p,goal,goal.f,.3,dt,true);
    const remaining=point?Math.hypot(point.x-p.x,point.z-p.z):0;
    const desired=Math.min(run?(weakNow0?3.1:4.3):(weakNow0?1.5:2.1),Math.sqrt(18*remaining));
    this.walkSpeed=(this.walkSpeed||0)+clamp(desired-(this.walkSpeed||0),-10*dt,8*dt);
    const moved=point?moveActor(this,p,point,.3,this.walkSpeed,dt,true):0;
    const moving=moved>.00001,spd=dt>0?moved/dt:0;
    if(moving)this.yaw+=angDiff(this.yaw,Math.atan2(p.x-point.x,p.z-point.z))*Math.min(1,dt*8);
    if(!moving&&!seen){                          // standing: she checks the dark around you
      this.lookT=(this.lookT||0)-dt;
      if(this.lookT<=0){this.lookT=rand(1.6,3.2);this.lookYaw=player.yaw+rand(-1.3,1.3)+(Math.random()<0.3?Math.PI:0);}
      if(this.lookYaw!==undefined)this.yaw+=angDiff(this.yaw,this.lookYaw)*Math.min(1,dt*2.5);
    }
    // she talks: short lines, rarely, never over a fight
    this.barkT=(this.barkT??rand(18,26))-dt;this.seeCd=Math.max(0,(this.seeCd||0)-dt);
    if(seen&&seen.state==='chase'&&this.seeCd<=0){this.seeCd=25;jieunBark('see');}
    else if(!seen&&this.barkT<=0){this.barkT=rand(30,48);jieunBark('calm');}
    // she patches herself up when it's quiet
    this.regenWait=Math.max(0,(this.regenWait||0)-dt);
    if(this.regenWait<=0&&this.hp<this.hpMax*0.6&&!(G.mp&&!G.host)){this.hp=Math.min(this.hpMax*0.6,this.hp+1*dt);if(Math.random()<dt*2)this.drawBar();if(this.hp>this.hpMax*0.5)this.warned=false;} // only a medkit gets her past 60 %
    const weak=this.hp<this.hpMax*0.6;
    this.parts.torso.rotation.x=weak?0.28:0.05;   // bent over, holding herself up
    // fight: short bursts at the nearest zombie she can see
    this.fireT-=dt;
    const target=this.ammo>0&&!this.reloadT&&seen&&sd<8?seen:null;
    const fired=!!target&&this.fireT<=0;
    if(target){
      const aimYaw=Math.atan2(p.x-target.g.position.x,p.z-target.g.position.z);
      this.yaw=fired?aimYaw:this.yaw+angDiff(this.yaw,aimYaw)*Math.min(1,dt*10);
      this.parts.armR.rotation.x=-1.5;
      if(fired){
        const weakNow=this.hp<this.hpMax*0.6;
        this.fireT=weakNow?rand(1.8,2.6):rand(0.8,1.2);   // a scared student, not a soldier · worse when she can barely stand
        this.shotSeq++;
        if(--this.ammo===0)toast(T('je_empty'));
        this.lastShot=t;
        emitNoise(p.x,p.z,this.f,10,'jieun');
        if((!G.mp||G.host)&&Math.random()<(weakNow?0.35:0.55)){
          target.hit(1,true,'bullet');
          burst(target.g.position.clone().add(new THREE.Vector3(0,1.2*target.cfg.scale,0)),MD.blood?0x8a0a0f:0xffd23f,6,2.4,0.05);
        }
      }
    }else this.parts.armR.rotation.x=lerp(this.parts.armR.rotation.x,moving?Math.sin(this.walkPh)*0.5:0,Math.min(1,dt*6));
    g.rotation.y=this.yaw;
    if(this.parts.isV2Rig){
      V2.animateRiggedNPC(this,dt,t,{reloadProgress:this.reloadT/JE_RELOAD,moving,spd,weak,shooting:!!target,fired,fh:CFG.FH});
    }else if(moving){
      this.walkPh+=dt*(spd>3?12:7.5);const sw=Math.sin(this.walkPh)*(spd>3?0.75:0.45);this.parts.legL.rotation.x=sw;this.parts.legR.rotation.x=-sw;this.parts.armL.rotation.x=-sw*0.7;
    }else{this.parts.legL.rotation.x=this.parts.legR.rotation.x=0;}
    this.poseGun(dt,!!target,fired);
    this.placeLabel();
  }
  talk(){
    if(this.gone)return;
    if(!questAt(this.talkQuest)){notYet();return;}
    const lines=MD.id==='lite'?this.linesL:this.lines;
    const last=this.li>=lines.length-1;
    if(!last)this.li++;
    this.talkAnimT=3.2;
    showSub('<b>'+esc(this.name)+':</b> '+T(lines[this.li]),7,true); // they speak in person - no radio static
    if(this.key==='jieun'){suspectShow();suspectClue(this.li+1);}
    play('paper',{vol:.25,rate:1.6});
    if(!last&&this.li===lines.length-1&&this.onDone)this.onDone();
  }
}
function npcByKey(k){return world.npcs.find(n=>n.key===k);}
/* ---- the suspicion: a big warning when you find her, then one clue per line she says ---- */
const SUS_LEVEL=[35,50,65,85,70];   // the last clue pulls it DOWN: her eyes are clear
function suspectShow(){
  const el=$('suspect');
  if(!el||G.flags.jieunTalked||jieunResolved||el.style.display==='block')return;
  const lite=MD.id==='lite';
  $('susH').textContent=T(lite?'sus_hl':'sus_h');
  $('susWho').textContent=T(lite?'sus_whol':'sus_who');
  $('susTell').innerHTML=T(lite?'sus_telll':'sus_tell');
  $('susMeterLbl').textContent=T('sus_meter');
  $('susClues').innerHTML='';
  if($('susVisual'))$('susVisual').style.display=lite?'none':'block';
  el.style.display='block';el.classList.add('big');
  showJieunCache();
  suspectClue(0);
  warnFx();
  if(MD.jumpscares)play('sting',{vol:.45,force:true});
  G.jTension=1;
  clearTimeout(suspectShow.t);suspectShow.t=setTimeout(()=>el.classList.remove('big'),4500);
}
function suspectClue(i){
  const el=$('suspect'),ul=$('susClues');
  if(!el||el.style.display!=='block'||i>4||!ul||ul.children.length>i)return;
  const lite=MD.id==='lite';
  if(!lite&&$('susClueImg'))$('susClueImg').src='assets/v2/webtoon/jieun_clue_'+clamp(i||1,1,4)+'.jpg';
  while(ul.children.length<=i){
    const k=ul.children.length,li=document.createElement('li');
    li.innerHTML=T('sus_c'+k+(lite?'l':''));if(k===4)li.className='good';
    ul.appendChild(li);
  }
  ul.children[ul.children.length-1].classList.add('new');
  $('susFill').style.width=SUS_LEVEL[i]+'%';
  if(i>0)play('alert',{vol:.28,rate:.9,force:true});
}
function suspectHide(){const el=$('suspect');if(el){el.style.display='none';el.classList.remove('big');}G.jTension=0;}
/* after the choice: the truth, big and in the middle of the screen */
function showVerdict(kind){
  const el=$('verdict');if(!el)return;
  const lite=MD.id==='lite',k={trust:'trust',kill:'kill',timeout:'time'}[kind];
  $('vdH').textContent=T(k==='kill'&&lite?'vd_kill_hl':'vd_'+k+'_h');
  $('vdP').innerHTML=T('vd_'+k+(lite&&k!=='time'?'_l':''));
  $('vdAmmo').textContent='';$('vdAmmo').className='';
  $('vdCard').innerHTML=T('vd_card');
  el.className='v-'+k;el.style.display='flex';
  if(k==='trust')play('win',{vol:.4,force:true});else if(k==='kill'&&!MD.jumpscares)play('stinger',{vol:.8,force:true});
  clearTimeout(showVerdict.t);showVerdict.t=setTimeout(()=>{el.style.display='none';},k==='time'?3600:5600);
}
/* Ji-eun speaks while she's with you: fear, guilt, gratitude · a person, not a turret */
const JBARK={calm:['jb_1','jb_2','jb_3','jb_4','jb_5'],see:['jb_see'],hurt:['jb_hurt'],med:['jb_med']};
function jieunBark(kind){
  const je=companion();if(!je)return;
  const lite=MD.id==='lite';
  let key;
  if(kind==='calm'){je.barkI=(je.barkI||0);if(je.barkI>=JBARK.calm.length)return;key=JBARK.calm[je.barkI++];}
  else key=JBARK[kind][0];
  if(lite)key=key.replace('jb_','jbl_');
  if(!I18N.en[key])return;
  showSub('<b>'+esc(je.name)+':</b> '+T(key),4.5);
}
/* Ji-eun while she is with you and alive (zombies can target her) */
/* ---- the choice: 7 seconds, two buttons, the building closing in ---- */
const CHOICE_TIME=7,JE_ROUNDS=6,JE_RELOAD=1.6;
// Reserved for the TRUST action. Never enter the normal +20 pickup path.
function showJieunCache(){
  const je=npcByKey('jieun');
  if(!je||je.decision)return;
  if(je.cache){je.cache.visible=!INV.ammo;return;}
  if(INV.ammo>0)return;
  const box=je.cache=V2.cloneProp('ammo_crate',{ground:true,scale:.5,emissiveBoost:.6,emissiveColor:0xb58432});
  if(box){
    box.position.set(-22.35,5*CFG.FH,-9.25);
    world.levels[5].add(box);
  }
}
function showJieunAmmo(je){
  const d=je.decision;
  if(!d||d.kind!=='trust')return;
  const receipt=T(d.cache?'je_reserve':d.by===(G.myId??'H')?'je_ammo':'je_peer',{n:d.n});
  const el=$('vdAmmo');
  el.className=je.reloadT?'loading':'';
  el.textContent=receipt+' · '+T(je.reloadT?'je_load':'je_ready');
}
let choiceSt=null,jieunResolved=false;
function startJieunChoice(){
  if(G.flags.jieunTalked||choiceSt||jieunResolved)return;
  const lite=MD.id==='lite';
  choiceSt={t:CHOICE_TIME,tick:0,breath:0};
  G.uiLock='choice';
  if(document.exitPointerLock)document.exitPointerLock();   // free the mouse for the buttons
  $('choiceWarn').textContent=T('ch_warn');
  $('choiceQ').textContent=T(lite?'ch_q_l':'ch_q');
  $('suspect').classList.remove('big');
  updateJieunCost();
  $('choiceKill').innerHTML='<b>'+esc(T(lite?'ch_kill_l':'ch_kill'))+'</b><span>'+esc(T(lite?'ch_kill_dl':'ch_kill_d'))+'</span>';
  $('choice').style.display='flex';
  updateChoiceUI();
  warnFx();
  markDanger(5,14);
}
function updateJieunCost(){
  choiceSt.balance=INV.ammo;
  showJieunCache();
  const cost=T(INV.ammo?'je_give':'je_cache',{n:Math.min(INV.ammo||JE_ROUNDS,JE_ROUNDS)});
  $('choiceTrust').innerHTML='<b>'+esc(T('ch_trust'))+'</b><span>'+esc(cost)+'</span>';
}
function updateChoiceUI(){
  if(!choiceSt)return;
  $('choiceTime').textContent=Math.ceil(choiceSt.t)+'s';
  $('choiceFill').style.width=Math.max(0,choiceSt.t/CHOICE_TIME*100).toFixed(1)+'%';
}
function updateChoice(dt){
  if(!choiceSt)return;
  if(choiceSt.pending){
    choiceSt.retry-=dt;
    if(choiceSt.retry<=0)requestJieunChoice(choiceSt.pending);
    return;
  }
  if(choiceSt.balance!==INV.ammo)updateJieunCost();
  choiceSt.t-=dt;
  // every second: a short alert; underneath it, fast frightened breathing
  const sec=Math.ceil(choiceSt.t);
  if(sec!==choiceSt.tick){choiceSt.tick=sec;play('alert',{vol:sec<=3?.6:.35,rate:sec<=3?1.15:1,force:true});}
  choiceSt.breath-=dt;
  if(choiceSt.breath<=0){choiceSt.breath=0.75;play('breath',{vol:.36,rate:1.08,force:true});}
  choiceSt.heart=(choiceSt.heart||0)-dt;   // the heartbeat speeds up as the clock runs out
  if(choiceSt.heart<=0){choiceSt.heart=lerp(0.3,0.58,choiceSt.t/CHOICE_TIME);play('heart',{vol:1,rate:1.3,force:true});AUD.heartT=1;}
  AUD.threat=Math.max(AUD.threat||0,1);
  updateChoiceUI();
  if(choiceSt.t<=0)resolveJieun('timeout');
}
// The guest keeps the choice lock until the host acknowledges the first decision.
function requestJieunChoice(kind){
  choiceSt.pending=kind;choiceSt.retry=.6;
  sendPosition();
  netSend({t:'ev',k:'jchoice',run:G.seed,kind,ammo:INV.ammo});
}
function resolveJieun(kind,decision){
  if(jieunResolved||!['trust','kill','timeout'].includes(kind))return;
  if(!decision&&G.mp&&!G.host){
    if(choiceSt&&!choiceSt.pending)requestJieunChoice(kind);
    return;
  }
  const je=npcByKey('jieun');
  if(!je)return;
  const localId=G.myId??'H',by=decision?.by??localId;
  if(!decision||G.host){
    const ammo=decision?.ammo??INV.ammo;
    const cache=kind==='trust'&&ammo===0;
    decision={id:'jieun:'+G.seed,kind,by,cache,n:kind==='trust'?Math.min(ammo||JE_ROUNDS,JE_ROUNDS):0};
    if(G.mp)netBroadcast({t:'ev',k:'jcommit',run:G.seed,decision});
  }
  if(decision.id!=='jieun:'+G.seed)return;
  jieunResolved=true;je.decision=decision;
  if(je.cache)je.cache.visible=false;
  if(kind==='trust'&&by===localId&&!decision.cache){
    INV.ammo=Math.max(0,INV.ammo-decision.n);hudInv();
  }
  choiceSt=null;
  $('choice').style.display='none';
  suspectHide();showVerdict(kind);
  if(G.uiLock==='choice'){G.uiLock=null;ePrev=true;if(!NOLOCK)lockPointer();}
  const flag={trust:'jieunTrusted',kill:'jieunKilled',timeout:'jieunTimeout'}[kind];
  G.flags[flag]=true;G.flags.jieunTalked=true;

  spawnJieunCard();
  if(kind==='kill'){
    killJieun(false,by===localId);
    // a gunshot in a dead building, and a body on the floor: the fifth floor comes for the room
    setTimeout(()=>{
      if(!world.built||npcByKey('jieun')!==je||G.flags.victory||G.mode!=='playing')return;
      G.flags.safeBreached=true;navInvalidate(5);
      toast(T('t_kill_wrong'));
      showSub(T('jieun_kill_swarm'),5,true);
      warnFx();player.shakeT=Math.max(player.shakeT,0.6);
      if(G.mp&&!G.host)return;
      const d=world.doors.find(dd=>dd.safe);
      if(d&&!d.open)d.setOpen(true,false);
      const dp=d?doorPoint(d):{x:-20,z:-1.6};
      for(let i=0;i<10;i++)setTimeout(()=>{
        if(!world.built||npcByKey('jieun')!==je||G.flags.victory)return;
        const z=spawnZombie(5,dp.x+rand(-3,3),rand(-1.2,1.2),i%3===0?'runner':(i===9?'brute':'shambler'),null);
        z.state='chase';z.loseT=0;
        if(!i)play('zroar',{actor:z});
      },i*420);
    },2600);
  }else{
    je.startFollow();je.hp=Math.min(je.hp,45);je.drawBar();
    if(kind==='timeout'){
      toast(T('jieun_timeout'));
      showSub(T('jieun_timeout_sub'),3.5,true);
      G.flags.safeBreached=true;navInvalidate(5);
      player.shakeT=Math.max(player.shakeT,0.5);
      if(!G.mp||G.host){ // they come through the door
        const d=world.doors.find(dd=>dd.safe);
        if(d&&!d.open)d.setOpen(true,false);
        const dp=d?doorPoint(d):{x:-20,z:-1.6};
        for(let i=0;i<4;i++){
          const z=spawnZombie(5,dp.x+rand(-2.5,2.5),rand(-0.6,0.9),i===0?'runner':'shambler',null);
          z.state='chase';z.loseT=0;
          play('zroar',{actor:z});
        }
      }
    }else{
      je.ammo=decision.n;je.reloadT=JE_RELOAD;
      showJieunAmmo(je);
      showSub(T('jieun_trusted'),4.5,true);
    }
    setTimeout(()=>{if(companion()===je)toast(T(je.ammo?'t_jieun_join':'je_empty'));},1800);
    setTimeout(()=>{if(companion()===je&&je.hp<60)toast(T('t_jieun_weak'));},4400);
  }
  questCheck();
}
/* you chose to end it: she falls where she sits · and only then do you see the truth */
function killJieun(quiet,local=true){
  const je=npcByKey('jieun');
  if(!je)return;
  G.flags.jieunDead=true;
  je.hp=0;je.follow=false;je.corpse=true;
  if(je.gun)je.gun.visible=false;
  if(je.bar)je.bar.visible=false;
  if(MD.id==='lite'){hideJieun(je);if(!quiet)showSub(T('jieun_killed_l'),5,true);return;}
  const p=je.parts;
  p.g.rotation.order='YXZ';
  if(!p.isV2Rig){
    p.g.rotation.x=Math.PI/2;je.baseY=je.f*CFG.FH+0.16;p.g.position.y=je.baseY;
    p.legL.rotation.x=p.legR.rotation.x=0;p.armL.rotation.x=0.2;p.armR.rotation.x=-0.3;p.torso.rotation.x=0;
  }else{
    p.g.rotation.x=0;je.baseY=je.f*CFG.FH;p.g.position.y=je.baseY;
  }
  je.pose='lying';je.convulse=false;je.label.visible=false;
  if(quiet)return;
  const c=je.center();
  decal(je.f,c.x,c.z,0.7,MAT.bloodPool);
  const armed=player.weapon==='pistol'&&INV.ammo>0;
  if(armed){if(local){INV.ammo--;hudInv();}play('shot',{vol:1});}else play('hitMelee',{vol:1});
  burst(new THREE.Vector3(c.x,je.f*CFG.FH+0.5,c.z),0x8a0a0f,16,2.6,0.07);
  player.shakeT=Math.max(player.shakeT,0.3);
  setTimeout(()=>{if(npcByKey('jieun')===je)showSub(T('jieun_killed'),6,true);},1400);
}
/* a medkit for Ji-eun */
function giveJieunMedkit(){
  const je=companion();
  if(!je||INV.medkit<=0)return;
  if(Math.hypot(je.parts.g.position.x-player.pos.x,je.parts.g.position.z-player.pos.z)>2.6||je.f!==player.floor){toast(T('t_givemed_far'));return;}
  INV.medkit--;hudInv();
  netTell({t:'ev',k:'jmed',n:G.myName});   // the host heals her; everyone's bar follows the host's
  je.hp=Math.min(je.hpMax,je.hp+80);je.medAt=performance.now();je.drawBar();
  play('paper',{vol:.8});toast(T('t_gavemed'));
  setTimeout(()=>jieunBark('med'),900);
}
function updateGiveMedBtn(){
  const b=$('giveMed');if(!b)return;
  const je=companion();
  const show=!!je&&je.hp<je.hpMax-10&&INV.medkit>0&&G.mode==='playing'&&!player.dead;
  if(b._show!==show){b._show=show;b.style.display=show?'block':'none';if(show)b.textContent=T('btn_givemed');}
}
function companion(){
  const je=npcByKey('jieun');
  return (je&&je.follow&&!je.gone&&je.hp>0&&!G.flags.jieunDead)?je:null;
}
/* Ji-eun dies: in Nightmare she rises as a zombie a few seconds later; in Daylight she just heads back */
function jieunDies(quiet,remote){
  const je=npcByKey('jieun');
  if(!je||G.flags.jieunDead)return;
  G.flags.jieunDead=true;
  if(!quiet&&!remote)netFlag('jieunDead');
  je.hp=0;je.follow=false;je.corpse=true;
  if(je.gun)je.gun.visible=false;
  if(je.bar)je.bar.visible=false;
  if(MD.id==='lite'){hideJieun(je);if(!quiet)toast(T('jieun_out_l'));return;}
  je.label.visible=false;je.fallAge=0;
  const p=je.parts;
  p.g.rotation.order='YXZ';p.g.rotation.x=p.isV2Rig?0:Math.PI/2;
  je.baseY=je.f*CFG.FH+(p.isV2Rig?0:.16);p.g.position.y=je.baseY;
  je.pose='lying';je.convulse=true;
  if(!quiet){
    showSub(T('jieun_dying'),4,true);
    play('pscream',{pos:p.g.position,vol:.8,ref:20,rate:1.25});
  }
}
const JE_SWAP=4,JE_RISE=3.25;
function hideJieun(je){
  je.gone=true;je.follow=false;je.fallAge=null;
  je.parts.g.visible=je.label.visible=false;
  if(je.gun)je.gun.visible=false;
  if(je.bar)je.bar.visible=false;
}
function swapJieun(je,id,age=0,quiet=false){
  const human=je.parts,q=human.g.position;
  if(human.actions?.death)human.samplePose('death',human.actions.death.getClip().duration);
  hideJieun(je);
  G.flags.jieunDead=true;
  const z=spawnZombie(je.f,q.x,q.z,'jieun',null,id);
  z.yaw=z.g.rotation.y=je.yaw;
  z.g.position.copy(q);
  z.hostAge=z.turnAge=age;
  V2.jieunRise(z.body,age);
  if(!quiet){
    play('zroar',{actor:z,rate:1.15});
    player.shakeT=Math.max(player.shakeT,0.4);
    showSub(T('jieun_turn'),3.5,true);
  }
  return z;
}
function syncJieunFall(je,fall){
  if(!je||je.gone||!fall)return;
  const [age,f,x,z,yaw]=fall;
  if(je.fallAge==null){
    G.flags.jieunDead=false;
    jieunDies(true,true);
  }
  je.setFloor(f);je.parts.g.position.set(x,f*CFG.FH,z);
  je.yaw=je.parts.g.rotation.y=yaw;
  if(age>je.fallAge+.15)je.parts.samplePose?.('death',age);
  je.fallAge=Math.max(je.fallAge,age);
}
/* after the talk: Park's blue card (and his medkit) lie beside his hand */
function spawnParkItems(){
  const npc=npcByKey('park');if(!npc)return;
  const p=npc.parts.g.position,y=3*CFG.FH;
  const mk=(type,x,z,id)=>{
    if(world.items.find(i=>i.id===id))return;
    const it=new Pickup(type,3,x,y+(type==='medkit'?0.08:0.03),z,{id});
    if(G.taken.has(id)){it.taken=true;it.g.visible=false;}
  };
  mk('card-blue',p.x+.9,p.z-.87,'story-card-blue');
  mk('medkit',p.x+0.2,p.z-0.75,'park-medkit');
}
function spawnJieunCard(){
  const npc=npcByKey('jieun');if(!npc)return;
  const id='story-card-yellow';
  if(world.items.some(i=>i.id===id))return;
  const [x,z]=world.yellowDrop;
  const it=new Pickup('card-yellow',5,x,5*CFG.FH,z,{id});
  if(G.taken.has(id)){it.taken=true;it.g.visible=false;}
}
// Park stays outside AI, hit tests and replication until the authored rise is complete.
const PARK_SWAP=2.4,PARK_END=4.2;
function preparePark(npc){
  const lite=MD.id==='lite',human=npc.parts;
  const body=npc.infected=buildHumanoid(lite?{robot:true,cloth:0x3a86ff}:{zombie:true,ztype:'park'});
  upgradeRig(body,lite?{robot:true,cloth:0x3a86ff}:{zombie:true,ztype:'park'});
  body.g.rotation.order='YXZ';
  body.g.rotation.y=npc.yaw;
  body.g.position.copy(human.g.position);
  body.g.position.y=npc.f*CFG.FH;
  body.g.visible=false;
  body.tag=nameSprite(T('park_tag'),'#ff6b6b');
  body.tag.position.y=2.2;
  body.g.add(body.tag);
  world.levels[npc.f].add(body.g);
  if(body.isV2Rig){
    if(body.actions.rise)body.samplePose('rise',0);
    else if(body.actions.convulse_rise)body.samplePose('convulse_rise',0);
    else body.mixer.update(0);
  }
  if(human.isV2Rig){
    if(human.actions.turn)human.samplePose('turn',0);
    human.playClip('wounded_floor',0);
    human.mixer.update(0);
    npc.skin=human.flashMats.map(m=>m.color.clone());
  }
  const mat=new THREE.SpriteMaterial({map:dotTex(),color:lite?0x79eeff:0x941519,transparent:true,depthWrite:false});
  npc.drops=Array.from({length:12},(_,i)=>{
    const sp=new THREE.Sprite(mat);
    sp.scale.setScalar(.04+.012*(i%3));
    sp.visible=false;
    world.levels[npc.f].add(sp);
    return sp;
  });
}
function parkTurn(){
  if(G.flags.parkTurned||G.flags.parkDead||(G.mp&&!G.host))return;
  G.flags.parkTurned=true;netFlag('parkTurned');
  beginParkTurn(0,false);
}
function beginParkTurn(elapsed,quiet){
  const npc=npcByKey('park');
  if(!npc||npc.turn||npc.gone||world.parkZ||G.flags.parkDead)return;
  npc.turn={elapsed,quiet,hostTime:elapsed};
  npc.convulse=true;
  if(!quiet){
    showSub('<b>'+esc(npc.name)+':</b> '+T(MD.id==='lite'?'park_run_l':'park_run'),4.2,true);
    markDanger(3,40);
    play('turn',{vol:.8,group:AUD.park});
  }
  updateParkTurn(npc,0);
}
function updateParkTurn(npc,dt){
  const turn=npc.turn,guest=G.mp&&!G.host;
  const prev=turn.elapsed;
  // Interpolate between host snapshots, but never predict activation or advance through a stall.
  const next=guest?clamp(prev+dt,turn.hostTime,turn.hostTime+.2):prev+dt;
  const t=turn.elapsed=next>=PARK_END-1e-8?PARK_END:next;
  const human=npc.parts,body=npc.infected,lite=MD.id==='lite';
  if(!turn.quiet&&prev<1.2&&t>=1.2){
    play('sting',{vol:.65,group:AUD.park});
    player.shakeT=Math.max(player.shakeT,lite?.08:.32);
    showSub(T(lite?'park_turn_l':'park_turn'),3.5,true);
  }
  if(t<PARK_SWAP-1e-8){
    const jerk=Math.sin(t*34)*Math.sin(Math.PI*t/PARK_SWAP);
    if(human.isV2Rig){
      if(human.actions.turn)human.samplePose('turn',t);
      else{
        human.samplePose('wounded_floor',0);
        npc.woundedHead??=human.bones.Head.quaternion.clone();
        human.bones.Head.quaternion.copy(npc.woundedHead);
        human.bones.Head.rotateZ(jerk*.21);
      }
      const k=THREE.MathUtils.smoothstep(t,1.2,PARK_SWAP);
      human.flashMats.forEach((m,i)=>{
        m.color.copy(npc.skin[i]).lerp(lite?parkBlue:parkPallor,k);
        m.emissive.setHex(lite?0x25beff:0x86251c);
        m.emissiveIntensity=.42*Math.max(0,1-Math.abs(t-1.3)*5);
      });
    }else{
      human.head.rotation.y=jerk*.52;
      human.armL.rotation.x=jerk*.45;
      human.armR.rotation.x=-jerk*.45;
      human.g.position.y=npc.baseY+Math.abs(jerk)*.04;
    }
  }else{
    npc.gone=true;
    human.g.visible=npc.label.visible=false;
    body.g.visible=true;
    body.tag.visible=false;
    const k=THREE.MathUtils.smoothstep(t,PARK_SWAP,PARK_END);
    const rise=body.actions?.rise||body.actions?.convulse_rise;
    if(rise){
      body.model.position.z=.85*(1-k);
      body.samplePose(rise.getClip().name,Math.max(0,t-PARK_SWAP)/(PARK_END-PARK_SWAP)*rise.getClip().duration);
    }else{
      body.g.rotation.x=(1-k)*Math.PI/2;
      body.g.position.y=npc.f*CFG.FH+.16*(1-k);
      if(body.isV2Rig)body.mixer.update(dt);
    }
  }
  const age=t-1.2;
  for(const [i,sp] of npc.drops.entries()){
    sp.visible=!turn.quiet&&age>=0&&age<.52;
    if(!sp.visible)continue;
    const p=human.g.position;
    sp.position.set(p.x+1.05+Math.sin(i*4)*age,p.y+.26+(1.3+i*.11)*age-3.8*age*age,
      p.z+Math.cos(i*4)*age*.85);
    sp.material.opacity=1-age/.52;
  }
  if(t>=PARK_END&&!guest)activatePark(npc);
}
const parkPallor=new THREE.Color(0x89998e),parkBlue=new THREE.Color(0x76cdf9);
function hidePark(npc){
  npc.gone=true;npc.turn=null;npc.convulse=false;
  npc.parts.g.visible=npc.label.visible=npc.infected.g.visible=false;
  for(const sp of npc.drops)sp.visible=false;
}
function activatePark(npc,hostId){
  if(world.parkZ)return world.parkZ;
  hidePark(npc);
  const p=npc.parts.g.position,body=npc.infected;
  body.g.visible=body.tag.visible=true;
  body.g.rotation.x=0;
  if(body.isV2Rig){
    body.model.position.z=0;
    body.playClip('idle',0);
    body.mixer.update(0);
  }
  const z=spawnZombie(npc.f,p.x,p.z,'park',{x0:3,x1:15.8,z0:-1.6,z1:1.6,door:null},hostId,body);
  z.yaw=z.g.rotation.y=npc.yaw;
  z.state='chase';
  world.parkZ=z;
  return z;
}
function dealZombieDamage(z,hum){
  // choose damaged human (local player or remotes · host authoritative)
  const dmg=z.cfg.dmg*MD.zDmg*(z.f===CFG.FLOORS&&G.flags.finale?ROOF.DMG:1);
  const zp=z.g.position;
  // nothing bites through a wall or a shut door: the swing only lands on what it can actually reach
  const canReach=(x,zz,f)=>f===z.f&&reachClear(zp.x,zp.z,x,zz,z.f);
  if(!G.mp||G.host){
    const je=companion();
    if(je&&hum&&hum.p==='jieun'){ // it went for Ji-eun
      const q=je.parts.g.position;
      if(je.f===z.f&&q.distanceTo(zp)<1.8*z.cfg.scale&&canReach(q.x,q.z,je.f))je.damage(dmg);
    }else if(hum.p==='local'&&player.pos.distanceTo(zp)<1.8*z.cfg.scale&&!player.dead&&!player.down&&canReach(player.pos.x,player.pos.z,player.floor)){
      damagePlayer(dmg,zp);
    }
    if(G.mp)for(const r of net.remotes.values()){
      if(hum.p!=='r'+r.id||r.down||r.dead||r.spec||(r.f||0)!==z.f)continue;
      if(dist2(r.x,r.z,zp.x,zp.z)<(1.8*z.cfg.scale)**2&&canReach(r.x,r.z,r.f||0)){
        netBroadcast({t:'ev',k:'hit',id:r.id,dmg});
      }
    }
  }
  play('snarl',{actor:z});
}
function damagePlayer(dmg,srcPos){
  if(ferry)return; // Safe opening route.
  if(player.dead||player.down||player.invulnT>0||film?.chapter)return;
  player.hp-=dmg;player.dmgFlash=1;player.shakeT=0.35;
  player.invulnT=0.8;   // brief safety window after every hit
  play('hurt',{vol:1});
  if(srcPos){
    const dx=player.pos.x-srcPos.x,dz=player.pos.z-srcPos.z,dl=Math.hypot(dx,dz)||1;
    const bx=player.pos.x,bz=player.pos.z;
    let nx=bx+dx/dl*0.35,nz=bz+dz/dl*0.35;
    [nx,nz]=collideCircle(nx,nz,player.pos.y,player.floor); // knockback respects walls
    if(Math.hypot(nx-bx,nz-bz)>0.5){nx=bx;nz=bz;} // reject through-wall ejections outright
    if(world.terrain)villagePush(player,player.pos,nx,nz,CFG.R);
    else{player.pos.x=nx;player.pos.z=nz;}
  }
  if(player.hp<=0){
    player.hp=0;
    if(G.mp){onPlayerDown();} // co-op: downed state, friends can revive
    else{(typeof G.lives==='number'&&G.lives>0)?onPlayerDeath():gameOver();} // solo: no crawl wait · straight to respawn / game over
  }
  hudStats();
}

/* ---------- player down / death / respawn ---------- */
const REVIVES_MAX=3;
/* co-op: out of revives (or nobody came) · you turn. Your friends must put you down; you watch through their eyes. */
function playerTurns(){
  hushSpatial();
  if(player.spec)return;
  player.down=false;player.dead=true;player.spec=true;G.turned=true;player.hp=0;
  $('downedOv').style.display='none';$('death').style.display='none';
  play('pscream',{vol:1});if(MD.jumpscares)play('sting',{vol:.7});
  const p=player.pos;
  netTell({t:'ev',k:'turned',id:G.myId,n:G.myName,x:+p.x.toFixed(2),z:+p.z.toFixed(2),f:player.floor});
  if(G.host)spawnTurned(G.myId,G.myName,p.x,p.z,player.floor);
  startSpectate();
  checkWipe();
}
function spawnTurned(id,name,x,z,f){
  const zb=spawnZombie(f,x,z,'turned',{x0:x-6,x1:x+6,z0:z-6,z1:z+6,door:null});
  zb.riseT=zb.riseDur=1.8;zb.g.rotation.x=Math.PI/2;
  tagTurned(zb,name);
  (G.ztags=G.ztags||{})[zb.id]=name;
  if(G.mp)netBroadcast({t:'ev',k:'ztag',id:zb.id,n:name});
}
function tagTurned(z,name){
  if(z.tagged)return;z.tagged=true;
  const tag=z.body.tag=nameSprite(T('turned_tag',{n:name}),'#ff6b6b');tag.position.y=2.2;z.g.add(tag);
}
function checkWipe(){
  if(!G.mp||!G.host)return;
  const alive=(player.spec?0:1)+[...net.remotes.values()].filter(r=>!r.spec).length;
  if(alive===0){netBroadcast({t:'ev',k:'wipe'});squadWiped();}
}
function squadWiped(){
  stopSpectate();
  player.dead=true;
  $('death').style.display='flex';
  $('death').querySelector('h1').textContent=T('wipe_h');
  $('deathTxt').textContent=T('wipe_p');
  $('respawnTxt').textContent='';
  $('btnRespawn').classList.add('hidden');
  $('btnDeathMenu').classList.remove('hidden');
  document.exitPointerLock&&document.exitPointerLock();
}
/* ---- spectator: watch the game through a living friend's eyes ---- */
function specTargets(){return [...net.remotes.values()].filter(r=>!r.spec&&!r.dead);}
function startSpectate(){
  G.specI=0;
  document.exitPointerLock&&document.exitPointerLock();
  if(vm)vm.visible=false;
  try{document.body.classList.add('spec');}catch(_){}
  $('spectate').style.display='flex';
  $('specH').textContent=T('spec_h');
  $('specPrev').textContent=T('spec_prev');$('specNext').textContent=T('spec_next');$('specQuit').textContent=T('spec_quit');
  specLabel();
}
function stopSpectate(){$('spectate').style.display='none';try{document.body.classList.remove('spec');}catch(_){}}
function specCycle(d){const L=specTargets();if(!L.length)return;G.specI=((G.specI||0)+d+L.length)%L.length;specLabel();play('click',{vol:.4});}
function specLabel(){
  const L=specTargets(),r=L.length?L[(G.specI||0)%L.length]:null;
  G.specId=r?r.id:null;
  $('specWho').textContent=r?T('spec_watch',{n:r.name||'?'}):T('spec_none');
}
function updateSpectate(dt){
  const L=specTargets();
  const r=L.length?L[(G.specI||0)%L.length]:null;
  if(!r){if(G.specId!==null)specLabel();return;}
  if(G.specId!==r.id)specLabel();
  const s=remoteAt(r);
  player.pos.set(s.x,s.y,s.z);                      // (drives which floors render, the flashlight, audio)
  const f=clamp(r.f||0,0,CFG.FLOORS);
  if(player.floor!==f){player.floor=f;setFloorVisibility(f);}
  camera.position.set(s.x,s.y+1.62,s.z);
  camera.rotation.set(r.p||0,s.yaw,0,'YXZ');
  if(spot)spot.intensity=(r.fl&1)?60:0;   // their flashlight, as they see it
}
/* ---- give items to a friend next to you: [B] ---- */
function nearFriend(){
  let best=null,bd=3.2;
  for(const r of net.remotes.values()){
    if(r.spec||r.dead||(r.f||0)!==player.floor)continue;
    const d=Math.hypot(r.x-player.pos.x,r.z-player.pos.z);
    if(d<bd&&losClear(player.pos.x,player.pos.z,r.x,r.z,player.floor)){bd=d;best=r;}
  }
  return best;
}
const GIVE_ITEMS=[
  {k:'medkit',ok:()=>INV.medkit>0,take:()=>{INV.medkit--;},lbl:'gv_medkit'},
  {k:'ammo',ok:()=>INV.ammo>0,take:()=>{const n=Math.min(20,INV.ammo);INV.ammo-=n;return n;},lbl:'gv_ammo'},
  {k:'pistol',ok:()=>INV.pistol,take:()=>{INV.pistol=false;if(player.weapon==='pistol')player.weapon='melee';},lbl:'gv_pistol'},
  {k:'battery',ok:()=>player.battery>=30,take:()=>{player.battery-=30;INV.battery=player.battery;},lbl:'gv_battery'},
  {k:'flare',ok:()=>INV.flare>0,take:()=>{INV.flare--;},lbl:'gv_flare'},
];
const mingGifts=GIVE_ITEMS.map((item,i)=>i===2?
  {k:'powder',lbl:'ming_powder',ok:()=>INV.powder>0,take:()=>{const n=Math.min(3,INV.powder);INV.powder-=n;return n;}}:
  {...item,lbl:'ming_'+['salve','bolts','','oil','cracker'][i]});
function openGive(){
  if(!G.mp||player.dead||player.down)return;
  const r=nearFriend();
  if(!r){toast(T('t_give_none'));return;}
  G.giveTo=r.id;G.uiLock='give';
  document.exitPointerLock&&document.exitPointerLock();
  $('giveH').textContent=T('gv_h',{n:r.name||'?'});
  const box=$('giveBtns');box.innerHTML='';
  (ming?mingGifts:GIVE_ITEMS).forEach((it,i)=>{
    const b=document.createElement('button');b.className='gbtn';b.disabled=!it.ok();
    b.innerHTML='<b>['+(i+1)+']</b> '+T(it.lbl);b.onclick=()=>giveItem(i);box.appendChild(b);
  });
  $('giveClose').textContent=T('gv_close');
  $('give').style.display='flex';
}
function closeGive(){$('give').style.display='none';if(G.uiLock==='give'){G.uiLock=null;if(!NOLOCK)lockPointer();}}
function giveItem(i){
  const it=(ming?mingGifts:GIVE_ITEMS)[i],r=net.remotes.get(G.giveTo);
  if(!it||!r||!it.ok())return;
  const amt=it.take()||0;
  netTell({t:'ev',k:'give',to:r.id,item:it.k,amt,n:G.myName});
  toast(T('t_gave',{i:T(it.lbl),n:esc(r.name||'?')}));play('paper',{vol:.7});
  hudInv();hudStats();closeGive();
}
function receiveGift(d){
  if(d.item==='medkit')INV.medkit++;
  else if(d.item==='ammo')INV.ammo+=d.amt||20;
  else if(ming&&d.item==='powder')INV.powder+=d.amt;
  else if(!ming&&d.item==='pistol'){INV.pistol=true;INV.ammo+=4;player.weapon='pistol';}
  else if(d.item==='battery'){player.battery=Math.min(100,player.battery+30);INV.battery=player.battery;INV.flashlight=true;}
  else if(d.item==='flare')INV.flare++;
  toast(T('t_gotgift',{n:esc(d.n||'?'),i:T(ming?mingGifts.find(it=>it.k===d.item)?.lbl:'gv_'+d.item)}));play('pickup',{vol:.9});
  hudInv();hudStats();
}
/* ---- voice chat: mic → 8 kHz µ-law chunks over the same connection (direct OR relay) ---- */
const VOICE={on:false,spk:true,stream:null,src:null,proc:null,pcm:[],frac:0,hang:0,peers:new Map(),talk:0};
function muEnc(x){const B=0x84,C=32635;let s=Math.max(-1,Math.min(1,x))*32767|0;const sign=(s>>8)&0x80;if(sign)s=-s;if(s>C)s=C;s+=B;let e=7;for(let m=0x4000;(s&m)===0&&e>0;e--,m>>=1);const man=(s>>(e+3))&0x0F;return ~(sign|(e<<4)|man)&0xFF;}
function muDec(u){u=~u&0xFF;const sign=u&0x80,e=(u>>4)&7,man=u&0x0F;let s=((man<<3)+0x84)<<e;s-=0x84;return (sign?-s:s)/32768;}
async function micToggle(){
  if(!G.mp)return;
  if(VOICE.on){
    try{VOICE.stream.getTracks().forEach(t=>t.stop());VOICE.src.disconnect();VOICE.proc.disconnect();}catch(_){}
    VOICE.on=false;voiceUI();toast(T('t_mic_off'));return;
  }
  ensureAudio();const ctx=AUD.ctx;
  if(!ctx||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast(T('t_mic_na'));return;}
  try{VOICE.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
  catch(_){toast(T('t_mic_denied'));return;}
  VOICE.src=ctx.createMediaStreamSource(VOICE.stream);
  VOICE.proc=ctx.createScriptProcessor(2048,1,1);
  const ratio=ctx.sampleRate/8000;
  VOICE.proc.onaudioprocess=e=>{
    const inp=e.inputBuffer.getChannelData(0);
    let s=0;for(let i=0;i<inp.length;i+=4)s+=inp[i]*inp[i];
    const rms=Math.sqrt(s/(inp.length/4));
    VOICE.hang=rms>0.012?0.4:VOICE.hang-inp.length/ctx.sampleRate;   // noise gate with a short tail
    let t=VOICE.frac;
    for(;t<inp.length;t+=ratio){let a=0,n=0;const e2=Math.min(inp.length,Math.floor(t+ratio));for(let k=Math.floor(t);k<e2;k++){a+=inp[k];n++;}VOICE.pcm.push(n?a/n:0);}
    VOICE.frac=t-inp.length;
    while(VOICE.pcm.length>=640){const ch=VOICE.pcm.splice(0,640);if(VOICE.hang>0)sendVoice(ch);}
  };
  const mute=ctx.createGain();mute.gain.value=0;
  VOICE.src.connect(VOICE.proc);VOICE.proc.connect(mute);mute.connect(ctx.destination);
  VOICE.on=true;voiceUI();toast(T('t_mic_on'));
}
function sendVoice(f32){
  const u=new Uint8Array(f32.length);for(let i=0;i<f32.length;i++)u[i]=muEnc(f32[i]*1.6);
  let bin='';for(let i=0;i<u.length;i++)bin+=String.fromCharCode(u[i]);
  const m={t:'vo',id:G.myId,d:btoa(bin)};
  if(G.host)netBroadcast(m);else netSend(m);
  VOICE.talk=performance.now();
}
function playVoice(id,b64){
  const st=VOICE.peers.get(id)||{next:0,last:0};VOICE.peers.set(id,st);st.last=performance.now();
  const ctx=AUD.ctx;if(!VOICE.spk||!ctx)return;
  let bin;try{bin=atob(b64);}catch(_){return;}
  const buf=ctx.createBuffer(1,bin.length,8000),ch=buf.getChannelData(0);
  for(let i=0;i<bin.length;i++)ch[i]=muDec(bin.charCodeAt(i));
  const src=ctx.createBufferSource();src.buffer=buf;
  const g=ctx.createGain();g.gain.value=1.3;src.connect(g);g.connect(ctx.destination);
  const now=ctx.currentTime;
  if(st.next<now+0.05||st.next>now+0.6)st.next=now+0.12;   // keep the delay short: drop what's too late
  src.start(st.next);st.next+=buf.duration;
}
function spkToggle(){VOICE.spk=!VOICE.spk;voiceUI();toast(T(VOICE.spk?'t_spk_on':'t_spk_off'));}
function voiceUI(){
  const el=$('voice');if(!el)return;
  el.style.display=G.mp&&G.started?'flex':'none';
  $('vMic').className='vbtn'+(VOICE.on?' on':'');$('vMic').innerHTML=(VOICE.on?'🎤':'🎙️')+' <b>[M]</b> '+T(VOICE.on?'v_mic_on':'v_mic_off');
  $('vSpk').className='vbtn'+(VOICE.spk?' on':'');$('vSpk').innerHTML=(VOICE.spk?'🔊':'🔇')+' <b>[N]</b> '+T(VOICE.spk?'v_spk_on':'v_spk_off');
}
function voiceTick(){
  const el=$('vWho');if(!el||!G.mp)return;
  const now=performance.now(),names=[];
  if(VOICE.on&&now-VOICE.talk<350)names.push(G.myName);
  for(const [id,st] of VOICE.peers){if(now-st.last<400){const r=net.remotes.get(id);names.push(r?r.name:(id==='H'?'Host':id));}}
  const t=names.length?'🗣 '+names.map(esc).join(', '):'';
  if(el._t!==t){el._t=t;el.innerHTML=t;}
  const gh=$('giveHint');
  if(gh){const r=(!player.spec&&!player.down&&!G.uiLock)?nearFriend():null;const s=r?T('gv_hint',{n:esc(r.name||'?')}):'';if(gh._t!==s){gh._t=s;gh.innerHTML=s;gh.style.display=s?'block':'none';}}
}
function downText(){
  if(G.helpMode)return T('down_help')+' ('+Math.ceil(player.bleedT)+'s)';
  const base=MD.id==='lite'?(G.mp?T('down_mp_l'):T('down_sp_l')):(G.mp?T('down_mp'):T('down_sp'));
  return base+' ('+Math.ceil(player.bleedT)+'s)'+(G.mp?' · '+T('down_revleft',{n:REVIVES_MAX-(G.revUsed||0)}):'');
}
function onPlayerDown(){
  if(ferry)return startFerry(G.gameMode);
  hushSpatial();
  if(G.mp&&(G.revUsed||0)>=REVIVES_MAX){playerTurns();return;}   // no one can bring you back a 4th time
  player.down=true;player.bleedT=60;
  G.stats.deaths++;hudStats();
  $('downedOv').style.display='flex';
  $('downedOv').querySelector('h2').textContent=MD.id==='lite'?T('down_hl'):T('down_h');
  $('downedTxt').textContent=downText();
  play('pscream',{vol:1});
  if(G.mp)netSend({t:'ev',k:'down',id:G.myId});
  if(G.host&&G.mp)netBroadcast({t:'ev',k:'down',id:G.myId});
}
function reviveLocal(){
  player.down=false;player.hp=50;player.bleedT=0;G.helpMode=false;   // back at HALF health: find a medkit
  G.revUsed=(G.revUsed||0)+1;
  $('downedOv').style.display='none';
  toast(T('t_up'));
  if(G.mp)setTimeout(()=>toast(T(G.revUsed>=REVIVES_MAX?'t_rev_last':'t_rev_left',{n:REVIVES_MAX-G.revUsed})),900);
  play('pickup',{vol:1});
  if(G.mp)netSend({t:'ev',k:'revive',id:G.myId});
  if(G.host&&G.mp)netBroadcast({t:'ev',k:'revive',id:G.myId});
}
function onPlayerDeath(){
  if(ferry)return startFerry(G.gameMode);
  hushSpatial();
  player.down=false;
  $('downedOv').style.display='none';
  if(typeof G.lives==='number'&&G.lives>0){
    // retries left: the RESPAWN button is live IMMEDIATELY · no waiting
    G.lives--;
    G.respawnPending=true;
    player.dead=true;
    $('death').style.display='flex';
    $('death').querySelector('h1').textContent=MD.id==='lite'?T('death_l'):T('death_h');
    $('deathTxt').textContent=MD.id==='lite'?T('death_pl'):T('death_p');
    $('respawnTxt').textContent=G.lives>0?T('death_left',{n:G.lives}):T('death_last');
    $('btnRespawn').classList.remove('hidden');
    $('btnRespawn').textContent=T('btn_respawn');
    $('btnDeathMenu').classList.add('hidden');
    // pointer stays locked · one click and you're back in the fight
  }else{
    // out of retries: HELP-TO-RESPAWN mode · only a friend can pick you up now
    player.dead=false;player.down=true;player.bleedT=G.mp?45:12;
    G.helpMode=true;
    $('downedOv').style.display='flex';
    $('downedOv').querySelector('h2').textContent=MD.id==='lite'?T('down_hl'):T('down_h');
    $('downedTxt').textContent=downText();
    play('pscream',{vol:1});
  }
  if(player.dead&&!MD.jumpscares)play('stinger',{vol:.9});
  if(G.mp)netSend({t:'ev',k:player.dead?'dead':'down',id:G.myId});
  if(G.host&&G.mp)netBroadcast({t:'ev',k:player.dead?'dead':'down',id:G.myId});
}
function gameOver(){
  hushSpatial();
  stopCues(AUD.park);
  // nobody came to help: the run ends, restart from the very beginning
  player.down=false;player.dead=true;G.helpMode=false;G.respawnPending=false;
  clearSave();
  $('downedOv').style.display='none';
  $('death').style.display='flex';
  $('death').querySelector('h1').textContent=MD.id==='lite'?T('death_l'):T('death_h');
  $('deathTxt').textContent=T('death_out');
  $('respawnTxt').textContent=T('death_restart');
  $('btnRespawn').classList.add('hidden');
  $('btnDeathMenu').classList.remove('hidden');
  document.exitPointerLock&&document.exitPointerLock();
  if(!MD.jumpscares)play('stinger',{vol:1});
}
function respawnPlayer(){
  player.dead=false;player.hp=60;player.battery=Math.max(25,player.battery*0.7);
  player.invulnT=3;G.respawnPending=false;
  const f=CHECK.floor;
  if(world.terrain)villageStart(true);
  else if(!f&&world.stairRun)world.stairRun.restart();
  else player.pos.set(15,f*CFG.FH+0.1,0);
  player.vy=0;
  $('death').style.display='none';
  const fd=$('fade');fd.style.opacity='1';setTimeout(()=>{fd.style.opacity='0';},200);
  toast(T('t_respawn'));
  emitNoise(player.pos.x,player.pos.z,f,14,null);
  lockPointer();
  hudStats();
}

/* ---------- player update ---------- */
const flares=[];
function throwFlare(){
  if(INV.flare<=0){toast(T('t_noflare'));return;}
  INV.flare--;player.throwT=.36;hudInv();
  const dir=new THREE.Vector3();camera.getWorldDirection(dir);
  const g=new THREE.Group();
  const m=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.035,0.24,8),MAT.flare);
  if(ming&&V2.vmGltf.firecracker_ward_fp)g.add(V2.vmGltf.firecracker_ward_fp.scene.clone());
  else g.add(m);
  const li=takeFlareLight(); // pooled: stays in the scene, position follows the flare
  g.position.copy(camera.position).add(dir.clone().multiplyScalar(0.5));
  scene.add(g);
  flares.push({g,li,f:player.floor,vx:dir.x*7.5,vy:dir.y*7.5+2.4,vz:dir.z*7.5,life:16,fizzT:0.4,bounced:false});
  play('click',{vol:.6});
  emitNoise(player.pos.x,player.pos.z,player.floor,4);
  if(G.mp&&!G.host)netSend({t:'ev',k:'flare',x:g.position.x,y:g.position.y,z:g.position.z,f:player.floor,...(ming?{vx:dir.x*7.5,vy:dir.y*7.5+2.4,vz:dir.z*7.5}:{})});
  if(G.host&&G.mp)netBroadcast({t:'ev',k:'flare',x:g.position.x,y:g.position.y,z:g.position.z,f:player.floor,...(ming?{vx:dir.x*7.5,vy:dir.y*7.5+2.4,vz:dir.z*7.5}:{})});
}
/* flare lights come from a fixed pool (see startWorld): adding/removing scene lights mid-run
   changes the renderer's light counts and recompiles every material's shader */
function takeFlareLight(){
  if(!world.flareLights||!world.flareLights.length)return null;
  return world.flareLights[world.flareLightI++%world.flareLights.length];
}
function updateFlares(dt,t){
  for(let i=flares.length-1;i>=0;i--){
    const fl=flares[i];
    fl.life-=dt;
    if(fl.life<=0){if(fl.li)fl.li.intensity=0;scene.remove(fl.g);flares.splice(i,1);continue;}
    if(fl.li){fl.li.position.copy(fl.g.position);
      if(fl.life<3&&Math.floor(fl.life*6)%2===0)fl.li.intensity=6;else fl.li.intensity=22+Math.sin(t*30+fl.g.position.x)*8;}
    if(fl.vy!==0||fl.vx!==0){
      fl.vy+=CFG.GRAV*dt*0.7;
      const nx=fl.g.position.x+fl.vx*dt,ny=fl.g.position.y+fl.vy*dt,nz=fl.g.position.z+fl.vz*dt;
      const g=groundAt(nx,nz,ny+0.5);
      if(ny<=g+0.06){
        fl.g.position.y=g+0.06;
        if(!fl.bounced&&Math.abs(fl.vy)>1){fl.bounced=true;fl.vy*=-0.25;fl.vx*=0.3;fl.vz*=0.3;}
        else{fl.vy=0;fl.vx*=0.85;fl.vz*=0.85;if(Math.abs(fl.vx)<0.05)fl.vx=0;if(Math.abs(fl.vz)<0.05)fl.vz=0;}
      }else fl.g.position.y=ny;
      if(fl.vx!==0||fl.vy!==0){fl.g.position.x=nx;fl.g.position.z=nz;}
    }
    fl.f=Math.round(fl.g.position.y/CFG.FH);
    fl.x=fl.g.position.x;fl.z=fl.g.position.z;
    fl.fizzT-=dt;
    if(ming&&fl.fizzT<=0){
      fl.fizzT=.13;burst(fl.g.position,Math.random()<.5?0xff2200:0xffbb33,6,3,.06);
      if(!fl.crackle||fl.crackle-fl.life>2.2){fl.crackle=fl.life;play('firecracker_burst',{pos:fl.g.position,ref:1});}
    }else if(fl.fizzT<=0){fl.fizzT=rand(0.5,1.1);play('flare',{pos:fl.g.position,vol:.55,ref:12});}
  }
}

let camPitchObj={p:0};

/* ---------- pistol ---------- */
const GUN={RATE:0.11,SPREAD:0.012,RECOIL:0.006,DMG:6,HEAD:10,PICKUP:30,BOX:20};  // SMG, full-auto while LMB is held
/* one swing, crowbar or fist: pick the best target in front, damage it, shove it back */
function signalSwing(){
  playerBody.actionT=.36;
  if(G.mp)netTell({t:'ev',k:'swing',id:G.myId});
}
function meleeSwing(bar){
  signalSwing();
  const dmg=bar?MELEE.CROWBAR:MELEE.FIST,reach=bar?MELEE.R_BAR:MELEE.R_FIST;
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
  let target=null,tScore=-9;
  for(const z of world.zombies){
    if(z.dead||z.f!==player.floor)continue;
    const d2z=dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z);
    if(d2z>reach*reach)continue;
    const dl=Math.sqrt(d2z)||0.01;
    const facing=((z.g.position.x-player.pos.x)*fx+(z.g.position.z-player.pos.z)*fz)/dl;
    if(facing<(dl<1.15?-0.35:0.2))continue;               // up close, a wide swing still connects
    if(!reachClear(player.pos.x,player.pos.z,z.g.position.x,z.g.position.z,player.floor))continue;
    const score=facing-dl*0.25;
    if(score>tScore){tScore=score;target=z;}
  }
  if(!target)return false;
  if(!G.mp||G.host)emitNoise(player.pos.x,player.pos.z,player.floor,9);
  const z=target;
  const back=((-Math.sin(z.yaw))*fx+(-Math.cos(z.yaw))*fz)>0.4;
  const d=back&&!ming?Math.round(dmg*MELEE.BACK):dmg;
  if(G.mp&&!G.host){ // co-op guest: the host owns zombie health
    if(ming)sendPosition();
    netSend({t:'ev',k:'zhit',id:z.id,dmg:d});
    z.hurtT=0.25;play('hitMelee',{pos:z.g.position,vol:bar?.95:.8,ref:16});
    _fxPos.set(z.g.position.x,z.g.position.y+1.25*z.cfg.scale,z.g.position.z);
    burst(_fxPos,z.robot?0xffd23f:0x8a0a0f,bar?8:5,2.2,0.06);
  }else z.hit(d);
  if(IS_BROWSER)G.hitStopT=bar?0.042:0.022; // crisp melee impact hit-stop
  const push=(bar?0.4:0.22)/Math.max(0.6,z.cfg.scale);
  let zx2=z.g.position.x+fx*push,zz2=z.g.position.z+fz*push;
  [zx2,zz2]=collideCircle(zx2,zz2,z.g.position.y,z.f,0.38*z.cfg.scale); // melee knockback respects walls
  if(world.terrain)villagePush(z,z.g.position,zx2,zz2,ZR*z.cfg.scale);
  else{z.g.position.x=zx2;z.g.position.z=zz2;}
  return true;
}
const aimOrigin=new THREE.Vector3(); // Unbobbed eye. Roll leaves the view direction unchanged.
const _fxPos=new THREE.Vector3(),_fireDir=new THREE.Vector3(),_firePos=new THREE.Vector3(),_fireRight=new THREE.Vector3(),_upVec=new THREE.Vector3(0,1,0),_hitPos=new THREE.Vector3();
function mingShot(o,dir,f,cannon,owner,local=false){
  const pos=o.clone().addScaledVector(dir,.84);
  play(cannon?'huochong_blast':'crossbow_shot',local?{}:{pos:o,ref:1});
  if(cannon){
    muzzle.position.copy(pos);muzzle.intensity=54;muzzleT=.105;
    burst(pos,0xffaa21,26,5,.095);
    burst(pos,0xfff5df,12,1.6,.17);
  }
  if(!G.host&&G.mp)return;
  emitNoise(o.x,o.z,f,cannon?24:6,owner);
  const seq=++ming.state.shot;
  ming.state.lastShot={seq,origin:o.toArray(),dir:dir.toArray(),f,cannon,owner};
  if(!cannon){pistolHit(o,dir,f);return;}
  for(let i=0;i<7;i++){
    const spread=dir.clone(),angle=i*Math.PI/3;
    if(i)spread.add(new THREE.Vector3(Math.cos(angle)*dir.z,Math.sin(angle),-Math.cos(angle)*dir.x).multiplyScalar(.057));
    pistolHit(o,spread.normalize(),f,true);
  }
}
function fireMing(){
  const cannon=player.weapon==='huochong';
  const resource=cannon?'powder':'ammo';
  if(!INV[resource]){player.attackT=.42;play('click');return;}
  if(G.mp&&!G.host)sendPosition();
  signalSwing();INV[resource]--;
  player.attackT=cannon?.53:.27;
  if(cannon&&!--INV.barrels){INV.barrels=3;player.attackT=1.95;player.reloadUntil=G.time+1.95;}
  player.shakeT=cannon?.21:.035;player.fireKick=cannon?1:.3;
  const dir=camera.getWorldDirection(new THREE.Vector3());
  mingShot(aimOrigin,dir,player.floor,cannon,'local',true);
  if(G.mp&&!G.host)netSend({t:'ev',k:'shoot',f:player.floor,cannon,
    x:aimOrigin.x,y:aimOrigin.y,z:aimOrigin.z,dx:dir.x,dy:dir.y,dz:dir.z});
  player.pitch=clamp(player.pitch+(cannon?.065:.004),-1.45,1.45);
  hudInv();
}
function firePistol(){
  signalSwing();
  INV.ammo--;player.attackT=GUN.RATE;player.shakeT=Math.max(player.shakeT,0.06);player.fireKick=1;
  player.pitch=clamp(player.pitch+GUN.RECOIL,-1.45,1.45); // recoil climbs while you hold the trigger
  player.yaw+=rand(-0.004,0.004);
  play('shot',{vol:.9,rate:rand(1.05,1.2)});
  emitNoise(player.pos.x,player.pos.z,player.floor,15); // gunshots are LOUD
  camera.getWorldDirection(_fireDir);
  _fireDir.x+=rand(-GUN.SPREAD,GUN.SPREAD);_fireDir.y+=rand(-GUN.SPREAD,GUN.SPREAD)*0.6;_fireDir.z+=rand(-GUN.SPREAD,GUN.SPREAD);_fireDir.normalize();
  muzzle.position.copy(camera.position).addScaledVector(_fireDir,0.7);
  muzzle.intensity=50;muzzleT=0.07;
  // gunshots wake the Watcher if it is lurking nearby
  if(WATCHER.state==='lurk'&&WATCHER.z&&Math.abs(WATCHER.z.f-player.floor)<=1)watcherPursue(14);
  _firePos.copy(camera.position).addScaledVector(_fireDir,0.9);
  burst(_firePos,0xffd27a,6,3,0.05);
  // ejecting brass shell casing spark to the right of the SMG ejection port
  if(IS_BROWSER){
    _fireRight.crossVectors(_fireDir,_upVec).normalize();
    _firePos.copy(camera.position).addScaledVector(_fireDir,0.45).addScaledVector(_fireRight,0.24);
    burst(_firePos,0xd9b355,2,1.8,0.028);
  }
  hudInv();
  if(!G.mp||G.host)pistolHit(aimOrigin,_fireDir,player.floor);
  else netSend({t:'ev',k:'shoot',x:+aimOrigin.x.toFixed(2),y:+aimOrigin.y.toFixed(2),z:+aimOrigin.z.toFixed(2),
    dx:+_fireDir.x.toFixed(3),dy:+_fireDir.y.toFixed(3),dz:+_fireDir.z.toFixed(3),f:player.floor});
}
/* the bullet is a ray tested against each body (legs → head), so point-blank shots land too;
   walls stop it, and a head hit does extra damage */
const BODY_PTS=[[0.35,0.28],[0.75,0.3],[1.15,0.3],[1.5,0.2],[1.7,0.18]];
const CRAWL_PTS=[[0.22,0.26,-0.45],[0.28,0.3,0.05],[0.32,0.28,0.45],[0.36,0.2,0.82]];
function pistolHit(origin,dir,f,cannon=false){
  const fl=f??player.floor;
  let best=null,bt=1e9,head=false;
  for(const z of world.zombies){
    if(z.dead||z.f!==fl||z.riseT>0&&z.g.rotation.x>0.8)continue;
    const s=z.cfg.scale,gp=z.g.position;
    const crawl=z.type==='crawler'&&!z.robot,fx=-Math.sin(z.yaw),fz=-Math.cos(z.yaw);
    for(const [h,r,fo=0] of (crawl?CRAWL_PTS:BODY_PTS)){
      const px=gp.x+fx*fo*s-origin.x,py=gp.y+h*s-origin.y,pz=gp.z+fz*fo*s-origin.z;
      const t=px*dir.x+py*dir.y+pz*dir.z;
      if(t<0||t>24||t>=bt)continue;
      const ex=px-dir.x*t,ey=py-dir.y*t,ez=pz-dir.z*t;
      const rr=r*s+0.05;
      if(ex*ex+ey*ey+ez*ez<rr*rr&&(sightLine(origin,gp,fl))){bt=t;best=z;head=crawl?fo>0.7:h>=1.45;}
    }
  }
  if(best){
    best.hit(cannon?(head?5:3):head?GUN.HEAD:GUN.DMG,false,'bullet');
    if(cannon&&!best.dead){
      const pos=best.g.position;
      best.staggerT=1.2;best.windup=-1;
      if(world.terrain)villagePush(best,pos,pos.x+dir.x*.21,pos.z+dir.z*.21,ZR*best.cfg.scale);
      else [pos.x,pos.z]=collideCircle(pos.x+dir.x*.21,pos.z+dir.z*.21,pos.y,fl,.4*best.cfg.scale);
    }
    _hitPos.copy(origin).addScaledVector(dir,bt);
    burst(_hitPos,MD.blood?0x8a0a0f:0xffd23f,head?16:10,3,0.06);
    return true;
  }
  return false;
}
const _pv=new THREE.Vector3();

const lowMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
function updateTowerGround(startX,startZ,dt){
  // resolve wall penetration even while standing still (a knockback may have pushed us in)
  {
    const rr=collideCircle(player.pos.x,player.pos.z,player.pos.y,player.floor);
    player.pos.x=rr[0];player.pos.z=rr[1];
  }
  // vertical
  player.vy+=CFG.GRAV*dt;
  player.pos.y+=player.vy*dt;
  const g=groundAt(player.pos.x,player.pos.z,player.pos.y+0.4);
  // Stay planted over one or two descending treads, even at 20 fps.
  const stepDown=player.grounded&&inLane(startX,startZ)&&player.pos.y-g<.31;
  if(player.pos.y<=g||stepDown){
    const hardLanding=player.vy<-9;
    player.pos.y=g;player.vy=0;player.grounded=true;
    if(hardLanding){play('pstepRun',{vol:.5,rate:0.85});player.stepAcc=0;}
  }else player.grounded=false;
  if(KEY.Space&&!(ming&&player.canHold)&&player.grounded&&!G.uiLock){player.vy=CFG.JUMP;player.grounded=false;play('pstepWalk',{vol:.4});}
  // floor tracking
  const nf=clamp(Math.round(player.pos.y/CFG.FH),0,CFG.FLOORS);
  if(nf!==player.floor){player.floor=nf;onFloorChange(nf);}
  // safety net: if we ever end up outside the building, snap back to the stairwell
  if(!isFinite(player.pos.x)||!isFinite(player.pos.z)||(ming?player.pos.x< -32||player.pos.x>30||Math.abs(player.pos.z)>16:player.pos.x<-24.4||player.pos.x>24.4||player.pos.z<-10.4||player.pos.z>10.4)){
    player.pos.set(14.5,player.floor*CFG.FH+0.1,0);
    player.vy=0;
  }
}
function updatePlayer(dt,t){
  ming?.beforeMove?.(dt);
  // timers
  player.throwT=Math.max(0,(player.throwT||0)-dt);
  player.attackT=Math.max(0,player.attackT-dt);
  player.swingT=Math.max(0,player.swingT-dt);
  player.shakeT=Math.max(0,player.shakeT-dt);
  player.invulnT=Math.max(0,player.invulnT-dt);
  player.dmgFlash=Math.max(0,player.dmgFlash-dt*1.6);
  const dmgOp=+Math.min(1,player.dmgFlash*0.9+(player.hp<30?0.35+Math.sin(t*6)*0.1:0)).toFixed(3);
  if(player._lastDmgOp!==dmgOp){player._lastDmgOp=dmgOp;$('dmg').style.opacity=dmgOp;}
  if(player.dead||player.down)updatePlayerBody(dt);
  if(player.dead){
    return; // respawn happens only when the player clicks RESPAWN NOW
  }
  if(player.down){
    player.bleedT-=dt;
    $('downedTxt').textContent=downText();
    if(player.bleedT<=0){if(G.mp)playerTurns();else if(G.helpMode)gameOver();else onPlayerDeath();}
    camera.position.set(player.pos.x,player.pos.y+0.45,player.pos.z);
    camera.rotation.set(player.pitch,player.yaw,0.12,'YXZ');
    return;
  }
  // look (frozen while UI is open) · mouse + arrow keys
  if(G.uiLock||G.chatOpen){mouse.dx=mouse.dy=mouse.sx=mouse.sy=0;}
  const sens=SET.sens*0.00162;
  const fraction=1-Math.exp(-dt*65);
  const pendingX=mouse.dx+(mouse.sx||0),pendingY=mouse.dy+(mouse.sy||0);
  mouse.dx=pendingX*fraction;mouse.dy=pendingY*fraction;
  mouse.sx=pendingX-mouse.dx;mouse.sy=pendingY-mouse.dy;
  player.yaw-=mouse.dx*sens;player.pitch-=mouse.dy*sens;
  if(!G.uiLock&&!G.chatOpen&&!ming?.tracing?.()){
    const turn=2.6*dt*SET.sens;
    if(KEY.ArrowLeft)player.yaw+=turn;
    if(KEY.ArrowRight)player.yaw-=turn;
    if(KEY.ArrowUp)player.pitch=clamp(player.pitch+turn*0.7,-1.45,1.45);
    if(KEY.ArrowDown)player.pitch=clamp(player.pitch-turn*0.7,-1.45,1.45);
  }
  player.pitch=clamp(player.pitch,-1.45,1.45);
  mouse.dx=0;mouse.dy=0;
  // move intent (WASD only · arrows look)
  let ix=0,iz=0;
  if(!G.uiLock&&!G.chatOpen){
    if(KEY.KeyW)iz-=1; if(KEY.KeyS)iz+=1;
    if(KEY.KeyA)ix-=1; if(KEY.KeyD)ix+=1;
  }
  const moving=(ix||iz);
  const shift=KEY.ShiftLeft||KEY.ShiftRight;
  if(player.st<=1)player.exhausted=true;
  if(!shift||player.st>=18)player.exhausted=false;
  const sprinting=shift&&moving&&!player.crouch&&!player.exhausted;
  const startX=player.pos.x,startZ=player.pos.z;
  if(sprinting)player.st=Math.max(0,player.st-16*dt);
  else player.st=Math.min(100,player.st+11*dt);
  let spd=player.crouch?CFG.CROUCH:(sprinting?CFG.SPRINT:CFG.WALK);
  if(moving){
    const il=Math.hypot(ix,iz);ix/=il;iz/=il;
    const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
    // W (iz=-1) must move along camera forward (-sin(yaw), -cos(yaw))
    const vx=(ix*c + iz*s)*spd, vz=(iz*c - ix*s)*spd;
    player.speed=Math.hypot(vx,vz);
    let nx=player.pos.x+vx*dt,nz=player.pos.z+vz*dt;
    if(world.terrain)villagePush(player,player.pos,nx,nz,CFG.R);
    else{
      [nx,nz]=collideCircle(nx,nz,player.pos.y,player.floor);
      player.pos.x=nx;player.pos.z=nz;
    }
  }else player.speed=0;
  if(world.terrain){
    if(!moving)villagePush(player,player.pos,player.pos.x,player.pos.z,CFG.R);
    // In the village Space belongs to breath control. The walk root stays on its support.
    player.vy=0;player.grounded=true;player.floor=0;
    updateVillageDistrict();
  }else updateTowerGround(startX,startZ,dt);
  // steps + noise · each footfall is its own sound, weighted by gait, alternating L/R
  const travel=Math.min(player.speed*dt,Math.hypot(player.pos.x-startX,player.pos.z-startZ));
  const walking=player.grounded&&travel>dt*.5;
  player.running=!!(walking&&sprinting);
  const runTarget=player.running&&!lowMotion?.matches?1:0;
  player.stride=lerp(player.stride,runTarget,1-Math.exp(-dt*(runTarget?9:12)));
  if(player.stride<.001||lowMotion?.matches)player.stride=0;
  if(walking){
    const phase=travel/(sprinting?2.3:2);
    player.stepAcc+=phase;
    player.bobT+=phase*Math.PI;
    if(player.stepAcc>=1){
      player.stepAcc-=1;
      player.stepSide=!player.stepSide;
      const stepName=sprinting?'pstepRun':(player.crouch?'pstepSneak':'pstepWalk');
      play(stepName,{vol:sprinting?0.9:(player.crouch?0.13:0.5),pan:player.stepSide?0.22:-0.22});
      emitNoise(player.pos.x,player.pos.z,player.floor,sprinting?13:(player.crouch?2:5));
    }
  }
  // flashlight
  if(player.on){
    player.battery-=CFG.BAT_DRAIN*MD.batDrain*dt;
    if(player.battery<=0){player.battery=0;player.on=false;toast(T('t_torchdead'));play('click',{vol:.5});hudInv();}
    INV.battery=player.battery;
  }
  const dim=player.battery<20?(0.35+0.65*player.battery/20):1;
  const flick=(player.battery<18&&Math.random()<0.08)?rand(0.3,0.8):1;
  spot.intensity=player.on?(ming?37+3*Math.sin(t*22):70)*dim*flick:0;
  const spotOn=player.on&&spot.intensity>0.01;
  if(player._lastSpotOn!==spotOn){player._lastSpotOn=spotOn;_forceShadow=true;}
  camFill.distance=player.on?9.5:3.8;
  camFill.intensity=player.on?(ming?2.5:.58)*dim*flick:0.16;
  if(!world.terrain&&player.floor===CFG.FLOORS)camFill.intensity=Math.max(.52,camFill.intensity);
  muzzleT=Math.max(0,muzzleT-dt);
  if(muzzle)muzzle.intensity=muzzleT>0?(ming?16:50):0;
  // attack: pistol / crowbar / shove
  if(mouse.lmb&&player.attackT<=0&&!G.chatOpen&&!G.uiLock){
    if(ming&&['crossbow','huochong'].includes(player.weapon))fireMing();
    else if(player.weapon==='pistol'&&INV.pistol){
      if(INV.ammo<=0){
        player.attackT=0.5;play('click',{vol:.8});
        toast(T('t_empty'));
      }else firePistol();
    }else if(INV.crowbar&&(!ming||player.weapon==='dao')){
      player.attackT=ming?.36:.5;player.swingT=0.3;player.swingSide=!player.swingSide;
      play(ming?'dao_slash':'swing',{vol:.6});
      emitNoise(player.pos.x,player.pos.z,player.floor,6);
      if(meleeSwing(true)){player.shakeT=0.12;if(ming)play('dao_hit_flesh');}
    }else{
      // BARE FISTS · always available, just slow and weak: about four punches for a shambler
      player.attackT=0.72;player.punchT=0.24;
      player.st=Math.max(0,player.st-7);
      play('swing',{vol:.45});
      emitNoise(player.pos.x,player.pos.z,player.floor,4);
      if(meleeSwing(false))player.shakeT=0.09;
      for(const z of world.zombies){   // the punch shoves whatever else is leaning on you
        if(z.dead||z.f!==player.floor)continue;
        const d2z=dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z);
        if(d2z<1.4*1.4&&reachClear(player.pos.x,player.pos.z,z.g.position.x,z.g.position.z,player.floor)){z.staggerT=0.6;z.windup=-1;z.hear(player.pos.x,player.pos.z);}
      }
    }
  }
  // soft push away from living zombies · and they give way a little, so a body standing in a
  // doorway or on the stairs can be shouldered past instead of sealing the way like a wall
  for(const z of world.zombies){
    if(z.dead||z.f!==player.floor)continue;
    const d2z=dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z);
    const rr=0.62*z.cfg.scale;
    if(d2z<rr*rr&&d2z>1e-6){
      const d=Math.sqrt(d2z);
      const ux=(player.pos.x-z.g.position.x)/d,uz=(player.pos.z-z.g.position.z)/d;
      const over=rr-d;
      const give=z.type==='brute'||z.type==='boss'?0.15:0.45;   // the big ones barely budge
      const bx=player.pos.x,bz=player.pos.z;
      let px2=bx+ux*over*(1-give),pz2=bz+uz*over*(1-give);
      [px2,pz2]=collideCircle(px2,pz2,player.pos.y,player.floor); // push respects walls
      if(Math.hypot(px2-bx,pz2-bz)>0.4){px2=bx;pz2=bz;} // never eject through a wall
      if(world.terrain)villagePush(player,player.pos,px2,pz2,CFG.R);
      else{player.pos.x=px2;player.pos.z=pz2;}
      let zx=z.g.position.x-ux*over*give,zz=z.g.position.z-uz*over*give;
      [zx,zz]=collideCircle(zx,zz,z.g.position.y,z.f,ZR*z.cfg.scale);
      if(world.terrain)villagePush(z,z.g.position,zx,zz,ZR*z.cfg.scale);
      else if(!inSafeRoom(z.f,zx,zz)||inSafeRoom(z.f,z.g.position.x,z.g.position.z)){z.g.position.x=zx;z.g.position.z=zz;}
    }
  }
  // camera
  camKick=Math.max(0,camKick-dt);
  const kickDip=camKick>0?Math.sin(camKick/0.28*Math.PI)*0.1:0;   // the whole body lurches into a kick
  const eyeT=(player.crouch?CFG.EYE_CROUCH:CFG.EYE)-kickDip;
  const stride=player.stride,phase=player.bobT;
  const bobY=lowMotion?.matches?0:Math.sin(phase*2)*((walking?.029:0)+stride*.024);
  const damage=player.shakeT>0&&!lowMotion?.matches;
  const roll=Math.sin(phase)*stride*.011;
  camera.rotation.order='YXZ';
  camera.rotation.y=player.yaw+(damage?rand(-.03,.03):0);
  camera.rotation.x=player.pitch+(damage?rand(-.02,.02):0);
  camera.rotation.z=clamp(roll+(damage?rand(-.01,.01):0),-.016,.016);
  const targetFov=SET.fov+stride*6;
  camera.fov=lerp(camera.fov,targetFov,dt*6);camera.updateProjectionMatrix();
  if(!player.third){
    const sway=Math.sin(phase)*stride*.032;
    camera.position.set(player.pos.x+Math.cos(player.yaw)*sway,player.pos.y+eyeT+bobY,player.pos.z-Math.sin(player.yaw)*sway);
    aimOrigin.set(player.pos.x,player.pos.y+eyeT,player.pos.z);
  }else{
    // Trace the camera boom behind the player, opposite the aim vector.
    const fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
    let back=3.4;
    for(let k=1;k<=8;k++){
      const sx=player.pos.x+fx*0.45*k,sz=player.pos.z+fz*0.45*k;
      if(pointBlocked(sx,player.pos.y+1.4,sz,player.floor)){back=0.45*(k-1);break;}
    }
    let camY=player.pos.y+eyeT+0.9+bobY;
    // keep the 3rd-person camera under the slab above (never inside the "rooftop")
    if(player.floor<CFG.FLOORS&&!inLane(player.pos.x,player.pos.z)){
      const base=Math.round(player.pos.y/CFG.FH)*CFG.FH;
      camY=Math.min(camY,base+CFG.FH-0.28);
    }
    camera.position.set(player.pos.x+fx*back,camY,player.pos.z+fz*back);
    aimOrigin.copy(camera.position);aimOrigin.y-=bobY;
  }
  updatePlayerBody(dt);
  // === TENSION ENGINE ===
  // A single 0..1 threat value drives YOUR body: heartbeat + breathing.
  // Rises fast when danger appears, fades slowly when it passes · like real adrenaline.
  if(MD.jumpscares){
    const vis=nearestVisibleZombieDist();   // you can SEE it
    const threat=nearestThreatDist();       // it is hunting/investigating
    const prox=nearestZombieDist();         // it exists, close by
    let target=0.06;                        // baseline: alive, uneasy
    if(vis>0&&vis<15)target=Math.max(target,0.55+(15-vis)/15*0.35);
    if(threat>=0)target=Math.max(target,threat<6?0.9:0.45+(12-threat)/12*0.4);
    if(prox>0&&prox<5)target=Math.max(target,0.7);
    if(player.hp<40)target=Math.max(target,0.4);
    if(G.dangerFloor===player.floor)target=Math.max(target,0.45);
    if(player.running)target=Math.max(target,0.25);
    if(G.jTension&&!G.flags.jieunTalked){const je=npcByKey('jieun');target=Math.max(target,0.62+0.08*Math.max(0,(je?je.li:0)+1));}   // talking to her: your heart knows
    target=clamp(target,0,1);
    AUD.threat=lerp(AUD.threat,target,dt*(target>AUD.threat?2.4:0.32));
    const th=AUD.threat;
    // your own heartbeat: slow & quiet at rest, hammering in danger
    AUD.heartT-=dt;
    if(AUD.heartT<=0){
      AUD.heartT=lerp(1.1,0.28,Math.pow(th,0.8)); // panic = the tempo races, not just the volume
      play('heart',{vol:(spatial.quiet>2.5?.19:.29)+th*.68,rate:lerp(0.9,1.35,th)});
    }
    // breathing: varies with fear and exertion · never a flat loop
    AUD.breathT-=dt;
    if(!player.holding&&AUD.breathT<=0&&(!AUD.R.breath_sprint_v4||!player.running)&&(!AUD.R.breath_quiet_v4||spatial.quiet<1.5)&&th>.15){
      const f=clamp(th+(player.running?0.3:0)+(player.st<25?0.2:0),0,1);
      AUD.breathT=lerp(1.1,2.9,1-f)*rand(0.85,1.15);
      play('breath',{vol:.08+f*.28,rate:1+.08*f});
    }
  }else{
    const threat=nearestThreatDist();
    if((threat<9&&threat>=0)||player.hp<30){
      AUD.heartT-=dt;
      if(AUD.heartT<=0){AUD.heartT=lerp(0.42,1.1,clamp(threat<0?0:threat/9,0,1));play('heart',{vol:0.5});}
    }
  }
  updateViewModel(dt,t);
}
function nearestThreatDist(){
  let best=-1;
  for(const z of world.zombies){
    if(z.dead||z.f!==player.floor)continue;
    if(z.state!=='chase'&&z.state!=='investigate')continue;
    const d=Math.sqrt(dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z));
    if(best<0||d<best)best=d;
  }
  return best;
}
function nearestZombieDist(){ // any living zombie on this floor, any state
  let best=-1;
  for(const z of world.zombies){
    if(z.dead||z.f!==player.floor)continue;
    const d=Math.sqrt(dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z));
    if(best<0||d<best)best=d;
  }
  return best;
}
function nearestVisibleZombieDist(candidates=world.zombies){ // in your field of view AND unobstructed
  let best=-1;
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
  for(const z of candidates){
    if(z.dead||z.f!==player.floor)continue;
    const dx=z.g.position.x-player.pos.x,dz=z.g.position.z-player.pos.z;
    const d=Math.hypot(dx,dz);
    if(d<0.4||d>16)continue;
    if((fx*dx+fz*dz)/d<0.35)continue;
    if(!losClear(player.pos.x,player.pos.z,z.g.position.x,z.g.position.z,player.floor))continue;
    if(best<0||d<best)best=d;
  }
  return best;
}
function pointBlocked(x,y,z,f){
  for(let ff=Math.max(0,f-1);ff<=Math.min(CFG.FLOORS,f+1);ff++){
    for(const c of world.cols[ff]){
      if(c.off)continue;
      if(x>c.x0-0.2&&x<c.x1+0.2&&z>c.z0-0.2&&z<c.z1+0.2&&y>c.y0&&y<c.y1)return true;
    }
  }
  return false;
}

/* =====================================================================
   SECTION E · INTERACT · CCTV · QUEST · EVENTS · HUD
===================================================================== */
let holdAct=null;      // a HOLD-[Q] job in progress: {kind,label,t,dur,apply,mesh,base,fx}
let extractProg=0;
const pings=[];
let playerMaxFloor=0;
let ePrev=false,enterPrev=false,spacePrev=false;

let warnT=0;
function warnFx(){ // short alert sound for warning signs (throttled)
  const now=performance.now();
  if(now-warnT<900)return;
  warnT=now;play('alert',{vol:.55,force:true});
}
const WARN_RE=/⚠|\bRUN\b|快跑/;
function toast(txt){
  if(WARN_RE.test(txt))warnFx();
  const box=$('toasts');
  for(const c of box.children)if(c.textContent===txt&&!c._fading)return;   // no duplicate spam
  const d=document.createElement('div');d.className='toast';d.textContent=txt;
  box.appendChild(d);
  setTimeout(()=>{d._fading=true;d.style.opacity='0';d.style.transition='opacity .5s';},3200);
  setTimeout(()=>d.remove(),3800);
}
const subQ=[];let subT=0;
/* now=true: a person speaking in front of you · replaces whatever subtitle is up */
function showSub(html,dur=4.5,now=false){
  if(WARN_RE.test(html))warnFx();
  if(now){subQ.length=0;$('subtitle').innerHTML=html;subT=dur;return;}
  subQ.push({html,dur});
}
function updateSub(dt){
  if(subT>0){subT-=dt;if(subT<=0)$('subtitle').innerHTML='';return;}
  const s=subQ.shift();
  if(s){$('subtitle').innerHTML=s.html;subT=s.dur;}
}
function radio(txt){
  if(ending)return;
  // Story messages are subtitle-only, including lines that contain warning words.
  subQ.push({html:'<b>'+T('radio_name')+':</b> '+txt,dur:5.5});
}
let _lastSquadKey='';
function hudSquad(){
  const el2=$('squad');if(!el2)return;
  if(!G.mp){
    if(_lastSquadKey!=='off'){_lastSquadKey='off';el2.style.display='none';}
    return;
  }
  const n=1+net.remotes.size;
  const ping=net.con?(net.con.open?'🟢':'🟠'):(net.ready?'🟢':'🟠');
  const txt=ping+' '+T('lb_squad')+' '+n+'/4';
  if(_lastSquadKey!==txt){
    _lastSquadKey=txt;
    el2.style.cssText='display:block;margin-top:5px;font-size:12px;letter-spacing:2px;color:#8fd0ff;text-shadow:0 1px 3px #000';
    el2.textContent=txt;
  }
}
let _lastHp=-1,_lastSt=-1,_lastBt=-1,_lastBtLow=null,_lastLives='';
function hudStats(){
  const hp=Math.round(clamp(player.hp,0,100)*2);
  const st=Math.round(clamp(player.st,0,100)*2);
  const bt=Math.round(clamp(player.battery,0,100)*2);
  const btLow=player.battery<25;
  if(_lastHp!==hp){_lastHp=hp;$('hpFill').style.transform='scaleX('+(hp/200)+')';}
  if(_lastSt!==st){_lastSt=st;$('stFill').style.transform='scaleX('+(st/200)+')';}
  if(_lastBt!==bt){_lastBt=bt;$('btFill').style.transform='scaleX('+(bt/200)+')';}
  if(_lastBtLow!==btLow){_lastBtLow=btLow;$('btFill').style.background=btLow?'linear-gradient(90deg,#7a1010,#ff5533)':'linear-gradient(90deg,#8d6e00,#ffd54f)';}
  const ll=$('livesLbl');
  if(ll){
    const lStr=G.mode==='playing'?(T('lives_lbl')+'  '+'♥'.repeat(Math.max(0,G.lives||0))):'';
    if(_lastLives!==lStr){_lastLives=lStr;ll.textContent=lStr;}
  }
}
function hudInv(){
  if(ming)return ming.hud?.();
  $('slotCrowbar').classList.toggle('off',false);
  $('slotCrowbar').querySelector('.n').textContent=INV.crowbar?'☰':'✊';
  $('slotCrowbarL').textContent=T(INV.crowbar?'hud_crowbar':'hud_fists');
  $('slotFlare').querySelector('.n').textContent=INV.flare;
  $('slotFlare').classList.toggle('off',INV.flare<=0);
  $('slotMed').querySelector('.n').textContent=INV.medkit;
  $('slotMed').classList.toggle('off',INV.medkit<=0);
  $('ammoN').textContent=INV.ammo;
  $('slotAmmo').classList.toggle('off',!INV.pistol);
  $('slotAmmo').style.borderColor=(INV.pistol&&player.weapon==='pistol')?'#ffd34d':'rgba(255,255,255,.18)';
  $('slotCrowbar').style.borderColor=(player.weapon==='melee')?'#ffd34d':'rgba(255,255,255,.18)';
  const icons=[];
  if(G.cards.red)icons.push('<span class="card" style="background:#e33"></span>');
  if(G.cards.blue)icons.push('<span class="card" style="background:#3a8dff"></span>');
  if(G.cards.green)icons.push('<span class="card" style="background:#3fd47f"></span>');
  if(G.cards.yellow)icons.push('<span class="card" style="background:#ffd23f"></span>');
  $('cardIcons').innerHTML=icons.join('')||' - ';
  $('slotCards').classList.toggle('off',icons.length===0);
}

/* ---------------- quest (the mission chain) ----------------
   A strict chain: a step only completes while it is the CURRENT step, and every interaction
   that belongs to a later step refuses (notYet) · nothing can be skipped. */
const takenAny=p=>{for(const id of G.taken)if(id.startsWith(p))return true;return false;};
const QUEST=[
  {k:'q_torch',   done:()=>INV.flashlight||takenAny('story-flashlight'), at:{item:'story-flashlight',x:-23.17,z:1.15,f:0}},
  {k:'q_crowbar', done:()=>INV.crowbar||takenAny('story-crowbar'),     at:{item:'story-crowbar',x:14.05,z:-8.6,f:0}},
  {k:'q_boards',  done:()=>G.gatesOpen.has(1),     at:{gate:1}},
  {k:'q_sec',     done:()=>G.flags.secFound,       at:{x:-5,z:-3.3,f:2}},
  {k:'q_arch',    done:()=>G.flags.cctvSeen,       at:{x:-5,z:-4.1,f:2}},
  {k:'q_red',     done:()=>G.cards.red,            at:{item:'story-card-red',x:-5,z:-4.581,f:2}},
  {k:'q_power',   done:()=>G.flags.power,          at:{x:0.8,z:-8.25,f:2}},
  {k:'q_gate2',   done:()=>G.gatesOpen.has(2),     at:{gate:2}},
  {k:'q_park',    done:()=>G.flags.parkFound,      at:{npc:'park',x:11.85,z:0.95,f:3}},
  {k:'q_parktalk',done:()=>G.flags.parkTalked,     at:{npc:'park',x:11.85,z:0.95,f:3}},
  {k:'q_blue',    done:()=>G.cards.blue,           at:{item:'story-card-blue',npc:'park',x:11.8,z:.08,f:3}},
  {k:'q_killpark',kl:'q_killpark_l',done:()=>G.flags.parkDead, at:{parkZ:true,npc:'park',x:11.85,z:0.95,f:3}},
  {k:'q_shutter', done:()=>G.flags.shutter,        at:{override:true}},
  {k:'q_gate3',   done:()=>G.flags.reach4,         at:{gate:3}},
  {k:'q_breaker', done:()=>G.flags.power2,         at:{x:9,z:-8.9,f:4}},
  {k:'q_gate4',   done:()=>G.gatesOpen.has(4),     at:{gate:4}},
  {k:'q_jieun',   done:()=>G.flags.jieunFound,     at:{search:5,f:5}},
  {k:'q_jtalk',   done:()=>G.flags.jieunTalked,    at:{npc:'jieun',x:-22.95,z:-8.95,f:5}},
  {k:'q_yellow',  done:()=>G.cards.yellow,         at:{item:'story-card-yellow',npc:'jieun',x:-22.2,z:-8.4,f:5}},
  {k:'q_gate5',   done:()=>G.gatesOpen.has(5),     at:{gate:5}},
  {k:'q_gate6',   done:()=>G.gatesOpen.has(6),     at:{gate:6}},
  {k:'q_roof',    done:()=>G.flags.reachRoof,      at:ROOF.PAD},
  {k:'q_flare',   done:()=>G.flags.flareLit,       at:ROOF.PAD},
  {k:'q_hold',    done:()=>G.flags.victory,        at:ROOF.PAD},
];
const schoolQuests=QUEST.slice();
const QI={};QUEST.forEach((q,i)=>{QI[q.k]=i;});
let qi=0;
function questAt(k){return qi>=(QI[k]??0);}
function questKey(i){const q=QUEST[clamp(i,0,QUEST.length-1)];return (MD.id==='lite'&&q.kl)?q.kl:q.k;}
let notYetT=-9;
function notYet(){
  if(G.time-notYetT<1.2)return;
  notYetT=G.time;
  toast(T('t_notyet',{o:T(questKey(qi))}));
  play('click',{vol:.4});
}
/* where a step lives right now: a live item / survivor / zombie, a stairwell gate, or a search area */
function questPos(q){
  const a=q.at;
  if(a.override)return world.override;
  if(a.gate!==undefined)return {x:17.6,z:1.2,f:a.gate};
  if(a.item){const it=world.items.find(i=>i.id===a.item&&!i.taken);if(it)return {x:it.g.position.x,z:it.g.position.z,f:it.f};}
  if(a.parkZ&&world.parkZ&&!world.parkZ.dead){const z=world.parkZ.g.position;return {x:z.x,z:z.z,f:world.parkZ.f};}
  if(a.npc){const n=npcByKey(a.npc);if(n&&!n.gone){const c=n.center();return {x:c.x,z:c.z,f:n.f};}}
  if(a.search!==undefined)return {search:true,f:a.search};
  return a;
}
/* Returns the marker to steer toward: the object itself, or the stairwell when it is on another floor. */
// Use the same half-metre field as pursuing actors. Point at the last
// reachable bend, then switch back to the interaction itself at close range.
function guide(dest){
  const p=player.pos,f=player.floor;
  if(!G.helpOpen||inLane(p.x,p.z)||Math.hypot(dest.x-p.x,dest.z-p.z)<2.5||
    clearPath(f,p,dest,.32))return dest;
  const fl=navField(f,dest.x,dest.z,.32,true);
  if(!fl)return dest;
  let id=nearbyCell(f,p,.32,navGraph(f,.32,true).m,fl.dist);
  if(id<0)return dest;
  let bend=null;
  for(let n=0;n<18&&fl.dist[id]>0;n++){
    const next=fl.next[id],q=gridPoints[next];
    if(!q||!clearPath(f,p,q,.31))break;
    bend=q;id=next;
  }
  return bend?{...dest,...bend}:dest;
}
function questTarget(){
  if(G.flags.victory)return null;
  if(openVillage()){
    const q=ming?.target?.();
    return q?guide({...q,...q.approach,floor:0}):null;
  }
  if(ming)return ming.target();
  const p=questPos(QUEST[clamp(qi,0,QUEST.length-1)]);
  if(!p||p.f===undefined)return null;
  if(p.f>player.floor)return {x:16.8,z:1.2,up:true,floor:p.f};
  if(p.f<player.floor)return {x:16.8,z:1.2,up:true,down:true,floor:p.f};
  if(p.search)return {search:true,floor:p.f};
  return {x:p.x,z:p.z,up:false,floor:p.f};
}
/* Angle from the player's facing to the current objective (0 = straight ahead, +right). */
function waypointDir(qt=questTarget()){
  if(!qt||qt.search)return null;
  const dx=qt.x-player.pos.x,dz=qt.z-player.pos.z;
  const d=Math.hypot(dx,dz);
  if(d<0.6)return null;
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
  const dot=(fx*dx+fz*dz)/d,cross=fx*dz-fz*dx;
  return {rel:Math.atan2(cross,dot),dist:d,up:!!qt.up,down:!!qt.down,floor:qt.floor};
}
let RESTORING=false; // suppress radio beats while restoring a save / applying a net snapshot
let bannerTO=null;
function questCheck(){
  if(openVillage()){
    ming?.questCheck?.();
    return renderObjective(false);
  }
  let advanced=false;
  while(qi<QUEST.length-1&&QUEST[qi].done()){qi++;advanced=true;}
  if(advanced){
    play('pickup',{vol:.9});
    if(!RESTORING){
      const r='r_'+QUEST[qi].k.slice(2);
      if(world.stairRun&&QUEST[qi].k==='q_boards')world.stairRun.brief();
      else if(I18N.en[r])radio(T(r));   // Ji-woo reacts to every new step
      if(G.mp)netQi();
    }
  }
  renderObjective(advanced&&!RESTORING);
}
let schoolGuide=null;
let missedInteractionAt=-Infinity;
function schoolStep(target) {
  if (!schoolGuide || G.mapId !== 'seowon') return null;
  if (qi===QI.q_sec && world.stairRun) return world.stairRun.signalStep(target);
  if (qi > QI.q_boards) return null;
  const opening=openingStep({quest:questKey(qi), player, world, target, doorPoint, roomAt, T, lite:MD.id==='lite'});
  return world.stairRun?.step(opening)??opening;
}
function refreshSchoolGuide(target, step) {
  schoolGuide.refresh(step, questKey(qi), LANG, G.mp);
  if ($('goals').style.display !== 'grid') return;
  if (G.uiLock || G.chatOpen || player.dead || player.down || player.spec || G.flags.victory) {
    toggleGoals(false);
    return;
  }
  schoolGuide.draw({world, player, target, cfg:CFG, floor:floorName(player.floor),
    objective:T(questKey(qi)), how:$('mwTxt').textContent});
}
function renderObjective(banner){
  if(openVillage())return ming?.renderObjective?.(banner);
  const cur=clamp(qi,0,QUEST.length-1);
  if(ming){
    const objective=T(questKey(cur));
    $('obj').textContent=objective;
    $('mwTag').textContent=ming.text('zone'+QUEST[cur].at.f);
    $('mwTxt').textContent=(QUEST[cur].at.f!==player.floor?ming.text('stairs')+' · ':'')+
      (QUEST[cur].at.dur?'[Q] ':G.flags.flareLit?'':'[E] ')+objective;
    showHelp(!!G.helpOpen);
    return;
  }
  const tag=T('objective_n',{n:cur+1,t:QUEST.length});
  if (IS_BROWSER && G.mapId==='seowon' && G.mode==='playing' && world.built) {
    schoolGuide ??= mountSchoolGuide(T, esc);
  }
  const target = questTarget();
  const step = schoolStep(target);
  $('obj').textContent=tag+' · '+(step?.title || T(questKey(cur)));
  $('mwTag').textContent=step ? schoolGuide.planTitle : T('mw_how');
  $('mwTxt').textContent=step?.story || T('qh_'+QUEST[cur].k.slice(2));
  if (schoolGuide && G.mapId==='seowon') refreshSchoolGuide(target, step);
  if(banner)G.helpOpen=false;   // a new step starts collapsed again
  showHelp(!!G.helpOpen);
  if(banner&&G.mode==='playing')objectiveBanner();
}
function showHelp(on){
  G.helpOpen=on;
  const mw=$('missionWindow');if(mw)mw.style.display=on?'block':'none';
  const b=$('helpBtn');
  if (b) b.innerHTML = schoolGuide && G.mapId==='seowon'
    ? schoolGuide.helpLabel(on) : T(on?'help_hide':'help_show');
}
function objectiveBanner(){
  $('objBannerH').textContent=T('obj_upd');
  $('objBannerTxt').textContent=schoolStep(questTarget())?.title || T(questKey(qi));
  $('objBanner').style.opacity='1';
  clearTimeout(bannerTO);
  bannerTO=setTimeout(()=>{$('objBanner').style.opacity='0';},3800);
}
/* co-op: progress is shared · whoever advances tells everyone */
function netTell(m){if(!G.mp)return;if(G.host)netBroadcast(m);else netSend(m);}
function netQi(){netTell({t:'ev',k:'qi',v:qi});}
function netFlag(n){netTell({t:'ev',k:'flag',n});}
function applyFlag(n){
  if(n==='parkTalked')spawnParkItems();
  else if(n==='parkTurned')beginParkTurn(0,false);
  else if(n==='parkDead'&&!world.parkZ){const p=npcByKey('park');if(p)hidePark(p);}
  else if(n==='jieunTalked')spawnJieunCard();
  else if(n==='jieunDead'){G.flags.jieunDead=false;jieunDies(false,true);}
  else if(n==='flareLit')lightRoofFlare(true);
}
/* rebuild the visible story state from flags (continue / language switch / late join) */
function restoreStory(parkTime,j){
  const park=npcByKey('park'),je=npcByKey('jieun');
  if(G.flags.parkTalked){spawnParkItems();if(park)park.li=park.lines.length-1;}
  if(G.flags.parkTurned&&park&&!world.parkZ){
    if(G.flags.parkDead)hidePark(park);
    else if(Number.isFinite(parkTime))beginParkTurn(clamp(parkTime,0,PARK_END),true);
    else if(!G.mp||G.host)activatePark(park);
    else hidePark(park);
  }
  if(G.flags.jieunTalked){
    spawnJieunCard();jieunResolved=true;
    if(je){
      je.li=je.lines.length-1;
      if(j)je.decision=j.decision;
      if(je.cache)je.cache.visible=false;
      if(G.flags.jieunKilled)killJieun(true);
      else if(G.flags.jieunDead){
        if(j?.fall)syncJieunFall(je,j.fall);
        else if(j?.rise&&!G.mp&&!world.zombies.some(z=>z.type==='jieun')){
          const [age,f,x,z,yaw]=j.rise;
          je.setFloor(f);je.parts.g.position.set(x,f*CFG.FH,z);je.yaw=yaw;
          swapJieun(je,undefined,age,true);
        }else hideJieun(je);
      }
      else{
        je.startFollow();
        if(j){
          if(j.pos){
            const [f,x,y,z,yaw]=j.pos;
            je.setFloor(f);je.parts.g.position.set(x,y,z);je.yaw=je.parts.g.rotation.y=yaw;
          }
          je.hp=j.hp;je.drawBar();
          je.ammo=j.ammo;je.reloadT=j.reloadT;je.shotSeq=j.shotSeq;
        }
      }
    }
  }
  if(G.flags.flareLit)lightRoofFlare(true);
  for(const g of world.gates)g.refreshLamp();
}
/* discovery checks: seeing Park, finding Ji-eun, walking into the security room */
function storyProximity(){
  if(player.dead||player.down)return;
  const pf=player.floor,px=player.pos.x,pz=player.pos.z;
  if(pf===3&&!G.flags.parkFound&&questAt('q_park')){
    const n=npcByKey('park');
    if(n&&!n.gone){const c=n.center();
      if(Math.hypot(px-c.x,pz-c.z)<6.5&&losClear(px,pz,c.x,c.z,3)){G.flags.parkFound=true;netFlag('parkFound');questCheck();}}
  }
  if(pf===5&&!G.flags.jieunFound&&questAt('q_jieun')){
    const n=npcByKey('jieun');
    if(n){const c=n.center();
      if(Math.hypot(px-c.x,pz-c.z)<3.6&&losClear(px,pz,c.x,c.z,5)){
        G.flags.jieunFound=true;netFlag('jieunFound');showSub(T('jieun_found'),5,true);suspectShow();questCheck();}}
  }
  if(pf===2&&!G.flags.secFound&&questAt('q_sec')&&px>-10&&px<2&&pz<-1.8){
    G.flags.secFound=true;netFlag('secFound');questCheck();
  }
}
/* the director marks a floor as "hot": the tension engine raises your heartbeat there */
let dangerTO=null;
function markDanger(f,sec){
  G.dangerFloor=f;
  clearTimeout(dangerTO);
  dangerTO=setTimeout(()=>{G.dangerFloor=-1;},sec*1000);
}

/* ---------------- floors / story ---------------- */
function storyLine(f){
  if(MD.id==='lite'&&hasT('sl'+f))return T('sl'+f);
  if(hasT('s'+f))return T('s'+f);
  return null;
}
function updateVillageDistrict(){
  const p=player.pos;
  const id=ming?.districtAt?.(p)??world.terrain.districts.find(d=>
    Math.abs(p.x-d.x)<=d.width/2&&Math.abs(p.z-d.z)<=d.depth/2)?.id??'village';
  if(id!==world.district){
    world.district=id;
    ming?.onDistrictChange?.(id);
  }
}
function setFloorVisibility(f){
  if(openVillage()){for(const level of world.levels)level.visible=true;return;}
  world.levels.forEach((level,i)=>level.visible=Math.abs(i-f)<=2);
  if(world.roofGroup)world.roofGroup.visible=f>=CFG.FLOORS-1;
}
function onFloorChange(f){
  if(world.terrain)return updateVillageDistrict();
  if(spot){spot.shadow.camera.far=f>=CFG.FLOORS?34:22;spot.shadow.camera.updateProjectionMatrix();_forceShadow=true;}
  if(IS_BROWSER&&!ming&&f>0)V2.unlockSchool?.();
  if(IS_BROWSER&&!ming&&f>=3){
    const portrait=$('choicePortrait');
    if(portrait&&!portrait.getAttribute('src'))portrait.src=portrait.dataset.src;
  }
  playerMaxFloor=Math.max(playerMaxFloor,f);
  if(ming){CHECK.floor=Math.max(CHECK.floor,f);return ming.floor(f);}
  // "get there" steps only count while they are the current step
  if(f>=4&&qi===QI.q_gate3)G.flags.reach4=true;
  if(f>=CFG.FLOORS&&qi===QI.q_roof)G.flags.reachRoof=true;
  CHECK.floor=Math.max(CHECK.floor,Math.min(f,Math.max(0,CFG.FLOORS-1)));
  setFloorVisibility(f);
  $('floorLbl').textContent=f>=CFG.FLOORS?T('roof'):(f===0?T('floor0'):T('floor',{n:f}));
  if(!G.floorsSeen.has(f)){
    G.floorsSeen.add(f);
    if(storyLine(f)&&!(world.stairRun&&f===1&&qi===QI.q_boards))radio(storyLine(f));
    if(f>=1&&!G.stairTip){G.stairTip=true;setTimeout(()=>{if(!G.flags.victory)showSub(T('hint_stairtop'),5.5);},600);}
    if(f===0&&!G.wayTip){G.wayTip=true;setTimeout(()=>{if(!world.stairRun||qi<QI.q_boards)radio(T('radio_stairs'));},3500);}
    directorBeat(f);
  }else if(MD.jumpscares&&f>0&&f<playerMaxFloor&&f<CFG.FLOORS&&Math.random()<0.35&&!G.flags.victory&&G.started){
    // backtracking is never safe: something new is drifting near the stairwell
    const ff=f;
    setTimeout(()=>{
      if(!G.started||G.mode!=='playing'||player.floor!==ff||G.flags.victory)return;
      const z=spawnZombie(ff,15.6+rand(0,2),rand(-1.2,1.2),Math.random()<0.5?'runner':'shambler',{x0:13,x1:15.8,z0:-1.6,z1:1.8,door:null});
      z.state='investigate';z.invest={x:z.g.position.x,z:0};z.investT=25;
      play('clang',{pos:new THREE.Vector3(16,ff*CFG.FH,0),vol:.55,ref:16});
      showSub(T('sub_notbefore'),2.6);
    },3500+rand(0,5000));
  }
  // higher = darker: the fog thickens as you climb
  scene.fog.density=f>=CFG.FLOORS?(MD.id==='lite'?0.012:0.018):MD.fogD*(1+f*0.05);
  if(G.host&&G.mp)netBroadcast({t:'ev',k:'floor',f});
  questCheck();
}

/* ---------------- interact ---------------- */
function doorPoint(d){
  const g=d.g.position;
  return d.axis==='x'?{x:g.x+d.len/2,z:g.z}:{x:g.x,z:g.z+d.len/2};
}
/* ---------------- interaction: three keys, three kinds of action ----------------
   [E]           tap  · take, open/close, read, use a terminal, swipe a card
   [Q]           tap  · kick boards in (one kick per tap)
   [HOLD Q]      hold · physical work: pry boards, pull a breaker, light the flare, revive
   [E]           also talks to a survivor (again for the next line); the target you look at wins
   Items and survivors must be in plain sight: nothing is usable through a wall. */
const ITEM_LABEL={battery:'l_batt',flare:'l_flare',medkit:'l_medkit',crowbar:'l_crowbar',flashlight:'l_torch',note:'l_note',pistol:'l_pistol',ammo:'l_ammo'};
function itemQuest(it){ // story items belong to one mission step
  if(it.id.startsWith('story-crowbar'))return 'q_crowbar';
  if(it.id.startsWith('story-card-'))return 'q_'+it.id.slice(11);
  return null;
}
function takeItem(it,granted=false){
  if(it.taken)return;
  if(G.mp&&!G.host&&traySupply(it)&&!granted){
    netSend({t:'ev',k:'claim',id:it.id});
    return;
  }
  const q=itemQuest(it);
  if(q&&!questAt(q)){notYet();return;}
  it.take();
  if(it.type==='battery'){INV.battery=Math.min(100,player.battery+40);player.battery=INV.battery;toast(T('t_batt'));}
  else if(it.type==='flare'){INV.flare++;toast(T('t_flare'));}
  else if(it.type==='medkit'){INV.medkit++;toast(T('t_medkit'));}
  else if(it.type==='crowbar'){INV.crowbar=true;player.weapon='melee';toast(T('t_crowbar'));}
  else if(it.type==='pistol'){INV.pistol=true;INV.ammo+=GUN.PICKUP;player.weapon='pistol';toast(T('t_pistol'));}
  else if(it.type==='ammo'){INV.ammo+=GUN.BOX;toast(T('t_ammo'));}
  else if(it.type==='flashlight'){INV.flashlight=true;player.on=true;toast(T('t_torch'));}
  else if(it.type.startsWith('card')){
    const c=it.type.split('-')[1];G.cards[c]=true;toast(T('g_got',{c:colName(c)}));
    netTell({t:'ev',k:'card',c,n:G.myName});
    if(c==='blue')parkTurn();else directorChase();
  }
  else if(it.type==='note'){const n=notesList().find(n=>n.id===it.id);if(n)openNote(n);}
  hudInv();hudStats();questCheck();
}
function flipBreaker(isMain){
  if(isMain){G.flags.power=true;toast(T('t_power'));}
  else{G.flags.power2=true;toast(T('t_power2'));for(const g of world.gates)g.refreshLamp();}
  play('clunk',{vol:1});play('rumble',{vol:.8});
  const bk=isMain?world.breakers.main:world.breakers.sub;
  if(bk)setSwitch(bk,true);
  netTell({t:'ev',k:'power',sub:!isMain});
  questCheck();
}
function interactTargets(){
  if(ming){const o=ming.nearest?.();return o?.dur?{hold:o}:{use:o};}
  const out={e:null,hold:null,enter:null,info:null};
  if(G.uiLock||player.dead||player.down||G.paused||!world.built)return out;
  const R2=2.3*2.3;
  const best={e:2*R2,hold:2*R2,enter:3*R2,info:2*R2};
  const px=player.pos.x,pz=player.pos.z,pf=player.floor;
  const lx=-Math.sin(player.yaw),lz=-Math.cos(player.yaw);
  const add=(slot,x,z,f,o,los,prio=1)=>{
    if(f!==pf)return;
    const d=dist2(px,pz,x,z);
    if(d>=R2*(slot==='enter'?1.5:1))return;
    // prefer what you are LOOKING at: something behind you counts as twice as far
    const dl=Math.sqrt(d);
    const facing=dl<0.3?1:clamp((lx*(x-px)+lz*(z-pz))/dl,0,1);
    const score=d*(2-facing)*prio;
    if(score>=best[slot])return;
    if(los&&!losClear(px,pz,x,z,pf))return;
    best[slot]=score;out[slot]={x,z,score:slot==='enter'?score/1.5:score,...o};
  };
  for(const it of world.items){
    if(it.taken||it.f!==pf)continue;
    const p=it.g.position;
    const label=it.type.startsWith('card')?T('l_card',{c:colName(it.type.split('-')[1])}):T(ITEM_LABEL[it.type]||'l_batt');
    if(sealedRoom(it.f,p.x,p.z))continue;
    const q=itemQuest(it);
    // Favor the current card and aim across the tray before returning to CCTV.
    let priority=q&&qi===QI[q]?0.35:1;
    // At reception the optional note is closer than the item in the opening mission.
    // Keep the same distance and visibility tests, then let E read the note once equipped.
    if (qi===QI.q_torch && it.id.startsWith('story-flashlight')) priority=.025;
    if(it.onTray){
      const dx=p.x-px,dz=p.z-pz;
      const aim=(lx*dx+lz*dz)/(Math.hypot(dx,dz)||1);
      priority=q&&qi===QI[q] ? .025 : (it.type==='note'?1:.24)*(1+4*(1-aim));
    }
    add('e',p.x,p.z,it.f,{label,fn:()=>takeItem(it)},true,priority);
  }
  for(const d of world.doors){
    if(d.f!==pf||d.broken)continue;
    const p=doorPoint(d);
    if(d.padlocked){
      if(!d.inReach(player.pos,pf))continue;
      if(!INV.crowbar)add('info',p.x,p.z,pf,{label:T('l_lock')});
      else add('hold',p.x,p.z,pf,{label:T('l_unlock'),dur:2,kind:'pry',id:d.id,lock:true,mesh:d.lockMesh,
        valid:()=>INV.crowbar&&d.inReach(player.pos,player.floor),
        apply:()=>G.mp&&!G.host?netSend({t:'ev',k:'unlock',id:d.id}):d.releaseLock()});
    }else if(d.boarded){
      if(INV.crowbar)add('hold',p.x,p.z,d.f,{label:T('l_pry'),dur:2.2,kind:'pry',id:d.id,mesh:d.boardMesh,apply:()=>d.breakBoards()});
      else if(d.kick)add('hold',p.x,p.z,d.f,{label:T('l_kick'),kind:'kick',kicks:3,id:d.id,mesh:d.boardMesh,apply:()=>d.breakBoards()});
      else add('info',p.x,p.z,d.f,{label:T('l_boarded')});
    }else{
      // A supply can spawn underfoot at the library. Only prioritize the
      // required door while facing it up close. The supply stays available.
      const dx=p.x-px,dz=p.z-pz;
      const entering=qi===QI.q_crowbar && pf===0 && !d.open &&
        dx*dx+dz*dz<1.3*1.3 && lx*dx+lz*dz>.85*Math.hypot(dx,dz) &&
        (d.id==='jan-door' || world.layout[0]?.rooms.find(r=>r.key==='S3')?.doors.includes(d));
      add('e',p.x,p.z,d.f,{label:d.open?T('l_close'):T('l_open'),fn:()=>d.use()},false,entering?0:1);
    }
  }
  world.stairRun?.offer(add);
  for(const gt of world.gates){
    if(gt.open||gt.f!==pf)continue;
    const p=gt.g.position,gx=p.x-0.45;
    if(gt.type==='board'){
      if(INV.crowbar)add('hold',gx,p.z,gt.f,{label:T('l_gpry'),dur:2.6,kind:'pry',id:'gate'+gt.f,mesh:gt.mesh,quest:'q_boards',apply:()=>gt.breakBoards()});
      else add('info',gx,p.z,gt.f,{label:T('l_gboarded')});
      continue;
    }
    let label;
    if(gt.type.startsWith('card')){const c=gt.type.split('-')[1];label=T(G.cards[c]?'l_gswipe':'l_glock',{c:colName(c)});}
    else if(gt.type==='shutter')label=T('l_shutter');
    else label=T(G.flags.power2?'l_gate':'l_maglock');
    add('e',gx,p.z,gt.f,{label,fn:()=>gt.tryOpen()});
  }
  for(const npc of world.npcs){
    if(npc.gone||npc.corpse||npc.f!==pf)continue;
    const c=npc.center();
    if(npc.follow){ // walking with you: the only thing to do is patch her up
      if(npc.hp<npc.hpMax-10&&INV.medkit>0)add('e',c.x,c.z,npc.f,{label:T('l_givemed'),fn:giveJieunMedkit},true,0.5);
      continue;
    }
    const tq={park:['q_park','q_parktalk'],jieun:['q_jieun','q_jtalk']}[npc.key]||[];
    const objective=tq.some(k=>qi===QI[k]);
    add('enter',c.x,c.z,npc.f,{objective,label:T('l_talk',{n:npc.name}),fn:()=>npc.talk()},true,objective?0.15:1);   // talking is the objective: it beats a battery at your feet
  }
  if(world.terminal&&pf===world.terminal.f){
    add('e',world.terminal.x,world.terminal.z,pf,{label:T(G.flags.power?'l_cctv':'l_cctv_bak'),fn:()=>{
      if(!G.flags.cctvSeen&&!questAt('q_arch')){notYet();return;}
      openCCTV();   // the archive runs on backup power · the story is always available
    }},true,qi===QI.q_arch ? 0.035:2.5);
  }
  const panel=world.override;
  if(atOverride(player.pos,pf,player.yaw)){
    // Do not offer a nearby door or desk action when aimed directly at the switch.
    const dx=panel.x-px,dz=panel.z-pz;
    if(qi>=QI.q_shutter&&lx*dx+lz*dz>.94*Math.hypot(dx,dz))out.e=null;
    if(!G.flags.shutter)add('hold',panel.x,panel.z,pf,{label:T(G.flags.power?'l_override':'t_override_off'),disabled:!G.flags.power,
      dur:OVERRIDE_SECONDS,kind:'lever',mesh:panel.mesh,quest:'q_shutter',
      valid:localOverrideReady,apply:finishOverride});
  }
  // the elevator: a dead end with a story
  if(px>16.2&&Math.abs(px-ELEV.x)<1.5&&pz<-0.9&&pz>CFG.TOWER.z0){
    add('e',ELEV.x,CFG.TOWER.z0+0.3,pf,{label:T('l_elev'),fn:()=>{toast(T(pf<4?'elev_dead':'elev_jam'));play('clunk',{vol:.5});}});
  }
  for(const bk of Object.values(world.breakers)){
    const isMain=bk===world.breakers.main;
    if(isMain?G.flags.power:G.flags.power2)continue;
    add('hold',bk.x,bk.z,bk.f,{label:T(isMain?'l_br1':'l_br2'),dur:2.0,kind:'lever',id:isMain?'bk-main':'bk-sub',mesh:bk.mesh,quest:isMain?'q_power':'q_breaker',apply:()=>flipBreaker(isMain)});
  }
  // the roof: light the signal flare in the landing circle
  if(G.flags.finale&&!G.flags.flareLit&&pf===CFG.FLOORS&&world.extract){
    add('hold',world.extract.x,world.extract.z,pf,{label:T('l_flarelight'),dur:1.8,kind:'flare',id:'flare',quest:'q_flare',apply:()=>lightRoofFlare(false)});
  }
  if(G.mp)for(const r of net.remotes.values()){
    if(!r.down||r.dead||r.spec)continue;
    add('hold',r.x,r.z,r.f||0,{label:T('l_revive',{n:r.name||'friend'}),dur:3.0,kind:'revive',id:'rev'+r.id,apply:()=>{
      netTell({t:'ev',k:'revived',id:r.id});r.down=false;
      toast(T('t_revived',{n:r.name||'friend'}));
    }});
  }
  return out;
}
function updateInteract(dt){
  if(ming){
    const reachable=r=>r.down&&!r.dead&&!r.spec&&r.f===player.floor&&
      dist2(player.pos.x,player.pos.z,r.x,r.z)<2.3**2&&sightLine(player.pos,r,r.f);
    const friend=G.mp&&!player.down&&!player.dead&&!G.uiLock&&[...net.remotes.values()].find(reachable);
    if(holdAct&&(!friend||holdAct.id!=='rev'+friend.id||!KEY.KeyQ))cancelHold();
    if(!friend)return ming.interact?.(dt);
    const label=T('l_revive',{n:friend.name||'friend'});
    if(KEY.KeyQ&&!holdAct)startHold({kind:'revive',id:'rev'+friend.id,dur:3,x:friend.x,z:friend.z});
    showPrompt([{key:'hold',label}]);
    setBar(holdAct?holdAct.t/holdAct.dur:-1);
    if(holdAct&&(holdAct.t+=dt)>=holdAct.dur){
      endHold();
      netTell({t:'ev',k:'revived',id:friend.id});
      friend.down=false;
      toast(T('t_revived',{n:friend.name||'friend'}));
    }
    return;
  }
  updateAmbientLights();
  const tg=interactTargets();
  G.holdNear=!!tg.hold||!!holdAct;
  const eDown=!!KEY.KeyE&&!ePrev;ePrev=!!KEY.KeyE;          // edge-triggered: holding E never spam-toggles
  const spDown=!!KEY.KeyQ&&!spacePrev;spacePrev=!!KEY.KeyQ;   // [Q] = physical work
  const rows=[];
  let bar=-1;
  const ex=updateExtraction(dt);
  if(ex){rows.push(ex.row);bar=ex.p;}
  if(holdAct){
    if(!KEY.KeyQ||player.dead||player.down||G.uiLock||G.paused||(holdAct.valid&&!holdAct.valid()))cancelHold();
    else{
      holdAct.t+=dt;animateHold(dt);
      const a=holdAct;
      showPrompt([{key:'hold',label:a.label}]);setBar(a.t/a.dur);
      if(a.t>=a.dur){endHold();a.apply();}
      return;
    }
  }
  kickCd=Math.max(0,kickCd-dt);
  if(tg.hold){
    const h=tg.hold;
    if(h.kind==='kick'){
      rows.push({key:'space',label:h.label+' ('+(workProg[h.id]||0)+'/'+h.kicks+')'});
      if(spDown)doKick(h);
    }else{
      rows.push({key:h.disabled?null:'hold',label:h.label});
      if(spDown)startHold(h);
      else if(workProg[h.id])bar=workProg[h.id]/h.dur;   // a job you walked away from
    }
  }
  // [E] does both "use" and "talk": the target you look at (or the one the objective needs) wins
  const eT=(tg.e&&tg.enter)?(tg.enter.objective||tg.enter.score<=tg.e.score?tg.enter:tg.e):(tg.e||tg.enter);
  if(eT){rows.push({key:'e',label:eT.label});if(eDown)eT.fn();}
  if(!rows.length&&tg.info){rows.push({key:null,label:tg.info.label});if(eDown||spDown)toast(T('t_need_crowbar2'));}
  if (eDown && !rows.length && schoolGuide && G.mapId==='seowon' && qi<=QI.q_boards &&
      !G.uiLock && !player.dead && !player.down && G.time-missedInteractionAt>2.5) {
    missedInteractionAt=G.time;
    toast(schoolGuide.closerHint);
  }
  showPrompt(rows);setBar(bar);
}
const workProg={};   // jobs you let go of keep their progress (id -> seconds held)
let kickCd=0,camKick=0;
/* one kick per [Q] tap: you can stop between kicks to fight */
function doKick(h){
  if(kickCd>0)return;
  if(h.quest&&!questAt(h.quest)){notYet();return;}
  kickCd=0.45;camKick=0.28;
  const n=(workProg[h.id]||0)+1;workProg[h.id]=n;
  const fx=h.mesh?h.mesh.getWorldPosition(new THREE.Vector3()):new THREE.Vector3(h.x,player.floor*CFG.FH+1,h.z);
  play('clunk',{pos:fx,vol:1.1,ref:12,rate:rand(0.75,0.95)});
  play('creak',{pos:fx,vol:.45,ref:10,rate:2.3});
  player.shakeT=Math.max(player.shakeT,0.32);
  burst(fx,0x8a6a3a,7,2.4,0.05);
  emitNoise(player.pos.x,player.pos.z,player.floor,9);
  if(G.mp&&!G.host)netSend({t:'ev',k:'kickNoise',id:h.id});
  if(h.mesh)h.mesh.rotation.z+=rand(-0.07,0.07);
  if(n>=h.kicks){delete workProg[h.id];h.apply();}
}
function startHold(h){
  if(h.valid&&!h.valid()){
    if(!G.flags.power)toast(T('t_override_off'));else notYet();
    return;
  }
  if(h.quest==='q_shutter'&&G.mp&&!G.host)sendPosition('start');
  if(h.quest&&!questAt(h.quest)){notYet();return;}
  const m=h.mesh||null;
  holdAct={...h,t:Math.min(workProg[h.id]||0,h.dur*0.95),snd:0.05,
    base:m?{p:m.position.clone(),r:m.rotation.clone()}:null,
    fx:m?m.getWorldPosition(new THREE.Vector3()):new THREE.Vector3(h.x,player.floor*CFG.FH+0.35,h.z)};
  if(h.lock&&G.mp&&!G.host)sendPosition();
}
function restoreHoldMesh(){const a=holdAct;if(a&&a.mesh&&a.base){a.mesh.position.copy(a.base.p);a.mesh.rotation.copy(a.base.r);}}
function cancelHold(){
  if(holdAct.quest==='q_shutter'&&G.mp&&!G.host)sendPosition('cancel');
  if(holdAct.lock){
    delete workProg[holdAct.id];
    if(G.mp&&!G.host)sendPosition('cancel');
  }
  else if(holdAct.id)workProg[holdAct.id]=holdAct.t;
  restoreHoldMesh();holdAct=null;
}
function endHold(){if(holdAct.id)delete workProg[holdAct.id];restoreHoldMesh();holdAct=null;}
/* the work is visible and audible: planks shudder and creak, kicks thud, levers travel */
function animateHold(dt){
  const a=holdAct,k=Math.min(1,a.t/a.dur);
  if(a.mesh&&a.base){
    if(a.kind==='pry'){
      const j=0.02*(0.4+k);
      a.mesh.position.set(a.base.p.x+rand(-j,j),a.base.p.y+rand(-j,j)*0.5,a.base.p.z+rand(-j,j));
      a.mesh.rotation.z=a.base.r.z+Math.sin(a.t*22)*0.035*(0.5+k);
    }else if(a.kind==='lever'){
      a.mesh.rotation.x=lerp(a.mesh.userData.off,a.mesh.userData.on,k);
    }
  }
  a.snd-=dt;
  if(a.snd>0)return;
  if(a.kind==='pry'){
    a.snd=rand(0.32,0.5);
    play('creak',{pos:a.fx,vol:.6,ref:10,rate:rand(1.5,2.2)});
    burst(a.fx,0x8a6a3a,3,1.4,0.035);
    emitNoise(a.fx.x,a.fx.z,player.floor,5);
  }else if(a.kind==='lever'){
    a.snd=0.45;play('click',{vol:.5,rate:0.7});
  }else if(a.kind==='flare'){
    a.snd=0.22;play('flare',{vol:.35,rate:1.4});burst(a.fx,0xff6a33,5,1.6,0.04);
  }
}
let promptSig='';
function showPrompt(rows){
  const el=$('prompt');
  if(!rows||!rows.length){if(promptSig!==''){el.classList.add('hidden');promptSig='';}return;}
  const sig=rows.map(r=>(r.key||'-')+'|'+r.label).join('#');
  if(sig===promptSig)return;
  promptSig=sig;
  el.classList.remove('hidden');
  el.innerHTML=rows.map(r=>'<div class="pr">'+(r.key?'<b class="k-'+r.key+'">'+esc(T('k_'+r.key))+'</b>':'')+'<span>'+esc(r.label)+'</span></div>').join('');
}
function setBar(p){if(p<0)hideBar();else showBar(p);}
function showBar(p){$('promptBar').classList.remove('hidden');$('promptFill').style.width=Math.round(clamp(p,0,1)*100)+'%';}
function hideBar(){$('promptBar').classList.add('hidden');}
/* lights that move on their own: CCTV monitors, flickering tubes, Floor 5 alarm strobes */
function updateAmbientLights(){
  if(world.flicker)for(const pl of world.flicker){
    if(pl.userData.bo)continue;
    pl.intensity=pl.userData.base*(Math.random()<0.05?rand(0.05,0.5):1);
  }
  if(world.alarms)for(const al of world.alarms){
    if(al.userData.bo)continue;
    al.intensity=al.userData.base*(0.15+0.85*Math.max(0,Math.sin(G.time*4.2)));
  }
}
/* every light on a floor dies for a moment (blackouts, scares) */
function lightsOut(f,ms,after){
  const arr=[];
  if(!world.levels[f])return;
  world.levels[f].traverse(o=>{if(o.isPointLight){if(o.userData.base===undefined)o.userData.base=o.intensity;o.userData.bo=true;o.intensity=0;arr.push(o);}});
  setTimeout(()=>{for(const pl of arr){pl.userData.bo=false;pl.intensity=pl.userData.base;}if(after)after();},ms);
}

/* ---------------- rooftop finale: flare → circle → helicopter ---------------- */
const ROOF_AREA={x0:-22,x1:22,z0:-9,z1:9,door:null};
function lightRoofFlare(quiet){
  const ex=world.extract;if(!ex)return;
  const first=!G.flags.flareLit;
  G.flags.flareLit=true;
  ex.stand.material.emissiveIntensity=3;
  ex.core.visible=true;
  if(first)ex.burn=0;
  updateRoofFlood(ex,0);
  ex.ring.material.emissive.setHex(0xff5533);
  if(!first)return;
  G.flareT=0;G.waveT=ROOF.FIRST_WAVE;G.waitingWave=0;G.waveCheck=0;extractProg=0;
  if(quiet)return;
  netFlag('flareLit');
  toast(T('t_flarelit'));
  play('flare',{vol:1});play('alarm',{vol:.55,force:true});
  setLoop('chopper',0.7);
  showSub(T('sub_flare'),3.5,true);
  emitNoise(ex.x,ex.z,CFG.FLOORS,60,null);
  questCheck();
}
function updateExtraction(dt){
  const ex=world.extract;
  if(!ex||!G.flags.finale||!G.flags.flareLit||G.flags.victory||player.floor!==CFG.FLOORS)return null;
  const me=!player.spec;
  const inside=me&&!player.dead&&!player.down&&Math.hypot(player.pos.x-ex.x,player.pos.z-ex.z)<ROOF.RADIUS;
  let inRing=inside?1:0,total=me?1:0;
  if(G.mp)for(const r of net.remotes.values()){
    if(r.dead||r.spec)continue;total++;
    if(!r.down&&r.f===CFG.FLOORS&&Math.hypot(r.x-ex.x,r.z-ex.z)<ROOF.RADIUS+0.2)inRing++;
  }
  let row;
  const own=!G.mp||G.host;   // guests show the host's clock (it arrives in every snapshot)
  if((inside||!me)&&total>0&&inRing>=total){
    if(own)extractProg=Math.min(1,extractProg+dt/ROOF.HOLD);
    row={key:null,label:T('p_extract',{n:Math.max(0,Math.ceil(ROOF.HOLD*(1-extractProg)-0.001))})};
  }else if(inside){
    if(own)extractProg=Math.max(0,extractProg-dt/ROOF.HOLD*0.5);
    row={key:null,label:T('p_wait',{i:inRing,t:total})};
  }else{
    if(own)extractProg=Math.max(0,extractProg-dt/ROOF.HOLD);   // outside: the clock runs backwards
    row={key:null,label:T('p_out',{n:Math.ceil(ROOF.HOLD*(1-extractProg))})};
  }
  roofWaves(dt);
  if(extractProg>=1&&own)doVictory();
  return {row,p:extractProg};
}
/* while the flare burns, the whole building comes up · through the roof door and over the parapet */
function roofWaves(dt){
  G.flareT=(G.flareT||0)+dt;
  if(G.mp&&!G.host)return;
  G.waveT=(G.waveT??ROOF.FIRST_WAVE)-dt;
  // A full roof used to erase a wave for the whole interval. Keep at most one
  // group on the landing, admitting stragglers only when a space opens.
  G.waveCheck=(G.waveCheck||0)-dt;
  const arrival=G.waveT<=0;
  if(arrival){
    G.waveT+=ROOF.WAVE_EVERY;
    G.waitingWave=ROOF.WAVE_N;
  }
  if(G.waitingWave&&(arrival||G.waveCheck<=0)){
    G.waveCheck=.52;
    let alive=0;
    for(const z of world.zombies)if(!z.dead&&z.f===CFG.FLOORS)alive++;
    const reserved=Number(!G.flags.roofBoss)+Number(!G.flags.roofBrute);
    const n=Math.max(0,Math.min(ROOF.MAX_ALIVE-alive,G.waitingWave,arrival?ROOF.WAVE_N:1,ROOF.TOTAL-reserved-(G.roofSpawned||0)));
    G.waitingWave-=n;
    G.roofSpawned=(G.roofSpawned||0)+n;
    for(let i=0;i<n;i++){
      // Let the first arrivals fan out so the closest edge cannot roll
      // four runners at once. A seed repeats the approach after a reload.
      let x,z,type;
      if(world.stairRun&&G.flareT<ROOF.FIRST_WAVE+ROOF.WAVE_EVERY*2){
        const second=G.flareT>=ROOF.FIRST_WAVE+ROOF.WAVE_EVERY;
        const side=((G.seed&1)?1:-1)*(second?-1:1);
        const lane=ROOF.WAVE_N-G.waitingWave-n+i;
        const offset=((G.seed>>>4)%9)*.25;
        if(lane===0){x=16.2;z=side>0?3.4:-2.8;type='shambler';}
        else if(lane===1){x=-23.2;z=side*(3+offset);type='runner';}
        else if(lane===2){x=-10-offset;z=-side*9.2;type='screamer';}
        else{x=-3+offset;z=side*9.2;type=second?'shambler':'crawler';}
      }else{
        const side=Math.random();
        if(side<0.42){x=rand(15,18.5);z=pick([rand(-3.5,-0.4),rand(2.4,4.5)]);}
        else if(side<0.62){x=rand(-20,12);z=-9.2;}
        else if(side<0.82){x=rand(-20,12);z=9.2;}
        else{x=-23.2;z=rand(-8,8);}
        const r=Math.random();
        type=r<0.30?'shambler':(r<0.55?'runner':(r<0.72?'crawler':(r<0.86?'screamer':(G.flareT>10?'brute':'shambler'))));
      }
      const zb=spawnZombie(CFG.FLOORS,x,z,type,ROOF_AREA);
      zb.state='chase';zb.loseT=0;
      play('snarl',{actor:zb,vol:.9});
    }
  }
  if(G.flareT>4.5&&!G.flags.roofBrute&&(G.roofSpawned||0)<ROOF.TOTAL){
    G.flags.roofBrute=true;G.roofSpawned=(G.roofSpawned||0)+1;
    const b=spawnZombie(CFG.FLOORS,17.5,-2.2,'brute',ROOF_AREA);b.state='chase';
    play('zroar',{actor:b,rate:.8});
  }
  // THE BOSS: it comes over the parapet behind you, it is huge, and it takes a magazine to put down
  if(G.flareT>ROOF.BOSS_AT&&!G.flags.roofBoss){
    G.flags.roofBoss=true;G.roofSpawned=(G.roofSpawned||0)+1;
    const b=spawnZombie(CFG.FLOORS,-21.5,rand(-2,2),'boss',ROOF_AREA);
    b.state='chase';b.loseT=0;b.riseT=b.riseDur=1.4;b.g.rotation.x=Math.PI/2;
    b.showBar();
    play('zroar',{actor:b,rate:.72});
    showSub(T('boss_in'),4,true);
    player.shakeT=Math.max(player.shakeT,0.6);
    if(G.mp)netBroadcast({t:'ev',k:'boss'});
  }
  if(G.flareT>11.0&&!G.flags.roofWatcher&&MD.jumpscares){
    G.flags.roofWatcher=true;
    if(G.mp){
      // Use the host's normal snapshot path, independent of solo stalking logic.
      const w=spawnZombie(CFG.FLOORS,16.8,-2.6,'watcher',ROOF_AREA);
      w.state='chase';w.loseT=0;
    }else{
      if(!WATCHER.z)watcherSpawn(CFG.FLOORS,16.8,-2.6,'pursue');
      watcherPursue(12);
    }
    showSub(T('w_roof'),3.5);
  }
}
function updateRoofFlood(ex,dt){
  ex.burn+=dt;
  const t=ex.burn,pulse=1+.045*Math.sin(t*18)+.025*Math.sin(t*31);
  world.roofLight.intensity=(42+36*smooth01(t/.48))*pulse;
  ex.beam.material.opacity=.74*pulse;
  ex.ring.material.emissiveIntensity=1.55+.27*Math.sin(t*4);
}
const beamDown=new THREE.Vector3(0,-1,0),beamDir=new THREE.Vector3();
function aimRoofSpot(h,ex,dt,fade=1){
  const {spot,searchLens,beamCone}=h,target=spot.target.position;
  if(G.flags.flareLit||G.flags.victory){
    const damp=Math.exp(-dt*9);
    target.set(ex.x+(target.x-ex.x)*damp,ex.y,ex.z+(target.z-ex.z)*damp);
    if(Math.hypot(target.x-ex.x,target.z-ex.z)<.01)target.set(ex.x,ex.y,ex.z);
  }else{
    target.set(ex.x+Math.cos(G.time*.48)*8,ex.y,ex.z+Math.sin(G.time*.68)*6);
  }
  // Only the mesh direction is local. Three's spotlight resolves its own world-space target.
  h.g.worldToLocal(beamDir.copy(target)).sub(searchLens.position);
  const distance=beamDir.length(),radius=clamp(distance*.26,2.7,4.2);
  beamCone.quaternion.setFromUnitVectors(beamDown,beamDir.normalize());
  beamCone.scale.set(radius,distance,radius);
  beamCone.material.opacity=fade*.095;
  spot.angle=Math.atan2(radius,distance);
  spot.intensity=fade*(G.flags.flareLit?2.6:1.6)*Math.pow(distance,spot.decay);
}
/* the helicopter circles high until it sees the flare, then comes down over the circle */
function updateRoof(dt){
  if(ming)return;
  const h=world.heli,ex=world.extract;
  if(!h||!ex)return;
  const t=G.time;
  world.cityClock.value=t;
  let tx,ty,tz;
  if(G.flags.victory){tx=ex.x;tz=ex.z;ty=CFG.ROOF_Y+3.2;}
  else if(!G.flags.flareLit){tx=ex.x+Math.cos(t*0.22)*17;tz=ex.z+Math.sin(t*0.22)*12;ty=CFG.ROOF_Y+17;}
  else{tx=ex.x;tz=ex.z;ty=CFG.ROOF_Y+lerp(14,5.4,extractProg);}
  const g=h.g,k=1-Math.exp(-dt*(G.flags.flareLit?1.65:.7));
  const ox=g.position.x,oz=g.position.z;
  g.position.x=lerp(g.position.x,tx,k);g.position.z=lerp(g.position.z,tz,k);
  g.position.y=lerp(g.position.y,ty+.26*Math.sin(t*.8),1-Math.exp(-dt*.9));
  if(G.flags.flareLit&&Math.hypot(g.position.x-tx,g.position.z-tz)<.01){
    g.position.x=tx;g.position.z=tz;
  }
  const vx=g.position.x-ox,vz=g.position.z-oz;
  if(vx*vx+vz*vz>1e-6)g.rotation.y+=angDiff(g.rotation.y,Math.atan2(-vz,vx))*Math.min(1,dt*1.5);
  if(G.mp&&!G.host&&h.target&&!G.flags.victory){
    const [x,y,z,yaw]=h.target,a=1-Math.exp(-dt*18);
    g.position.lerp({x,y,z},a);
    g.rotation.y+=angDiff(g.rotation.y,yaw)*a;
  }
  if(h.rotor)h.rotor.rotation.y+=dt*24;
  if(h.tailRotor)h.tailRotor.rotateY(dt*34);
  if(world.roofGroup.visible)aimRoofSpot(h,ex,dt);
  if(G.flags.flareLit)updateRoofSignal(ex,dt);
}
const freeSmoke=[];
function updateRoofSignal(ex,dt){
  updateRoofFlood(ex,dt);
  ex.smokeT-=dt;
  if(ex.smokeT<=0&&player.floor>=CFG.FLOORS-1){ex.smokeT=0.14;spawnSmoke();}
  for(let i=ex.smoke.length-1;i>=0;i--){
    const s=ex.smoke[i];s.life-=dt;
    if(s.life<=0){s.sp.visible=false;freeSmoke.push(s);ex.smoke.splice(i,1);continue;}
    s.sp.position.x+=s.vx*dt;s.sp.position.y+=dt*1.5;s.sp.position.z+=s.vz*dt;
    s.sp.scale.setScalar(s.sp.scale.x+dt*0.9);
    s.sp.material.opacity=0.32*s.life/3.2;
  }
}
function spawnSmoke(){
  const ex=world.extract;
  let s;
  if(ex.smoke.length>=36){s=ex.smoke.shift();}
  else if(freeSmoke.length){s=freeSmoke.pop();}
  else{
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex(),color:0xc84a3a,transparent:true,opacity:0.32,depthWrite:false}));
    sp.userData.noMerge=true;
    world.roofGroup.add(sp);
    s={sp,life:3.2,vx:0,vz:0};
  }
  if(!s.sp.parent&&world.roofGroup)world.roofGroup.add(s.sp);
  s.sp.position.copy(ex.beam.position);s.sp.scale.setScalar(0.45);
  s.sp.material.opacity=0.32;s.sp.visible=true;
  s.life=3.2;s.vx=rand(-.35,.35);s.vz=rand(-.35,.35);
  ex.smoke.push(s);
}
/* ---------------- note / cctv UI ---------------- */
function openNote(n){
  G.uiLock='note';
  if(document.exitPointerLock)document.exitPointerLock();   // free the mouse like give/cctv, so [Esc] closes the note instead of dropping pointer-lock into a pause
  $('noteTitle').textContent=n.title;
  $('noteBody').textContent=n.body;
  $('note').style.display='flex';
  play('paper',{vol:.8});
}
function closeNote(){G.uiLock=null;$('note').style.display='none';ePrev=enterPrev=true;lockPointer();}
let camFloor=0,camPower=false;
function openCCTV(){
  if(holdAct?.quest==='q_shutter')cancelHold();
  G.uiLock='cctv';camFloor=clamp(player.floor,0,CFG.FLOORS-1);
  $('cctv').style.display='flex';
  document.body.classList.add('monitoring');
  drawCCTV();
  if(document.exitPointerLock)document.exitPointerLock();
  play('click',{vol:.8});
  if(!G.flags.cctvSeen&&!RESTORING&&!archiveRunning)runCctvArchive();
}
function hideCCTV(){
  clearTimeout(archiveTimer);
  archiveRunning=false;archiveNext=null;
  $('cctvLog').style.display=$('cctv').style.display='none';
  document.body.classList.remove('monitoring');
  if(G.uiLock==='cctv')G.uiLock=null;
}
function closeCCTV(){
  hideCCTV();
  ePrev=enterPrev=true;
  lockPointer();questCheck();
}
/* the archive: a timestamped evacuation record that explains the whole building */
/* it only counts once it has played to the end · leave early and it starts over next time */
let archiveRunning=false,archiveTimer;
function runCctvArchive(){
  archiveRunning=true;
  const box=$('cctvLog'),txt=$('cctvLogTxt');
  box.style.display='flex';txt.textContent='';
  const lines=[T('cl_h'),T('cl1'),T('cl2'),T('cl3'),T('cl4'),T('cl5')];
  let i=0;
  const step=()=>{
    if(G.uiLock!=='cctv'){box.style.display='none';archiveRunning=false;return;}
    if(i>=lines.length){
      txt.textContent+='\n'+T('cl_note');
      play('click',{vol:.3,force:true});
      G.flags.cctvSeen=true;archiveRunning=false;
      archiveTimer=setTimeout(()=>{box.style.display='none';},2800);
      // Commit on the last advance even if the player exits during the final note.
      toast(T('t_objdone'));
      questCheck();cctvAftermath();
      netTell({t:'ev',k:'cctv'});
      return;
    }
    txt.textContent+=lines[i]+'\n';i++;
    play('click',{vol:.2,force:true});
    nx.textContent=T('cl_next');   // wait for [SPACE]
    archiveNext=()=>{archiveNext=null;nx.textContent='';step();};
  };
  const nx=$('cctvLogNext');nx.textContent='';
  archiveNext=null;
  archiveTimer=setTimeout(step,500);
}
let archiveNext=null;
/* you leave the terminal… THUMP. Something answers. */
function cctvAftermath(){
  if(!MD.jumpscares||!G.started)return;
  markDanger(player.floor,20);
  setTimeout(()=>{
    if(G.mode!=='playing'||player.dead)return;
    play('clunk',{vol:1});
    player.shakeT=Math.max(player.shakeT,0.35);
    showSub(T('sub_thump'),3);
  },1700);
  setTimeout(()=>{
    if(G.mode!=='playing'||player.dead||player.down)return;
    const f=player.floor;
    const sx=player.pos.x>0?-20:12; // the far end of the corridor, wherever you stand
    const z=spawnZombie(f,sx,rand(-1,1),'shambler',{x0:sx-4,x1:sx+4,z0:-1.6,z1:1.6,door:null});
    z.state='investigate';z.invest={x:player.pos.x*0.5,z:0};z.investT=25;
    play('growl3',{actor:z,vol:.75,rate:.78});
    showSub(T('sub_farend'),3.5);
  },6500);
}
/* keycards beep. something always answers. */
function directorChase(){
  if(!MD.jumpscares||!G.started)return;
  markDanger(player.floor,25);
  setTimeout(()=>{
    if(!G.started||G.mode!=='playing'||player.dead||player.down||G.flags.victory)return;
    const f=player.floor;
    const n=f>=4?2:1;
    for(let i=0;i<n;i++){
      const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
      const sx=clamp(player.pos.x+(i===0?fx:-fx)*9,-22,14);
      const sz=clamp(player.pos.z+(i===0?fz:-fz)*9,-9,9);
      const z=spawnZombie(f,sx,sz,'runner',{x0:sx-4,x1:sx+4,z0:sz-4,z1:sz+4,door:null});
      z.state='investigate';z.invest={x:z.g.position.x,z:0};z.investT=30;
      play('snarl',{actor:z,vol:.8});
    }
    showSub(T('sub_card'),3);
  },2600+rand(0,2500));
}

/* ---------------- THE WATCHER · a predator on scripted states ----------------
   lurk: stands where it spawned; if you look at it too long (or get close) it vanishes.
   pursue: full chase for a LIMITED time, then it breaks off.
   Introduced in fragments: a sighting (F5) -> following (F6) -> final chase. */
const WATCHER={z:null,state:'off',seenT:0,timer:0,sighted:false};
function watcherSpawn(f,x,zz,mode){
  if(!MD.jumpscares||G.mp||WATCHER.z)return;
  const w=spawnZombie(f,x,zz,'watcher',{x0:x-5,x1:x+5,z0:zz-5,z1:zz+5,door:null});
  w.state='idle';w.waitT=99999;
  WATCHER.z=w;WATCHER.state=mode;WATCHER.seenT=0;WATCHER.timer=0;
}
function watcherDespawn(){
  if(!WATCHER.z)return;
  const i=world.zombies.indexOf(WATCHER.z);
  if(i>=0)world.zombies.splice(i,1);
  if(world.zmap)world.zmap.delete(WATCHER.z.id);
  if(WATCHER.z.g.parent)WATCHER.z.g.parent.remove(WATCHER.z.g);
  WATCHER.z=null;WATCHER.state='off';
}
function watcherPursue(sec){
  if(!MD.jumpscares||G.mp)return;
  if(!WATCHER.z){
    const fx=Math.sin(player.yaw),fz=Math.cos(player.yaw); // behind you
    watcherSpawn(player.floor,clamp(player.pos.x+fx*10,-22,14),clamp(player.pos.z+fz*10,-9,9),'pursue');
  }
  if(!WATCHER.z)return;
  WATCHER.state='pursue';WATCHER.timer=sec;
  WATCHER.z.state='chase';WATCHER.z.loseT=0;
  play('zroar',{actor:WATCHER.z});
  showSub(T('w_chase'),3);
  markDanger(player.floor,sec+4);
}
function watcherUpdate(dt){
  if(G.mp)return;
  if(!WATCHER.z){WATCHER.state='off';return;}
  const w=WATCHER.z,g=w.g;
  if(w.dead){WATCHER.z=null;WATCHER.state='off';return;} // you actually killed it. respect.
  const dx=g.position.x-player.pos.x,dz=g.position.z-player.pos.z;
  const d=Math.hypot(dx,dz);
  if(WATCHER.state==='lurk'){
    w.state='idle';w.waitT=99999; // it just stands there. watching.
    const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
    const looking=d>0.1&&(fx*dx+fz*dz)/d>0.75&&d<15&&losClear(player.pos.x,player.pos.z,g.position.x,g.position.z,player.floor);
    if(looking)WATCHER.seenT+=dt;else WATCHER.seenT=Math.max(0,WATCHER.seenT-dt*0.5);
    if((looking&&WATCHER.seenT>1.3)||d<5){
      play('whisper',{vol:.9});
      showSub(T('w_gone'),2.5);
      watcherDespawn();
    }else if(d>22)watcherDespawn();
  }else if(WATCHER.state==='pursue'){
    WATCHER.timer-=dt;
    if(player.floor>=CFG.FLOORS&&w.f<CFG.FLOORS){ // you slam the roof door on it
      watcherDespawn();
      play('clunk',{vol:1});
      showSub(T('w_door'),3);
      return;
    }
    if(WATCHER.timer<=0)watcherDespawn(); // it breaks off. this time.
  }
}
const OVERRIDE_SECONDS=1.2;
function atOverride(pos,f,yaw){
  const p=world.override;
  if(!p||f!==p.f||!Number.isFinite(yaw))return false;
  const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz),y=f*CFG.FH;
  return dz<0&&d<=1.65&&Math.abs(pos.y-y)<.85&&
    -Math.sin(yaw)*dx-Math.cos(yaw)*dz>=.75*d&&losClear(pos.x,pos.z,p.x,p.z,f,y+1.5,y+1.35);
}
function overrideReady(){
  return G.started&&qi===QI.q_shutter&&G.flags.parkDead&&G.flags.power&&!G.flags.shutter&&!G.gatesOpen.has(3);
}
function localOverrideReady(){
  return overrideReady()&&!player.spec&&!G.chatOpen&&!G.uiLock&&!G.paused&&!player.dead&&!player.down&&
    atOverride(player.pos,player.floor,player.yaw);
}
function finishOverride(){
  if(!localOverrideReady())return;
  if(G.mp&&!G.host)sendPosition('finish');
  else commitOverride(false);
}
function commitOverride(friend){
  if(G.flags.shutter)return;
  G.flags.shutter=true;
  if(holdAct?.quest==='q_shutter')endHold();
  setSwitch(world.override,true);
  const gate=world.gates.find(g=>g.f===3);
  if(!gate.open)gate.setOpen(true);
  play('clunk',{vol:1});
  toast(T(friend?'t_friendshutter':'t_shutter'));
  questCheck();
}
// One view of the real scene. The archive and damaged channels never wake a floor.
let video=null,videoFailed=false;
const online=f=>f>=0&&f<4;
function selectedCamera(){
  return G.uiLock==='cctv'&&IS_BROWSER&&online(camFloor)&&!videoFailed&&$('cctvLog').style.display!=='flex'?camFloor:-1;
}
function hostObserves(f){
  if(G.mp&&G.host&&online(f)){
    for(const r of net.remotes.values())if(r.cam===f&&r.camUntil>=G.time)return true;
  }
  return false;
}
const cameraButtons=Array.from({length:CFG.FLOORS},(_,f)=>{
  const btn=document.createElement('button');
  btn.textContent=String(f).padStart(2,'0');
  btn.classList.toggle('down',!online(f));
  btn.onclick=()=>switchCamera(f);
  $('ccChannels').appendChild(btn);
  return btn;
});
$('camPrev').onclick=()=>switchCamera(camFloor-1);
$('camNext').onclick=()=>switchCamera(camFloor+1);
$('ccExit').onclick=closeCCTV;
function switchCamera(f){
  if(G.uiLock!=='cctv'||archiveRunning)return;
  camFloor=(f+CFG.FLOORS)%CFG.FLOORS;
  drawCCTV();play('click',{vol:.4});
}
function drawCCTV(){
  const ok=IS_BROWSER&&!videoFailed;
  if(video)video.next=video.presentAt=0;
  camPower=G.flags.power;
  $('cctvC').classList.add('pending');
  $('cctvLbl').textContent=T('cctv_cam',{n:cameraButtons[camFloor].textContent,m:floorName(camFloor)});
  $('ccPower').textContent=T(G.flags.power?'cc_main':'cc_backup');
  $('ccPower').classList.toggle('mains',G.flags.power);
  $('ccExit').textContent=T('cc_exit')+' [Esc]';
  $('ccLive').textContent=online(camFloor)&&ok?T('cc_live'):'';
  $('ccSignal').textContent=!online(camFloor)?T('cc_down'):ok?'':T('cc_error');
  $('cctvHint').textContent=T('cc_keys')+'   ·   [E] '+T('cc_exit');
  cameraButtons.forEach((btn,i)=>{
    btn.classList.toggle('selected',i===camFloor);
    btn.title=floorName(i)+' · '+T(online(i)?'cc_live':'cc_down');
  });
}
function createCCTV(){
  const source=new THREE.WebGLRenderTarget(512,288);
  source.texture.colorSpace=THREE.SRGBColorSpace;
  const atlas=new THREE.WebGLRenderTarget(512,288,{depthBuffer:false});
  const uniforms={feed:{value:source.texture},frame:{value:0},lost:{value:false},tile:{value:false}};
  const material=new THREE.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 st;
      void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`
      uniform sampler2D feed;
      uniform float frame;
      uniform bool lost, tile;
      varying vec2 st;
      float hash(vec2 p){
        vec3 v=fract(vec3(p.xyx)*.1031);
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec2 px=floor(st*vec2(512.,288.));
        float noise=hash(px+vec2(31.,17.)*frame);
        float band=hash(vec2(px.y,frame));
        float sweep=fract(st.y+frame*.031);
        vec2 edge=st*2.-1.;
        float falloff=1.-.38*smoothstep(.24,1.8,dot(edge,edge));
        vec3 rgb;
        if(lost){
          float tear=step(.91,sweep)*hash(vec2(floor(px.y/4.),frame));
          float snow=.04+noise*(.33+.24*band+.47*tear)+.17*step(.96,band);
          rgb=vec3(.83,1.,.89)*snow;
        }else{
          float lum=dot(texture2D(feed,st).rgb,vec3(.26,.62,.12));
          float phosphor=clamp(1.37*sqrt(lum/(lum+.24))-.06,0.,1.);
          phosphor+=.045*(noise-.5)+.016*(band-.5)+.016*step(.965,sweep);
          rgb=vec3(.014,.068,.032)+vec3(.31,.94,.48)*phosphor
              +vec3(.53,.03,.39)*smoothstep(.68,1.,phosphor);
        }
        rgb*=falloff*(.93+.07*cos(st.y*1809.56));
        gl_FragColor=vec4(tile?pow(max(rgb,vec3(0.)),vec3(2.2)):rgb,1.);
      }`
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;
  return {source,atlas,quad,uniforms,projection:new THREE.OrthographicCamera(-1,1,1,-1,0,1),
    view:new THREE.PerspectiveCamera(59,16/9,.09,48),fog:new THREE.FogExp2(0x19261d,.036),
    frustum:new THREE.Frustum(),matrix:new THREE.Matrix4(),next:0,presentAt:0,crtNext:0,tile:0,channel:-1};
}
function disposeCCTV(){
  videoFailed=false;
  if(!video)return;
  for(const m of world.termMons||[]){
    m.material.map=null;m.material.color.setHex(0x121b19);m.material.needsUpdate=true;
  }
  video.source.dispose();video.atlas.dispose();
  video.quad.material.dispose();video.quad.geometry.dispose();
  video=null;
}
function aimCCTV(view,f){
  // Entrance, east hall, the seeded security doorway, and the stair approach.
  const y=f*CFG.FH;
  const doorX=world.roomDoor['2:S2'].g.position.x+.8;
  const [x,z,dx]=[[-23.35,-1.18,1],[15.26,1.16,-1],[doorX-4,1.14,1],[7.35,-1.14,1]][f];
  view.position.set(x,y+2.7,z);
  view.lookAt(x+dx*5.7,y+.91,f===2?-.88:0);
}
const _cctvVp=new THREE.Vector4(),_cctvSc=new THREE.Vector4(),_cctvClear=new THREE.Color();
const _cctvSky=new THREE.Color(),_cctvGround=new THREE.Color(),_cctvFurn=[];
function captureFloor(v,f){
  const {view}=v;
  aimCCTV(view,f);
  const hidden=[],setVisibility=(o,on=false)=>{
    if(o&&o.visible!==on){hidden.push([o,o.visible]);o.visible=on;}
  };
  const fog=scene.fog,hemi=world.hemi;
  const i0=spot.intensity,i1=camFill.intensity,i2=muzzle.intensity,i3=hemi.intensity;
  _cctvSky.copy(hemi.color);_cctvGround.copy(hemi.groundColor);
  const mask=view.layers.mask,shadows=renderer.shadowMap.autoUpdate;
  _cctvFurn.length=world.furn.length;
  for(let i=0;i<world.furn.length;i++)_cctvFurn[i]=world.furn[i].mesh.visible;
  const budgets=world.lightBudgets.map(({candidates,padding,ranked})=>({
    order:ranked.slice(),lights:[...candidates,...padding].map(l=>[l,l.visible,l.userData.budgetScore])
  }));
  try{
    // Retain the ceiling slab and stair openings. Depth testing from this lens
    // handles the actual moving door leaf and partial silhouettes at its edge.
    world.levels.forEach((l,i)=>setVisibility(l,i===f||i===f+1));
    for(const z of world.zombies){
      setVisibility(z.g,z.f===f);setVisibility(z.body.tag);setVisibility(z.bar);
    }
    for(const n of world.npcs){
      if(n.f!==f)setVisibility(n.parts.g);
      setVisibility(n.label);setVisibility(n.bar);
    }
    for(const r of net.remotes.values()){
      if(r.f!==f)setVisibility(r.vis?.parts.g);
      setVisibility(r.vis?.parts.name);
    }
    for(const m of world.termMons)setVisibility(m);
    for(const p of pings)setVisibility(p.m);
    for(const item of world.items)setVisibility(item.mote);
    for(const flare of flares)if(Math.floor(flare.g.position.y/CFG.FH)!==f)setVisibility(flare.g);
    setVisibility(vm);setVisibility(playerBody?.g);setVisibility(dust);
    spot.intensity=camFill.intensity=muzzle.intensity=0;
    renderer.shadowMap.autoUpdate=false;
    scene.fog=v.fog;
    updateLightBudget(view);
    hemi.color.setHex(0xe5ffe8);hemi.groundColor.setHex(0x738776);hemi.intensity=1.12;
    renderer.setRenderTarget(v.source);
    renderer.render(scene,view);
    v.channel=f;
  }finally{
    scene.fog=fog;view.layers.mask=mask;
    renderer.shadowMap.autoUpdate=shadows;
    spot.intensity=i0;camFill.intensity=i1;muzzle.intensity=i2;hemi.intensity=i3;
    hemi.color.copy(_cctvSky);hemi.groundColor.copy(_cctvGround);
    for(const [o,on] of hidden)o.visible=on;
    for(let i=0;i<world.furn.length;i++)world.furn[i].mesh.visible=_cctvFurn[i];
    budgets.forEach(({order,lights},i)=>{
      const ranked=world.lightBudgets[i].ranked;
      ranked.length=0;ranked.push(...order);
      for(const [l,on,score] of lights){l.visible=on;l.userData.budgetScore=score;}
    });
  }
}
function bankVisible(v){
  if(player.floor!==2||camera.position.z<-5.5||Math.hypot(camera.position.x+5,camera.position.z+5.5)>7)return false;
  camera.updateMatrixWorld();
  v.frustum.setFromProjectionMatrix(v.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return world.termMons.some(m=>{
    m.updateWorldMatrix(true,false);
    return v.frustum.intersectsObject(m)&&losClear(camera.position.x,camera.position.z,-5,-5.1,2,camera.position.y,2*CFG.FH+1.5);
  });
}
function compositeCCTV(v,now,terminal,f){
  const target=renderer.getRenderTarget(),vp=renderer.getViewport(_cctvVp);
  const sc=renderer.getScissor(_cctvSc),test=renderer.getScissorTest();
  const clear=renderer.getClearColor(_cctvClear),alpha=renderer.getClearAlpha();
  try{
    const slow=G.dt>.028;
    if(online(f)&&(v.channel!==f||now>=v.next)){
      captureFloor(v,f);
      v.next=now+(slow?360:180);
    }
    const {uniforms,atlas}=v;
    uniforms.frame.value=Math.floor(now/83);
    uniforms.lost.value=!online(f);
    uniforms.tile.value=!terminal;
    if(terminal){
      const rect=$('cctvC').getBoundingClientRect();
      renderer.setRenderTarget(null);
      renderer.setScissorTest(false);
      renderer.setClearColor(0x030907,1);
      renderer.setViewport(rect.left,innerHeight-rect.bottom,rect.width,rect.height);
    }else{
      atlas.viewport.set(f%2*256,(f>>1)*144,256,144);
      atlas.scissor.copy(atlas.viewport);atlas.scissorTest=true;
      renderer.setRenderTarget(atlas);
    }
    renderer.render(v.quad,v.projection);
  }finally{
    renderer.setClearColor(clear,alpha);
    renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(test);
    renderer.setRenderTarget(target);
  }
}
addEventListener('resize',()=>{if(video)video.presentAt=0;});
function renderCCTV(now,terminal){
  if(ming)return;
  if(terminal){
    if(camPower!==G.flags.power)drawCCTV();
    if(video&&now<video.presentAt)return;
    const clock=new Date().toTimeString().slice(0,8);
    if($('ccClock').textContent!==clock)$('ccClock').textContent=clock;
  }
  if(!IS_BROWSER||videoFailed)return;
  try{
    if(!terminal){
      if(!G.flags.power){
        if(video)for(const m of world.termMons)if(m.material.map){
          m.material.map=null;m.material.color.setHex(0x121b19);m.material.needsUpdate=true;
        }
        return;
      }
      if(player.floor!==2||G.paused||G.uiLock)return;
    }
    const v=video??=createCCTV();
    if(terminal){
      compositeCCTV(v,now,true,camFloor);
      v.presentAt=online(camFloor)?v.next:now+83;
      $('cctvC').classList.remove('pending');
      if(online(camFloor))v.tile=camFloor;
    }else if(now>=v.crtNext&&G.dt<=0.028&&bankVisible(v)){
      compositeCCTV(v,now,false,v.tile);
      const m=world.termMons[v.tile];
      if(m.material.map!==v.atlas.texture){
        m.material.map=v.atlas.texture;m.material.color.setHex(0xffffff);m.material.needsUpdate=true;
      }
      v.tile=(v.tile+1)%4;v.crtNext=now+(_perfEmaMs>22?550:320);
    }
  }catch(error){
    disposeCCTV();videoFailed=true;
    console.warn('CCTV video unavailable',error);
    if(terminal)drawCCTV();
  }
}

/* ---------------- events (scripted scares) ---------------- */
let hordeDone=false,finaleDone=false;
const blackoutDone=new Set();
const BLACKOUTS=new Set([1,3]);
let jieunHintT=8;
let ambT=rand(30,65);   // match the re-arm range below, so the first sound isn't front-loaded every run
let scareT=rand(130,220);
function updateEvents(dt){
  if(ming)return ming.tick?.(dt);
  if(G.paused)return; // a chapter comic is up: the world holds its breath
  storyProximity();
  world.stairRun?.tick(dt);
  // blackouts (scary only · lite gets a harmless blink)
  if(BLACKOUTS.has(player.floor)&&!blackoutDone.has(player.floor)&&G.started&&G.time>8){
    blackoutDone.add(player.floor);
    if(MD.jumpscares){
      play('whisper',{vol:1});
      lightsOut(player.floor,4200,()=>play('clang',{vol:.7}));
      const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
      let zx=clamp(player.pos.x-fx*6,-22,14),zz=clamp(player.pos.z-fz*6,-9,9);
      // Keep the answering footsteps in the hall. Dropping an actor onto the
      // landing used to negate the crossing, even after a successful diversion.
      if(world.stairRun&&player.floor===1&&qi===QI.q_boards){
        const quiet=world.stairRun.diverted();
        const x=quiet?-12:5;
        if(!G.mp||G.host){
          const reply=spawnZombie(1,x,0,'shambler',null);
          reply.state='investigate';reply.invest={x:quiet?-21:12,z:0};reply.investT=7;
        }
        play('clang',{pos:new THREE.Vector3(x,CFG.FH+1,0),vol:.3,ref:4});
      }else{
        const sp=nearFree(player.floor,zx,zz);zx=sp[0];zz=sp[1];
        spawnZombie(player.floor,zx,zz,'shambler',{x0:zx-4,x1:zx+4,z0:zz-4,z1:zz+4,door:null});
        showSub(T('sub_behind'),3.5);
      }
    }else{
      play('beep',{vol:.5});
      lightsOut(player.floor,900);
      showSub(T('sub_blink'),2);
    }
  }
  // CONTAINMENT BREACH · Floor 5, the lab. Multiple doors, staged.
  if(!hordeDone&&player.floor===5&&G.flags.horde5)hordeDone=true;   // co-op: the breach happens once, for the whole team
  if(!hordeDone&&player.floor===5){
    hordeDone=true;G.flags.horde5=true;netFlag('horde5');
    markDanger(5,60);
    play('alarm',{vol:1,force:true});setTimeout(()=>play('alarm',{vol:.8,force:true}),2100);
    toast(T(MD.jumpscares?'t_horde':'t_horde_l'));
    // first one door… then another… then the corridor
    const waves=[[2600,2],[5200,2],[8400,3]];
    for(const[delay,n]of waves){
      setTimeout(()=>{
        if(!G.started||G.mode!=='playing')return;
        for(let i=0;i<n;i++){
          const z=spawnZombie(5,rand(-20,14),pick([rand(-1,1),rand(3,8),rand(-8,-3)]),'runner',{x0:-22,x1:15,z0:-9,z1:9,door:null});
          z.state='investigate';z.invest={x:z.g.position.x,z:0};z.investT=40;
          if(MD.jumpscares&&nearestVisibleZombieDist([z])>0)play('sting',{vol:.55});
        }
        if(!MD.jumpscares)play('stinger',{vol:.6,force:true});
      },delay);
    }
    radio(T(MD.jumpscares?'radio_horde':'radio_horde_l'));
  }
  // JI-EUN · small sounds from her hiding room while you search (spatial: follow your ears)
  if(player.floor===5&&G.started&&!G.flags.jieunFound){
    jieunHintT-=dt;
    if(jieunHintT<=0){
      jieunHintT=rand(15,24);
      const je=npcByKey('jieun');
      if(je){
        const p=je.parts.g.position,at=new THREE.Vector3(p.x,5*CFG.FH+0.6,p.z);
        play(Math.random()<0.5?'clunk':'whisper',{pos:at,vol:.9,ref:22,rate:rand(1.0,1.4)});
        if(!G.jieunSub){G.jieunSub=true;showSub(T('jieun_sub'),4.5);}
        else if(Math.random()<0.45)showSub(T('jieun_whisper'),3.5);
      }
    }
  }
  // finale: the roof · they were already up here
  if(!finaleDone&&player.floor===CFG.FLOORS){
    finaleDone=true;G.flags.finale=true;
    markDanger(CFG.FLOORS,9999);
    questCheck();
    play('alarm',{vol:1,force:true});
    if(MD.jumpscares)setTimeout(()=>play('thunder',{vol:.8}),1200);
    setLoop('chopper',0.35);
    radio(T('radio_finale'));
    G.flareT=0;G.waveT=ROOF.FIRST_WAVE;G.roofSpawned=3;G.flags.roofBrute=G.flags.roofWatcher=G.flags.roofBoss=false;   // the 3 below count toward ROOF.TOTAL
    if(!G.mp||G.host){
      // A same-world restore can replay the roof arrival. Reuse its sentries
      // instead of putting a second trio inside the first one at the helipad.
      const sentries=world.zombies.filter(z=>z.roofResident&&!z.dead&&z.f===CFG.FLOORS);
      for(let i=0;i<3;i++){
        const z=sentries[i]||spawnZombie(CFG.FLOORS,rand(-21,-10),rand(-8,8),i===2?'shambler':'runner',ROOF_AREA);
        z.roofResident=true;z.state='chase';z.loseT=0;
      }
    }
  }
  // F5 · THE WATCHER: first true sighting, after Ji-eun's warning
  if(hordeDone&&G.flags.jieunTalked&&!WATCHER.sighted&&WATCHER.state==='off'&&player.floor===5&&G.started){
    WATCHER.sighted=true;
    setTimeout(()=>{
      if(!G.started||G.mode!=='playing'||player.floor!==5)return;
      const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
      watcherSpawn(5,clamp(player.pos.x+fx*13,-22,14),clamp(player.pos.z+fz*13,-9,9),'lurk');
      showSub(T('w_seen'),4.5);
      play('zbreath',{actor:WATCHER.z,vol:.8,rate:.75});
    },14000);
  }
  // F6 · the Watcher is following now
  if(player.floor===6&&G.started&&MD.jumpscares&&!G.mp){
    if(!G.flags.w6a&&G.time>10){
      G.flags.w6a=true;
      setTimeout(()=>{
        if(!G.started||player.floor!==6)return;
        const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
        watcherSpawn(6,clamp(player.pos.x+fx*12,-22,14),clamp(player.pos.z+fz*12,-9,9),'lurk');
        showSub(T('w_seen'),4.5);
      },24000);
    }
    if(!G.flags.w6b&&G.gatesOpen.has(6)){ // the final gate is open · it stops hiding
      G.flags.w6b=true;
      radio(T('radio_wait'));
      setTimeout(()=>watcherPursue(24),2000);
    }
  }
  // tension layer follows the nearest hunting enemy · swells as it closes, dissolves when you slip away
  if(MD.jumpscares){
    let chD=1e9;
    for(const z of world.zombies)if(!z.dead&&z.state==='chase'&&Math.abs(z.f-player.floor)<=1){
      const dd=dist2(z.g.position.x,z.g.position.z,player.pos.x,player.pos.z);
      if(dd<chD)chD=dd;
    }
    updateDread(clamp(1-Math.sqrt(chD)/22,0,1),dt);
  }
  // strategic ambience: the building talks · distant moans, impacts, settling doors.
  // Quiet and occasional; every sound is a question the player has to answer.
  ambT-=dt;
  if(ambT<=0){
    ambT=rand(30,65);
    const roll=Math.random();
    const farA=rand(0,TAU),farR=rand(16,26);
    const farP=new THREE.Vector3(player.pos.x+Math.cos(farA)*farR,player.floor*CFG.FH,player.pos.z+Math.sin(farA)*farR);
    if(roll<0.34)play(pick(['growl1','growl2']),{pos:farP,vol:.14,rate:0.65}); // a long moan, far away… or is it?
    else if(roll<0.54)play('clang',{pos:farP,vol:.13,ref:3.5});             // a distant impact
    else if(roll<0.74)play('creak',{pos:farP,vol:.14,ref:3,rate:0.9});     // a door settling somewhere
    else if(roll<0.85)play('scream',{pos:farP,vol:.12,rate:0.6});   // a distant scream, drawn out
    // and sometimes: nothing at all. Silence is worse.
  }
  // random ambience · strategic: the building talks
  // director scares: controlled, paced · never a constant drumbeat
  scareT-=dt;
  if(scareT<=0){
    scareT=rand(130,220);
    if(MD.jumpscares&&G.started&&!G.flags.victory&&!player.dead&&!player.down)ambientScare();
  }
}

/* one controlled scare, chosen to keep the player guessing */
function ambientScare(){
  const roll=Math.random();
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
  if(roll<0.3){
    // a figure crosses the hallway far ahead, unhurried, indifferent to you
    const px=clamp(player.pos.x+fx*11,-22,14),pz=clamp(player.pos.z+fz*11,-1.2,1.2);
    const perpX=-fz,perpZ=fx;
    const sx=clamp(px+perpX*6,-22,14),sz=clamp(pz+perpZ*6,-8,8);
    const ex=clamp(px-perpX*6,-22,14),ez=clamp(pz-perpZ*6,-8,8);
    const sp=nearFree(player.floor,sx,sz);
    const z=spawnZombie(player.floor,sp[0],sp[1],'shambler',{x0:sx-3,x1:sx+3,z0:sz-3,z1:sz+3,door:null});
    z.state='investigate';z.invest={x:ex,z:ez};z.investT=12;
    play('zstep',{pos:new THREE.Vector3(sx,player.floor*CFG.FH,sz),vol:.4,rate:0.8});
  }else if(roll<0.55){
    // footsteps approach… then nothing. No one is there.
    let dly=400;
    for(let i=1;i<=5;i++){
      const dd=9-i*1.6;
      const sxp=player.pos.x+fx*dd,szp=player.pos.z+fz*dd;
      setTimeout(()=>{if(G.started&&G.mode==='playing')play('zstep',{pos:new THREE.Vector3(sxp,player.floor*CFG.FH,szp),vol:.28+i*0.04,rate:0.85});},dly);
      dly+=i<3?520:380;
    }
    setTimeout(()=>{if(G.started)showSub(T('sub_steps'),2.5);},dly+300);
  }else if(roll<0.8){
    // the lights die for a breath
    lightsOut(player.floor,1600);
    play('whisper',{vol:.35});
  }else{
    // a door creaks somewhere near · closed, but not locked
    const cand=world.doors.filter(d=>d.f===player.floor&&!d.open&&d.canBreach());
    if(cand.length){const d=pick(cand);play('creak',{pos:d.g.position,vol:.35,ref:6,rate:0.8});}
    else play('creak',{vol:.25});
  }
}

/* ---------------- director: scripted beats (semi-scripted · never moves the player) ---------------- */
const directorDone=new Set();
function directorBeat(f){
  if(directorDone.has(f)||!G.started)return;
  directorDone.add(f);
  const scary=MD.jumpscares;
  if(f===1){
    // FIRST CONTACT: only after the player has light and has looked around a bit
    if(scary){
      setTimeout(()=>{
        if(!G.started||G.mode!=='playing'||player.floor!==1||player.dead||G.mp&&!G.host)return;
        const cand=world.doors.filter(d=>d.f===1&&!d.open&&d.canBreach()&&!occupied(d)&&!d.threat&&d.integrity===100);
        if(cand.length){
          const d=pick(cand);d.setOpen(true,true);
          const p=doorPoint(d);
          const z=spawnZombie(1,p.x+(p.z>0?1:-1)*1.2,p.z+(p.z>0?1.2:-1.2),'runner',{x0:p.x-4,x1:p.x+4,z0:2,z1:9,door:null});
          z.state='investigate';z.invest={x:z.g.position.x,z:0};z.investT=30;
          if(nearestVisibleZombieDist([z])>0)play('sting',{vol:.7});
        }
        player.shakeT=0.5;
        markDanger(1,20);
        showSub(T('sub_saw'),3);
      },20000+rand(0,15000));
    }
  }else if(f===3){
    // MR. PARK · a weak voice right by the stairwell as you arrive
    setTimeout(()=>{
      if(!G.started||G.mode!=='playing'||player.floor!==3||G.flags.parkTurned)return;
      const npc=npcByKey('park');if(!npc)return;
      const c=npc.center();
      play('hurt',{pos:new THREE.Vector3(c.x,3*CFG.FH+0.3,c.z),vol:.7,ref:16,rate:0.75});
      showSub(T('park_moan'),4);
    },1400);
  }else if(f===4){
    // the dark floor loses even its battery exit lights for a few seconds
    setTimeout(()=>{
      if(!G.started||G.mode!=='playing'||player.floor!==4)return;
      play('whisper',{vol:1});
      radio(T('radio_powerfail'));
      markDanger(4,30);
      lightsOut(4,5000,()=>play('clunk',{vol:.7}));
    },18000+rand(0,12000));
  }
}

/* ---------------- threat ring ---------------- */
const ringCtx=$('ring').getContext('2d');
const _ringLevels=new Float32Array(24),_ringCols=new Uint8Array(24);
let _ringDrawT=0,_ringLastHelp=null,_ringLastMode=null,_wpLastDisp='',_wpLastTxt='',_wpLastCol='';
function setWpDom(disp,txt='',col=''){
  const wp=$('wpText');if(!wp)return;
  if(_wpLastDisp!==disp){_wpLastDisp=disp;wp.style.display=disp;}
  if(disp!=='none'){
    if(_wpLastTxt!==txt){_wpLastTxt=txt;wp.textContent=txt;}
    if(_wpLastCol!==col){_wpLastCol=col;wp.style.color=col;}
  }
}
function drawRing(force=false){
  const now=performance.now();
  if(!force&&G.mode===_ringLastMode&&G.helpOpen===_ringLastHelp&&now-_ringDrawT<50)return;
  _ringDrawT=now;_ringLastMode=G.mode;_ringLastHelp=G.helpOpen;
  const c=ringCtx,S=280,cx=S/2,cy=S/2,R=96;
  ringCtx.clearRect(0,0,S,S);
  if(G.mode!=='playing'){setWpDom('none');return;}
  const N=24,seg=TAU/N;
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
  _ringLevels.fill(0);_ringCols.fill(0);
  for(const z of world.zombies){
    if(z.dead||z.f!==player.floor)continue;
    const dx=z.g.position.x-player.pos.x,dz=z.g.position.z-player.pos.z;
    const d=Math.hypot(dx,dz);
    if(d>11||d<0.4)continue; // short "senses" range · the dark hides them, your ears find them
    const dot=(fx*dx+fz*dz)/d,cross=fx*dz-fz*dx;
    const rel=Math.atan2(cross,dot);
    let i=Math.round(((rel+Math.PI)/TAU)*N)%N;
    let inten;
    if(z.state==='chase')inten=0.9;
    else if(z.state==='investigate')inten=0.5;
    else inten=d<6?0.3:0.15;
    if(inten>_ringLevels[i]){_ringLevels[i]=inten;_ringCols[i]=z.state==='chase'?1:0;}
  }
  // one-time explanations of the ring
  if(!G.ringTipA){for(let i=0;i<N;i++)if(_ringLevels[i]>0){G.ringTipA=1;toast(T(MD.id==='lite'?'ring_al':'ring_a'));break;}}
  if(!G.ringTipB){for(let i=0;i<N;i++)if(_ringCols[i]===1){G.ringTipB=1;toast(T(MD.id==='lite'?'ring_bl':'ring_b'));break;}}
  // objective marker (amber chevron) · only nearby, or when pointing at the stairwell
  const qt=questTarget();
  const step=schoolStep(qt);
  if (schoolGuide && G.mapId==='seowon' && (step || $('goals').style.display==='grid')) {
    refreshSchoolGuide(qt, step);
  }
  const landmark=G.helpOpen && step ? step.point : qt;
  const steering=G.helpOpen && step && landmark && !landmark.up ? guide(landmark) : landmark;
  const wd=waypointDir(steering);
  const showWp=G.helpOpen&&qt&&wd&&(step||qt.up||qt.down||wd.dist<32);
  if(!G.helpOpen){setWpDom('none');}   // the arrow is part of the help: [I]
  else if(qt&&qt.search){
    setWpDom('block',T('wp_search',{f:floorName(qt.floor)}),'#ffcf7a');
  }else if(showWp){
    const d=wd?wd.dist:0;
    if(wd){
      const ang=wd.rel-Math.PI/2;
      const R2=114,px2=cx+Math.cos(ang)*R2,py2=cy+Math.sin(ang)*R2;
      ringCtx.save();
      ringCtx.translate(px2,py2);ringCtx.rotate(ang+Math.PI/2);
      ringCtx.beginPath();ringCtx.moveTo(0,-11);ringCtx.lineTo(9,7);ringCtx.lineTo(0,3);ringCtx.lineTo(-9,7);ringCtx.closePath();
      ringCtx.fillStyle=qt.up?'rgba(255,210,63,.95)':'rgba(255,180,90,.85)';
      ringCtx.strokeStyle='rgba(0,0,0,.75)';ringCtx.lineWidth=2;
      ringCtx.fill();ringCtx.stroke();
      ringCtx.restore();
    }
    if (step && !landmark.up) setWpDom('block',step.label,'#ffcf7a');
    else if(ming&&qt.up)setWpDom('block',ming.text('stairs')+' · '+ming.text('zone'+qt.floor),'#ffcf7a');
    else if(qt.up&&!qt.down&&qt.floor>=CFG.FLOORS)setWpDom('block',T('wp_roof'),'#9fd0ff');
    else if(qt.up)setWpDom('block',T(qt.down?'wp_down':'wp_up',{f:floorName(qt.floor)}),qt.down?'#9fd0ff':'#ffd23f');
    else setWpDom('block',T('wp_here',{d:Math.round(d)}),'#ffcf7a');
  }else{setWpDom('none');}
  for(let i=0;i<N;i++){
    if(_ringLevels[i]<=0.01)continue;
    const a0=i*seg-Math.PI/2-seg*0.38,a1=i*seg-Math.PI/2+seg*0.38;
    const rgb=_ringCols[i]?MD.ringC:MD.ringW;
    ringCtx.beginPath();
    ringCtx.arc(cx,cy,R,a0,a1);
    ringCtx.strokeStyle=`rgba(${rgb},${(_ringLevels[i]*0.26).toFixed(2)})`;
    ringCtx.lineWidth=15;
    ringCtx.stroke();
    ringCtx.strokeStyle=`rgba(${rgb},${_ringLevels[i]})`;
    ringCtx.lineWidth=8;
    ringCtx.stroke();
  }
}

/* ---------------- pings ---------------- */
function addPing(x,z,f,sender){
  const m=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.05,6,24),new THREE.MeshBasicMaterial({color:0x59ff7a,depthWrite:false}));
  m.rotation.x=Math.PI/2;m.position.set(x,groundAt(x,z,groundApproxFor(f))+0.1,z);
  scene.add(m);
  pings.push({m,t:6,f});
  play('click',{vol:.5});
  if(sender)toast(T('t_ping',{n:sender,f:floorName(f)}));
}
function groundApproxFor(f){return f*CFG.FH;}
function updatePings(dt){
  for(let i=pings.length-1;i>=0;i--){
    const p=pings[i];p.t-=dt;
    p.m.material.opacity=clamp(p.t,0,1);
    p.m.material.transparent=true;
    p.m.scale.setScalar(1+Math.sin(G.time*4)*0.15);
    if(p.t<=0){scene.remove(p.m);pings.splice(i,1);}
  }
}

/* ---------------- victory: pickup → lift-off → sleep → the winner screen ---------------- */
function doVictory(){
  if(G.flags.victory)return;
  if(film?.chapter)finishFilm(film,null,true);
  G.flags.victory=true;
  if(ming){spot.intensity=0;muzzle.intensity=0;camFill.intensity=.12;}
  hushSpatial();
  setLoop('dread',0);
  clearSave();
  document.exitPointerLock&&document.exitPointerLock();
  if(G.host&&G.mp){
    if(ming)netBroadcast(makeSnapshot());
    netBroadcast({t:'ev',k:'vic'});
  }
  startEnding();
}
let ending=null;
const _eA=new THREE.Vector3(),_eB=new THREE.Vector3();
const smooth01=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};
function startEnding(){
  if(ming){
    extractProg=1;
    if(!openVillage())ming.state.hold=ROOF.HOLD;
    if(!ming.board)return showVictory();
    G.uiLock='ending';document.body.classList.add('cine');
    $('subtitle').textContent='';
    ending=ming.board(playerBody,vm);
    return;
  }
  const ex=world.extract,h=world.heli;
  if(!ex||!h||typeof getComputedStyle!=='function'){showVictory();return;}   // (headless tests: straight to the result)
  camera.getWorldDirection(_eA);
  const je=companion();
  if(je)G.flags.jieunEscaped=true;
  // Keep the landing over the paint regardless of the last player view.
  const fwd=new THREE.Vector3(_eA.x,0,_eA.z);if(fwd.lengthSq()<1e-4)fwd.set(0,0,-1);fwd.normalize();
  const eye=camera.position;
  ending={t:0,sub:0,from:eye.clone(),look0:eye.clone().addScaledVector(_eA,6),fwd,
    hover:new THREE.Vector3(ex.x,ex.y+5.2,ex.z),je,
    fly:new THREE.Vector3(-0.55,0,-0.83),lift:null};
  subQ.length=0;subT=0;$('subtitle').innerHTML='';
  G.uiLock='ending';
  if($('giveHint')){$('giveHint').style.display='none';$('giveHint')._t='';}
  try{document.body.classList.add('cine');}catch(_){}
  const c=$('cine');if(c){c.style.display='block';$('cineFade').style.opacity=0;$('lidT').style.height=$('lidB').style.height='0%';$('cineSkip').textContent=T('end_skip');}
  $('giveMed')&&($('giveMed').style.display='none');
  setLoop('chopper',1);
  const [headline,teaser]=T('outbreak').split(' · ');
  $('outbreakTitle').textContent=MD.sky==='night'?headline:'';
  $('outbreakNext').textContent=MD.sky==='night'?teaser:'';
  $('outbreak').style.opacity=0;
  // a rope ladder under the helicopter
  if(!h.ladder){
    const lad=new THREE.Group(),rm=new THREE.MeshStandardMaterial({color:0x8a7a5a,roughness:1});
    for(const sx of [-0.22,0.22]){const r=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,3.6,5),rm);r.position.set(sx,-1.8,0);lad.add(r);}
    for(let i=0;i<9;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.46,8).rotateZ(Math.PI/2),rm);s.position.set(0,-0.3-i*0.38,0);lad.add(s);}
    lad.position.set(0,-0.6,0.6);lad.visible=false;h.g.add(lad);h.ladder=lad;
  }
  if(!h.nav){ // navigation markers only
    const nm=c=>new THREE.MeshBasicMaterial({color:c});
    const lens=new THREE.SphereGeometry(.07,8,6);
    const red=new THREE.Mesh(lens,nm(0xff2020)),grn=new THREE.Mesh(lens,nm(0x20ff60));
    red.position.set(.65,h.loaded ? .08:-1,h.loaded ? .96:1.5);
    grn.position.copy(red.position);grn.position.z*=-1;
    const bcn=new THREE.Mesh(lens,nm(0xff3020));bcn.position.set(.2,h.loaded?-.54:-2.5,0);
    const wht=new THREE.Mesh(lens,nm(0xffffff));wht.position.set(-5.6,h.loaded?1.62:.32,0);
    h.g.add(red,grn,bcn,wht);h.nav={wht,bcn};
  }
  if(vm)vm.visible=false;   // no gun in your hands on the way out
  if(MAT.heli){MAT.heli.emissive.setHex(0x2a3a2c);MAT.heli.emissiveIntensity=1;}   // readable against the night sky
  if(world.roofGroup)world.roofGroup.visible=true;
}
function endSub(key){showSub('<i>'+T(key+(MD.id==='lite'&&I18N.en[key+'l']?'l':''))+'</i>',4.2,true);}
function boardCabin(E,h){
  E.boarded=true;
  playerBody.g.visible=false;
  let count=player.dead||player.spec?0:1;
  for(const r of net.remotes.values()){
    if(r.vis?.parts?.g)r.vis.parts.g.visible=false;
    if(!r.dead&&!r.spec)count++;
  }
  count=clamp(count+Number(!!E.je),1,4);
  const seats=h.cabin=new THREE.Group();
  seats.name='Rescued survivors';
  // The airframe has a solid cabin wall. Inset the figures between a
  // dark doorway backing and the lower sill, on the visible starboard side.
  seats.position.set(-.35,h.loaded?.03:-.65,h.loaded?1.02:1.52);
  h.g.add(seats);
  const dark=new THREE.MeshBasicMaterial({color:0x10151f});
  const rim=new THREE.MeshBasicMaterial({color:0x364154});
  const amber=new THREE.MeshBasicMaterial({color:0xffad68});
  const skin=new THREE.MeshBasicMaterial({color:0xb57550});
  const hair=new THREE.MeshBasicMaterial({color:0x161522});
  const cube=new THREE.BoxGeometry(),round=new THREE.SphereGeometry(.5,12,8);
  function part(parent,mat,x,y,z,w,height,depth,geo=cube){
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.scale.set(w,height,depth);parent.add(mesh);
    return mesh;
  }
  part(seats,dark,0,0,-.09,2.12,1.23,.08);
  part(seats,amber,0,.59,0,2.08,.03,.08);
  part(seats,rim,0,-.55,.22,2.14,.09,.62);
  for(const x of [-1.04,1.04])part(seats,rim,x,0,0,.044,1.19,.09);
  for(let i=0;i<count;i++){
    const passenger=new THREE.Group();
    passenger.position.x=(i-(count-1)/2)*.49;
    seats.add(passenger);
    const seated=V2.spawnCharacter({look:'survivor',girl:!!(i%2)});
    if(seated?.bones.Thigh_L&&seated.bones.Shin_L){
      const {bones,g}=seated;
      // Pose the bind skeleton once, feet resting on the sill, hands on knees.
      g.rotation.y=Math.PI;
      g.scale.setScalar(.78);
      g.position.set(0,0,.04);
      for(const side of ['L','R']){
        bones['Thigh_'+side].rotation.x=-1.49;
        bones['Shin_'+side].rotation.x=1.59;
        bones['UpperArm_'+side].rotation.x=-.36;
        bones['ForeArm_'+side].rotation.x=-.62;
      }
      bones.Head.rotation.set(.17,i%2?.15:-.12,0);
      for(const m of seated.flashMats){
        m.emissive?.setHex(0xffc19a);m.emissiveIntensity=.42;
      }
      // Measure the seated pose before parenting, in cabin-local coordinates.
      // The two rigs have different leg lengths and bind-pose offsets.
      g.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(g,true);
      g.position.y=-.502-bounds.min.y;
      passenger.add(g);
      continue;
    }
    const coat=new THREE.MeshBasicMaterial({color:i%2?0x753b38:0x304460});
    part(passenger,coat,0,-.04,.035,.41,.6,.28,round);
    part(passenger,skin,0,.29,.1,.24,.29,.23,round);
    part(passenger,hair,0,.376,.065,.275,.2,.26,round);
    for(const side of [-1,1]){
      part(passenger,coat,.18*side,-.09,.14,.105,.4,.12,round).rotation.x=-.48;
      part(passenger,dark,.1*side,-.31,.16,.17,.16,.4,round);
      part(passenger,hair,.1*side,-.5,.29,.14,.39,.15,round).rotation.x=.16;
      part(passenger,skin,.17*side,-.245,.23,.1,.12,.1,round);
    }
  }
}
function updateEnding(dt){
  if(ming){vm.visible=false;playerBody.g.visible=false;return ming.ending(ending,dt);}
  const E=ending,h=world.heli,ex=world.extract;
  E.t+=dt;const t=E.t,night=MD.sky==='night';
  if(t>=5.4&&!E.boarded)boardCabin(E,h);
  if(t>=7.6&&scene.fog)scene.fog.density=lerp(MD.fogD,.0055,smooth01((t-7.4)/3.2));
  world.cityClock.value=G.time+t;
  if(h.rotor)h.rotor.rotation.y+=dt*24;
  if(h.tailRotor)h.tailRotor.rotateY(dt*34);
  h.nav.wht.visible=(t*1.2)%1<0.12;h.nav.bcn.visible=(t*0.9+0.5)%1<0.5;
  updateRoofSignal(ex,dt);
  updateFlares(dt,G.time+t);
  if(camFill)camFill.intensity=t>3.9&&t<7.6?2.5:0;
  // the story, line by line
  const SUBS=[[0.4,'end_1'],[4.2,'end_2'],[8.4,E.je?'end_3j':(G.flags.jieunKilled?'end_3k':'end_3n')],...(night?[]:[[13.6,'end_4'],[18.6,'end_5']])];
  while(E.sub<SUBS.length&&t>=SUBS[E.sub][0]){endSub(SUBS[E.sub][1]);E.sub++;}
  updateSub(dt);
  // the helicopter: down to the roof, wait, then up and away over the city
  if(t<7.6){h.g.position.lerp(E.hover,Math.min(1,dt*1.4));if(t>2.2)h.ladder.visible=true;}
  else{
    if(!E.lift){E.lift=h.g.position.clone();h.ladder.visible=false;}
    const k=t-7.6;
    h.g.position.set(E.lift.x+E.fly.x*k*k*0.55,E.lift.y+k*1.7+k*k*0.1,E.lift.z+E.fly.z*k*k*0.55);
    h.g.rotation.y+=angDiff(h.g.rotation.y,Math.atan2(-E.fly.z,E.fly.x))*Math.min(1,dt*0.8);
    h.g.rotation.z=Math.sin(t*0.7)*0.04;
  }
  aimRoofSpot(h,ex,dt,clamp(1-(t-8)/2,0,1));
  const hp=h.g.position,fade=$('cineFade');
  if(E.je&&t>5.2&&E.je.parts.g.visible){E.je.parts.g.visible=false;E.je.label.visible=false;if(E.je.bar)E.je.bar.visible=false;}   // she climbs up after you
  if(t<3.9){                                   // you look up at it
    _eB.copy(E.look0).lerp(_eA.set(hp.x,hp.y-0.6,hp.z),smooth01(t/2.4));
    camera.position.copy(E.from);camera.position.y+=Math.sin(t*19)*0.012;
    camera.lookAt(_eB);
  }else if(t<7.6){                             // hauled up the ladder, the roof falling away beneath you
    const k=smooth01((t-3.9)/3.5);
    const tx=E.hover.x-E.fwd.x*1.3,ty=E.hover.y-2.4,tz=E.hover.z-E.fwd.z*1.3;   // up the ladder, to the door
    camera.position.set(lerp(E.from.x,tx,k),lerp(E.from.y,ty,Math.pow(k,1.3)),lerp(E.from.z,tz,k));
    camera.position.x+=Math.sin(t*2.3)*0.08*(1-k);
    _eB.set(hp.x,hp.y-1,hp.z).lerp(_eA.set(E.from.x-E.fwd.x*3,CFG.ROOF_Y,E.from.z-E.fwd.z*3),smooth01((t-4.4)/2.2));   // then down: the roof falling away
    camera.lookAt(_eB);
    if(fade)fade.style.opacity=clamp((t-6.8)/0.7,0,1);
  }else if(t<11.4){
    // Track the door as the helicopter banks, leaving the pad in the lower frame.
    const k=smooth01((t-7.6)/3.8);
    const yaw=h.g.rotation.y+.32-.42*k;
    camera.position.set(hp.x+Math.sin(yaw)*(8.1+k*3),hp.y+2.6+k*2,hp.z+Math.cos(yaw)*(8.1+k*3));
    camera.lookAt(_eB.copy(hp).lerp(_eA.set(ex.x,CFG.ROOF_Y,ex.z),.31));
    if(fade)fade.style.opacity=clamp(1-(t-7.6)/.8,0,1);
  }else{
    const bank=smooth01((t-11.4)/5.4);
    // Shoot from the open side, excluding our own airframe from the reverse shot.
    h.g.visible=false;
    camera.position.set(hp.x+1.75*Math.sin(h.g.rotation.y),hp.y-.35,hp.z+1.75*Math.cos(h.g.rotation.y));
    camera.lookAt(_eA.set(34-bank*20,bank*9,-23+bank*7));
    camera.rotateZ(-.085*Math.sin(bank*Math.PI));
    if(!E.muffled){
      E.muffled=true;
      setLoop('chopper',night?.21:.4);
      // The exterior shell now covers the hidden classrooms.
      for(let f=0;f<CFG.FLOORS;f++)world.levels[f].visible=false;
    }
    if(night&&!E.siren&&t<16.8&&AUD.R.siren_far_v4){
      E.siren=true;spatialAudio.siren({x:13,y:1.9,z:-21});
    }
    if(t>16.8&&!E.quiet){E.quiet=true;setLoop('chopper',.12);}
    const close=night?smooth01((t-17.2)/1.6):smooth01((t-14)/5.8);
    if(fade)fade.style.opacity=smooth01((close-.72)/.28);
    const pct=close*51+'%';
    $('lidT').style.height=pct;$('lidB').style.height=pct;
    if(night){
      if(!E.beat&&t>16.9){E.beat=true;play('heart',{vol:.35,rate:.8,force:true});}
      if(!E.lastBeat&&t>18.2){E.lastBeat=true;play('heart',{vol:.25,rate:.75,force:true});}
      if(t>=18.8){
        if(!E.card){
          E.card=true;subQ.length=0;subT=0;$('subtitle').innerHTML='';
          setLoop('chopper',0);
        }
        $('outbreak').style.opacity=smooth01((t-18.8)/.48)*(1-smooth01((t-21.94)/.26));
      }
    }
  }
  if(t>22.2)showVictory();
}
function skipEnding(){if(ending&&ending.t>1){if(openVillage())ming.ending(ending,11);else showVictory();}}
function showVictory(endingSummary){
  if(ending)hushSpatial();
  ending=null;
  G.uiLock=null;
  try{document.body.classList.remove('cine');}catch(_){}
  const c=$('cine');if(c)c.style.display='none';
  setLoop('chopper',0);
  play('win',{vol:1,force:true});
  const lite=MD.id==='lite';
  if($('vicH'))$('vicH').textContent=T('vic_h');
  if($('vicP'))$('vicP').textContent=T(lite?'vic_subl':'vic_sub');
  if(ming){
    $('vicH').textContent=ming.text?.('end')??CAMPAIGNS[G.mapId].title;
    $('vicP').textContent=openVillage()?(endingSummary||ming.text('result'+ming.state.endingChoice)):ming.text('zone5');
    $('vicArt').style.display='none';
  }else if($('vicArt')){
    const jeSaved=!!(G.flags.jieunEscaped||companion());
    $('vicArt').src=lite?'assets/v2/webtoon/ending_liftoff.jpg':(jeSaved?'assets/v2/webtoon/ending_duo.jpg':(G.mp?'assets/v2/webtoon/ending_liftoff.jpg':'assets/v2/webtoon/ending_solo.jpg'));
  }
  let je='';
  if(G.flags.jieunFound){
    const k=G.flags.jieunKilled?'je_killed':(G.flags.jieunDead?(lite?'je_out':'je_turned'):((G.flags.jieunEscaped||companion())?'je_saved':'je_left'));
    je=T('st_je')+'<b>'+T(k)+'</b><br>';
  }
  $('vicStats').innerHTML=
    T('st_time')+'<b>'+fmtTime(G.time)+'</b><br>'+
    (lite?T('st_killsl'):T('st_kills'))+'<b>'+G.stats.kills+'</b><br>'+
    T('st_down')+'<b>'+G.stats.deaths+'</b><br>'+je+
    (G.mp?T('st_squad',{n:1+net.remotes.size}):T('st_solo'));
  $('victory').style.display='flex';
}
let hudT=0;
function awareness(id,p,f,flags,owner){
  const room=roomAt(f,p);
  let alert=room?.doors.some(d=>d.threat),inside=false;
  for(const a of world.zombies){
    if(a.dead||a.f!==f)continue;
    if(a.visibleTargets?.get(id)?.time===G.time){owner.hideRoom=null;return 'spotted';}
    if(a.evidence?.target===id&&G.time-a.evidence.time<(a.evidence.door?22:5)||
       a.suspicion?.target===id&&G.time-a.suspicion.time<3)alert=true;
    if(room&&roomAt(f,a.g.position)===room)inside=true;
  }
  if(alert||!room||inside||(flags&3)!==2||room.doors.some(d=>d.open)||G.time-owner.noiseAt<1){
    owner.hideRoom=null;
    return alert?'alert':'';
  }
  if(owner.hideRoom!==room){owner.hideRoom=room;owner.hideSince=G.time;}
  return G.time-owner.hideSince>=1?'hidden':'';
}
let _stealthT=0,_lastIntegHidden=null,_lastIntegCls='',_lastIntegW='';
function stealthTick(dt=0){
  if(player.dead||player.down||player.spec)player.hideRoom=null;
  _stealthT-=dt;
  const runAware=_stealthT<=0||player._lastCrouch!==player.crouch||player._lastOn!==player.on||player._lastFl!==player.floor;
  if(runAware){
    _stealthT=0.065;
    player._lastCrouch=player.crouch;player._lastOn=player.on;player._lastFl=player.floor;
    if(!G.mp||G.host){
      humans((id,p,f,flags,owner)=>{
        if(id==='jieun')return;
        owner.awareness=awareness(id,p,f,flags,owner);
      });
    }
  }
  const room=roomAt(player.floor,player.pos);
  const active=!player.dead&&!player.down&&!player.spec;
  let state=active?player.awareness:'';
  if(state==='hidden'&&(!player.crouch||player.on||!room||room.doors.some(d=>d.open)||G.time-player.noiseAt<1))state='';
  const badge=$('stealth');
  const style=state?'is-'+state:'',label=state?T('stealth_'+state):'';
  if(badge.className!==style)badge.className=style;
  if($('stealthLabel').textContent!==label)$('stealthLabel').textContent=label;
  let nearest=null,score=Infinity;
  if(active)for(const d of world.doors){
    if(d.f!==player.floor||!d.threat&&!(G.time-d.breachAt<1.6))continue;
    const q=doorPoint(d),d2=dist2(q.x,q.z,player.pos.x,player.pos.z);
    if((room?room.key===d.room:d2<36)&&d2<score){nearest=d;score=d2;}
  }
  const integ=$('integrity'),wantHidden=!nearest;
  if(_lastIntegHidden!==wantHidden){_lastIntegHidden=wantHidden;integ.hidden=wantHidden;}
  if(nearest){
    const cls=nearest.integrity<=34?'critical':'';
    if(_lastIntegCls!==cls){_lastIntegCls=cls;integ.className=cls;}
    const text=nearest.broken?T('door_breach'):T('door_hold',{hp:nearest.integrity});
    if($('integrityLabel').textContent!==text)$('integrityLabel').textContent=text;
    const wStr=nearest.integrity+'%';
    if(_lastIntegW!==wStr){_lastIntegW=wStr;$('integrityFill').style.width=wStr;}
  }
}
function hudTick(dt){
  stealthTick(dt);
  updateChoice(dt);
  hudT-=dt;
  if(hudT<=0){hudT=0.12;hudStats();updateGiveMedBtn();if(G.mp)voiceTick();}
}

/* =====================================================================
   SECTION F · NETWORKING · MENUS · MAIN LOOP
===================================================================== */
let NETAPPLY=false;
function netEv(fn){NETAPPLY=true;try{fn();}finally{NETAPPLY=false;}}
function netSend(msg){if(NETAPPLY)return;if(net.con&&net.con.open)net.con.send(msg);}
function netBroadcast(msg){if(NETAPPLY)return;for(const c of net.conns)if(c.open)c.send(msg);}
const net={chapters:[],peer:null,con:null,conns:[],remotes:new Map(),code:null,ready:false,posT:0,snapT:0,cid:1};
// Keep the peer capability probe off the single-player startup path.
let peerLoad;
function loadPeer(){
  if(typeof Peer!=='undefined')return Promise.resolve();
  return peerLoad??=new Promise(resolve=>{
    const script=document.createElement('script');script.src='js/vendor/peerjs.min.js';
    script.onload=resolve;script.onerror=()=>{peerLoad=null;resolve();};
    document.head.appendChild(script);
  });
}
const PEER_OPTS={debug:0,config:{iceServers:[
  {urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302','stun:stun.miwifi.com:3478']}
]}};
const RELAY_AFTER_MS=3500,CONNECT_LIMIT_MS=12000;
let mqttLoader;
function loadRelay(){
  if(typeof mqtt!=='undefined')return Promise.resolve();
  return mqttLoader??=new Promise((resolve,reject)=>{
    const urls=['./js/vendor/mqtt.min.js'];
    function next(){
      if(!urls.length){mqttLoader=null;reject(new Error('MQTT unavailable'));return;}
      const script=document.createElement('script');
      const timer=setTimeout(fail,2500);
      function fail(){clearTimeout(timer);script.onload=script.onerror=null;script.remove();next();}
      script.src=urls.shift();script.onerror=fail;
      script.onload=()=>{clearTimeout(timer);resolve();};
      document.head.appendChild(script);
    }
    next();
  });
}

/* ---- RELAY: when two computers can't talk directly (VPN / proxy apps in TUN mode, campus Wi-Fi that
   isolates devices, strict NAT), all co-op traffic goes through a free public MQTT broker over secure
   WebSocket instead. That is plain HTTPS-like traffic, so it passes through VPNs and proxies.
   Slower than direct (~0.1–0.3 s), so snapshots are thinned; the game itself does not change.
   Note: public brokers are unauthenticated · only game state travels, keyed by the room code. */
const RELAY_BROKERS=['wss://broker-cn.emqx.io:8084/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const RELAY_ROOT=(globalThis.__FORCE_MAP__==='jiangshi'?'sixth-passenger/v1/':'rooftop-escape/v1/');
const relayClients=[];
async function relayConnect(url){
  await loadRelay();
  return new Promise((res,rej)=>{
    if(typeof mqtt==='undefined'){rej(new Error('no mqtt'));return;}
    let done=false,c;
    try{c=mqtt.connect(url,{connectTimeout:2800,reconnectPeriod:2000,keepalive:20,clean:true,clientId:'re_'+Math.random().toString(16).slice(2,12)});}
    catch(e){rej(e);return;}
    const fin=(ok,v)=>{if(done)return;done=true;if(ok)res(c);else{try{c.end(true);}catch(_){}rej(v);}};
    c.once('connect',()=>fin(true));
    c.once('error',e=>fin(false,e));
    setTimeout(()=>fin(false,new Error('timeout')),3100);
  });
}
/* looks like a PeerJS DataConnection (open · send · on('data'|'close')), so the game code doesn't care */
class RelayConn{
  constructor(client,outTopic,me){
    this.client=client;this.out=outTopic;this.me=me;this.open=true;this.relay=true;this.h={};
    this.last=performance.now();this.snapAt=0;this.posAt=0;
    this.tick=performance.now();
    this.pingT=setInterval(()=>{
      if(!this.open)return;
      const now=performance.now();
      if(now-this.tick>5000)this.last=now;   // WE were frozen (loading the world), not them: don't count it
      this.tick=now;
      this._pub({t:'_ping'},0);
      if(now-this.last>25000)this.close(true);   // nothing heard for 25 s: gone
    },2500);
  }
  on(ev,fn){(this.h[ev]=this.h[ev]||[]).push(fn);return this;}
  emit(ev,a){for(const f of (this.h[ev]||[]))f(a);}
  _pub(msg,qos){this.seq=(this.seq||0)+1;try{this.client.publish(this.out,JSON.stringify({f:this.me,s:this.seq,d:msg}),{qos});}catch(_){}}
  seen(s){if(!s)return false;this.got=this.got||new Set();if(this.got.has(s))return true;this.got.add(s);if(this.got.size>400)this.got.delete(this.got.values().next().value);return false;}
  send(msg){
    if(!this.open)return;
    const now=performance.now();
    if(msg&&msg.t==='snap'){if(now-this.snapAt<160)return;this.snapAt=now;this._pub(msg,0);return;}   // ~6 Hz is plenty
    if(msg&&msg.t==='pos'){
      // Hold edges must survive position throttling and relay packet loss.
      if(msg.override&&msg.override!=='held'){this._pub(msg,1);return;}
      if(now-this.posAt<90)return;
      this.posAt=now;this._pub(msg,0);return;
    }
    if(msg&&msg.t==='vo'){this._pub(msg,0);return;}
    this._pub(msg,1);   // events, chat, lobby: delivered at least once
  }
  recv(d){
    this.last=performance.now();
    if(!d||d.t==='_ping')return;
    if(d.t==='_bye'){this.close(false);return;}
    this.emit('data',d);
  }
  close(sayBye=true){
    if(!this.open)return;
    if(sayBye)this._pub({t:'_bye'},0);
    this.open=false;clearInterval(this.pingT);
    this.emit('close');
  }
}
/* host: listen on every broker we can reach, so a guest on any of them finds the room */
function relayHost(code){
  const inTopic=RELAY_ROOT+code+'/h';
  // Regional endpoints may share a broker cluster and deliver the same hello.
  const guests=new Map();
  for(const url of RELAY_BROKERS){
    relayConnect(url).then(c=>{
      if(!G.host||net.hostCode!==code){try{c.end(true);}catch(_){}return;}
      relayClients.push(c);
      c.subscribe(inTopic,{qos:1},(err,granted)=>{
        if(!err&&granted?.[0]?.qos<128)hostReady(code);
      });
      c.on('message',(topic,buf)=>{
        let m;try{m=JSON.parse(buf.toString());}catch(_){return;}
        if(!m||!m.f||!m.d)return;
        let con=guests.get(m.f);
        if(!con||!con.open){
          if(m.d.t!=='hello')return;
          con=new RelayConn(c,RELAY_ROOT+code+'/g/'+m.f,'H');guests.set(m.f,con);
          con.on('close',()=>guests.delete(m.f));
          acceptConn(con);
        }
        if(!con.seen(m.s))con.recv(m.d);
      });
    }).catch(()=>{});
  }
}
/* guest: try each broker in turn · say hello, wait for the host's welcome */
async function relayJoin(code,tok,onUp){
  for(const url of RELAY_BROKERS){
    const gid=Math.random().toString(36).slice(2,10);
    if(net.joinTok!==tok||net.ready)return;
    let c;try{c=await relayConnect(url);}catch(_){continue;}
    if(net.joinTok!==tok||net.ready){try{c.end(true);}catch(_){}return;}
    const con=new RelayConn(c,RELAY_ROOT+code+'/h',gid);
    const welcomed=await new Promise(res=>{
      const timer=setTimeout(()=>res(false),2200);
      c.subscribe(RELAY_ROOT+code+'/g/'+gid,{qos:1},err=>{
        if(err||!con.open||net.joinTok!==tok){res(false);return;}
        c.on('message',(topic,buf)=>{let m;try{m=JSON.parse(buf.toString());}catch(_){return;}if(m&&m.d&&!con.seen(m.s))con.recv(m.d);});
        con.on('data',d=>{if(d&&d.t==='welcome'){clearTimeout(timer);con.welcome=d;res(true);}});
        con.send(guestHello(code));

      });
    });
    if(welcomed&&net.joinTok===tok&&!net.ready){relayClients.push(c);onUp(con);return;}
    con.close();try{c.end(false);}catch(_){}
  }
  if(net.joinTok===tok&&!net.ready&&!net.peer)failRoom(T('msg_p2pfail'));
}
addEventListener('pagehide',()=>{   // tell the other side at once instead of letting it time out
  for(const c of net.conns)if(c.relay)c.close(true);
  if(net.con&&net.con.relay)net.con.close(true);
});

function genCode(){const cs='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=cs[irand(0,cs.length-1)];return s;}
function menuMsg(t){$('menuMsg').textContent=t;}

function hostReady(code){
  if(net.ready||net.hostCode!==code)return;
  clearTimeout(net.deadline);net.ready=true;net.code=code;$('lobbyCode').textContent=code;showLobby();
}
function acceptConn(con){
  net.conns.push(con);
  con.on('error',()=>con.close());
  con.on('data',d=>onData(d,con));
  con.on('close',()=>{
    net.conns=net.conns.filter(c=>c!==con);
    if(con.meta){const r=net.remotes.get(con.meta.id);if(r&&r.vis)r.vis.remove();net.remotes.delete(con.meta.id);ferry?.disconnect(con.meta.id);}
    refreshLobby();netBroadcast({t:'lobby',mapId:G.mapId,names:lobbyNames()});
  });
}
// A lobby welcome is not a start receipt. Reconcile missed control messages
// independently of best-effort position snapshots, including after a tab sleeps.
const joinCopy={
  en:['Connected · Host has not started','Host is watching the opening film','Loading spawn','Building the school','Syncing with host','No response from host','Rejoin room','Host is loading the school'],
  id:['Terhubung · Host belum mulai','Host sedang menonton film pembuka','Memuat area awal','Menyiapkan sekolah','Sinkronisasi dengan host','Host belum merespons','Gabung ulang','Host sedang memuat sekolah'],
  vi:['Đã kết nối · Chủ phòng chưa bắt đầu','Chủ phòng đang xem phim mở đầu','Đang tải khu vực đầu','Đang dựng trường học','Đang đồng bộ với chủ phòng','Chủ phòng chưa phản hồi','Vào lại phòng','Chủ phòng đang tải trường học'],
  zh:['已连接 · 房主尚未开始','房主正在观看开场影片','正在加载起点','正在构建学校','正在同步房主进度','房主未响应','重新加入','房主正在加载学校']
};
const stageName=i=>(joinCopy[LANG]||joinCopy.en)[i];
function joinStatus(){
  if(!IS_BROWSER||G.host||!net.ready||ancient())return;
  const idle=performance.now()-net.replyAt;
  const target=net.syncing?$('v2LoadTxt'):$('btnStart');
  if(!net.syncing&&(film||bootToken||G.started))return;
  target.textContent=stageName(idle>8500?5:net.syncing?(net.hostBuilding?7:4):net.start?1:0);
  let retry=$('retryJoin');
  if(!retry){
    retry=document.createElement('button');
    retry.id='retryJoin';retry.className='btn';retry.type='button';
    retry.onclick=()=>{
      try{sessionStorage.setItem('nightfall.rejoin',net.code);}catch{ $('btnLobbyLeave').click();return; }
      location.reload();
    };
  }
  retry.textContent=stageName(6);
  retry.style.display=idle>8500||performance.now()-net.phaseAt>15000?'block':'none';
  if(target.nextElementSibling!==retry)target.after(retry);
}
function pollStart(){
  clearInterval(net.poll);
  if(!IS_BROWSER||G.host)return;
  net.phaseAt=net.replyAt=performance.now();
  net.poll=setInterval(()=>{
    if(!net.ready||G.host||G.started){clearInterval(net.poll);return;}
    if(ancient())return;
    if(net.syncing)netSend({t:'world',run:G.seed});
    else if(!net.launched)netSend({t:'phase'});
    joinStatus();
  },1500);
  joinStatus();
}
function resetRoom(){
  clearInterval(net.poll);
  net.syncing=net.synced=net.hostBuilding=false;
  if(IS_BROWSER)$('retryJoin')?.remove();
  clearTimeout(net.deadline);
  net.hostCode=net.joinTok=null;
  const old=net.peer;
  net.peer=net.con=null;
  net.ready=net.viaRelay=net.launched=false;net.lever=0;
  net.start=null;net.chapters.length=0;net.mySlot=null;
  old?.destroy();
  for(const c of relayClients.splice(0))c.end(true);
}
function failRoom(message){
  resetRoom();
  G.mp=false;
  $('lobby').style.display='none';$('menu').style.display='flex';
  menuMsg(message);
}
function hostRoom(){
  resetRoom();
  const code=genCode();
  G.mp=true;G.host=true;G.myId='H';G.myName=getName();
  net.hostCode=code;
  menuMsg(T('msg_creating'));
  const live=()=>net.hostCode===code;
  net.deadline=setTimeout(()=>{if(live()&&!net.ready)failRoom(T('msg_neterr',{e:'timeout'}));},CONNECT_LIMIT_MS);
  function listen(attempt){
    if(!live())return;
    let peer;
    try{peer=net.peer=new Peer('zfesc-'+code,PEER_OPTS);}catch{return;}
    const active=()=>live()&&net.peer===peer;
    const retry=()=>{
      if(!active()||peer.open||net.conns.some(c=>!c.relay))return;
      net.peer=null;peer.destroy();
      if(!attempt)setTimeout(()=>listen(1),200);
    };
    setTimeout(retry,RELAY_AFTER_MS);
    peer.on('open',()=>{if(active())hostReady(code);});
    peer.on('error',e=>{
      if(!active())return;
      if(e.type==='unavailable-id'&&!net.ready){hostRoom();return;}
      retry();
    });
    // Losing signaling does not invalidate already open data channels.
    peer.on('disconnected',()=>{
      if(!active()||peer.destroyed)return;
      setTimeout(()=>{if(active()&&peer.disconnected&&!peer.destroyed)peer.reconnect();},800);
    });
    peer.on('connection',con=>{if(active())acceptConn(con);});
  }
  listen(0);
  relayHost(code);
}
// Keep a per-tab receipt for this room only. A refresh can outrun the old
// RTC close event. Never identify another player by their display name.
function guestHello(code){
  const hello={t:'hello',name:G.myName};
  try{
    const last=JSON.parse(sessionStorage.getItem('nightfall.seat'));
    if(last?.code===code)hello.resume=last.receipt;
  }catch{}
  return hello;
}
function joinRoom(code){
  resetRoom();
  const tok=net.joinTok={};
  const live=()=>net.joinTok===tok;
  menuMsg(T('msg_connecting',{c:code}));
  net.deadline=setTimeout(()=>{if(live()&&!net.ready)failRoom(T('msg_p2pfail'));},CONNECT_LIMIT_MS);
  const hostGone=()=>{
    if(!live())return;
    if(!G.started){
      if(film)finishFilm(film,null,true);
      bootToken=null;$('fade').style.opacity='0';$('v2Load')?.classList.add('hidden');
      failRoom(T('msg_hostclosed'));return;
    }
    toast(T('t_disc'));location.reload();
  };
  const goRelay=()=>{
    if(!live()||net.ready||tok.relay)return;
    tok.relay=true;
    // Keep an in-flight ICE negotiation alive until a broker actually answers.
    menuMsg(T('msg_relay'));
    relayJoin(code,tok,con=>{
      if(!live())return;
      const old=net.peer;net.peer=null;old?.destroy();
      net.con=con;net.viaRelay=true;
      con.on('data',d=>{if(live()&&d&&d.t!=='welcome')onData(d,con);});
      con.on('close',hostGone);
      onData(con.welcome,con);
    });
  };
  setTimeout(goRelay,RELAY_AFTER_MS);
  function connect(attempt){
    if(!live()||net.ready)return;
    let peer;
    // Supply our own random ID to avoid a separate HTTP round trip to /id.
    try{peer=net.peer=new Peer('zfguest-'+genCode()+genCode(),PEER_OPTS);}catch{goRelay();return;}
    const direct=()=>live()&&net.peer===peer;
    const retry=()=>{
      if(!direct()||net.ready)return;
      net.peer=net.con=null;peer.destroy();
      if(attempt){goRelay();return;}
      menuMsg(T('msg_retry'));setTimeout(()=>connect(1),350);
    };
    peer.on('open',()=>{
      if(!direct()||net.con)return;
      const con=net.con=peer.connect('zfesc-'+code,{reliable:true});
      if(!con){retry();return;}
      con.on('open',()=>{if(direct())con.send(guestHello(code));});
      con.on('data',d=>{if(direct())onData(d,con);});
      const lost=()=>{if(direct())net.ready?hostGone():retry();};
      con.on('close',lost);con.on('error',lost);
    });
    peer.on('error',retry);
    if(!attempt)setTimeout(()=>{if(!peer.open)retry();},2800);
  }
  connect(0);
}
function lobbyNames(){return [G.myName,...[...net.remotes.values()].map(r=>r.name)];}
function surfacePacket(p,grounded=true){
  const s=world.terrain.sample(p.x,p.z);
  return {x:p.x,z:p.z,y:grounded?s.y:p.y,surfaceId:s.surfaceId,grounded};
}
function sendPosition(override){
  netSend({t:'pos',fv:2,ammo:INV.ammo,x:+player.pos.x.toFixed(2),y:+player.pos.y.toFixed(2),z:+player.pos.z.toFixed(2),
    ...(world.terrain?surfacePacket(player.pos,player.grounded):{}),
    p:+player.pitch.toFixed(2),yaw:+player.yaw.toFixed(2),f:player.floor,fl:flagsBits(),pry:holdAct?.lock&&override!=='cancel'?holdAct.id:null,hp:player.hp|0,override,cam:selectedCamera()});
}
// Track the guest's continuous hold against host time and the same reach test.
// Only Gate.setOpen broadcasts the result, including to the requesting guest.
function observeOverride(r,phase){
  const now=performance.now();
  if(!overrideReady()||r.dead||r.down||r.spec||!atOverride(r,r.f,r.yaw)){
    r.override=null;return;
  }
  if(phase==='start'){r.override={start:now,last:now,observed:0};return;}
  const h=r.override;
  if(!h||h.finished)return;
  // Ignore long frame stalls when crediting hold time. Require fresh, in-range
  // samples throughout and reject releases or a finish without a sustained hold.
  if(!['held','finish'].includes(phase)){r.override=null;return;}
  h.observed+=Math.min(250,now-h.last);
  h.last=now;
  if(phase!=='finish')return;
  if(h.observed<OVERRIDE_SECONDS*1000-200){r.override=null;return;}
  h.finished=true;
  const remaining=h.start+OVERRIDE_SECONDS*1000-now;
  const finish=()=>{
    if(net.remotes.get(r.id)!==r||r.override!==h)return;
    r.override=null;
    if(overrideReady()&&!r.dead&&!r.down&&!r.spec&&atOverride(r,r.f,r.yaw))commitOverride(true);
  };
  // A shorter return trip for the final packet can compress the observed interval.
  if(remaining<=0)finish();
  else if(remaining<=200)setTimeout(finish,remaining);
  else r.override=null;
}
function onData(d,con){
  if(!d||typeof d.t!=='string')return;
  if(G.host&&!con.meta&&d.t!=='hello')return;
  if(d.t==='hello'&&G.host){
    if(ancient()&&net.remotes.size>=3&&!con.meta){con.close();return;}
    if(con.meta)return;   // already joined on this connection
    if(!ancient()&&typeof d.resume==='string'&&d.resume){
      const old=net.conns.find(c=>c!==con&&c.meta?.receipt===d.resume);
      if(old){
        const r=net.remotes.get(old.meta.id);
        r?.vis?.remove();
        net.remotes.delete(old.meta.id);
        old.close();
      }
    }
    if(!ancient()&&net.remotes.size>=3){con.close();return;}
    const cid='C'+(net.cid++);
    con.meta={id:cid};
    if(IS_BROWSER&&!ancient())con.meta.receipt=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    const rec={id:cid,name:d.name||'Friend',x:14.5,y:CHECK.floor*CFG.FH,z:0,yaw:0,f:CHECK.floor,fl:0,down:false,dead:false};
    rec.slot=[1,2,3].find(i=>![...net.remotes.values()].some(r=>r.slot===i));
    if(!G.started&&!CHECK.floor)[rec.x,rec.z]=receptionSpawn(rec.slot,cid);
    rec.relay=!!con.relay;
    if(!ancient())rec.vis=new RemotePlayer(cid,rec.name);
    net.remotes.set(cid,rec);
    con.send({t:'welcome',mapId:G.mapId,receipt:con.meta.receipt,slot:rec.slot,id:cid,names:lobbyNames(),code:net.code});
    if(net.start)con.send({...net.start,mid:G.started,skip:net.launched});
    refreshLobby();netBroadcast({t:'lobby',mapId:G.mapId,names:lobbyNames()});
    toast(T('t_joined',{n:d.name||'Friend'}));
    return;
  }
  if(d.t==='phase'&&G.host){
    if(net.start)con.send({...net.start,mid:G.started,skip:net.launched});
    else con.send({t:'waiting'});
    return;
  }
  if(!G.host&&['waiting','start','launch','building'].includes(d.t)){
    net.replyAt=performance.now();
    net.hostBuilding=d.t==='building';
  }
  if(!G.host&&d.mapId&&['welcome','lobby','start','state'].includes(d.t)&&
     (!net.start||d.mapId===G.mapId)&&(d.t==='welcome'||d.mapId!==G.mapId)){
    switchMap(d.mapId);
  }
  if(d.t==='welcome'&&!G.host){
    G.myId=d.id;net.mySlot=d.slot;
    if(d.receipt)try{
      sessionStorage.setItem('nightfall.seat',JSON.stringify({code:d.code,receipt:d.receipt}));
    }catch{}
    refreshLobbyFrom(d.names);
    clearTimeout(net.deadline);
    net.ready=true;net.code=d.code;$('lobbyCode').textContent=d.code;
    showLobby();pollStart();
    return;
  }
  if(d.t==='lobby'&&!G.host){refreshLobbyFrom(d.names);return;}
  if(d.t==='start'&&!G.host){
    if(!net.start){
      net.start=d;G.seed=d.seed;G.gameMode=d.mode||'scary';
      net.phaseAt=performance.now();
      if(!d.skip&&!d.mid){showPrologue();return;}
    }
    if(d.seed!==G.seed||d.mapId!==G.mapId||(!d.skip&&!d.mid))return;
    d={t:'launch'};
  }
  if(d.t==='launch'&&!G.host&&net.start&&!net.launched){
    net.launched=true;
    if(film)finishFilm(film);
    else if(!bootToken&&!G.started)bootRun(G.gameMode,false);
    return;
  }
  if(d.t==='ferry'){ferry?.receive(d,con);return;}
  if(ferry)return;
  if(d.t==='world'&&G.host){
    con.meta.loaded=true;
    if(G.started)sendWorld(con);
    else con.send({t:'building'});
    return;
  }
  if(d.t==='state'&&!G.host){
    if(!world.built||!d.state||!d.snap||d.mapId!==G.mapId||
       d.state.run!==G.seed||d.snap.run!==G.seed||net.synced)return;
    if(net.syncing)beginGame(false);
    applySnapState(d.state);
    applySnap(d.snap);
    net.synced=true;
    if(net.syncing){
      net.syncing=false;
      clearInterval(net.poll);
      $('v2Load').classList.add('hidden');
      $('fade').style.opacity='0';
    }
    sendPosition();
    return;
  }
  if(d.t==='pos'){
    const r=net.remotes.get(con.meta&&con.meta.id);
    if(!r)return;
    if(![d.x,d.y,d.z,d.yaw??0].every(Number.isFinite)||!Number.isInteger(d.f)||d.f<0||d.f>CFG.FLOORS)return;
    if(world.terrain){
      const s=world.terrain.sample(d.x,d.z);
      if(!s.valid||!s.walkable)return;
      r.grounded=d.grounded!==false;
      r.surfaceId=s.surfaceId;
      if(r.grounded)d.y=s.y;
    }
    d.fl=unpackFlags(d.fl,d.fv);
    const distance=Math.hypot(d.x-r.x,d.z-r.z);
    const elapsed=G.time-r.sampleTime;
    if(G.host&&r.f===d.f&&!(d.fl&524)&&elapsed>0&&elapsed<.4&&distance<=CFG.SPRINT*elapsed+.18){
      r.stride=(r.stride||0)+distance;
      if(r.stride>=1.25){
        r.stride=0;
        const radius=d.fl&2?2:(d.fl&256)&&distance>elapsed*4.6?13:5;
        if(radius>2)r.noiseAt=G.time;
        emitNoise(d.x,d.z,d.f,radius,'r'+r.id);
      }
    }else r.stride=0;
    r.sampleTime=G.time;
    r.ammo=Number.isSafeInteger(d.ammo)&&d.ammo>=0?d.ammo:null;
    r.x=d.x;r.y=d.y;r.z=d.z;r.yaw=d.yaw??0;r.p=d.p||0;r.f=d.f;r.fl=d.fl;r.hp=d.hp;
    r.down=!!(d.fl&4);r.dead=!!(d.fl&8);r.spec=!!(d.fl&512);
    remoteSample(r);
    if(G.host){
      r.cam=r.f===2&&!r.down&&!r.dead&&!r.spec&&Number.isInteger(d.cam)&&d.cam>=0&&d.cam<4?d.cam:-1;
      r.camUntil=G.time+.6;
    }
    if(G.host&&(d.pry||r.pry)){
      const door=world.doors.find(x=>x.id===d.pry);
      const id=(r.fl&1024)&&!r.dead&&!r.down&&!r.spec&&door?.inReach(r,r.f)?door.id:null;
      const now=performance.now();
      if(!id||id!==r.pry?.id)r.pry=id?{id,last:now,held:0}:null;
      else{r.pry.held+=Math.min(250,now-r.pry.last);r.pry.last=now;}
    }
    if(G.host&&(d.override||r.override))observeOverride(r,d.override);
    return;
  }
  if(d.t==='snap'){if(!net.syncing)applySnap(d);return;}
  if(d.t==='vo'){
    if(G.host)for(const c of net.conns)if(c!==con&&c.open)c.send(d);
    if(d.id!==G.myId)playVoice(d.id,d.d);
    return;
  }
  if(d.t==='ev'&&(world.built||(!G.host&&d.k==='chapter'))){onEv(d,con);return;}
}
// The legacy high bits (spectator, owns crowbar, sprint) now overlap the
// weapon field. Mark the new format, and translate old packets on receipt.
const weaponCodes={fists:0,melee:1,dao:1,pistol:2,crossbow:2,huochong:3,flare:4,medkit:5};
function flagsBits(){
  const active=player.medkitT>0?'medkit':(player.throwT>0||holdAct?.kind==='flare')?'flare':player.weapon==='melee'&&!INV.crowbar?'fists':player.weapon;
  return (player.on?1:0)|(player.crouch?2:0)|(player.down?4:0)|(player.dead?8:0)|
    ((weaponCodes[active]&7)<<4)|(holdAct?.kind==='revive'?128:0)|(player.running?256:0)|
    (player.spec?512:0)|(INV.crowbar?1024:0)|(ming&&player.holding?2048:0);
}
function unpackFlags(fl,version){
  return version===2?fl|0:(fl&15)|((fl&16)?512:0)|((fl&32)?1040:0)|((fl&64)?256:0);
}
/* remote movement arrives in bursts (esp. over the relay): keep the last samples and draw each
   friend a little in the past, interpolating between two real positions · no snapping, no jitter */
function remoteSample(r){
  const now=performance.now();
  const last=r.buf?.at(-1);
  if(last&&Math.hypot(last.x-r.x,last.y-r.y,last.z-r.z)>4)r.buf=[];
  (r.buf=r.buf||[]).push({t:now,x:r.x,y:r.y||0,z:r.z,yaw:r.yaw||0,p:r.p||0});
  if(r.buf.length>40)r.buf.shift();
  if(r.lastT)r.gap=lerp(r.gap||50,Math.min(300,now-r.lastT),0.15);
  r.lastT=now;
}
function remoteAt(r){
  const b=r.buf;if(!b||!b.length)return {x:r.x,y:r.y||0,z:r.z,yaw:r.yaw||0,p:r.p||0};
  // Rendering already costs a frame. Do not add a second frame of delay on slower clients.
  const lag=clamp((r.gap||50)*1.15,35,net.viaRelay||r.relay?165:70);
  const rt=performance.now()-Math.max(0,lag-(G.dt||0)*650);
  if(rt<=b[0].t)return b[0];
  for(let i=b.length-1;i>0;i--){
    const a=b[i-1],c=b[i];
    if(a.t<=rt){if(rt>=c.t)return c;const k=(rt-a.t)/Math.max(1,c.t-a.t);
      return {x:lerp(a.x,c.x,k),y:lerp(a.y,c.y,k),z:lerp(a.z,c.z,k),yaw:a.yaw+angDiff(a.yaw,c.yaw)*k,p:lerp(a.p,c.p,k)};}
  }
  return b[b.length-1];
}
function doorStates(){
  return world.doors.filter(d=>d.rev||d.threat).map(d=>d.packet());
}
function applyLeaf(packet,action){
  const [id,rev,hp,open,broken,threat]=packet;
  const d=world.doors.find(door=>door.id===id);
  if(!d||rev<d.rev||d.broken&&!broken||d.padlocked||d.boarded||hp<100&&!d.canBreach())return;
  const recent=performance.now()-d._optAt<400;
  if(recent&&rev===d.rev&&d.open!==!!open)return;
  const echo=recent&&d.open===!!open;
  const changed=rev>d.rev;
  d.rev=rev;d.integrity=hp;d.broken=!!broken;
  if(d.open!==!!open)d.setOpen(!!open,false);
  d.threat=!!threat;
  if(!changed)return;
  if(action==='strike')d.impact();
  if(!echo&&action==='toggle')play('creak',{pos:d.g.position,vol:.7,ref:14});
}
function makeSnapshot(){
  const ps=[['H',+player.pos.x.toFixed(2),+player.pos.z.toFixed(2),+player.pos.y.toFixed(2),+player.yaw.toFixed(2),player.floor,flagsBits(),G.myName,+player.pitch.toFixed(2)]];
  for(const r of net.remotes.values())ps.push([r.id,+r.x.toFixed(2),+r.z.toFixed(2),+ (r.y||0).toFixed(2),+r.yaw.toFixed(2),r.f||0,r.fl||0,r.name,r.p||0]);
  if(world.terrain)for(const row of ps){
    const actor=row[0]==='H'?player:net.remotes.get(row[0]);
    const packet=surfacePacket(actor.pos||actor,actor.grounded!==false);
    row[1]=packet.x;row[2]=packet.z;row[3]=packet.y;
    row.push(packet.surfaceId,packet.grounded);
  }
  const zb=world.zombies.map(z=>{
    const p=z.g.position,exact=z.type==='jieun';
    const row=[z.id,exact?p.x:+p.x.toFixed(1),exact?p.y:+p.y.toFixed(1),exact?p.z:+p.z.toFixed(1),
      exact?z.yaw:+z.yaw.toFixed(1),z.state==='chase'?2:(z.state==='investigate'?1:0),
      z.dead?1:0,Math.max(0,ZTYPE_LIST.indexOf(z.type)),z.hp,z.f];
    if(exact)row.push(null,null,z.turnAge??JE_RISE,z.windup,z.hurtT);
    else if(z.feedPhase!==undefined)row.push(z.feedPhase,z.feedStart);
    if(world.terrain){
      const packet=surfacePacket(p);
      row[1]=packet.x;row[2]=packet.y;row[3]=packet.z;
      row[15]=packet.surfaceId;row[16]=packet.grounded;
    }
    return row;
  });
  const je=world.npcs&&npcByKey('jieun');
  // Append aim, shot sequence and freshness. Guests skip old shots on late join.
  const jp=je&&je.follow?[+je.parts.g.position.x.toFixed(2),+je.parts.g.position.y.toFixed(2),+je.parts.g.position.z.toFixed(2),+je.yaw.toFixed(2),je.f,Math.round(je.hp),
    je.aiming,je.shotSeq,G.time-je.lastShot<.25,je.ammo,je.reloadT]:null;
  const snap={t:'snap',fv:2,ps,zb,jp,simTime:G.time,run:G.seed,leavesV1:doorStates()};
  if(world.stairRun&&qi<=QI.q_boards)snap.stair=world.stairRun.packet();
  if(ming){
    snap.ming=structuredClone(ming.state);
    return snap;
  }
  if(je?.decision)snap.jDecision=je.decision;
  if(je?.fallAge!=null){
    const p=je.parts.g.position;
    snap.jFall=[je.fallAge,je.f,p.x,p.z,je.yaw];
  }
  if(!G.flags.shutter){
    let progress=holdAct?.quest==='q_shutter'?holdAct.t/OVERRIDE_SECONDS:0;
    for(const r of net.remotes.values())if(r.override&&performance.now()-r.override.last<550)
      progress=Math.max(progress,r.override.observed/(OVERRIDE_SECONDS*1000));
    net.lever=snap.lever=Math.min(progress,.99);
  }
  const turn=npcByKey('park')?.turn;
  if(turn)snap.parkTime=turn.elapsed;
  if(G.flags.flareLit){
    snap.xp=+extractProg.toFixed(3);
    const h=world.heli.g;
    snap.heli=[...h.position.toArray(),h.rotation.y];
  }
  return snap;
}
function sendWorld(con){
  const state={flags:{...G.flags,victory:false,finale:false},cards:G.cards,gates:[...G.gatesOpen],
    doors:world.doors.filter(d=>d.open).map(d=>d.id),taken:world.items.filter(i=>i.taken&&sharedPickup(i)).map(i=>i.id),
    locks:world.doors.filter(d=>d.padlocked).map(d=>d.id),boards:[...G.boardsBroken],checkpoint:CHECK.floor,qi,parkTime:npcByKey('park')?.turn?.elapsed};
  state.mapId=G.mapId;state.leavesV1=doorStates();state.run=G.seed;
  const snap=makeSnapshot();
  if(world.terrain)state.ming=snap.ming;
  state.jieun=saveJieun();
  snap.awareness=net.remotes.get(con.meta.id)?.awareness||'';
  con.send({t:'state',mapId:G.mapId,state,snap});
}
function applySnapState(s){
  if(!s||!world.built||s.run!=null&&s.run!==G.seed)return;
  if(!G.host&&s.mapId)G.mapId=resolveMapId(s.mapId);
  if(choiceSt&&s.jieun?.decision&&!G.host)resolveJieun(s.jieun.decision.kind,s.jieun.decision);
  RESTORING=true;
  try{
    for(const k in s.flags||{})if(s.flags[k]===true)G.flags[k]=true;
    Object.assign(G.cards,s.cards);
    CHECK.floor=world.terrain?0:s.checkpoint||0;
    for(const b of s.boards||[])breakBoardQuiet(b);
    restoreLocks(s);
    if(s.leavesV1)for(const packet of s.leavesV1)applyLeaf(packet);
    if(s.doors){
      const open=new Set(s.doors);
      if(!s.leavesV1)for(const d of world.doors)if(d.open!==open.has(d.id))d.setOpen(open.has(d.id),false);
      if(!world.terrain&&(net.start?.mid||CHECK.floor>0))player.pos.set(14.5,CHECK.floor*CFG.FH+.1,0);
    }
    for(const f of s.gates||[]){const g=world.gates.find(g=>g.f===f);if(g&&!g.open)g.openQuiet();}
    for(const id of s.taken||[]){G.taken.add(id);const it=world.items.find(i=>i.id===id);if(it&&!it.taken){it.taken=true;it.g.visible=false;}}
    if(world.terrain){
      if(s.ming)restoreCampaign(s.ming,true);
      villageStart(true);
    }
    if(ming)return;
    restoreBreakers();
    if(typeof s.qi==='number')qi=Math.max(qi,s.qi);
    restoreStory(s.parkTime,s.jieun);
    hudInv();questCheck();
  }finally{RESTORING=false;}
}
function restoreLocks(s){
  if(!s.locks)return;
  const locked=new Set(s.locks);
  for(const d of world.doors)if(d.padlocked&&!locked.has(d.id))d.releaseLock(true);
}
function breakBoardQuiet(id){
  if(id.startsWith('gate')){const g=world.gates.find(g=>g.f===+id.slice(4));if(g&&!g.open)g.openQuiet();return;}
  const d=world.doors.find(d=>d.id===id);
  if(d&&d.boarded)d.breakBoards(true);
}
function restoreBreakers(){
  const gate=world.gates.find(g=>g.f===3);
  if(gate.open)G.flags.shutter=true;
  if(G.flags.shutter&&!gate.open)gate.openQuiet();
  if(G.flags.shutter&&holdAct?.quest==='q_shutter')endHold();
  if(holdAct?.quest!=='q_shutter')setSwitch(world.override,G.flags.shutter);
  for(const bk of Object.values(world.breakers)){
    const on=bk===world.breakers.main?G.flags.power:G.flags.power2;
    if(on&&holdAct?.mesh===bk.mesh)endHold();
    if(holdAct?.mesh!==bk.mesh)setSwitch(bk,on);
  }
}
function restoreCampaign(state,silent=false){
  if(ming.restore)ming.restore(state,silent);
  else Object.assign(ming.state,state);
}
function applySnap(s){
  if(!world.built||G.host||s.run!=null&&s.run!==G.seed||ming&&G.flags.victory)return;
  if(ming&&s.ming){
    if(s.simTime<(net.lastLeafTime??-Infinity))return;
    const last=s.ming.lastShot;
    if(last&&last.seq>ming.state.shot&&last.owner!=='r'+G.myId&&last.f===player.floor)
      mingShot(new THREE.Vector3().fromArray(last.origin),new THREE.Vector3().fromArray(last.dir),last.f,last.cannon,last.owner);
    restoreCampaign(s.ming);
  }
  if(s.leavesV1&&s.simTime>=(net.lastLeafTime??-Infinity)){
    world.stairRun?.receive(s.stair);
    net.lastLeafTime=s.simTime;
    for(const packet of s.leavesV1)applyLeaf(packet);
    player.awareness=s.awareness||'';
  }
  if(Number.isFinite(s.parkTime)&&!world.parkZ&&!G.flags.parkDead){
    G.flags.parkTurned=true;
    const npc=npcByKey('park');
    if(!npc.turn)beginParkTurn(s.parkTime,true);
    if(npc.turn)npc.turn.hostTime=Math.max(npc.turn.hostTime,s.parkTime);
  }
  if(!G.flags.shutter&&typeof s.lever==='number')net.lever=s.lever;
  if(s.jDecision&&!jieunResolved)resolveJieun(s.jDecision.kind,s.jDecision);
  if(s.jFall)syncJieunFall(npcByKey('jieun'),s.jFall);
  if(s.jp&&!G.flags.jieunDead){
    const je=npcByKey('jieun');
    if(je&&(je.lastPacket==null||s.simTime>=je.lastPacket)){
      je.lastPacket=s.simTime;
      if(!je.follow)je.startFollow();
      if(s.jp[7]&&s.jp[7]!==je.shotSeq&&s.jp[8])je.pendingShot=s.jp[7];
      je.netTarget=s.jp;
      const loading=je.reloadT;
      je.ammo=s.jp[9]??0;je.reloadT=s.jp[10]??0;
      if(loading&&!je.reloadT)showJieunAmmo(je);
      if(typeof s.jp[5]==='number'&&Math.abs(s.jp[5]-je.hp)>=1&&!(je.medAt&&performance.now()-je.medAt<1500)){
        je.hp=s.jp[5];je.drawBar();
        if(je.hp<je.hpMax*0.35&&!je.warned){je.warned=true;toast(T('t_jieun_hurt'));}
        if(je.hp>je.hpMax*0.5)je.warned=false;
      }
    }
  }
  const seen=new Set();
  for(const p of s.ps){
    const id=p[0];
    if(id===G.myId)continue;      // never render our own echoed position
    seen.add(id);
    let r=net.remotes.get(id);
    if(!r){r={id,name:p[7]||'Friend',x:p[1],y:p[3],z:p[2],yaw:p[4],f:p[5],fl:p[6],down:!!(p[6]&4),dead:!!(p[6]&8)};r.vis=new RemotePlayer(id,r.name);net.remotes.set(id,r);}
    r.x=p[1];r.z=p[2];r.y=p[3];r.yaw=p[4];r.f=p[5];r.fl=unpackFlags(p[6],s.fv);r.name=p[7]||r.name;r.p=p[8]||0;
    if(world.terrain){
      r.surfaceId=p[9];r.grounded=p[10]!==false;
      if(r.grounded)r.y=groundAt(r.x,r.z);
    }
    r.down=!!(p[6]&4);r.dead=!!(p[6]&8);r.spec=!!(r.fl&512);
    remoteSample(r);
  }
  for(const[id,r]of net.remotes){if(!seen.has(id)){if(r.vis)r.vis.remove();net.remotes.delete(id);}}
  const zseen=new Set();
  for(const a of s.zb){
    if(world.terrain){
      const s=world.terrain.sample(a[1],a[3]);
      if(!s.valid||!s.walkable)continue;
      if(a[16]!==false)a[2]=s.y;
    }
    let z=world.zmap&&world.zmap.get(a[0]);
    if(!z){
      NET_SPAWN=true;
      try{
        const type=ZTYPE_LIST[a[7]]||'shambler';
        if(type==='jieun'){
          const je=npcByKey('jieun');
          je.setFloor(a[9]);je.yaw=a[4];
          je.parts.g.position.set(a[1],a[2],a[3]);
          z=swapJieun(je,a[0],a[12]??JE_RISE,a[12]>=JE_RISE);
        }else if(type==='park'){
          G.flags.parkTurned=true;
          z=activatePark(npcByKey('park'),a[0]);
        }else z=spawnZombie(clamp(Math.round(a[2]/CFG.FH),0,CFG.FLOORS),a[1],a[3],type,null,a[0]);
      }finally{NET_SPAWN=false;}
      if(z.type!=='jieun')z.g.position.set(a[1],a[2],a[3]);
    }
    z.miss=0;zseen.add(z);
    if(world.terrain){z.netSurface=a[15];z.netGrounded=a[16]!==false;}
    z.netX=a[1];z.netY=a[2];z.netZ=a[3];z.netYaw=a[4];z.netState=a[5];z.netF=a[9]??Math.round(a[2]/CFG.FH);z.netDead=!!a[6];
    if(typeof a[8]==='number')z.hp=a[8];
    if(z.type==='jieun'&&a[12]!=null){
      z.hostAge=Math.max(z.hostAge,a[12]);
      z.windup=a[13];z.hurtT=a[14];
      if(z.turnAge!=null&&a[12]>z.turnAge){
        z.turnAge=a[12];V2.jieunRise(z.body,z.turnAge);
      }
    }
    if(a[10]!=null&&!z.dead&&Number.isFinite(s.simTime)){
      if(!a[10])z.endFeed();
      else{
        z.feedPhase=a[10];z.feedStart=G.time-(s.simTime-a[11]);
        // Do not round the planted pose to the decimetre network grid.
        z.netX=z.g.position.x;z.netY=z.g.position.y;z.netZ=z.g.position.z;z.netYaw=-Math.PI/2;
      }
    }
    if(z.netDead&&!z.dead){z.f=z.netF;z.g.position.set(a[1],a[2],a[3]);z.syncLevel();z.die(true);}
    if(G.ztags&&G.ztags[z.id]&&!z.tagged)tagTurned(z,G.ztags[z.id]);
  }
  // anything the host does not have is not real: drop it (after a few snapshots, never on a single hiccup)
  for(let i=world.zombies.length-1;i>=0;i--){
    const z=world.zombies[i];
    if(zseen.has(z))continue;
    if((z.miss=(z.miss||0)+1)<3)continue;
    if(z.g.parent)z.g.parent.remove(z.g);
    world.supportRegistry?.records.delete(z.g);
    world.zombies.splice(i,1);
    if(world.zmap&&world.zmap.get(z.id)===z)world.zmap.delete(z.id);
  }
  // the helicopter clock is the host's: everybody sees the same seconds
  if(typeof s.xp==='number'){
    if(!G.flags.flareLit)lightRoofFlare(true);
    extractProg=s.xp;
    if(s.heli)world.heli.target=s.heli;
  }
}
function onEv(d,from){
  if(d.k==='ming')return ming?.receive?.(d,from);
  if(d.k==='stairCall')return G.host&&world.stairRun?.request(net.remotes.get(from?.meta?.id));
  if(ancient()&&['flag','gate','qi','cctv','zspawn','jchoice'].includes(d.k))return;
  // Never relay a legacy terminal action or let generic progress events bypass the panel.
  if(d.k==='shutter'||(d.k==='flag'&&d.n==='shutter'))return;
  if(d.k==='gate'&&d.f===3){
    if(!G.host)commitOverride(true);
    return;
  }
  if(d.k==='qi'&&!G.flags.shutter&&d.v>QI.q_shutter)return;
  switch(d.k){
    case 'swing':{
      const id=G.host?from?.meta?.id:d.id,r=net.remotes.get(id);
      if(!r||r.down||r.dead||r.spec||d.id!==id)return;
      if(r.vis)r.vis.parts.actionT=.36;
      break;}
    case 'chapter':{
      const ch=(ancient()?mingChapters:CHAPTERS).find(c=>c.id===d.id);
      if(!G.host&&ch&&!G.chaptersSeen.has(ch.id)&&!net.chapters.includes(ch)){
        net.chapters.push(ch);
        if(G.started)updateChapters();
      }
      return;}
    case 'unlock':{
      const door=world.doors.find(x=>x.id===d.id);
      if(!door?.padlocked)return;
      if(G.host){
        const r=net.remotes.get(from?.meta?.id);
        if(!r||r.down||r.dead||r.spec||!(r.fl&1024)||!door.inReach(r,r.f)||r.pry?.id!==door.id)return;
        if(r.pry.held<1800||performance.now()-r.pry.last>350)return;
        r.pry=null;
      }
      door.releaseLock();
      return;}
    case 'kickNoise':{
      if(!G.host)return;
      const r=net.remotes.get(from?.meta?.id),door=world.doors.find(a=>a.id===d.id&&a.boarded&&a.kick);
      if(!door||!r||r.f!==door.f||r.dead||r.down||r.spec||G.time-r.kickAt<.4)return;
      const q=doorPoint(door);
      if(dist2(r.x,r.z,q.x,q.z)>2.5**2||!losClear(r.x,r.z,q.x,q.z,r.f))return;
      r.noiseAt=r.kickAt=G.time;emitNoise(r.x,r.z,r.f,9,'r'+r.id);
      return;}
    case 'leaf':
      if(!G.host&&d.run===G.seed)applyLeaf(d.leaf,d.action);
      return;
    case 'door':{
      const dd=world.doors.find(x=>x.id===d.id),r=net.remotes.get(from?.meta?.id);
      if(!dd||dd.broken||dd.padlocked||dd.boarded||d.run!==G.seed)return;
      if(!G.host){
        if(d.rev>=dd.rev&&typeof d.open==='boolean'&&dd.open!==d.open)dd.setOpen(d.open,true);
        return;
      }
      // Even an untouched door (rev 0) needs a correction after a rejected prediction.
      const reject=()=>from?.send({t:'ev',k:'door',id:dd.id,open:dd.open,rev:dd.rev,run:G.seed});
      if(dd.rev!==d.rev||
         !r||r.down||r.dead||r.spec||r.f!==dd.f||typeof d.open!=='boolean')return reject();
      const p=doorPoint(dd);
      if(dist2(r.x,r.z,p.x,p.z)<2.65**2&&losClear(r.x,r.z,p.x,p.z,r.f))dd.setOpen(d.open,true);
      else reject();
      return;}
    case 'boards':{const dd=world.doors.find(x=>x.id===d.id);if(dd&&dd.boarded)netEv(()=>dd.breakBoards());break;}
    case 'gate':{const g=world.gates.find(x=>x.f===d.f);if(g&&!g.open){
      if(g.type==='board'&&g.mesh){plankBurst(g.f,g.mesh.getWorldPosition(new THREE.Vector3()),g.mesh.userData.ry||0);g.g.remove(g.mesh);g.mesh=null;}
      g.locked=false;g.setOpen(true);G.gatesOpen.add(d.f);questCheck();}break;}
    case 'claim':{
      if(!G.host||!from)return;
      const it=world.items.find(i=>i.id===d.id&&traySupply(i));
      if(!it||it.taken)return;
      netEv(()=>it.take());
      netBroadcast({t:'ev',k:'take',id:d.id,to:from.meta.id});
      return;}
    case 'take':{
      const it=world.items.find(i=>i.id===d.id);
      if(!it||!sharedPickup(it)||(G.host&&traySupply(it)))return;
      if(!it.taken)netEv(()=>traySupply(it)&&d.to===G.myId?takeItem(it,true):it.take());
      break;}
    case 'card':{
      const had=G.cards[d.c];G.cards[d.c]=true;hudInv();
      if(!had){toast(T('t_cardtaken',{n:esc(d.n||'?'),c:colName(d.c)}));play('pickup',{vol:.6});}
      {const it=world.items.find(x=>x.id==='story-card-'+d.c);if(it&&!it.taken){it.taken=true;it.g.visible=false;G.taken.add(it.id);}}
      if(d.c==='blue')parkTurn();
      questCheck();break;}
    case 'power':{
      if(d.sub){G.flags.power2=true;for(const g of world.gates)g.refreshLamp();toast(T('t_friendpower2'));}
      else{G.flags.power=true;toast(T('t_friendpower'));}
      restoreBreakers();
      play('clunk',{vol:.8});questCheck();break;}
    case 'qi':if(d.v>qi){qi=d.v;questCheck();}break;
    case 'jchoice':{
      if(!G.host||d.run!==G.seed)return;
      const je=npcByKey('jieun'),r=net.remotes.get(from?.meta?.id);
      if(je?.decision){from.send({t:'ev',k:'jcommit',run:G.seed,decision:je.decision});return;}
      if(!je||!r||r.dead||r.down||r.spec||r.f!==5||!questAt('q_jtalk'))return;
      const pos=je.center();
      if(r.ammo==null||r.ammo!==d.ammo||dist2(r.x,r.z,pos.x,pos.z)>9||!losClear(r.x,r.z,pos.x,pos.z,5))return;
      resolveJieun(d.kind,{by:r.id,ammo:r.ammo});
      return;}
    case 'jcommit':
      if(!G.host&&d.run===G.seed&&d.decision)resolveJieun(d.decision.kind,d.decision);
      return;
    case 'flag':if(G.host&&['parkTurned','jieunDead','jieunTrusted','jieunKilled','jieunTimeout','jieunTalked'].includes(d.n))return;
      if(!G.flags[d.n]){
        if(d.n==='flareLit')netEv(()=>lightRoofFlare(false));
        else{G.flags[d.n]=true;applyFlag(d.n);}
        questCheck();
      }break;
    case 'jmed':{const je=companion();if(je){
      if(G.host){je.hp=Math.min(je.hpMax,je.hp+80);je.drawBar();}
      if(d.n)toast(T('t_jmed_by',{n:esc(d.n)}));}break;}
    case 'zspawn':{
      if(!G.host)break;
      const zb=spawnZombie(clamp(d.f|0,0,CFG.FLOORS),+d.x||0,+d.z||0,ZTYPES[d.ty]&&d.ty!=='park'&&d.ty!=='jieun'?d.ty:'shambler',d.r||null);
      if(d.st)zb.state=d.st;
      if(d.ix!=null){zb.invest={x:d.ix,z:d.iz};zb.investT=d.iT||20;}
      if(d.st==='chase')zb.loseT=0;
      return;}
    case 'zhit':{const z=world.zmap&&world.zmap.get(d.id);const r=net.remotes.get(from?.meta?.id);
      if(z&&!z.dead&&G.host&&r&&!r.down&&!r.dead&&!r.spec&&r.f===z.f&&
        dist2(r.x,r.z,z.g.position.x,z.g.position.z)<2.8**2&&reachClear(r.x,r.z,z.g.position.x,z.g.position.z,z.f)){
        z.hit(d.dmg||1,true);
        r.noiseAt=G.time;emitNoise(r.x,r.z,r.f,9,'r'+r.id);
      }break;}
    case 'zhp':{const z=world.zmap&&world.zmap.get(d.id);if(z&&!z.dead){z.hp=d.hp;z.showBar();}break;}
    case 'flare':{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.035,0.24,8),MAT.flare));const li=takeFlareLight();g.position.set(d.x,d.y,d.z);if(li)li.position.copy(g.position);scene.add(g);flares.push({g,li,f:d.f,vx:d.vx||0,vy:d.vy||0,vz:d.vz||0,life:ming?16:14,fizzT:0.5,x:d.x,z:d.z});break;}
    case 'hit':if(d.id===G.myId)damagePlayer(d.dmg);break;
    case 'give':if(d.to===G.myId)receiveGift(d);break;
    case 'ztag':{(G.ztags=G.ztags||{})[d.id]=d.n;const z=world.zmap&&world.zmap.get(d.id);if(z)tagTurned(z,d.n);break;}
    case 'turned':{
      const r=net.remotes.get(d.id);if(r){r.spec=true;r.down=false;}
      if(d.id!==G.myId){showSub('<b>⚠ '+T('turned_sub',{n:esc(d.n||'?')})+'</b>',5,true);warnFx();player.shakeT=Math.max(player.shakeT,0.4);}
      if(G.host&&d.id!==G.myId){spawnTurned(d.id,d.n||'?',d.x,d.z,d.f);checkWipe();}
      if(player.spec)specLabel();
      break;}
    case 'boss':{showSub(T('boss_in'),4,true);player.shakeT=Math.max(player.shakeT,0.6);break;}
    case 'wipe':squadWiped();break;
    case 'down':{const r=net.remotes.get(d.id);if(r){r.down=true;}break;}
    case 'revive':{const r=net.remotes.get(d.id);if(r)r.down=false;break;}
    case 'revived':{if(d.id===G.myId)reviveLocal();else{const r=net.remotes.get(d.id);if(r)r.down=false;}break;}
    case 'dead':{const r=net.remotes.get(d.id);if(r){r.dead=true;r.down=false;}break;}
    case 'zdie':{if(G.host)return;const z=world.zmap&&world.zmap.get(d.id);if(z&&!z.dead)z.die(true);break;}
    case 'chat':addChat(d.name,d.msg);break;
    case 'ping':addPing(d.x,d.z,d.f,d.name);break;
    case 'shoot':{
      if(ming&&!G.host)return;
      if(G.host){
        const r=net.remotes.get(from?.meta?.id);
        if(!r||r.down||r.dead||r.spec||r.f!==d.f||G.time-r.shotAt<GUN.RATE*.8||
           ![d.x,d.y,d.z,d.dx,d.dy,d.dz].every(Number.isFinite)||
           dist2(r.x,r.z,d.x,d.z)>1||Math.abs(d.y-r.y)>2.2||!sightLine(r,d,d.f))return;
        r.noiseAt=r.shotAt=G.time;
        if(ming){
          if(ming.state.loot[d.cannon?'huochong':'crossbow']!==r.id)return;
          mingShot(new THREE.Vector3(d.x,d.y,d.z),new THREE.Vector3(d.dx,d.dy,d.dz).normalize(),d.f,!!d.cannon,'r'+r.id);
          return;
        }
        emitNoise(r.x,r.z,r.f,15,'r'+r.id);
      }
      const o=new THREE.Vector3(d.x,d.y,d.z),dir=new THREE.Vector3(d.dx,d.dy,d.dz).normalize();
      pistolHit(o,dir,d.f);
      play('shot',{pos:o,vol:.8,ref:30});
      break;}
    case 'vic':if(!G.host){extractProg=1;doVictory();}return;
    case 'cctv':if(!G.flags.cctvSeen){G.flags.cctvSeen=true;questCheck();}break;
  }
  if(G.host&&from){for(const c of net.conns)if(c!==from&&c.open)c.send(d);}
}

/* ---------------- remote player visuals ---------------- */
function survivorBody(id){
  const girl=!!((id==='H'||!id?0:Number(String(id).slice(1))||charHash(id))%2);
  const opts={look:'survivor',girl,skin:0xb08a6a,cloth:girl?0x733a42:0x3a4a5c};
  const parts=buildHumanoid(opts);
  parts.girl=girl;
  parts.g.rotation.order='YXZ';
  return parts;
}
function refreshSurvivor(parts,id){
  const female=id&&id!=='H'&&!!((Number(String(id).slice(1))||charHash(id))%2);
  if(parts.girl===!!female&&(!V2.ready||(ancient()?
    parts.charKey===V2.mingRig({girl:female})||!V2.charGltf[V2.mingRig({girl:female})]:
    parts.charKey?.startsWith('survivor_')||!(V2.charGltf.survivor_m||V2.charGltf.survivor_f))))return parts;
  const next=survivorBody(id);
  next.name=parts.name;
  next.g.add(next.name);
  parts.g.removeFromParent();
  scene.add(next.g);
  return next;
}
function animateSurvivor(b,dt,fl,moved,pitch){
  const down=!!(fl&12),revive=!!(fl&128),crouch=!!(fl&2),run=!!(fl&256);
  const code=(fl>>4)&7,ranged=code===2||code===3;
  const weapon=code===4?'flare':code===5?'medkit':CAMPAIGNS[G.mapId].weapons[code]||'fists';
  const swing=b.actionT>0&&!ranged;
  const clip=down?'downed_crawl':revive?'revive_kneel':swing?'melee_swing':
    crouch?(moved?'crouch_walk':'crouch_idle'):ranged&&!run?(moved?'walk':'aim_smg'):
    moved?(run?'run':'walk'):'idle';
  V2.attachSurvivorGear(b,{weapon,flashOn:!!(fl&1),muzzle:ranged&&b.actionT>.28,mapId:G.mapId});
  b.actionT=Math.max(0,(b.actionT||0)-dt);
  b.name.position.y=down?.84:revive||crouch?1.55:2.2;
  if(b.v2){
    b.v2.playClip(clip,swing?.06:.14,1,swing);
    b.v2.mixer.update(dt);
    return;
  }
  b.phase=(b.phase||0)+(moved?dt*(run?12:7):0);
  const stride=moved?Math.sin(b.phase)*.52:0;
  const bent=crouch||revive;
  b.g.rotation.x=down?-1.35:0;
  b.g.position.y+=down?.19:bent?-.36:0;
  b.head.rotation.x=down?1.1:pitch;
  b.torso.rotation.x=bent?-.32:0;
  b.legL.rotation.x=(down?.34:bent?1.05:0)+stride;
  b.legR.rotation.x=(down?.12:revive?-.2:crouch?1.05:0)-stride;
  if(b.kneeL)b.kneeL.rotation.x=bent?-1.56:0;
  if(b.kneeR)b.kneeR.rotation.x=bent?-1.56:0;
  b.armL.rotation.x=down?1.25:revive?.9:(fl&1)?1.5:-stride*.7;
  b.armR.rotation.x=down?1.35:revive?.9:swing?.55+b.actionT*5:ranged?1.5:stride*.7;
  if(b.gear){
    b.gear.lamp.rotation.x=-b.armL.rotation.x;
    b.gear.grip.rotation.x=ranged?-b.armR.rotation.x:0;
  }
}
function updatePlayerBody(dt){
  playerBody=refreshSurvivor(playerBody,G.myId);
  const g=playerBody.g;
  g.visible=player.third&&!player.spec;
  if(!g.visible)return;
  g.position.copy(player.pos);g.rotation.y=player.yaw;
  animateSurvivor(playerBody,dt,flagsBits(),player.speed>.2,player.pitch);
}
class RemotePlayer{
  constructor(id,name){
    this.id=id;
    this.parts=survivorBody(id);
    this.parts.name=nameSprite(name||'Friend','#ffd9a0');
    this.parts.name.position.y=2.25;
    this.parts.g.add(this.parts.name);
    this.parts.g.visible=false;
    scene.add(this.parts.g);
  }
  update(dt,r){
    this.parts=refreshSurvivor(this.parts,r.id);
    const g=this.parts.g,s=remoteAt(r);
    g.visible=!ending?.boarded&&!r.spec&&!(player.spec&&G.specId===r.id);
    if(world.terrain&&r.grounded){
      if(!plantVillage(r,g.position,s))plantVillage(r,g.position,r);
    }else g.position.set(s.x,s.y,s.z);
    g.rotation.y=s.yaw;
    const moved=Math.hypot(s.x-this.lx||0,s.z-this.lz||0)>.001;
    animateSurvivor(this.parts,dt,r.fl|(r.down?4:0)|(r.dead?8:0),moved,s.p||0);
    this.lx=s.x;this.lz=s.z;
  }
  remove(){scene.remove(this.parts.g);}
}

/* ---------------- chat ---------------- */
function toggleChat(open){
  G.chatOpen=open;
  $('chatIn').style.display=open?'block':'none';
  if(open){$('chatIn').focus();}
  else{$('chatIn').blur();$('chatIn').value='';}
}
function sendChat(){
  const v=$('chatIn').value.trim();
  toggleChat(false);
  if(!v)return;
  addChat(G.myName,v);
  netTell({t:'ev',k:'chat',name:G.myName,msg:v});
}
function addChat(name,msg){
  const feed=$('chatFeed');
  const d=document.createElement('div');
  d.innerHTML='<b>'+esc(name||'??')+':</b> '+esc(msg);
  feed.appendChild(d);
  while(feed.children.length>6)feed.firstChild.remove();
  setTimeout(()=>{d.style.opacity='0';d.style.transition='opacity 1s';},7000);
  setTimeout(()=>d.remove(),8200);
}
let hideHints=0,lastHideHint=-Infinity;
function hintHiding(){
  const room=roomAt(player.floor,player.pos),now=performance.now();
  if(!room||hideHints>=2||now-lastHideHint<20000||!(player.on||room.doors.some(d=>d.open)))return false;
  hideHints++;lastHideHint=now;
  showSub(T('hide_hint'),4,true);
  return true;
}
function onKey(code){
  if(ferry&&!G.uiLock&&code!=='Escape')return ferry.key(code,false,false);
  if(film)return;
  if(G.mode!=='playing')return;
  if(G.uiLock==='pause'){
    if(code==='KeyE'||code==='Escape')showPause(false);
    else if(code==='KeyX')$('btnQuit').click();
    return;
  }
  if(code==='Escape'&&!G.uiLock){showPause(true);return;}
  if(G.mp&&code==='KeyM'&&!G.chatOpen){micToggle();return;}
  if(G.mp&&code==='KeyN'&&!G.chatOpen){spkToggle();return;}
  if(player.spec){
    if(code==='KeyA'||code==='ArrowLeft')specCycle(-1);
    if(code==='KeyD'||code==='ArrowRight')specCycle(1);
    return;
  }
  if(G.uiLock==='give'){
    const n=/^(Digit|Numpad)([1-5])$/.exec(code);
    if(n)giveItem(+n[2]-1);else if(code==='Escape'||code===(openVillage()?'KeyY':'KeyB'))closeGive();
    return;
  }
  if(G.mp&&code===(openVillage()?'KeyY':'KeyB')&&!G.uiLock){openGive();return;}
  if(code==='KeyI'&&!G.uiLock){showHelp(!G.helpOpen);return;}
  if(G.uiLock==='ending'){if(code==='Space'||code==='Enter'||code==='Escape')skipEnding();return;}
  if(G.uiLock==='note'&&(code==='KeyE'||code==='Escape'||code==='Enter')){closeNote();return;}
  if(G.uiLock==='choice'){
    if(code==='Digit1'||code==='Numpad1')resolveJieun('trust');
    else if(code==='Digit2'||code==='Numpad2')resolveJieun('kill');
    return;
  }
  if(G.uiLock==='cctv'){
    if(archiveRunning&&code==='Space'){if(archiveNext)archiveNext();return;}
    if(code==='KeyE'||code==='Escape'){closeCCTV();return;}
    if(code==='KeyA'||code==='ArrowLeft')switchCamera(camFloor-1);
    if(code==='KeyD'||code==='ArrowRight')switchCamera(camFloor+1);
    return;
  }
  if(player.dead){
    if((code==='KeyE'||code==='Enter')&&G.respawnPending)respawnPlayer(); // [E] = confirm: respawn instantly
    return;
  }
  if(ming?.key?.(code))return;
  switch(code){
    case 'KeyF':
      if(!INV.flashlight){toast(T('t_notorch'));break;}
      if(player.battery<=0){toast(T('t_batdead'));break;}
      player.on=!player.on;play('click',{vol:.6});hudStats();break;
    case 'KeyG':throwFlare();break;
    case 'KeyH':
      if(player.down||player.dead)break;
      if(INV.medkit>0&&player.hp<100){INV.medkit--;player.hp=Math.min(100,player.hp+60);player.medkitT=0.85;play('paper',{vol:.7});toast(T('t_medused'));hudInv();hudStats();}
      else if(INV.medkit<=0)toast(T('t_nomedi'));break;
    case 'KeyC':player.crouch=!player.crouch;if(player.crouch&&!hintHiding()&&!G.sneakTip){G.sneakTip=true;toast(T('t_sneak'));}break;
    case 'KeyV':player.third=!player.third;break;
    case 'Digit1':case 'Numpad1':player.weapon='melee';toast(T('t_w_melee'));break;
    case 'Digit2':case 'Numpad2':
      if(INV.pistol){player.weapon='pistol';toast(T('t_w_pistol',{n:INV.ammo}));}
      else toast(T('t_nopistol'));
      break;
    case 'Tab':toggleGoals(true);break;
    case 'KeyZ':{   // co-op ping (Q is physical work)
      const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
      const px=player.pos.x+fx*4,pz=player.pos.z+fz*4;
      addPing(px,pz,player.floor,G.myName);
      netTell({t:'ev',k:'ping',x:px,z:pz,f:player.floor,name:G.myName});
      break;}
    case 'KeyT':if(G.mp)toggleChat(true);break;
  }
}

/* ---------------- menus ---------------- */
function getName(){
  let v=$('nameIn').value.trim()||'Survivor';
  try{localStorage.setItem('zf_name',v);}catch(e){}
  return v;
}
function filmSources(video){
  return video.canPlayType('video/mp4; codecs="avc1.4D401F, mp4a.40.2"')
    ? ['mp4','webm'] : ['webm','mp4'];
}
function primeLobbyFilm(){
  if(!IS_BROWSER||film||G.started||net.start||ancient())return;
  const video=$('introVideo');
  const reel=REELS[ancient()?'js_intro':'night'];
  if(!reel)return;
  const src=reel.base+'.'+filmSources(video)[0];
  const wantPreload=V2.bootReady?'auto':'metadata';
  if(video.getAttribute('src')===src){
    if(video.preload!==wantPreload)video.preload=wantPreload;
    return;
  }
  video.preload=wantPreload;
  video.src=src;
  if(!V2.bootReady)V2.loadingPromise?.then(ok=>{
    if(ok&&!film&&!G.started&&!net.start&&video.getAttribute('src')===src)video.preload='auto';
  });
}
function showLobby(){
  $('menu').style.display='none';
  $('lobby').style.display='flex';
  primeLobbyFilm();
  refreshLobby();joinStatus();
}
function refreshLobby(){
  if(!G.host)return;
  $('lobbyCode').textContent=net.code||'-----';
  const list=$('lobbyList');list.innerHTML='';
  for(const n of lobbyNames()){const d=document.createElement('div');d.textContent=n;list.appendChild(d);}
  const b=$('btnStart');
  b.disabled=false;
  b.textContent=net.remotes.size?T('lb_startn',{n:net.remotes.size+1}):T('lb_start0');
}
function refreshLobbyFrom(names){
  const list=$('lobbyList');list.innerHTML='';
  for(const n of names||[]){const d=document.createElement('div');d.textContent=n;list.appendChild(d);}
  const b=$('btnStart');
  b.disabled=true;b.textContent=T('lb_wait');joinStatus();
}
/* Story films. The run object is its own token for input, loading and frame callbacks. */
const CHAPTERS=[
  {id:'c2',when:()=>playerMaxFloor>=2,title:'ch2_t'},
  {id:'c3',when:()=>G.gatesOpen.has(3),title:'ch3_t'},
  {id:'c4',when:()=>playerMaxFloor>=5,title:'ch4_t'},
  {id:'c5',when:()=>player.floor>=7,title:'ch5_t'},
];
let film=null,bootToken=null,filmInputUntil=0;
const filmHeld=new Set();
function clearFilmInput(){
  for(const code in KEY){
    if(KEY[code])filmHeld.add(code);
    KEY[code]=false;
  }
  mouse.dx=mouse.dy=0;mouse.lmb=false;
  ePrev=enterPrev=spacePrev=false;
  toggleGoals(false);
}
function filmKey(e){
  const code=e.code;
  if(film&&code==='Tab'){
    e.preventDefault();
    const target=film.state==='blocked'&&document.activeElement===film.button?film.play:film.button;
    target.focus({preventScroll:true});
    return true;
  }
  if(film?.state==='blocked'&&e.target===film.play&&['Enter','NumpadEnter'].includes(code))return false;
  const skip=(ancient()&&code==='KeyE')||['Space','Escape','Enter','NumpadEnter'].includes(code);
  if(!film&&!filmHeld.has(code)&&!(skip&&performance.now()<filmInputUntil))return false;
  e.preventDefault();e.stopImmediatePropagation?.();
  filmHeld.add(code);
  if(film&&!e.repeat&&skip)finishFilm(film,e);
  return true;
}
function finishFilm(run,event,cancel=false){
  if(!run||film!==run)return;
  film=null;
  run.layer.style.display='none';
  run.layer.onclick=run.button.onclick=run.play.onclick=null;
  releaseFilmVideo(run);
  run.controller.abort();
  clearFilmInput();
  filmInputUntil=cancel?0:performance.now()+280;
  if(run.chapter&&G.uiLock==='chapter'){G.uiLock=null;G.paused=false;}

  if(cancel)return;
  if(!run.chapter&&G.mp&&!G.host&&!net.launched){showLobby();return;}
  if(event?.isTrusted&&event.code!=='Escape'&&!NOLOCK)lockPointer();
  if(run.chapter)saveGame();
  else{
    if(G.mp&&G.host){net.launched=true;netBroadcast({t:'launch'});}
    bootRun(G.gameMode,false);
  }
}
function showPrologue(){
  if(ancient())return startFerry(G.gameMode);
  if(film||bootToken)return;
  $('menu').style.display=$('lobby').style.display='none';
  startFilm(G.gameMode==='lite'?'day':'night');
}
function updateChapters(){
  if(G.mp&&!G.host){
    if(net.chapters.length&&!film&&!G.uiLock&&!G.paused&&!G.flags.victory){
      showChapter(net.chapters.shift());
    }
    return;
  }
  if(film||!MD.jumpscares||G.paused||G.uiLock||player.dead||player.down||G.flags.victory)return;
  for(const ch of ming?mingChapters:CHAPTERS){
    if(!G.chaptersSeen.has(ch.id)&&(openVillage()?(ming.chapterReady?.(ch)??ch.when?.()):ming?playerMaxFloor>=ch.f:ch.when())){
      showChapter(ch);
      if(G.mp)netBroadcast({t:'ev',k:'chapter',id:ch.id});
      break;
    }
  }
}
function showChapter(ch){
  if(film||G.paused||G.uiLock)return;
  G.chaptersSeen.add(ch.id);
  if(G.mp)player.invulnT=Math.max(player.invulnT,7.5);
  G.uiLock='chapter';G.paused=!G.mp;hushSpatial();
  setLoop('dread',0);
  if(document.pointerLockElement)document.exitPointerLock?.();
  startFilm(ch.id,ch);
}
function startFilm(id,chapter=null){
  const key=chapter?'ch':'intro',layer=$(chapter?'chapter':'prologue');
  const run=film={chapter,layer,reel:REELS[id],button:$(key+'Skip'),play:$(key+'Play'),
    video:$(key+'Video'),cap:$(key+'Cap'),track:$(key+'Dots'),start:performance.now(),
    state:'brief',attempt:0,controller:new AbortController()};
  clearFilmInput();
  const skip=e=>{
    if(e?.button>0)return;
    e?.preventDefault();e?.stopPropagation();
    finishFilm(run,e);
  };
  layer.onclick=run.button.onclick=skip;
  run.button.textContent=T('film_skip');
  $(key+'Title').textContent=T(chapter?chapter.title:'film_'+id);
  run.cap.textContent='';
  run.play.hidden=true;
  layer.classList.toggle('brief',!run.reel);
  layer.style.display='flex';
  run.button.focus({preventScroll:true});
  // Reserve user activation now, but don't synthesize or download audio
  // until the first second of the opening has played.
  if(!chapter&&IS_BROWSER&&!ancient()&&!AUD.ctx){
    try{AUD.ctx=new (window.AudioContext||window.webkitAudioContext)();}catch{}
  }
  if(!run.reel){
    run.cap.textContent=T(G.mp?'film_droneTeam':'film_drone');
  }else if(IS_BROWSER){
    const video=run.video;
    run.sources=filmSources(video);
    run.play.textContent=T('film_play');
    run.play.onclick=e=>{
      e.stopPropagation();
      if(run===film&&run.state==='blocked')playFilm(run);
    };
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&run.state==='playing'){
        run.state='hidden';
        run.attempt++;
        video.pause();
      }else if(!document.hidden&&run.state==='hidden')playFilm(run);
    },{signal:run.controller.signal});
    // Give the first decoded frame priority over geometry and texture uploads.
    // Early skips still call preloadBoot through bootRun.
    if(!chapter)video.addEventListener('playing',()=>{
      if(film===run&&!ancient())V2.preloadBoot(G.mapId,null,G.gameMode);
    },{once:true,signal:run.controller.signal});
    loadFilmSource(run);
  }
  tickFilm(run,performance.now());
}
function ensureRunAudio(){
  if(ancient())return;
  // Browsers can refuse audio contexts. A silent movie must still boot the school.
  try{ensureAudio();}catch(error){console.warn('Audio unavailable',error);}
}
function releaseFilmVideo(run){
  run.attempt++;
  if(!IS_BROWSER||!run.reel)return;
  const v=run.video;
  V2.setVideoPriority(false);
  v.onended=v.onerror=null;
  v.muted=true;
  v.pause();
  v.removeAttribute('src');
  v.load();
}
function loadFilmSource(run){
  if(run!==film)return;
  const {video,reel}=run;
  const ext=run.sources.shift();
  if(!ext){
    run.state='summary';
    run.layer.classList.add('brief');
    run.cap.textContent=reel.captions.map(c=>T(c.key)).join(' ');
    run.button.textContent=T('film_continue');
    run.button.focus({preventScroll:true});
    return;
  }
  run.clock=0;
  video.onended=()=>{if(video.ended)finishFilm(run);};
  video.onerror=()=>{if(video.error)retryFilm(run);};
  if(!run.chapter)V2.setVideoPriority(true);
  const src=reel.base+'.'+ext;
  if(video.getAttribute('src')!==src||video.error)video.src=src;
  if(document.hidden)run.state='hidden';
  else playFilm(run);
}
function retryFilm(run){
  if(run!==film)return;
  releaseFilmVideo(run);
  run.play.hidden=true;
  loadFilmSource(run);
}
async function playFilm(run){
  const {video}=run,attempt=++run.attempt;
  run.play.hidden=true;
  run.state='playing';
  run.lastProgress=performance.now();
  video.volume=clamp(SET.vol,0,1);
  video.muted=video.volume===0;
  try{
    await video.play();
  }catch(error){
    if(film!==run||attempt!==run.attempt)return;
    if(error.name!=='NotAllowedError'){retryFilm(run);return;}
    run.state='blocked';
    run.play.hidden=false;
    run.play.focus({preventScroll:true});
  }
}
function tickFilm(run,now){
  if(run!==film||!IS_BROWSER)return;
  let progress=0;
  if(!run.reel){
    progress=(now-run.start)/3500;
    if(progress>=1){finishFilm(run);return;}
  }else if(run.state!=='summary'){
    const t=run.video.currentTime;
    if(t!==run.clock){
      run.clock=t;
      run.lastProgress=now;
    }else if(run.state==='playing'&&now-run.lastProgress>8000){
      retryFilm(run);return;
    }
    // Hold the last caption through the fractional Opus tail.
    if(!run.chapter){
      V2.setVideoPriority(run.video.readyState<3);
      if(t>1&&run.video.readyState>=3&&!run.audioStarted){
        run.audioStarted=true;
        ensureRunAudio();
      }
    }
    const duration=run.reel===REELS.night?(run.video.duration||14):run.reel.frames/FPS;
    const frame=Math.min(run.reel.frames-1,Math.floor(t/duration*run.reel.frames));
    const cue=run.reel.captions.find(c=>c.start<=frame&&frame<c.end);
    if(run.cue!==cue){
      run.cue=cue;
      run.cap.textContent=cue?T(cue.key):'';
    }
    progress=Math.min(1,t/duration);
  }
  run.track.style.setProperty('--elapsed',(100*progress)+'%');
}

/* build the world for the chosen mode behind a fade, then start (idempotent) */
function stopFerry(){
  if(!ferry)return;
  ferry.dispose();
  ferry=world.ming=null;
  delete document.documentElement.dataset.ferryBoot;
  G.started=G.paused=world.built=false;
  G.mode='menu';G.uiLock=null;
  $('pause').style.display='none';
  $('menu').style.display='flex';
  if(document.pointerLockElement)document.exitPointerLock?.();
}
function startFerry(mode){
  stopFerry();
  MD=MODES[mode]||MODES.scary;
  G.gameMode=MD.id;G.time=0;
  ferry=world.ming=campaignBuilder('jiangshi')({THREE,renderer,player,KEY,mouse,G,SET,net,
    netSend,netBroadcast,T,mergeGeometries,menu:()=>{stopFerry();resetRoom();G.mp=false;G.host=true;}});
  G.mode='playing';G.started=world.built=true;
  for(const id of ['menu','lobby','prologue','hud'])$(id).style.display='none';
  $('fade').style.opacity='0';
  const run=ferry;
  run.ready.catch(error=>{
    if(ferry===run){stopFerry();menuMsg(T('ming_loadFailed'));console.error(error);}
  });
  if(navigator.userActivation?.hasBeenActive)ferry.activate();
}
function bootRun(mode,cont){
  if(ancient())return startFerry(mode);
  const token=bootToken={};
  $('menu').style.display='none';$('lobby').style.display='none';$('prologue').style.display='none';
  $('fade').style.opacity='1';
  const finishBoot=async()=>{
    if(bootToken!==token)return;
    const saved=cont&&loadSave();
    if(saved?.seed)G.seed=saved.seed;
    legacySchool=!!saved&&!saved.lastStair;
    if(IS_BROWSER){
      const build=worldSteps(mode);
      for(const step of build){
        if(typeof step==='number'){
          progress(80+Math.min(19,Math.round(step*19/(CFG.FLOORS+3))),100);
          await new Promise(resolve=>setTimeout(resolve,0));
        }else await step;
        if(bootToken!==token)return;
      }
      progress(100,100);
    }else startWorld(mode);
    bootToken=null;
    const waitForWorld=IS_BROWSER&&G.mp&&!G.host;
    if(!waitForWorld&&$('v2Load'))$('v2Load').classList.add('hidden');
    ensureRunAudio();
    if(saved)applySave(saved);
    if(waitForWorld){
      net.syncing=true;
      net.phaseAt=net.replyAt=performance.now();
      joinStatus();
    }else beginGame(!!cont);
    if(G.mp){
      if(G.host){
        for(const c of net.conns)if(c.open&&c.meta?.loaded)sendWorld(c);
      }else{
        if(!ming&&net.start?.mid){
          INV.flashlight=player.on=INV.crowbar=true;
          INV.battery=Math.max(INV.battery,65);INV.ammo=Math.max(INV.ammo,6);
          player.weapon=INV.pistol?'pistol':'melee';
          hudInv();hudStats();toast(T('t_midjoin'));
          setTimeout(()=>toast(T('t_midkit')),1400);
        }
        netSend({t:'world',run:G.seed});
        if(waitForWorld)return;
        sendPosition();
      }
    }
    $('fade').style.opacity='0';
  };
  if(!IS_BROWSER){setTimeout(finishBoot,80);return;}
  const ld=$('v2Load'),lf=$('v2LoadFill'),lt=$('v2LoadTxt');
  const progress=(done,total)=>{
    if(bootToken!==token)return;
    const pct=Math.round(done*100/Math.max(1,total))+'%';
    if(lf)lf.style.width=pct;
    if(lt)lt.textContent=stageName(done/Math.max(1,total)<.8?2:3)+' · '+pct;
  };
  if(ld)ld.classList.remove('hidden');
  progress(0,1);
  let timer;
  const guestWait=G.mp&&!G.host&&!ancient();
  const timeout=new Promise(resolve=>timer=setTimeout(resolve,guestWait?2600:6000));
  const pack=V2.preloadBoot(G.mapId,(n,total)=>progress(n*.8,total),mode);
  const readyRace=guestWait&&V2.corePromise?Promise.race([V2.corePromise,timeout]):Promise.race([pack,timeout]);
  readyRace.then(()=>{
    clearTimeout(timer);
    progress(80,100);
    setTimeout(finishBoot,0);
  });
}
/* co-op: every player must build the SAME school (rooms, doors, loot, zombies). Without a shared seed
   each machine rolled its own layout · guests saw doors in walls, frozen extra zombies, etc. */
function seededRandom(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const lightPosition = new THREE.Vector3();
function makeLightBudget(Type, limit, candidates) {
  const padding = Array.from({length:limit}, () => {
    const light = new Type(0xffffff, 0);
    scene.add(light);
    return light;
  });
  return {limit, candidates, padding, ranked:[]};
}
// A corridor camera can only see room furniture through the doorways in its front wall.
// Use full visual bounds (including chair backs) and allow for the gaps around door leaves.
function updateFurnitureVisibility(floor,view=camera){
  const {x,z}=view.position;
  const corridor=Math.abs(z)<1.4&&x<15.5;
  for(const b of world.furn||[]){
    const {mesh,wall,bounds,roomDoors}=b;
    if(!corridor||!wall||wall.f!==floor){mesh.visible=!wall||Math.abs(b.f-floor)<=1;continue;}
    if((b.cx-x)*(b.cx-x)+(b.cz-z)*(b.cz-z)>576){mesh.visible=false;continue;}
    if(roomDoors&&roomDoors.length&&!roomDoors.some(d=>d.open)){
      let nearDoor=false;
      for(let i=0;i<roomDoors.length;i++){
        const dp=roomDoors[i].g.position,hl=roomDoors[i].len*0.5;
        const dx=dp.x+(roomDoors[i].axis==='x'?hl:0)-x,dz=dp.z+(roomDoors[i].axis==='z'?hl:0)-z;
        if(dx*dx+dz*dz<=30){nearDoor=true;break;}
      }
      if(!nearDoor){mesh.visible=false;continue;}
    }
    // The extremes of the projected interval occur at corners of the bounding box.
    const a=(wall.z-z)/(bounds.min.z-z),d=(wall.z-z)/(bounds.max.z-z);
    const left=x+Math.min(a*(bounds.min.x-x),d*(bounds.min.x-x));
    const right=x+Math.max(a*(bounds.max.x-x),d*(bounds.max.x-x));
    mesh.visible=wall.doors.some(dx=>left<=dx+0.9&&right>=dx-0.9);
  }
}
function updateLightBudget(view=camera) {
  if (!world.lightBudgets) return;
  const floor=Math.floor(view.position.y/CFG.FH);
  if(world.built&&!openVillage())updateFurnitureVisibility(floor,view);
  if(!ming&&MD.sky==='night')world.hemi.intensity=floor>=CFG.FLOORS?2.8:.30;
  if(openVillage()||!world.built||floor<0||floor>=CFG.FLOORS||(view===camera&&view.position.x>=CFG.TOWER.x0-3)){
    view.layers.enableAll(); // shader warm-up, tower, rooftop and ending
  }else{
    view.layers.set(0);
    view.layers.enable(floor+1);
  }
  for (const {limit,candidates,padding,ranked} of world.lightBudgets) {
    ranked.length = 0;
    for (const light of candidates) {
      light.visible = false;
      if (light.intensity <= 0.001) continue;
      let ancestor = light.parent;
      while (ancestor && ancestor.visible && ancestor !== scene) ancestor = ancestor.parent;
      if (ancestor !== scene) continue;
      light.getWorldPosition(lightPosition);
      // The upper floor stays visible for its slab, but its lights cannot shine through it.
      if(!openVillage()&&view!==camera&&(Math.floor(lightPosition.y/CFG.FH)!==floor||world.pickupLights.includes(light)))continue;
      const reserved=light===world.roofLight||light===world.heli?.spot;
      light.userData.budgetScore = reserved ? -Infinity : lightPosition.distanceTo(view===camera?player.pos:view.position) - light.intensity * 0.4;
      ranked.push(light);
    }
    ranked.sort((a,b) => a.userData.budgetScore - b.userData.budgetScore);
    const count = Math.min(limit, ranked.length);
    for (let i=0;i<count;i++) ranked[i].visible = true;
    for (let i=0;i<limit;i++) padding[i].visible = i >= count;
  }
}
function startWorld(mode){
  for(const _ of worldSteps(mode)){}
}
function* worldSteps(mode){
  if(ancient()){startFerry(mode);return;}
  if(world.built)return;
  MD=MODES[mode]||MODES.scary;
  G.gameMode=MD.id;
  scene.background=new THREE.Color(MD.bg);
  scene.fog=new THREE.FogExp2(MD.fog,MD.fogD);
  world.hemi=MD.hemi?new THREE.HemisphereLight(0xcfe0ff,0x9a9080,0.78):new THREE.HemisphereLight(0x2c3b52,0x141822,0.30);
  scene.add(world.hemi);
  // Only gameplay code draws from this stream. Three.js UUIDs use their own randomness.
  const previousRandom=gameRandom;
  G.seed=G.seed||((Date.now()>>>0)||1);
  const layoutRandom=seededRandom(G.seed);
  gameRandom=layoutRandom;
  try{
    if(!openVillage())ROOF.HOLD=CAMPAIGNS[G.mapId].holdSeconds;
    buildTextures();
    const build=campaignBuilder(G.mapId);
    configurePlate();
    if(build){
      buildMaterials();
      if(world.terrain){
        const level=world.terrain.buildTerrainMesh(THREE);
        world.levels.push(level);scene.add(level);
        world.layout[0]={rooms:[]};
        for(const col of level.cover.columns){
          const {x,z}=col.position;
          world.cols[0].push(villageCollider({x,z,width:.56,depth:.56,y0:.1,y1:3,los:true}));
        }
      }
      Object.assign(INV,{dao:false,crossbow:false,huochong:false,powder:0,medkit:2,flare:3,barrels:3});
      Object.assign(player,{weapon:'fists',qi:6,snuff:0,holding:false});
      ming=world.ming=build({THREE,scene,world,CFG,G,ROOF,V2,player,INV,KEY,net,camera,DoorC,spawnZombie,
        terrain:world.terrain,grounding:villageGrounding,villageGrounding,createVillageTerrain,
        registry:world.supportRegistry,villageCollider,groundAt,reachClear,losClear,clearPath,navIndex,
        mergeStaticTree,random:layoutRandom,$,translate:T,showPrompt,setBar,showSub,play,burst,emitNoise,roomAt,
        remember,releasePortal,buildHumanoid,upgradeRig,navInvalidate,sightLine,netSend,netBroadcast,
        questCheck,doVictory,refreshHUD:hudInv,sendPosition,doorPoint,reviveLocal,collideCircle,moveActor,navigate,
        showVictory,survivorBody,guide,audio:mingAudio,
        villageMix:(strength,river)=>{
          setLoop('suona_wedding_drone',.29*strength);
          setLoop('river_current_loop',river*(.08+.32*strength));
        },progress:(step,xp)=>{qi=step;extractProg=xp;}});
      if(openVillage()){
        ming=world.ming=ming||{};
        ming.state??={};
      }
      QUEST.splice(0,QUEST.length,...(ming.quests||[]));
      qi=0;
    }
    else{
      gameRandom=previousRandom;
      yield 0;
      gameRandom=layoutRandom;
      for(const step of buildSchoolSteps()){
        gameRandom=previousRandom;
        yield step;
        gameRandom=layoutRandom;
      }
    }
    navIndex();
    // Keep fallback wound placement independent of the school layout stream.
    gameRandom=seededRandom(G.seed);
    if(!ming)preparePark(npcByKey('park'));
  }finally{gameRandom=previousRandom;}
  G.revUsed=0;player.spec=false;G.turned=false;
  setupViewModel();
  setupDust();
  warmParticlePools();
  // fixed flare-light pool: thrown flares claim one instead of ADDING a scene light
  // (a changing light count recompiles every material's shader mid-fight)
  world.nearbyPickups=new Array(4);
  world.pickupLights=Array.from({length:4},()=>{
    const light=new THREE.PointLight(0xffe4b8,0,2.8,1.7);
    scene.add(light);return light;
  });
  world.flareLights=[];
  for(let i=0;i<4;i++){const li=new THREE.PointLight(0xff3300,0,10,1.7);scene.add(li);world.flareLights.push(li);}
  world.flareLightI=0;
  const points=[], spots=[], directions=[];
  scene.traverse(light => {
    if (light.isPointLight && light!==camFill && light!==muzzle) points.push(light);
    if (light.isSpotLight && light!==spot) spots.push(light);
    if (light.isDirectionalLight) directions.push(light);
  });
  world.allDynPoints=points;
  world.lightBudgets=[makeLightBudget(THREE.PointLight,openVillage()?6:8,points),
    makeLightBudget(THREE.SpotLight,1,spots),makeLightBudget(THREE.DirectionalLight,1,directions)];
  setFloorVisibility(0);
  updateLightBudget();
  // Three traverses invisible children in compile(). Pass just the relevant
  // subtree and use the live scene for lights, fog and environment.
  const levels=world.levels;
  const warmSprite=freeBursts[0]?.sp;
  if(warmSprite)warmSprite.visible=true;
  // compile() traverses the source for materials AND gathers visible lights
  // from both arguments. An invisible wrapper avoids counting lights twice.
  const warm=new THREE.Group();
  warm.visible=false;
  const compile=(children,asyncWarm=false)=>{
    warm.children=children;
    try{
      return asyncWarm?renderer.compileAsync(warm,camera,scene):renderer.compile(warm,camera,scene);
    }finally{warm.children=[];}
  };
  yield CFG.FLOORS+2;
  const parallel=!!(IS_BROWSER&&bootToken&&renderer.compileAsync);
  const entry=scene.children.filter(o=>!levels.includes(o)||o===levels[0]);
  const groundPrograms=compile(entry,parallel);
  yield CFG.FLOORS+3;
  const firstPrograms=levels[1]?compile([levels[1]],parallel):null;
  if(parallel){
    // Upload the entry view in short batches while the driver links programs.
    // A synchronous first draw otherwise waits for all pending links at once.
    const textures=new Set();
    for(const root of entry)root.traverseVisible(o=>{
      if(!o.material)return;
      for(const m of [].concat(o.material)){
        for(const t of Object.values(m))if(t?.isTexture&&!t.isRenderTargetTexture)textures.add(t);
      }
    });
    let deadline=performance.now()+7;
    for(const tex of textures){
      renderer.initTexture(tex);
      if(performance.now()>=deadline){
        yield new Promise(resolve=>setTimeout(resolve,0));
        deadline=performance.now()+7;
      }
    }
    yield Promise.all([groundPrograms,firstPrograms]);
  }
  if(warmSprite)warmSprite.visible=false;
  if(IS_BROWSER){
    let next=2;
    const warmNext=()=>{
      if(!world.built||levels!==world.levels)return;
      compile([levels[next++]]);
      if(next<levels.length)requestAnimationFrame(warmNext);
    };
    if(next<levels.length)requestAnimationFrame(warmNext);
    if(!V2.bootReady)V2.loadingPromise?.then(ok=>{
      if(ok&&world.levels===levels&&!ending)setupViewModel();
    });
    V2.stageSchool();
    V2.streamRemaining(G.mapId);
  }
  for(const b of world.furn||[]){
    const bounds=new THREE.Box3().setFromObject(b.mesh);
    b.bounds=bounds;
    b.cx=(bounds.min.x+bounds.max.x)*0.5;
    b.cz=(bounds.min.z+bounds.max.z)*0.5;
    b.wall=world.frontWalls.find(w=>w.f===b.f&&w.x0<=bounds.min.x&&w.x1>=bounds.max.x&&
      (w.z>0?bounds.min.z>w.z:bounds.max.z<w.z));
    b.roomDoors=b.wall?world.doors.filter(d=>d.f===b.f&&d.room===b.wall.key):null;
  }
  world.resources=new Set();
  for(const level of world.levels)collectResources(level,world.resources);
  world.built=true;
  for(const g of world.gates)g.refreshLamp();
}
function charHash(id){
  let n=0;
  for(const c of String(id||''))n=(31*n+c.charCodeAt(0))>>>0;
  return n;
}
function receptionSpawn(slot,id){
  const offset=slot?slot-1:charHash(id)%3;
  return [[-20.8,.78],[-20.8,-.78],[-20.1,0]][offset%3];
}
function beginGame(cont){
  if(ferry)return;
  G.mode='playing';G.started=true;
  setReverb(MD.reverb);
  if(!ming)updateDread(0);else mingAudio();
  if(typeof G.lives!=='number')G.lives=3;
  G.helpMode=false;G.respawnPending=false;G.mwDismissed=false;
  $('menu').style.display='none';$('lobby').style.display='none';$('prologue').style.display='none';
  $('hud').style.display='block';
  $('hintKey').innerHTML=T('hint')+(G.mp?T('hint_mp'):'');
  if(world.terrain)villageStart(cont||!!net.start?.mid);
  else if((cont||net.start?.mid)&&!CHECK.floor&&world.stairRun)world.stairRun.restart();
  else if(cont||(G.mp&&!G.host&&(net.start?.mid||CHECK.floor>0)))player.pos.set(14.5,CHECK.floor*CFG.FH+0.1,0);
  else{
    const [x,z]=G.mp&&!G.host?receptionSpawn(net.mySlot,G.myId):[-21.5,0];
    player.pos.set(x,.1,z);
    player.yaw=Math.atan2(x+22.6,z-1.15);
    player.pitch=-.36;
  }
  if(ming&&!world.terrain&&!cont&&!net.start?.mid){
    player.pos.set(-28.2,G.mp?0.08:0,G.mp?(net.mySlot||0)*.55:0);
    player.yaw=-Math.PI/2;player.pitch=-.15;
  }
  if(playerBody.name){
    playerBody.g.remove(playerBody.name);
    playerBody.name.material.map?.dispose();playerBody.name.material.dispose();
  }
  playerBody.name=nameSprite(G.myName||'You');
  playerBody.name.position.y=2.2;
  playerBody.g.add(playerBody.name);
  aimOrigin.copy(player.pos);aimOrigin.y+=CFG.EYE;
  onFloorChange(clamp(Math.round(player.pos.y/CFG.FH),0,CFG.FLOORS));
  hudInv();hudStats();questCheck();
  if(ming){player.floor=CHECK.floor;G.ringTipA=G.ringTipB=1;ming.restore?.(ming.state,true);return;}
  if(cont){
    setTimeout(()=>radio(T(MD.id==='lite'?'radio_cont_l':'radio_cont')),1500);
  }else{
    // the phone beat: one last message, then the dark
    setTimeout(()=>showSub('<i>'+T('phone_buzz')+'</i>',2.4),1200);
    setTimeout(()=>{showSub('<b>Ji-woo:</b> '+T('phone_msg'),4.5);play('click',{vol:.3,force:true});},4300);
    setTimeout(()=>showSub('<i>'+T('phone_die')+'</i>',2),8300);
    setTimeout(()=>radio(T(MD.id==='lite'?'radio_intro_l':'radio_intro')),11000);
  }
}
function showPause(b){
  if(b){
    if(film||G.mode!=='playing'||!G.started||G.paused||G.uiLock||G.chatOpen||
       player.dead||player.down||player.spec||G.flags.victory)return;
    if(holdAct?.quest==='q_shutter')cancelHold();
    G.uiLock='pause';hushSpatial();
    for(const k in KEY)KEY[k]=false;
    mouse.lmb=false;
    mouse.dx=mouse.dy=mouse.sx=mouse.sy=0;
    toggleGoals(false);
    if(document.pointerLockElement)document.exitPointerLock?.();
  }else if(G.uiLock==='pause')G.uiLock=null;
  // Multiplayer settings block only local input. Host simulation and snapshots continue.
  G.paused=b&&!G.mp;
  if(!G.mp){
    for(const cue of AUD.park)cue.pause(b);
    if(b)setLoop('dread',0);
  }
  $('pause').style.display=b?'flex':'none';
  if(!b&&!G.uiLock&&!player.dead&&!player.down&&!G.flags.victory){
    $('btnPause').blur?.();
    lockPointer();
  }
}

/* ---------------- save / continue (solo runs) ---------------- */
const SAVE_FLAGS=['power','power2','shutter','cctvSeen','secFound','parkFound','parkTalked','parkTurned','parkDead','reach4','jieunFound','jieunTalked','jieunDead','jieunTrusted','jieunKilled','jieunTimeout','safeBreached','reachRoof'];
function saveJieun(){
  const je=npcByKey('jieun');
  if(!je?.decision)return;
  const p=je.parts.g.position,z=world.zombies.find(z=>z.type==='jieun'&&!z.dead);
  return {decision:je.decision,ammo:je.ammo,reloadT:je.reloadT,hp:je.hp,shotSeq:je.shotSeq,
    pos:je.follow?[je.f,p.x,p.y,p.z,je.yaw]:null,
    fall:je.fallAge!=null?[je.fallAge,je.f,p.x,p.z,je.yaw]:null,
    rise:z?.turnAge!=null?[z.turnAge,z.f,p.x,p.z,z.yaw]:null};
}
function saveGame(){
  if(ferry)return;
  if(G.mp||!G.started||G.flags.victory)return;
  try{
    const flags={};for(const k of SAVE_FLAGS)flags[k]=!!G.flags[k];
    localStorage.setItem('zf_save',JSON.stringify({
      ming:ming?{state:ming.state,inv:INV}:undefined,
      v:3,mapId:G.mapId,mode:MD.id,seed:G.seed,ts:Date.now(),leavesV1:doorStates(),lastStair:world.stairRun?.state,
      torchOn:world.stairRun?!!player.on:undefined,
      villageVersion:openVillage()?CAMPAIGNS[G.mapId].saveVersion??2:undefined,
      qk:QUEST[qi]?.k,cards:G.cards,flags,parkTime:npcByKey('park')?.turn?.elapsed,
      jieun:saveJieun(),
      inv:{crowbar:INV.crowbar,flare:INV.flare,medkit:INV.medkit,fl:INV.flashlight,pistol:INV.pistol,ammo:INV.ammo,weapon:player.weapon},
      battery:Math.round(player.battery),hp:Math.round(player.hp),
      checkpoint:CHECK.floor,time:Math.round(G.time),
      chapters:[...G.chaptersSeen],shots:[...spatial.shots],
      kills:G.stats.kills,deaths:G.stats.deaths,lives:(typeof G.lives==='number'?G.lives:3),
      gates:[...G.gatesOpen],locks:world.doors.filter(d=>d.padlocked).map(d=>d.id),boards:[...G.boardsBroken],taken:[...G.taken],seen:[...G.floorsSeen],
    }));
  }catch(e){}
}
function loadSave(){
  try{const s=JSON.parse(localStorage.getItem('zf_save')||'null');
    if(!s||s.v!==3)return null; // saves from before the mission-chain rewrite are incompatible
    const campaign=CAMPAIGNS[s.mapId];
    if(s.mapId==='jiangshi')return null; // Pre-remaster saves remain untouched.
    if(campaign?.topology==='open-village'&&s.villageVersion!==(campaign.saveVersion??2))return null;
    return s;}
  catch(e){return null;}
}
function clearSave(){try{localStorage.removeItem('zf_save');}catch(e){}}
function applySave(s){
  navIndex();
  const wasReady=AUD.ready;AUD.ready=false;RESTORING=true; // stay silent while restoring
  try{
    qi=QI[s.qk]??0;
    world.stairRun?.restore(s.lastStair);
    // The landing blackout is a one-time arrival, including when the save
    // loads at the open gate. Do not spawn another ambush on the player.
    if(world.stairRun&&s.lastStair?.landing&&s.checkpoint>=1)blackoutDone.add(1);
    Object.assign(G.cards,s.cards||{});
    for(const k of SAVE_FLAGS)G.flags[k]=!!(s.flags&&s.flags[k]);
    G.flags.finale=G.flags.flareLit=false;finaleDone=false;extractProg=0;   // the roof is replayed from its start
    if(qi===QI.q_hold)qi=QI.q_flare;
    if(s.inv){INV.crowbar=!!s.inv.crowbar;INV.flare=s.inv.flare|0;INV.medkit=s.inv.medkit|0;INV.flashlight=!!s.inv.fl;
      INV.pistol=!!s.inv.pistol;INV.ammo=s.inv.ammo|0;player.weapon=s.inv.weapon==='pistol'&&INV.pistol?'pistol':'melee';}
    player.battery=s.battery??70;player.hp=clamp(s.hp??100,20,100);
    if(world.stairRun&&s.lastStair){
      INV.battery=player.battery;
      player.on=!!INV.flashlight&&player.battery>0&&s.torchOn!==false;
    }
    CHECK.floor=clamp(s.checkpoint|0,0,Math.max(0,CFG.FLOORS-1));
    playerMaxFloor=CHECK.floor;
    G.time=s.time||0;G.stats.kills=s.kills||0;G.stats.deaths=s.deaths||0;
    G.lives=(typeof s.lives==='number')?s.lives:3;
    spatial.shots=new Set(Array.isArray(s.shots)?s.shots:[]);
    for(const c of s.chapters||[])G.chaptersSeen.add(c);
    for(const id of s.taken||[])G.taken.add(id);
    for(const f of s.gates||[]){const g=world.gates.find(g=>g.f===f);if(g&&!g.open)g.openQuiet();}
    for(const b of s.boards||[])breakBoardQuiet(b);
    restoreLocks(s);
    for(const packet of s.leavesV1||[])applyLeaf(packet);
    for(const it of world.items){if(G.taken.has(it.id)&&!it.taken){it.taken=true;it.g.visible=false;}}
    if(ming){
      if(s.ming){
        Object.assign(INV,s.ming.inv);
        player.weapon=s.inv.weapon;
        restoreCampaign(s.ming.state,true);
        if(world.terrain)villageStart(true);
      }
      return;
    }
    restoreBreakers();
    for(const f of s.seen||[])G.floorsSeen.add(f);
    restoreStory(s.parkTime,s.jieun);
  }finally{AUD.ready=wasReady;RESTORING=false;}
}
setInterval(()=>{if(!film&&G.mode==='playing'&&!G.mp&&G.started&&!G.flags.victory)saveGame();},5000);

/* ---------------- [Tab] goals overlay ---------------- */
function toggleGoals(show){
  if(openVillage())return ming?.toggleGoals?.(show);
  const el=$('goals');
  if(!show){el.style.display='none';return;}
  if(G.mode!=='playing'||G.uiLock||player.dead||player.down||player.spec||G.flags.victory)return;
  const target = schoolGuide && G.mapId==='seowon' ? questTarget() : null;
  const step = schoolStep(target);
  let html='';
  QUEST.forEach((q,i)=>{
    const done=i<qi||G.flags.victory;
    const cls=done?'done':(i===qi?'cur':'');
    const label=i===qi && step?.title ? step.title : T(questKey(i));
    html+='<div class="q '+cls+'">'+(done?'✔ ':(i===qi?'▶ ':'· '))+(i+1)+'. '+esc(label)+'</div>';
  });
  $('goalsList').innerHTML=html;
  if (schoolGuide && G.mapId==='seowon') {
    el.style.display='grid';
    refreshSchoolGuide(target,step);
    const current=$('goalsList').querySelector('.cur');
    if (current) current.scrollIntoView({block:'nearest'});
  } else el.style.display='block';
}

/* menu wiring */
$('tabPlay').onclick=()=>{$('tabPlay').classList.add('on');$('tabHow').classList.remove('on');$('panePlay').classList.remove('hidden');$('paneHow').classList.add('hidden');};
$('tabHow').onclick=()=>{$('tabHow').classList.add('on');$('tabPlay').classList.remove('on');$('paneHow').classList.remove('hidden');$('panePlay').classList.add('hidden');};
$('nameIn').value=(function(){try{return localStorage.getItem('zf_name')||'';}catch(e){return '';}})();
/* mode selection */
G.selMode='scary';
try{
  const qMode=new URLSearchParams(location.search).get('mode');
  if(qMode==='lite'||qMode==='scary')G.selMode=qMode;
  else if(localStorage.getItem('zf_mode')==='lite')G.selMode='lite';
}catch(e){}
function setSelMode(m){
  G.selMode=m;
  try{localStorage.setItem('zf_mode',m);}catch(e){}
  try{document.body.classList.toggle('liteMenu',m==='lite');}catch(e){}
  $('modeScary').ariaPressed=String(m==='scary');
  $('modeLite').ariaPressed=String(m==='lite');
  $('modeScary').classList.toggle('on',m==='scary');
  $('modeLite').classList.toggle('on',m==='lite');
  document.querySelector('#menu .sub').textContent=T(m==='lite'?'sub_lite':'sub_scary');
}
$('modeScary').onclick=()=>setSelMode('scary');
$('modeLite').onclick=()=>setSelMode('lite');
setSelMode(G.selMode);
// Collect by identity because GLTF clones share geometry, textures and sometimes materials.
function collectResources(root,resources){
  root?.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry&&!o.isSprite)resources.add(o.geometry); // Three shares its sprite quad
    if(o.skeleton)resources.add(o.skeleton);
    for(const m of [].concat(o.material||[])){
      if(resources.has(m))continue;
      resources.add(m);
      for(const value of Object.values(m))if(value?.isTexture)resources.add(value);
    }
  });
}
function disposeWorldResources(){
  const shared=new Set([haloTexture,haloPlane,_dotTex,_dripMat,V2.flashlightCookie,
    ...Object.values(_HGEO),...Object.values(_HMAT)]);
  for(const registry of [V2.charGltf,V2.propGltf,V2.vmGltf]){
    for(const asset of Object.values(registry))collectResources(asset.scene,shared);
  }
  for(const maps of [...Object.values(V2.pbrRaw),...V2._pbrCache?.values()||[]]){
    for(const map of Object.values(maps))shared.add(map);
  }
  for(const mat of V2._propMatCache?.values()||[])shared.add(mat);
  // Include both the original build (even removed planks) and later effects or spawns.
  const owned=world.resources||new Set();
  for(const root of [...world.levels,vm,dust,_particleGroup,...flares.map(f=>f.g),
    ...bursts.map(b=>b.sp),...freeBursts.map(b=>b.sp),...freeSmoke.map(s=>s.sp),...pings.map(p=>p.m)])collectResources(root,owned);
  if(vm){camera.remove(vm);vm=null;}
  if(_particleGroup){scene.remove(_particleGroup);_particleGroup=null;}
  freeBursts.length=0;freeDrips.length=0;freeSmoke.length=0;
  for(const p of pings)scene.remove(p.m);
  pings.length=0;
  for(const resource of owned)if(!shared.has(resource))resource.dispose();
  world.resources=null;
}
function resetWorld(){
  blackoutDone.delete(1);
  world.stairRun=null;legacySchool=false;
  if(ferry)return stopFerry();
  missedInteractionAt=-Infinity;
  if(world.terrain){
    ming?.dispose?.();
    world.terrain.onChange=world.terrain.sweep=null;
    world.supportRegistry.records.clear();
    world.terrain=world.supportRegistry=world.district=null;
    player.lastSafePosition=player.lastSafeSurface=null;
    configurePlate('seowon');
  }
  if(ming){
    ming=world.ming=null;
    QUEST.splice(0,QUEST.length,...schoolQuests);
    setLoop('erhu',0);$('breathWrap').hidden=true;
    world.retryAt=world.ambience=null;
  }
  net.chapters.length=0;V2._pending.clear();
  playerBody.g.visible=false;
  for(const r of net.remotes.values())if(r.vis)r.vis.parts.g.visible=!r.spec;
  player.hideRoom=null;player.noiseAt=-Infinity;player.awareness='';net.lastLeafTime=-Infinity;
  $('stealth').className='';$('integrity').hidden=true;
  bootToken=null;
  finishFilm(film,null,true);
  hushSpatial();
  spatial.shots.clear();spatial.last.clear();spatial.next=spatial.poundSide=0;
  spatial.echo=null;spatial.floor=-1;
  subQ.length=0;subT=0;$('subtitle').innerHTML='';
  player.stepAcc=player.bobT=0;player.exhausted=false;lastFootstep=null;
  stopCues(AUD.park);
  setReverb(false);setLoop('chopper',0);
  if(AUD.loops.dread){
    const bed=AUD.loops.dread,now=AUD.ctx.currentTime;
    bed.gain.setTargetAtTime(0,now,0.005);
    bed._src.stop?.(now+0.03);
    delete AUD.loops.dread;
  }
  AUD.threat=AUD.radioAt=AUD.stingAt=AUD.heartT=0;AUD.breathT=0.9;
  hideCCTV();disposeCCTV();
  disposeWorldResources();
  player.throwT=player.medkitT=0;
  archiveRunning=false;choiceSt=null;jieunResolved=false;
  clearTimeout(suspectShow.t);clearTimeout(showVerdict.t);suspectHide();
  $('verdict').style.display='none';
  {const c=$('choice');if(c)c.style.display='none';}
  for(const d of drips)scene.remove(d.sp);drips.length=0;dripDecals.length=0;
  for(const g of world.levels)if(g.parent)g.parent.remove(g);
  for(const f of flares){if(f.g.parent)f.g.parent.remove(f.g);}
  flares.length=0;
  for(const b of bursts){if(b.sp.parent)b.sp.parent.remove(b.sp);}
  bursts.length=0;
  _lastSquadKey='';_lastHp=-1;_lastSt=-1;_lastBt=-1;_lastBtLow=null;_lastLives='';
  _lastIntegHidden=null;_lastIntegCls='';_lastIntegW='';
  _wpLastDisp='';_wpLastTxt='';_wpLastCol='';
  player._lastDmgOp=null;
  world.cols=Array.from({length:CFG.FLOORS+1},()=>[]);
  world.levels=[];world.layout=[];world.items=[];world.doors=[];world.gates=[];world.zombies=[];world.npcs=[];
  navReset();
  world.furn=[];world.keep=[];world.zmap=new Map();world.flicker=[];world.termMons=[];
  world.roomDoor={};world.frontWalls=[];world.breakers={};world.terminal=world.override=null;world.roofGroup=null;world.heli=null;
  ending=null;G.jTension=0;
  document.body.classList.remove('cine');
  for(const id of ['suspect','verdict','cine'])if($(id))$(id).style.display='none';
  for(const budget of world.lightBudgets||[]) scene.remove(...budget.padding);
  world.lightBudgets=null;world.allDynPoints=[];
  world.slotLights=[];
  for(const li of (world.flareLights||[]))if(li.parent)li.parent.remove(li); // pooled lights live in the scene · recycle, don't re-add
  world.flareLights=[];
  if(world.hemi)scene.remove(world.hemi);
  for(const light of world.pickupLights||[])scene.remove(light);
  world.pickupLights=[];
  world.cityClock=null;world.clouds=null;world.built=false;
  world.safe=null;world.parkZ=null;world.alarms=[];world.extract=null;world.roofLight=null;
  debris.length=0;
  for(const k in workProg)delete workProg[k];
  if(holdAct)holdAct=null;
  WATCHER.z=null;WATCHER.state='off';
  ZID=0;ITEM_N=0;
  if(dust){scene.remove(dust);dust=null;}
}
function setLang(l){
  LANG=l;
  try{localStorage.setItem('zf_lang',l);}catch(e){}
  if(ferry){applyLang();$('ctrlList').textContent=T('ming_controls');return;}
  if(ming&&G.mode==='playing'&&world.built){
    applyLang();
    if(openVillage())ming.onDistrictChange?.(world.district);
    else ming.floor(player.floor);
    ming.hud?.();return;
  }
  if(G.mode==='playing'&&world.built){
    const y=player.pos.y;
    let sv=null;
    if(!G.mp){saveGame();sv=loadSave();}
    if(G.mp){applyLang();toast(T('t_lang_mp'));return;}
    resetWorld();
    legacySchool=!!sv&&!sv.lastStair;
    startWorld(MD.id);
    setReverb(MD.reverb);
    if(sv)applySave(sv);
    player.pos.y=y;player.vy=0;
    player.floor=clamp(Math.round(y/CFG.FH),0,CFG.FLOORS);
    for(let i=0;i<world.levels.length;i++)world.levels[i].visible=(Math.abs(i-player.floor)<=2);
    if(world.roofGroup)world.roofGroup.visible=(player.floor>=CFG.FLOORS-1);
    onFloorChange(player.floor);
    hudInv();hudStats();questCheck();
    toast(T('t_lang'));
  }
  applyLang();
}
$('langEn').onclick=()=>setLang('en');
$('langZh').onclick=()=>setLang('zh');
$('langVi').onclick=()=>setLang('vi');
$('langId').onclick=()=>setLang('id');
applyLang();
/* continue-run button + touch warning */
(function(){
  const b=$('btnContinue');
  if(loadSave())b.classList.remove('hidden');
  b.onclick=()=>{
    const sv=loadSave();if(!sv)return;
    switchMap(sv.mapId||'seowon');
    resetRoom();G.mp=false;G.host=true;G.myName=getName();
    if(!NOLOCK)lockPointer();
    bootRun(sv.mode||'scary',true);
  };
  if(window.matchMedia&&!window.matchMedia('(pointer:fine)').matches)menuMsg(T('msg_kbm'));
})();
$('btnSolo').onclick=()=>{resetRoom();G.mp=false;G.host=true;G.gameMode=G.selMode;G.myName=getName();showPrologue();};
$('btnHost').onclick=()=>{G.myName=getName();G.gameMode=G.selMode;loadPeer().then(hostRoom);};
function toggleJoin(open){
  $('joinRow').classList.toggle('hidden',!open);
  $('btnJoin').ariaExpanded=String(open);
  if(open)$('codeIn').focus();
}
$('btnJoin').onclick=()=>toggleJoin($('joinRow').classList.contains('hidden'));
$('codeIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('btnConnect').click();});
const inviteCode=new URLSearchParams(location.search).get('room')?.toUpperCase();
if(/^[A-HJ-NP-Z2-9]{5}$/.test(inviteCode)){
  $('codeIn').value=inviteCode;
  toggleJoin(true);
}
$('btnConnect').onclick=()=>{
  const c=$('codeIn').value.trim().toUpperCase();
  if(!/^[A-HJ-NP-Z2-9]{5}$/.test(c)){menuMsg(T('msg_entercode'));return;}
  G.myName=getName();G.mp=true;G.host=false;loadPeer().then(()=>joinRoom(c));
};
if(IS_BROWSER)try{
  const savedRoom=sessionStorage.getItem('nightfall.rejoin');
  sessionStorage.removeItem('nightfall.rejoin');
  if(savedRoom&&/^[A-HJ-NP-Z2-9]{5}$/.test(savedRoom)){
    toggleJoin(true);$('codeIn').value=savedRoom;
    $('btnConnect').click();
  }
}catch{}
$('btnStart').onclick=()=>{
  if(!G.host)return;
  refreshLobby();
  G.seed=G.seed||(1+Math.floor(Math.random()*2e9));
  net.start={t:'start',mapId:G.mapId,mode:G.gameMode||G.selMode,seed:G.seed};
  netBroadcast(net.start);
  showPrologue();
};
$('btnLobbyLeave').onclick=()=>location.reload();
$('btnPause').onclick=()=>showPause(true);
$('btnResume').onclick=e=>{e.stopPropagation();showPause(false);};
$('btnQuit').onclick=()=>location.reload();
$('btnDeathMenu').onclick=()=>location.reload();
$('choiceTrust').onclick=()=>resolveJieun('trust');
$('choiceKill').onclick=()=>resolveJieun('kill');
$('giveMed').onclick=e=>{e.stopPropagation();giveJieunMedkit();};
$('btnRespawn').onclick=()=>{if(player.dead&&G.respawnPending)respawnPlayer();};
$('missionX').onclick=()=>showHelp(false);
$('helpBtn').onclick=()=>showHelp(!G.helpOpen);
$('specPrev').onclick=()=>specCycle(-1);$('specNext').onclick=()=>specCycle(1);$('specQuit').onclick=()=>location.reload();
$('giveClose').onclick=()=>closeGive();
$('vMic').onclick=()=>micToggle();$('vSpk').onclick=()=>spkToggle();
$('btnVicMenu').onclick=()=>location.reload();
async function copyText(code){
  try{await navigator.clipboard.writeText(code);return true;}catch{}
  const a=document.createElement('textarea'),active=document.activeElement;
  const selection=window.getSelection(),ranges=[];
  for(let i=0;i<selection.rangeCount;i++)ranges.push(selection.getRangeAt(i).cloneRange());
  a.value=code;a.readOnly=true;a.style.cssText='position:fixed;left:-9999px;opacity:0';
  document.body.appendChild(a);
  try{a.select();return document.execCommand('copy');}catch{return false;}
  finally{
    a.remove();active?.focus?.({preventScroll:true});
    selection.removeAllRanges();for(const range of ranges)selection.addRange(range);
  }
}
let copyTimer;
const helper=$('lobbyCopyHint')||$('btnCopyCode'),copyLabel=helper?.textContent;
async function copyRoomCode(){
  const code=String(net.code||'').trim();
  if(!code)return;
  const label=$('lobbyCode');
  if(label.textContent!==code)label.textContent=code;
  if(!await copyText(code))return;
  toast(T('lb_copied')+' · '+code);
  label.dataset.copied='1';
  if(helper)helper.textContent=T('lb_copied');
  clearTimeout(copyTimer);
  copyTimer=setTimeout(()=>{
    delete label.dataset.copied;
    if(helper)helper.textContent=copyLabel;
  },1200);
}
if(IS_BROWSER){
  const badge=document.createElement('style');
  badge.textContent='#lobbyCode{position:relative;user-select:text}#lobbyCode[data-copied="1"]::after{content:"✓";position:absolute;right:-36px;top:30%;font:700 26px system-ui;color:#89edba}';
  document.head.appendChild(badge);
}
$('lobbyCode').onclick=copyRoomCode;
if($('btnCopyCode'))$('btnCopyCode').onclick=copyRoomCode;
$('sensR').oninput=e=>{SET.sens=e.target.value/100;saveSet();};
$('volR').oninput=e=>{setVolume(e.target.value/100);};
$('fovR').oninput=e=>{SET.fov=+e.target.value;saveSet();};
document.body.addEventListener('click',()=>{if(!film&&performance.now()>=filmInputUntil&&G.mode==='playing'&&G.started&&!G.paused&&!G.uiLock&&!pointerLocked&&!player.dead)lockPointer();});

/* ---------------- init + main loop ---------------- */
function init(){
  // Only warm the selected school's entry kit. The ferry owns its own boot.
  if(IS_BROWSER&&!ancient())requestAnimationFrame(()=>{
    if(!ancient())V2.preloadBoot(G.mapId,null,G.selMode);
  });
  setupCameraRig();
  setupPlayerBody();
  loop();
}
let lastT=performance.now(),lockHintShown=false;
let _perfEmaMs=16.7,_perfFrame=0,_forceShadow=true,_slowStreak=0,_fastStreak=0;
function updatePerfGovernor(rawMs){
  _perfFrame++;
  const clamped=Math.min(100,Math.max(4,rawMs));
  _perfEmaMs=_perfEmaMs*0.92+clamped*0.08;
  if(player.on&&spot.intensity>0.01){
    if(_perfEmaMs<18){
      renderer.shadowMap.autoUpdate=true;
      _forceShadow=false;
    }else if(_perfEmaMs<27){
      renderer.shadowMap.autoUpdate=false;
      if((_perfFrame&1)===0||_forceShadow){renderer.shadowMap.needsUpdate=true;_forceShadow=false;}
    }else{
      renderer.shadowMap.autoUpdate=false;
      if((_perfFrame%3)===0||_forceShadow){renderer.shadowMap.needsUpdate=true;_forceShadow=false;}
    }
  }else{
    renderer.shadowMap.autoUpdate=false;
  }
  if(_perfEmaMs>27){
    _slowStreak++;_fastStreak=0;
    if(_slowStreak>=40&&curDpr>0.85){
      curDpr=Math.max(0.85,+(curDpr-0.15).toFixed(2));
      renderer.setPixelRatio(curDpr);
      _slowStreak=0;
    }
  }else if(_perfEmaMs<15){
    _fastStreak++;_slowStreak=0;
    if(_fastStreak>=90&&curDpr<BASE_DPR){
      curDpr=Math.min(BASE_DPR,+(curDpr+0.1).toFixed(2));
      renderer.setPixelRatio(curDpr);
      _fastStreak=0;
    }
  }else{_slowStreak=0;_fastStreak=0;}
}
function loop(){
  requestAnimationFrame(loop);
  const now=performance.now();
  const rawMs=now-lastT;
  let dt=Math.min(0.05,rawMs/1000);
  lastT=now;
  if(film){tickFilm(film,now);if(!G.mp||!film?.chapter)return;}
  if(bootToken||net.syncing)return;
  if(ferry){
    if(player.dead)return startFerry(G.gameMode);
    ferry.frame(Math.min(.25,rawMs/1000));
    return;
  }
  if(G.mode==='playing'&&G.started&&!G.paused)updatePerfGovernor(rawMs);
  if(G.mp&&$('pause').style.display==='flex'&&(G.uiLock!=='pause'||player.dead||player.down||G.flags.victory))showPause(false);
  if(G.hitStopT>0){
    G.hitStopT=Math.max(0,G.hitStopT-dt);
    dt*=0.08;
  }
  G.dt=dt;
  if(G.mode==='playing'&&G.started&&!G.paused&&ending){
    updateEnding(dt);
    updateBursts(dt);
  }else if(G.mode==='playing'&&G.started&&!G.paused&&!(ming&&G.flags.victory)){
    G.time+=dt;
    if(player.spec)updateSpectate(dt);
    else{updatePlayer(dt,G.time);updateInteract(dt);}
    updateChapters();
    if(film&&!G.mp)return;
    updatePickupLights(G.time);
    for(const z of world.zombies)z.update(dt,G.time);
    watcherUpdate(dt);
    updateFlares(dt,G.time);
    updateEvents(dt);
    updateSub(dt);
    updatePings(dt);
    
    for(const d of world.doors)d.update(dt);
    for(const gt of world.gates)gt.update(dt);
    for(const npc of world.npcs)npc.update(dt,G.time);
    if(G.mp){
      if(!G.host&&now>=net.posT){
        net.posT=now+1000/30-1;
        sendPosition(holdAct?.quest==='q_shutter'?'held':undefined);
      }
      if(G.host&&now>=net.snapT){
        net.snapT=now+49;
        if(net.conns.some(c=>c.open&&c.meta?.loaded)){
          const snap=makeSnapshot();
          for(const c of net.conns){
            if(c.open&&c.meta?.loaded&&(c.dataChannel?.bufferedAmount||0)<65536)c.send({...snap,awareness:net.remotes.get(c.meta.id)?.awareness||''});
          }
        }
      }
      if(!ming&&!G.flags.shutter&&holdAct?.quest!=='q_shutter'){
        const m=world.override.mesh;
        const progress=net.lever;
        m.rotation.x=lerp(m.userData.off,m.userData.on,progress||0);
      }
      for(const r of net.remotes.values())if(r.vis)r.vis.update(dt,r);
    }
    updateRoof(dt);
    updateVoices();
    updateDebris(dt);
    hudTick(dt);
    updateBursts(dt);updateDrips(dt);
    updateDust(dt,G.time);
    if(world.clouds)for(const cl of world.clouds){cl.position.x+=dt*0.4;if(cl.position.x>70)cl.position.x=-70;}
    drawRing();
    hudSquad();
    const wantHint=G.started&&!pointerLocked&&!G.paused&&!G.uiLock&&!player.dead&&!G.flags.victory&&!NOLOCK;
    if(wantHint!==lockHintShown){lockHintShown=wantHint;$('lockHint').style.display=wantHint?'block':'none';}
    if(document.body.classList.contains('monitoring')&&(G.uiLock!=='cctv'||player.dead||player.down||player.spec))hideCCTV();
  }else if(G.mode==='playing'&&G.paused){
    // frozen; still render
  }
  updateLightBudget();
  updateWorldMarkers();
  if(G.uiLock==='cctv'){
    if($('cctvLog').style.display!=='flex')renderCCTV(now,true);
    return;
  }
  if(world.built)renderCCTV(now,false);
  renderer.render(scene,camera);
}
init();
if(IS_BROWSER&&ancient()&&(()=>{const q=new URLSearchParams(location.search);return q.get('start')==='1'||q.get('qa')==='1'&&q.get('menu')!=='1';})()){
  G.mp=false;G.host=true;startFerry(G.selMode);
}
addEventListener('pagehide',e=>{if(!e.persisted&&ferry)stopFerry();});
/* test hook (harmless in-browser; powers the headless simulation harness) */
window.__game={V2,G,INV,player,world,get camera(){return ferry?.camera||camera;},KEY,mouse,CHECK,CFG,flares,pings,net,get scene(){return ferry?.scene||scene;},renderer,
  getMD:()=>MD,NAV,navIndex,navPortal,navIdx,navMask,navField,getXP:()=>extractProg,setXP:v=>{extractProg=v;},drawCCTV,openCCTV,giveJieunMedkit,onKey,questTarget,waypointDir,getQuest:()=>qi,setQuest:v=>{qi=v;},startWorld,beginGame,saveGame,loadSave,applySave,questCheck,resetWorld,addKeepClear,boxHitsKeepClear,
  QUEST,QI,questAt,npcByKey,startJieunChoice,resolveJieun,companion,doVictory,getEnding:()=>ending,takeItem,giveItem,openGive,micToggle,VOICE,damagePlayer,reviveLocal,playerTurns,onPlayerDown,GUN,MELEE,interactTargets,freeSpot,inSafeRoom,lightRoofFlare,parkTurn,debris,ROOF,T,getExtract:()=>extractProg,getHold:()=>holdAct,workProg,
  spawnZombie,emitNoise,makeSnapshot,...(QA_HEADLESS||!IS_BROWSER?{onData,acceptConn,startFerry,switchMap,setLang,SET,updateChapters,onFloorChange,updateEnding,flagsBits,moveActor,clearPath,reachClear,sightLine,villageCollider,getBody:()=>playerBody}:{}),applySnap,applySnapState,collideCircle,groundAt,losClear,doorPoint,noting:null,getAUD:()=>AUD,ensureAudio,spatialAudio,
  step:(n=1)=>{ // headless/suspended-tab testing: run the update pipeline without rAF
    if(ferry){ferry.advance(n/60);return G.time;}
    const dt=1/60;
    for(let i=0;i<n;i++){
      if(ming&&G.flags.victory)break;
      G.dt=dt;G.time+=dt;
      updatePlayer(dt,G.time);
      updatePickupLights(G.time);
      updateInteract(dt);
      updateChapters();
      for(const z of world.zombies)z.update(dt,G.time);
      updateFlares(dt,G.time);
      updateEvents(dt);
      updateSub(dt);
      updatePings(dt);
      
      for(const d of world.doors)d.update(dt);
      for(const gt of world.gates)gt.update(dt);
      for(const npc of world.npcs)npc.update(dt,G.time);
      if(G.mp){/* net ticks skipped in step mode */}
      updateRoof(dt);
      updateVoices();
      updateDebris(dt);
      updateBursts(dt);
      updateDrips(dt);
      hudTick(dt);
      updateDust(dt,G.time);
      drawRing();
    }
    updateLightBudget();
    updateWorldMarkers();
    return G.time;
  }};
