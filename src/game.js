// Shared game layer: HUD scaffolding, toasts, tap input, time speed, fixed-step
// simulation, follow camera. Modes plug in: Commander (send help to the city),
// Be The Disaster (drive one yourself) and Sandbox (drop zombies and disasters).
import { openStation } from './radiobox.js';
import { LOGO } from './logo.js';
import { fightSpeedName, cycleFightSpeed } from './kit.js';
import { openLevels } from './levelmenu.js';
import { openMoves } from './movesmenu.js';
import * as THREE from 'three';
import { ST, KIND } from './people.js';
import { Commander } from './commander.js';
import { Profile, UNLOCK, UPGRADES, LEVELS, MAX_LEVEL, HAZARD_LEVEL, BE_LEVEL } from './profile.js';
import { HAZARDS, WEATHER, threatName } from './disasters.js';
import { BeTheDisaster, BE } from './be.js';
import { Gauge, SIZED } from './gauge.js';
import { Responders } from './response.js';
import { curvedHit } from './curve.js';
import { PLACES, PATH, placeKey, travel, settle } from './places.js';
import { dragScroll, sideAdd } from './ui.js';
import { Folk } from './folk.js';
import { SEE } from './see.js';
import { DisasterTV } from './tv.js';
import { THUMB } from './thumbs.js';
import { LAB } from './lab.js';
import { HeroGame, HS, pickScreen, legend } from './herogame.js';
import { openMap } from './storymap.js';
import { kitPanel } from './kitmenu.js';

const CSS = `
#zd-top{position:fixed;left:0;right:70px;top:0;display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;
  padding:calc(8px + env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 0 max(10px, env(safe-area-inset-left));pointer-events:none;
  font:600 12px/1 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f6ead2;letter-spacing:.04em}
.zd-pill{display:flex;gap:6px;align-items:baseline;background:rgba(28,20,12,.62);border:1px solid rgba(255,236,200,.14);
  border-radius:8px;padding:6px 9px;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.zd-pill b{font-size:15px;font-variant-numeric:tabular-nums;letter-spacing:0}
.zd-pill i{font-style:normal;font-size:10px;opacity:.75;text-transform:uppercase}
.zd-h b{color:#fff4e0}.zd-i b{color:#ffc233}.zd-z b{color:#a6ff4d}.zd-d b{color:#e07a6a}.zd-rp b{color:#7be0ff}
.zd-al{border-color:rgba(255,120,60,.35)}.zd-al b{color:#ffb070;font-size:12px;letter-spacing:.03em}
.zd-al.a3 b{color:#ff8a4a}.zd-al.a4 b{color:#ff5a3a}
#zd-clock{opacity:.85;font-variant-numeric:tabular-nums}
#zd-bar{position:fixed;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;
  padding:0 max(8px, env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))}
#zd-bar > *{pointer-events:auto}
#zd-bar [hidden]{display:none!important}
.zd-dock{order:3;display:flex;gap:6px;width:100%;max-width:520px;align-items:stretch}
.zd-dock .zd-btn{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px 2px 7px;
  font-size:10.5px;line-height:1.15;letter-spacing:.02em;text-transform:none;text-align:center}
.zd-dock .zd-btn svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.zd-dock .zd-btn .l{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:100%}
.zd-dock .zd-btn.on{border-color:#a6ff4d;color:#a6ff4d}
.kit .zd-btn.on{border-color:#a6ff4d;color:#a6ff4d}.kit .g{display:flex;flex-wrap:wrap;gap:6px}.kit .zd-btn{padding:8px 10px;font-size:12px}
.zd-extra{order:1;display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;max-width:100%}
#zd-help{background:rgba(200,60,40,.9);border-color:rgba(255,160,130,.6);color:#fff0e8;padding:10px 16px}
#zd-help.on{background:rgba(230,80,50,.95)}
#zd-followchip{display:flex;align-items:center;gap:10px;background:rgba(28,20,12,.82);border:1px solid rgba(166,255,77,.4);border-radius:20px;padding:4px 4px 4px 14px;
  font:600 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f6ead2;max-width:100%;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
#zd-followchip b{color:#a6ff4d}
#zd-followchip .zd-btn{padding:7px 11px;min-width:0;border-radius:15px;font-size:11px}
.zd-btn{appearance:none;border:1px solid rgba(255,236,200,.18);background:rgba(28,20,12,.72);color:#f6ead2;border-radius:10px;
  font:700 12px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:11px 12px;
  backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);touch-action:manipulation;cursor:pointer;min-width:52px;position:relative;overflow:hidden}
.zd-btn:active{transform:translateY(1px)}
.zd-btn:focus-visible{outline:2px solid #a6ff4d;outline-offset:2px}
#zd-drop{background:rgba(70,98,34,.85);border-color:rgba(166,255,77,.5);display:flex;gap:8px;align-items:center}
#zd-drop .n{background:#a6ff4d;color:#1d2a0e;border-radius:6px;padding:3px 6px;font-variant-numeric:tabular-nums}
#zd-drop.empty{background:rgba(28,20,12,.72);border-color:rgba(255,236,200,.18);opacity:.7}
#zd-find.on{border-color:#a6ff4d;color:#a6ff4d}
#zd-good.on{border-color:#8fd3ff;color:#8fd3ff}
.zd-cardwrap{order:2;position:relative;width:100%;max-width:640px}
.zd-cards{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0}
.zd-cards::-webkit-scrollbar{display:none}
.zd-cardwrap.cl .zd-cards{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 40px);mask-image:linear-gradient(90deg,transparent 0,#000 40px)}
.zd-cardwrap.cr .zd-cards{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent)}
.zd-cardwrap.cl.cr .zd-cards{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 40px,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 40px,#000 calc(100% - 40px),transparent)}
.zd-arr{position:absolute;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:15px;border:1px solid rgba(255,236,200,.3);background:rgba(28,20,12,.92);
  color:#f6ead2;font:700 18px/1 system-ui,sans-serif;padding:0 0 2px;display:none;z-index:1;cursor:pointer;touch-action:manipulation}
.zd-arr.l{left:0}.zd-arr.r{right:0}
.zd-cardwrap.cl .zd-arr.l,.zd-cardwrap.cr .zd-arr.r{display:block}
.zd-cards > :first-child{margin-left:auto}.zd-cards > :last-child{margin-right:auto}
.zd-cards .zd-card{flex:none}
.zd-card{display:flex;flex-direction:column;gap:4px;align-items:center;min-width:62px;padding:8px 7px 7px;text-transform:none;letter-spacing:.02em}
.zd-card .nm{font-size:11px;white-space:nowrap}
.zd-card .cost{font-size:11px;color:#7be0ff;font-variant-numeric:tabular-nums}
.zd-card .cd{position:absolute;left:0;right:0;bottom:0;height:0;background:rgba(255,236,200,.18);pointer-events:none}
.zd-card.sel{border-color:#a6ff4d;box-shadow:0 0 0 2px rgba(166,255,77,.35) inset;background:rgba(60,88,30,.85)}
.zd-card.off{opacity:.45}
.zd-nuke{border-color:rgba(255,90,60,.5)}.zd-nuke .cost{color:#ff8a6a}
body.zd-flying #zd-toast{left:calc(50% + 28px);max-width:calc(100vw - 180px)}
#zd-toast{position:fixed;left:50%;top:calc(112px + env(safe-area-inset-top));transform:translateX(-50%);max-width:min(80vw,380px);
  background:rgba(28,20,12,.66);color:#f6ead2;border:1px solid rgba(255,236,200,.14);border-radius:9px;padding:6px 10px;
  font:600 12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;pointer-events:none;transition:opacity .4s;opacity:0}
#zd-fps{position:fixed;right:max(8px, env(safe-area-inset-right));bottom:calc(var(--zd-bar-h, 64px) + 4px);font:10px system-ui,sans-serif;color:#f6ead2;opacity:.45;pointer-events:none}
#zd-end{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(14,10,6,.78);z-index:35;
  padding:max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));box-sizing:border-box;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f6ead2}
#zd-end[hidden]{display:none}
#zd-end .box{background:rgba(32,24,14,.95);border:1px solid rgba(255,236,200,.18);border-radius:14px;padding:20px 18px 16px;max-width:360px;width:100%;text-align:center;
  max-height:100%;overflow-y:auto;box-sizing:border-box}
#zd-end .stats{margin-top:14px;font-size:13px}
#zd-end .stats .line{padding:4px 0}
#zd-end h2{margin:0 0 4px;font-size:24px;letter-spacing:.02em}
#zd-end .stars{font-size:30px;letter-spacing:6px;color:#ffc233;margin:4px 0 10px}
#zd-end .stars span{opacity:.25}
#zd-end .line{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-top:1px solid rgba(255,236,200,.1);font-variant-numeric:tabular-nums}
#zd-end .line b{color:#fff4e0}
#zd-end .score{font-size:20px;margin:12px 0 4px;color:#7be0ff}
#zd-end .zd-btn{margin-top:12px;background:rgba(28,20,12,.9);border-color:rgba(255,236,200,.25);padding:13px 22px;font-size:13px}
#zd-menu{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;box-sizing:border-box;pointer-events:none;
  background:linear-gradient(180deg,rgba(5,7,13,.5) 0,rgba(5,7,13,0) 24%,rgba(5,7,13,0) 55%,rgba(5,7,13,.55) 100%);transition:opacity .35s;
  padding:max(14px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f6ead2}
#zd-menu > *{pointer-events:auto}
#zd-menu[hidden]{display:none}
#zd-menu.gone{opacity:0}
#zd-menu.gone .box{transform:translateY(60px)}
#zd-menu .mtitle{position:absolute;left:0;right:0;top:max(18px, env(safe-area-inset-top));text-align:center;pointer-events:none}
#zd-menu .mtitle .tag{margin:4px 0 0;font-size:11.5px;font-weight:700;letter-spacing:.03em;text-transform:none;opacity:1;color:#ffd6ef;text-shadow:0 0 10px rgba(255,79,163,.7),0 1px 6px rgba(0,0,0,.8)}
#zd-menu .box{width:100%;max-width:420px;background:rgba(27,10,46,.88);border:1px solid rgba(196,128,255,.32);box-shadow:0 0 28px rgba(140,60,255,.25);border-radius:16px;text-align:center;max-height:calc(100% - 96px);
  display:flex;flex-direction:column;overflow:hidden;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:transform .35s}
#zd-menu .mbody{overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 12px;min-height:0;flex:1 1 auto}
#zd-menu .modes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
#zd-menu .zd-btn.mode{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 4px 10px;text-transform:none;letter-spacing:.02em;font-size:13px}
#zd-menu .mode svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#zd-menu .mode b{font-size:13px;line-height:1.15}
#zd-menu .mode span{font-size:10.5px;line-height:1.2;font-weight:600;opacity:.75}
#zd-menu .mrow{display:flex;gap:8px;align-items:center;margin-top:10px}
#zd-menu .mrow .zd-btn{flex:1 1 0;min-width:0;padding:11px 6px;font-size:11px;text-decoration:none;display:block}
#zd-menu .mside{flex:none;display:flex}
#zd-menu .box.tall{height:calc(100% - 96px);backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(27,10,46,.95)}
#zd-menu .rgl{position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
#zd-menu .rsec{text-align:left}
#zd-menu .rsec h2{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#e2c2ff;margin:14px 0 8px;display:flex;align-items:center;gap:10px}
#zd-menu .rsec h2::after{content:"";flex:1;height:1px;background:rgba(196,128,255,.3)}
#zd-menu .rsec .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:7px}
#zd-menu .rsec .tile{aspect-ratio:1/1;position:relative;border-radius:9px;background:rgba(160,90,255,.07);border:1px solid rgba(196,128,255,.16)}
#zd-menu .rsec .lbl{position:absolute;z-index:3;left:0;right:0;margin:0 auto;bottom:5px;width:-webkit-fit-content;width:fit-content;max-width:92%;box-sizing:border-box;text-align:center;background:rgba(38,14,66,.9);
  border:1px solid rgba(196,128,255,.35);color:#fff;padding:3px 6px;border-radius:5px;font:700 8.5px/1.15 system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase}
#zd-menu .rsec .lbl small{display:block;font-size:7.5px;font-weight:600;opacity:.7;letter-spacing:.02em}
#zd-menu .mhead{display:flex;align-items:center;gap:12px;padding:10px 12px;border-bottom:1px solid rgba(196,128,255,.28);flex:none;background:rgba(40,14,70,.7)}
#zd-menu .mhead .zd-btn{padding:9px 12px;font-size:12px;min-width:0;min-height:44px;flex:none}
#zd-menu .own-go{min-width:64px;min-height:44px}
#zd-menu .ufo .rim::after,#zd-menu .ufo .orbfire::after{content:'';position:absolute;inset:-12px -6px}
#zd-menu .mhead .mt{flex:1;text-align:left;font-weight:800;font-size:15px;letter-spacing:.14em;text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#zd-menu .mtitle h1 svg{display:block;width:min(70vw,300px);height:auto;margin:0 auto;filter:drop-shadow(0 0 14px rgba(255,79,163,.45))} /* the logo (logo.js) */
#zd-menu h1{margin:0;white-space:nowrap;font:900 24px/1 Impact,Futura-CondensedExtraBold,\"Arial Black\",sans-serif;letter-spacing:.04em;color:#f4eee4;text-shadow:3px 3px 0 #7a0d12,0 0 22px rgba(255,79,163,.55)} /* the PLAY screen's logo */
#zd-menu .tag{font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.7;margin:2px 0 14px}
#zd-menu .rank{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;margin:0 0 6px}
#zd-menu .rank b{font-size:16px;color:#a6ff4d}
#zd-menu .bar{height:8px;border-radius:4px;background:rgba(196,128,255,.18);overflow:hidden;margin:0 0 4px}
#zd-menu .bar i{display:block;height:100%;background:linear-gradient(90deg,#7be0ff,#a6ff4d)}
#zd-menu .next{font-size:11px;opacity:.7;margin:0 0 16px}


#zd-menu .btns{display:flex;flex-direction:column;gap:9px}
#zd-menu .zd-btn{padding:14px 16px;font-size:14px;color:#fff;background:linear-gradient(#8a3bff,#5216c2);border-color:rgba(255,255,255,.3);box-shadow:0 0 12px rgba(138,59,255,.4);text-shadow:0 1px 2px rgba(0,0,0,.35)} /* neon buttons, white writing */
#zd-menu .zd-btn.main{background:linear-gradient(#ff4fa3,#b3123f);border-color:rgba(255,255,255,.4);box-shadow:0 0 14px rgba(255,79,163,.5)}
#zd-menu .zd-btn.mode[data-play="commander"]{background:linear-gradient(#3ee86a,#0b8a3a);box-shadow:0 0 14px rgba(62,232,106,.45)}
#zd-menu .zd-btn.mode[data-go="be"]{background:linear-gradient(#ff4fa3,#b3123f);box-shadow:0 0 14px rgba(255,79,163,.5)}
#zd-menu .zd-btn.mode[data-play="sandbox"]{background:linear-gradient(#22d3ff,#0a5bd6);box-shadow:0 0 14px rgba(34,211,255,.5)}
#zd-menu .zd-btn.mode[data-play="tv"]{background:linear-gradient(#ffa52b,#d1450a);box-shadow:0 0 14px rgba(255,165,43,.5)}
#zd-menu .mode span{opacity:.9}
#zd-menu .zd-side-btn{background:rgba(64,22,110,.85);border-color:rgba(196,128,255,.45);box-shadow:0 0 10px rgba(138,59,255,.35)}
#zd-menu .box.saucer{background:transparent;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;overflow:visible;max-width:440px} /* the saucer (Sean's picture) */
#zd-menu .box.saucer .mbody{overflow:visible;padding:0 0 4px}
@media (orientation:portrait){#zd-menu .box.saucer{max-width:min(440px, calc(110vh - 330px));max-width:min(440px, calc(110dvh - 330px))}}
#zd-menu .ufo{position:relative;margin:0 -16px;aspect-ratio:400/248}
#zd-menu .ufo .hull{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#zd-menu .ufo .hull .spin{animation:zdSpin 2.4s steps(24) infinite}#zd-menu .ufo .hull .s2{animation-duration:7s}#zd-menu .ufo .hull .s3{animation-duration:4s}#zd-menu .ufo .hull .s4{animation-duration:2s}
@keyframes zdSpin{to{stroke-dashoffset:-104}} /* four or eight of each dash pattern: no jump as it loops */
@media (prefers-reduced-motion:reduce){#zd-menu .ufo .hull .spin{animation:none}}
#zd-menu .ufo .modes{position:absolute;inset:0;margin:0;display:block} /* the panels sit on the deck where WEDGE puts them */
#zd-menu .ufo .zd-btn.mode{position:absolute;display:block;padding:0;margin:0;border:0;border-radius:0;min-width:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;overflow:visible;pointer-events:none;color:#fff;text-transform:uppercase;letter-spacing:.01em;text-shadow:0 1px 3px rgba(0,0,0,.6)}
#zd-menu .ufo .mode > svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 4px var(--c)) drop-shadow(0 0 10px var(--g))}
#zd-menu .ufo .mode .pan{pointer-events:visiblePainted;cursor:pointer;stroke:var(--c);stroke-width:2.6px;stroke-linejoin:round;vector-effect:non-scaling-stroke} /* only the wedge itself takes the tap */
#zd-menu .ufo .mode .bez{fill:none;stroke:#05070c;stroke-width:8px;stroke-linejoin:round;vector-effect:non-scaling-stroke;pointer-events:none} /* the dark bezel it is set in */
#zd-menu .ufo .mode .hi{fill:none;stroke:rgba(255,255,255,.35);stroke-width:1px;vector-effect:non-scaling-stroke;pointer-events:none}
#zd-menu .ufo .mode:active > svg{filter:brightness(1.35) drop-shadow(0 0 6px var(--c)) drop-shadow(0 0 14px var(--g))}
#zd-menu .ufo .mode .lab{position:absolute;z-index:2;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;width:max-content;white-space:nowrap;text-align:center;pointer-events:none;text-transform:uppercase;opacity:1;font-size:8.5px} /* the title in capitals, the line under it as it is (.mode span) */
#zd-menu .ufo .mode b{font-size:10.5px;letter-spacing:.03em;font-weight:900;line-height:1.05}#zd-menu .ufo .mode span{font-size:8.5px;font-weight:600;text-transform:none;opacity:.92}
#zd-menu .ufo .mode .lab svg{width:19px;height:19px;filter:drop-shadow(0 0 4px rgba(255,255,255,.7))}
#zd-menu .ufo .mode[data-play="hero"]{--c:#45ef75;--c1:#14a847;--c2:#05461c;--g:rgba(69,239,117,.4)} /* Defend green, Sandbox blue (Sean) */
#zd-menu .ufo .mode[data-play="villain"]{--c:#ff4a78;--c1:#d6164a;--c2:#5a061f;--g:rgba(255,74,120,.45)}
#zd-menu .ufo .mode[data-play="sandbox"]{--c:#4fc3ff;--c1:#1f6fe6;--c2:#0a2a72;--g:rgba(79,195,255,.45)}
#zd-menu .ufo .mode[data-play="tv"]{--c:#ff9a2e;--c1:#ec600c;--c2:#6a2300;--g:rgba(255,154,46,.45)}
#zd-menu .ufo .orbfire{position:absolute;left:50%;top:88.7%;width:9%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:0;padding:0;background:none;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;transition:box-shadow .2s}
#zd-menu .ufo .orbfire.charge{box-shadow:0 0 14px 4px rgba(120,220,255,.85),inset 0 0 10px rgba(255,255,255,.8)}
#zd-menu .ufo .orbfire.ready{animation:zdOrb .35s ease-in-out infinite alternate}
#zd-menu .ufo .orbfire.mega{animation:zdOrbM .16s ease-in-out infinite alternate} /* held 7 s: the planet-buster */
#zd-menu .ufo .hull .dglow.mega{fill:#5cff7a;animation:zdDomeM .22s ease-in-out infinite alternate}
@keyframes zdDomeM{from{opacity:.65}to{opacity:1}}
@keyframes zdOrbM{from{box-shadow:0 0 20px 8px rgba(60,255,110,.95),inset 0 0 14px #eaffef}to{box-shadow:0 0 38px 16px rgba(140,255,120,.95),inset 0 0 16px #b8ffc8}} /* green: the planet-buster is ready (Sean) */
@keyframes zdOrb{from{box-shadow:0 0 14px 5px rgba(255,80,60,.9),inset 0 0 12px rgba(255,220,200,.9)}to{box-shadow:0 0 26px 10px rgba(255,140,40,.95),inset 0 0 14px #fff}}
#zd-menufx{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5} /* under the menu (6): the beam passes behind the ship */
#zd-menuflash{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:8}
#zd-menu .ufo .rim{position:absolute;top:83%;padding:4px 10px;min-width:0;font-size:9.5px;letter-spacing:.08em;border-radius:10px;background:rgba(10,14,26,.9);border:1px solid rgba(95,220,255,.55);color:#bff4ff;box-shadow:0 0 8px rgba(95,220,255,.35)}
#zd-menu .ufo .rim.r{right:27%}
#zd-menu .ufo .rim.l{left:27%}
#zd-menu .ufo .rim::after{content:'';position:absolute;left:-10px;right:-10px;top:-12px;bottom:-12px} /* a bigger place to tap than the little label */
@media (orientation:landscape) and (max-height:480px){#zd-menu .box.saucer{max-width:330px}#zd-menu .mtitle .xp,#zd-menu .mtitle .foot{display:none}} /* a phone on its side: the saucer smaller, the XP and the footer left off so it fits */
#zd-menu .mtitle .xp{margin:7px auto 0;max-width:262px;padding:5px 10px 7px;background:linear-gradient(180deg,rgba(14,20,36,.92),rgba(6,9,18,.94));border:1px solid rgba(95,220,255,.6);box-shadow:0 0 12px rgba(60,180,255,.3),inset 0 0 10px rgba(60,180,255,.12);
  clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 10px,100% calc(100% - 10px),calc(100% - 10px) 100%,10px 100%,0 calc(100% - 10px),0 10px)} /* notched corners */
#zd-menu .lg-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:10.5px;color:#cfe3f5;white-space:nowrap;margin:0 0 8px}#zd-menu .lg-top b{display:block;font-size:14px}#zd-menu .lg-top .h b{color:#5aa8ff}#zd-menu .lg-top .v{text-align:right}#zd-menu .lg-top .v b{color:#ff5a6a}#zd-menu .lg-top .t{font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#fff}
#zd-menu .lg-bar{position:relative;height:8px;margin:0 7px;border-radius:4px;background:linear-gradient(90deg,#17427e,#4a2a78 50%,#7e1a2c)}#zd-menu .lg-bar i{position:absolute;top:0;bottom:0;background:var(--c);opacity:.85}#zd-menu .lg-bar::after{content:'';position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;margin-left:-1px;background:rgba(255,255,255,.55)}#zd-menu .lg-bar u{position:absolute;z-index:1;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;border:3px solid var(--c);box-sizing:border-box;box-shadow:0 0 8px var(--c)}#zd-menu .lg-name{margin:4px 0 0;text-align:center;font-size:11.5px;font-weight:900;letter-spacing:.03em}
#zd-menu .mtitle .lg-top{font-size:9px;margin:0 0 5px}#zd-menu .mtitle .lg-top b{font-size:12px}#zd-menu .mtitle .lg-top .t{font-size:8.5px;opacity:.85}#zd-menu .mtitle .lg-top .t i{display:block;font-style:normal;font-size:12px;letter-spacing:.02em;text-transform:none;margin-top:1px;opacity:1}#zd-menu .mtitle .lg-bar{height:6px}#zd-menu .mtitle .lg-bar u{width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-width:2px}
#zd-menu .mtitle .foot{margin:4px 0 0;font-size:10px;opacity:.6;text-shadow:0 1px 3px #000}
#zd-menu .box.saucer .foot{margin-top:6px}
body.zd-menu-on.zd-main #zd-side{display:flex;position:fixed} /* the main menu: the sound buttons float out in space */
body.zd-menu-on.zd-main #zd-side > *{animation:zdFloat 4s ease-in-out infinite}body.zd-menu-on.zd-main #zd-side > :nth-child(2n){animation-delay:-1.3s}body.zd-menu-on.zd-main #zd-side > :nth-child(3n){animation-delay:-2.6s}
body.zd-menu-on.zd-main #zd-side .zd-side-btn{background:rgba(12,18,34,.75);border-color:rgba(95,220,255,.5);box-shadow:0 0 10px rgba(60,180,255,.35)}
@keyframes zdFloat{50%{transform:translate(-2px,-5px)}}
#zd-menu .zd-btn.dim{opacity:.8}
#zd-menu .list{text-align:left;margin:14px 0 0;display:flex;flex-direction:column;gap:6px}
#zd-menu .row{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 10px;border-radius:9px;background:rgba(160,90,255,.09);border:1px solid rgba(196,128,255,.2)}
#zd-menu .row.locked{opacity:.5}
#zd-menu .row .n{font-weight:700;font-size:13px}
#zd-menu .row .d{font-size:11px;opacity:.75}
#zd-menu .row .s{font-size:11px;white-space:nowrap;color:#ffc233;font-variant-numeric:tabular-nums}
#zd-menu .row .zd-btn{padding:8px 10px;font-size:11px;min-width:0}
#zd-menu .row > div{min-width:0}
#zd-menu .row .zd-btn, #zd-menu .row .s{flex:none}
#zd-menu .row .zd-btn.own-go{background:linear-gradient(#3ee86a,#0b8a3a);box-shadow:0 0 10px rgba(62,232,106,.45)}
#zd-menu .row .zd-btn.own{background:linear-gradient(#3ee86a,#0b8a3a);pointer-events:none}
#zd-menu .back{margin-top:12px}
#zd-menu .foot{font-size:11px;opacity:.55;margin:12px 0 0}
#zd-end .xp{font-size:13px;color:#7be0ff;margin:4px 0 0}
#zd-end .lvl{font-size:15px;color:#a6ff4d;font-weight:700;margin:6px 0 0}
#zd-end .row2{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
#zd-end .zd-btn.go{background:rgba(70,98,34,.95);border-color:#a6ff4d}
#zd-dis{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--zd-bar-h, 64px) + 8px);width:min(calc(100vw - 16px),440px);box-sizing:border-box;
  display:flex;flex-direction:column;overflow:hidden;background:rgba(28,20,12,.93);border:1px solid rgba(255,236,200,.16);border-radius:14px;z-index:3;
  font:600 11px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f6ead2}
#zd-dis[hidden]{display:none}
#zd-dis .tabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid rgba(255,236,200,.12);flex:none}
#zd-dis .tabs button{flex:1 1 0;appearance:none;border:0;background:none;color:#f6ead2;opacity:.6;font:700 11px/1 system-ui,-apple-system,"Segoe UI",sans-serif;
  letter-spacing:.08em;text-transform:uppercase;padding:10px 4px;border-radius:8px;cursor:pointer;touch-action:manipulation}
#zd-dis .tabs button.on{opacity:1;background:rgba(255,236,200,.1);color:#fff4e0}
#zd-dis .pbody{overflow-y:auto;padding:8px 8px 10px;min-height:0;flex:1 1 auto}
#zd-dis .h{font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.7;margin:12px 2px 6px;text-align:center}
#zd-dis .g{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
#zd-dis .g > .zd-btn{flex:0 0 calc((100% - 12px) / 3);box-sizing:border-box}
#zd-dis .g.two > .zd-btn{flex:0 0 calc((100% - 6px) / 2)}
#zd-dis .zd-btn{padding:11px 4px;min-width:0;font-size:11px;letter-spacing:.03em;text-transform:none}
#zd-dis .zd-btn.sel{border-color:#a6ff4d;color:#a6ff4d}
#zd-dis .lab label{display:flex;align-items:center;gap:8px;font-size:11px;color:#f6ead2;margin:0 2px 8px}#zd-dis .lab label b{min-width:18px;text-align:right;color:#a6ff4d}#zd-dis .lab input[type=range]{flex:1 1 auto;min-width:0;touch-action:pan-x;accent-color:#ff4fa3}#zd-dis .lab .g{margin-bottom:6px}#zd-dis .lab .hint{font-size:10px;opacity:.6;text-align:center;margin:2px 0 6px} /* the hero lab (lab.js) */
#zd-dis .g.cards > .zd-btn{display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:4px 4px 7px;line-height:1.15} /* the disasters: a picture over the name */
#zd-dis .zd-btn .th{display:block;position:relative;padding-top:56.25%;border-radius:7px;overflow:hidden;background:#111}
#zd-dis .zd-btn .th svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
#zd-dis .zd-btn.sel .th{box-shadow:0 0 0 2px #a6ff4d}
#zd-dis .zd-btn.fly{color:#ff9ad5;border-color:rgba(255,154,213,.45)}
#zd-dis .zd-btn.zb{color:#a6ff4d;border-color:rgba(166,255,77,.35)}
#zd-dis .zd-btn.zb.empty{opacity:.5}
#zd-dis .zd-btn.hero{color:#ffe08a;border-color:rgba(255,224,138,.45)}
#zd-dis .zd-btn.auto{color:#7be0ff;border-color:rgba(123,224,255,.4)}
#zd-dis .zd-btn.auto.off{color:#f6ead2;opacity:.6;border-color:rgba(255,236,200,.18)}
#zd-compass{position:fixed;left:40px;top:calc(60px + env(safe-area-inset-top));z-index:30;width:40px;height:40px;border-radius:20px;padding:0;cursor:pointer;
  border:1px solid rgba(255,236,200,.18);background:rgba(28,20,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);touch-action:manipulation}
#zd-compass svg{display:block;width:100%;height:100%}
#zd-compass text{font:700 7.5px system-ui,-apple-system,"Segoe UI",sans-serif;fill:#f6ead2;text-anchor:middle;dominant-baseline:central}
#zd-compass text.n{fill:#ff7a5a;font-size:9px}
body.zd-menu-on #zd-compass,body.zd-panel #zd-compass{display:none}
#zd-pause{position:fixed;right:12px;top:calc(10px + env(safe-area-inset-top));z-index:30;width:52px;height:52px;border-radius:26px;padding:0;cursor:pointer;
  border:1px solid rgba(255,236,200,.18);background:rgba(28,20,12,.72);color:#f6ead2;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);touch-action:manipulation}
#zd-pause svg{width:24px;height:24px;display:block;margin:auto;fill:currentColor}
#zd-pause.on{border-color:#ffc233;color:#ffc233}
body.zd-menu-on #zd-pause,body.zd-panel #zd-pause{display:none}
body.zd-globe-on #zd-compass,body.zd-globe-on #zd-pause{display:none}
#zd-paused>button{width:min(300px,84vw)!important;min-height:46px;box-sizing:border-box;margin:5px auto!important}
#zd-paused .row{justify-content:center}
#zd-paused small{display:block;text-align:center;letter-spacing:.05em;font-weight:600;opacity:.8;margin:2px 0 8px}
#zd-paused{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow-y:auto;box-sizing:border-box;padding:12px;z-index:62;pointer-events:auto;background:rgba(10,8,18,.72);
  color:#ffc233;font:800 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.2em}
#zd-paused[hidden]{display:none}
#zd-flash{position:fixed;left:0;right:0;margin:0 auto;width:max-content;max-width:min(calc(100vw - 32px),380px);z-index:4;text-align:center;pointer-events:none;transition:opacity .5s;opacity:0}
#zd-flash.on{opacity:1}
#zd-flash b{display:inline-block;padding:5px 16px;border-radius:10px;background:rgba(170,40,26,.9);border:1px solid rgba(255,150,120,.6);color:#fff3ec;font:800 17px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;
  letter-spacing:.16em;text-transform:uppercase;animation:zd-blip .45s steps(2, jump-none) 4}
#zd-flash span{display:block;margin-top:5px;color:#f6ead2;font:600 11px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;text-shadow:0 1px 4px rgba(0,0,0,.8)}
@keyframes zd-blip{from{opacity:1}to{opacity:.15}}
#zd-alertchip{display:flex;align-items:center;gap:9px;background:rgba(60,20,14,.86);border:1px solid rgba(255,120,90,.45);border-radius:18px;padding:3px 3px 3px 12px;
  font:700 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#ffd9cc;letter-spacing:.04em}
#zd-alertchip i{width:7px;height:7px;border-radius:4px;background:#ff5a3a;flex:none}
#zd-alertchip .zd-btn{padding:6px 12px;min-width:0;border-radius:14px;font-size:11px;background:rgba(200,60,40,.92);border-color:rgba(255,160,130,.55);color:#fff}
@media (prefers-reduced-motion: reduce){#zd-flash b{animation:none}}
#zd-disb{border-color:rgba(255,154,90,.55);color:#ffc08a}
#zd-disb.on{background:rgba(120,58,24,.88);border-color:#ff9a5a;color:#ffd9b8}
@media (prefers-reduced-motion: reduce){#zd-toast{transition:none}}
`;

// what each unit does, for the unlocks page
const UNIT_DESC = { flamer: 'Soldiers with flamethrowers who burn out a killer plant', napalm: 'A jet lays a carpet of fire along its run', police: 'Officers who fight zombies and arrest rioters', bus: 'Takes people out of a dangerous street', build: 'Rebuilds a fallen building', camp: 'Shelters people nearby until the rebuilding is done',
  chaser: 'Spots tornadoes and aliens and calls in help', boat: 'Pulls people out of flood water', coast: 'Boats and helicopters at once to the worst spots in a flood', barrier: 'An inflatable barrier that holds back a stretch of a tsunami', fire: 'Puts out burning buildings', hazmat: 'Clears radiation so rebuilding can start', seeder: 'Weakens tornadoes and breaks up storms',
  water: 'Drops water on a fire (life rafts over a flood)', rescue: 'Lifts survivors off a rooftop or out of flood water on a rope', heroes: 'Dragonfly, Nova and Tempo: they beat super villains and throw meteors and missiles into space',
  apc: 'A squad of soldiers to hold a crossing', strike: 'Bombs one spot', nuke: 'Wipes out a whole district' };
const THREAT_HINT = { villains: 'Blur, Tyrant and Weaver. Only the super heroes can beat them' };
const UNIT_NAMES = { flamer: 'Flame team', napalm: 'Napalm jets', heroes: 'Super heroes (hero signal)', build: 'Construction crew', camp: 'Medical camp', hazmat: 'Hazmat team', police: 'Police cruiser', bus: 'Evacuation bus', chaser: 'Storm chaser', seeder: 'Cloud seeder', boat: 'Rescue boat', coast: 'Coast Guard', barrier: 'Flood barrier', fire: 'Fire truck', water: 'Water helicopter', rescue: 'Rescue helicopter', apc: 'Army APC', strike: 'Airstrike', nuke: 'Nuke' };

// the buttons along the bottom: a line drawing over a short name
const svg = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const ICON = {
  'zd-disb': svg('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
  'zd-find': svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  'zd-good': svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>'),
  'zd-speed': svg('<path d="M3 6.5 11 12l-8 5.5zM12 6.5l8 5.5-8 5.5z"/>'),
  'zd-reset': svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>'),
  'zd-menu-btn': svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  'zd-pick': svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
  'zd-swap': svg('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
};
ICON['zd-restart'] = ICON['zd-reset'];
// the three ways to play, on the menu
// the main menu's flying saucer, seen from a little above: the domed top with its glowing ring, the hull and the deck
// the four modes stand on, the rim under it with its lights and the beam orb (the buttons go over it: .ufo .modes). It
// spins: its lights and hull panels (.spin, dashed rings) run round it, the far side the other way
// the four ways to play as panels on its deck (Sean's photo): curved wedges side by side round the front, between an inner
// ellipse (along the dome's ring) and an outer one (along the rim), the sides running out from the middle; cut so each is
// about as wide on the screen, wider at the bottom. In the hull's own 400 x 230: each a path, its box and where its label goes
const WEDGE = (() => {
  const IN = [200, 86, 124, 21], OUT = [200, 120, 186, 60], at = (E, a) => [E[0] + E[2] * Math.cos(a), E[1] + E[3] * Math.sin(a)];
  const cut = [161.2, 117.9, 90, 62.1, 18.8].map(d => d * Math.PI / 180), gap = 1.3 * Math.PI / 180;
  return [0, 1, 2, 3].map(i => {
    const a0 = cut[i] - gap, a1 = cut[i + 1] + gap, pts = [];
    for (let k = 0; k <= 10; k++) pts.push(at(OUT, a0 + (a1 - a0) * k / 10));
    for (let k = 10; k >= 0; k--) pts.push(at(IN, a0 + (a1 - a0) * k / 10));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, x1 = Math.max(...xs) + 3, y1 = Math.max(...ys) + 3;
    const c = [at(OUT, a0), at(OUT, a1), at(IN, a0), at(IN, a1)], cx = c.reduce((s, p) => s + p[0], 0) / 4, cy = c.reduce((s, p) => s + p[1], 0) / 4 + 2;
    const mid = (Math.abs(at(IN, a1)[0] - at(IN, a0)[0]) + Math.abs(at(OUT, a1)[0] - at(OUT, a0)[0])) / 2; // its width half way up: the label fits in that
    const o0 = at(OUT, a0), o1 = at(OUT, a1), tilt = Math.atan2((o1[1] - o0[1]) * 248 / 230, o1[0] - o0[0]) * 180 / Math.PI; // its bottom edge's slope on the screen (the saucer is drawn 400 x 248)
    return { d: 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z', box: [x0, y0, x1 - x0, y1 - y0].map(v => +v.toFixed(1)), lab: [(cx - x0) / (x1 - x0) * 100, (cy - y0) / (y1 - y0) * 100, mid * 0.86 / (x1 - x0) * 100, tilt] };
  });
})();
// the band the panels are set in: dark metal round the front of the deck, a little wider than them every way, with a lit
// edge (drawn in the hull, under the buttons)
const FRAME = (() => {
  const IN = [200, 83, 114, 17], OUT = [200, 121, 194, 66], at = (E, a) => [E[0] + E[2] * Math.cos(a), E[1] + E[3] * Math.sin(a)], a0 = 167 * Math.PI / 180, a1 = 13 * Math.PI / 180, pts = [];
  for (let k = 0; k <= 30; k++) pts.push(at(OUT, a0 + (a1 - a0) * k / 30));
  for (let k = 30; k >= 0; k--) pts.push(at(IN, a0 + (a1 - a0) * k / 30));
  const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  return '<path d="' + d + '" fill="url(#ufF)" stroke="#05070c" stroke-width="3" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="rgba(170,210,255,.55)" stroke-width="1.2" stroke-linejoin="round" transform="translate(0 -1)"/>';
})();
// either side of the band: a round light set in the deck at each end, a short lit strip above it; and along the front of
// the rim, lit slots either side of the orb (as in Sean's picture)
const SIDES = (() => {
  const at = (cx, cy, rx, ry, d) => { const a = d * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
  let s = '';
  for (const d of [176, 4]) { const [x, y] = at(200, 112, 177, 50, d); s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7.5" fill="#0a0d16" stroke="#3a4258" stroke-width="2"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.6" fill="none" stroke="#4fd8ff" stroke-width="2.4" filter="url(#ufG)"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.6" fill="none" stroke="#c9f6ff" stroke-width="1"/>'; }
  for (const [d0, d1] of [[188, 196], [-16, -8]]) { const p = [d0, (d0 + d1) / 2, d1].map(d => at(200, 118, 186, 62, d)); s += '<path d="M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L') + '" fill="none" stroke="#4fd8ff" stroke-width="3" stroke-linecap="round" filter="url(#ufG)"/>'; }
  for (const [d0, d1] of [[164, 146], [134, 120], [60, 46], [34, 16]]) { const p = []; for (let k = 0; k <= 4; k++) p.push(at(200, 118, 193, 79, d0 + (d1 - d0) * k / 4)); const d = 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L');
    s += '<path d="' + d + '" fill="none" stroke="#0a0d16" stroke-width="7.5" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#5fdcff" stroke-width="4.2" stroke-linecap="round" filter="url(#ufG)"/><path d="' + d + '" fill="none" stroke="#d6f8ff" stroke-width="1.2" stroke-linecap="round"/>'; }
  return s;
})();
// a panel: the button covers its box (placed over the hull in the same 400 x 230), the wedge drawn in it takes the tap
const wedgeBtn = (i, attr, inner) => {
  const W = WEDGE[i], [x, y, w, h] = W.box;
  return '<button class="zd-btn mode' + (i === 0 ? ' main' : '') + '" type="button" ' + attr + ' style="left:' + (x / 4).toFixed(2) + '%;top:' + (y / 2.3).toFixed(2) + '%;width:' + (w / 4).toFixed(2) + '%;height:' + (h / 2.3).toFixed(2) + '%">' +
    '<svg viewBox="' + W.box.join(' ') + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="zw' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c2)"/></linearGradient></defs>' +
    '<path class="bez" d="' + W.d + '"/><path class="pan" d="' + W.d + '" fill="url(#zw' + i + ')"/><path class="hi" d="' + W.d + '" transform="translate(0 1.2)"/></svg>' +
    '<span class="lab" style="left:' + W.lab[0].toFixed(1) + '%;top:' + W.lab[1].toFixed(1) + '%;transform:translate(-50%,-50%) rotate(' + W.lab[3].toFixed(1) + 'deg)">' + inner + '</span></button>';
};
const SAUCER = '<svg class="hull" viewBox="0 0 400 230" preserveAspectRatio="none" aria-hidden="true"><defs>' +
  '<radialGradient id="ufH" cx="50%" cy="22%" r="78%"><stop offset="0" stop-color="#8f9bbd"/><stop offset=".42" stop-color="#434b63"/><stop offset="1" stop-color="#151925"/></radialGradient>' +
  '<linearGradient id="ufR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7492"/><stop offset=".5" stop-color="#262b3b"/><stop offset="1" stop-color="#06070b"/></linearGradient>' +
  '<radialGradient id="ufD" cx="50%" cy="25%" r="75%"><stop offset="0" stop-color="#7c89a8"/><stop offset=".5" stop-color="#2c3247"/><stop offset="1" stop-color="#0e1119"/></radialGradient>' +
  '<radialGradient id="ufO" cx="50%" cy="45%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#9af0ff"/><stop offset=".7" stop-color="#1e8cff"/><stop offset="1" stop-color="#1e8cff" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="ufF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#46506c"/><stop offset=".5" stop-color="#262c3f"/><stop offset="1" stop-color="#11141e"/></linearGradient>' +
  '<filter id="ufG" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>' +
  '<ellipse cx="200" cy="132" rx="182" ry="84" fill="#07080d"/>' + // the underside
  '<path d="M44 170 A182 84 0 0 0 356 170" fill="none" stroke="#5fdcff" stroke-width="3.2" stroke-dasharray="15 11" filter="url(#ufG)" class="spin"/>' +
  '<path d="M44 170 A182 84 0 0 0 356 170" fill="none" stroke="#c9f6ff" stroke-width="1.6" stroke-dasharray="15 11" class="spin"/>' +
  '<path d="M4 118 A196 84 0 0 0 396 118 A196 72 0 0 1 4 118Z" fill="url(#ufR)"/>' + // the rim, edge on
  '<ellipse cx="200" cy="118" rx="196" ry="72" fill="url(#ufH)" stroke="#8b97b8" stroke-width="1.4"/>' + // the hull
  '<path d="M18 92 A196 72 0 0 1 70 64" fill="none" stroke="#4fd8ff" stroke-width="3" filter="url(#ufG)"/><path d="M382 92 A196 72 0 0 0 330 64" fill="none" stroke="#4fd8ff" stroke-width="3" filter="url(#ufG)"/>' +
  '<ellipse cx="200" cy="124" rx="182" ry="60" fill="rgba(4,7,14,.6)" stroke="rgba(120,200,255,.3)" stroke-width="1.2"/>' + // the deck
  FRAME + // the band the four panels sit in
  SIDES + // the ends of the deck either side of it, and the lit slots along the front of the rim
  '<ellipse cx="200" cy="118" rx="189" ry="66" fill="none" stroke="rgba(8,12,22,.6)" stroke-width="2.4" stroke-dasharray="4 22"/>' + // the hull's panel seams (still: only the dome and the underside turn)
  '<ellipse cx="200" cy="118" rx="196" ry="72" fill="none" stroke="#8ff0ff" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="0.5 25.5"/>' + // lights round its edge
  '<ellipse cx="200" cy="56" rx="96" ry="21" fill="#1c2133" stroke="#2f364d" stroke-width="2"/>' +
  '<ellipse cx="200" cy="57" rx="88" ry="17" fill="none" stroke="#5fe0ff" stroke-width="4" filter="url(#ufG)"/><ellipse cx="200" cy="57" rx="88" ry="17" fill="none" stroke="#bff4ff" stroke-width="1.6"/>' + // the dome's glowing ring
  '<path d="M126 55 Q128 10 200 7 Q272 10 274 55 Q200 70 126 55Z" fill="url(#ufD)" stroke="#6c7896" stroke-width="1.2"/>' + // the dome
  '<clipPath id="ufDc"><rect class="dfill" x="120" y="71" width="160" height="0"/></clipPath><path class="dglow" clip-path="url(#ufDc)" d="M126 55 Q128 10 200 7 Q272 10 274 55 Q200 70 126 55Z" fill="#5fe0ff" opacity="0"/>' + // the secret button charging: light rising up the dome
  '<path d="M150 30 Q200 14 250 30" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2"/>' +
  '<path d="M136 49 A64 7 0 0 0 264 49" fill="none" stroke="#a8f2ff" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="0.5 12.5" class="spin s4"/>' + // the dome's lights going round
  '<path d="M189 210 L211 210 L207 220 L193 220 Z" fill="#151925" stroke="#3a4258" stroke-width="1.4"/><rect x="197.5" y="219" width="5" height="8" rx="1.2" fill="#2a3044" stroke="#4a5470" stroke-width="1"/><circle cx="200" cy="227" r="1.6" fill="#8ff0ff"/>' + // the gun under the belly (the orb fires it)
  '<circle cx="200" cy="204" r="22" fill="#1e8cff" opacity=".35" filter="url(#ufG)"/><circle cx="200" cy="204" r="14" fill="#141826" stroke="#3a4258" stroke-width="3"/><circle cx="200" cy="204" r="11" fill="url(#ufO)"/>' + // the beam orb
  '</svg>';
const MICON = {
  commander: svg('<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14M12 3v2M4.2 6.2l1.4 1.4M19.8 6.2l-1.4 1.4"/>'),
  be: svg('<path d="M3 5h18M5.5 9h13M8 13h9M10 17h5.5M11.5 21h2"/>'),
  sandbox: svg('<rect x="3" y="12" width="8" height="8" rx="1.2"/><rect x="13" y="12" width="8" height="8" rx="1.2"/><rect x="8" y="3" width="8" height="8" rx="1.2"/>'),
  tv: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4"/>'),
};
ICON['zd-tvnext'] = svg('<path d="M5 5l9 7-9 7zM17 5v14"/>');
ICON['zd-tvcam'] = svg('<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10l5-3v10l-5-3"/>');
ICON['zd-tvtown'] = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>');
const EXTRA = new Set(['zd-help']); // shown above the bar only when they are wanted

// the city runs on its own behind the menu
class Idle {
  constructor() { this.msgs = {}; }
  update() {}
  tap() {}
  phase() { return 0.06; }
}

const BIG_SHOT = 7000; // how long the secret button is held for the planet-buster (Sean)
export class Game {
  constructor({ camera, controls, renderer, mode, post, world }) {
    Object.assign(this, { camera, controls, renderer, post });
    this.flash = 0; this.shake = 0;
    this.followSub = null; this.focusAt = null; this._off = new THREE.Vector3(); this._fp = new THREE.Vector3();
    this.pendingFires = []; this.simT = 0; this.realT = 0; this.acc = 0; this.speed = 1; this.follow = -1; this.seen = {};
    if (world) this.attachWorld(world);
    this.profile = new Profile();
    this.buildUI();
    this.bindInput();
    this.folk = new Folk(this); // a tap on a person: who they are
    this.menu = document.createElement('div'); this.menu.id = 'zd-menu'; this.menu.hidden = true;
    document.body.appendChild(this.menu);
    this.modeName = mode;
    if (mode === 'hero' || mode === 'villain') this.mode = new HeroGame(this, mode);
    else if (mode === 'sandbox') this.mode = new Sandbox(this);
    else if (mode === 'tv') this.mode = new DisasterTV(this);
    else if (mode === 'commander') this.mode = new Commander(this);
    else if (mode === 'be' || mode === 'storm') { // ?mode=be&kind=lava starts that disaster, ?mode=be alone opens the picker
      const d = new URLSearchParams(location.search).get('kind') || (mode === 'storm' ? 'tornado' : '');
      this.profile.mode = 'be';
      if (BE[d] && this.profile.level >= BE_LEVEL[d]) this.mode = new BeTheDisaster(this, d);
      else { this.mode = new Idle(); this.showMenu('be'); }
    } else { this.mode = new Idle(); this.showMenu(); }
  }

  // the place's city and everything in it (main.js builds it: straight away for a game, once a place is picked from the menu)
  attachWorld({ people, traffic, fire, city, daylight, helis, disasters }) {
    Object.assign(this, { people, traffic, fire, city, daylight, helis, disasters });
    if (disasters) disasters.ctx.game = this;
    people.fire = fire; traffic.people = people; traffic.fire = fire; people.traffic = traffic;
    people.onOverrun = (k, why) => { if (Math.random() < (why === 'breach' ? 0.25 : 0.3)) this.pendingFires.push({ k, t: this.simT + 3 + Math.random() * 8 }); };
  }
  // a mode stops for good: its touch handlers go quiet (dead), what it put on the screen goes
  endMode() {
    for (const p of [this.flight, this.drive, this.takeover]) if (p && p.active) p.stop(true); // whatever the player was driving, put away
    if (this.bandGame) { if (this.bandGame.active) this.bandGame.stop(); if (this.bandGame.offerEl) { this.bandGame.offerEl.remove(); this.bandGame.offerEl = null; } }
    if (this.takeover && this.takeover.picking) this.takeover.endPick();
    if (this.folk) this.folk.hide();
    if (this.profile) this.profile.mode = null;
    SEE.on = true; SEE.far = 430; // back to the usual see-through (Be The Disaster sets its own)
    if (this.followSub || this.follow >= 0) this.setFollow(-1);
    const m = this.mode;
    if (m && m.dispose) m.dispose();
    if (m) { m.dead = true; if (m.gauge && m.gauge.el) m.gauge.el.remove(); if (m.panel) m.panel.remove(); if (m.hits) m.hits.dispose(); if (m.targets) m.targets.dispose(); if (m.mix) m.mix.dispose(); }
    this.slowT = 0;
    for (const e of document.querySelectorAll('#zd-end')) e.remove();
    document.body.classList.remove('zd-panel');
    this.mode = new Idle();
  }
  // leaving this place for another built in this page: the mode stops and the old city is let go
  leaveWorld() {
    this.endMode(); if (this.base) this.base.placed = false; // a new town: the base stands anew at its edge
    this.pendingFires = []; this.simT = 0; this.acc = 0; this.seen = {}; this.zoomTo = 0; this.flash = 0; this.shake = 0; this.focusAt = null;
    this.people = this.traffic = this.fire = this.city = this.daylight = this.helis = this.disasters = this.band = this.rail = null;
  }
  startMode(which, kind) {
    this.menu.hidden = true; this.menuOff(); this.modeName = which;
    this.top.innerHTML = ''; this.bar.innerHTML = ''; this.followChip = this.stopBtn = null; this.el.chip = null; this.setPaused(false);
    this.mode = which === 'hero' || which === 'villain' ? new HeroGame(this, which) : which === 'sandbox' ? new Sandbox(this) : which === 'be' ? new BeTheDisaster(this, kind) : which === 'tv' ? new DisasterTV(this) : new Commander(this);
    if (this.radio) this.radio.begin(which === 'be' ? this.mode.kind : null);
  }

  // the menu saucer's orb (Sean's Easter egg): a tap fires a laser blast from the front of the ship onto the planet; held a
  // second (it glows, then pulses red) and let go, it drops a nuke there. Only light and sound: nothing on the map
  orbFire(btn) {
    let t0 = 0, rdy = 0, mega = 0;
    const ufo = () => btn.closest('.ufo'), dome = (k, on) => { const u = ufo(), rc = u && u.querySelector('.dfill'), gl = u && u.querySelector('.dglow'); if (!rc || !gl) return; const h = 64 * k; rc.setAttribute('y', (71 - h).toFixed(1)); rc.setAttribute('height', h.toFixed(1)); gl.setAttribute('opacity', on ? (0.45 + 0.4 * k).toFixed(2) : '0'); gl.classList.toggle('mega', on && k >= 1); };
    let raf = 0; const fill = () => { if (!t0) return; dome(Math.min(1, (performance.now() - t0) / BIG_SHOT), true); raf = requestAnimationFrame(fill); }; // the dome fills as it is held, and turns green when the big shot is ready
    const calm = () => { t0 = 0; cancelAnimationFrame(raf); dome(0, false); clearTimeout(rdy); clearTimeout(mega); btn.classList.remove('charge', 'ready', 'mega'); };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); calm(); t0 = performance.now(); btn.classList.add('charge'); try { btn.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } rdy = setTimeout(() => btn.classList.add('ready'), 1000); mega = setTimeout(() => { btn.classList.remove('ready'); btn.classList.add('mega'); }, BIG_SHOT); fill(); });
    const go = (e) => { if (!t0) return; e.stopPropagation(); const held = performance.now() - t0; calm(); if (held >= BIG_SHOT) this.planetBuster(btn); else this.menuShot(held >= 1000 ? 'nuke' : 'laser', btn); }; // held 7 s: the whole planet
    btn.addEventListener('pointerup', go); btn.addEventListener('pointercancel', calm);
    btn.addEventListener('click', (e) => e.stopPropagation());
  }
  menuShot(kind, btn) {
    const G = this.globe; if (!G || !G.screenPoint) return;
    const NS = 'http://www.w3.org/2000/svg', el = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
    const layer = (id, defs) => { let l = document.getElementById(id); if (!l) { l = el('svg', { id }); l.innerHTML = '<defs>' + defs + '</defs>'; document.body.appendChild(l); } return l; };
    const fx = layer('zd-menufx', '<radialGradient id="zfxB"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#b8f6ff"/><stop offset="1" stop-color="#36c8ff" stop-opacity="0"/></radialGradient><radialGradient id="zfxN"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffe9a0"/><stop offset=".65" stop-color="#ff7a2e"/><stop offset="1" stop-color="#c22a10" stop-opacity="0"/></radialGradient>'); // under the menu: the beam passes behind the ship
    const top = layer('zd-menuflash', '<radialGradient id="zfxM"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#9af0ff"/><stop offset="1" stop-color="#36c8ff" stop-opacity="0"/></radialGradient>'); // over everything: the muzzle flash, the nuke's white
    const u = btn.closest('.ufo').getBoundingClientRect(), x0 = u.left + u.width * 0.5, y0 = u.top + u.height * 226 / 230; // the gun's muzzle under the belly (the hull's 400 x 230)
    const hero = G.knockNext && G.knockNext(), nuke = kind === 'nuke', [x1, y1] = hero || G.screenPoint(nuke ? 0.35 : 0.55), pr = G.screenRadius(); // the first three shots: a hero each
    const glow = el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: nuke ? '#ff6ad5' : '#36c8ff', 'stroke-width': nuke ? 14 : 8, 'stroke-linecap': 'round', opacity: 0.55 });
    const core = el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: '#fff', 'stroke-width': nuke ? 4.5 : 2.5, 'stroke-linecap': 'round' });
    const muzzle = el('circle', { cx: x0, cy: y0, r: nuke ? 16 : 10, fill: 'url(#zfxM)' });
    fx.append(glow, core); top.appendChild(muzzle);
    const cam = this.camera.position, A = this.audio; if (A) A.play(nuke ? 'laser' : 'zap', cam.x, cam.y, cam.z, { gain: 0.8, rate: nuke ? 0.7 : 1.2 });
    const parts = [glow, core, muzzle], beam = nuke ? 520 : 240, start = performance.now();
    const hit = () => { const c = el('circle', { cx: x1, cy: y1, r: 0, fill: 'url(#' + (nuke ? 'zfxN' : 'zfxB') + ')' }); fx.appendChild(c); parts.push(c); return c; };
    let flash = hit(), ball = null, ring = null, white = null, cloud = null, boomed = false;
    if (nuke) { ball = hit(); ring = el('circle', { cx: x1, cy: y1, r: 0, fill: 'none', stroke: '#ffe2b0', 'stroke-width': 4 }); cloud = hit(); white = el('rect', { x: 0, y: 0, width: '100%', height: '100%', fill: '#fff', opacity: 0 }); fx.appendChild(ring); top.appendChild(white); parts.push(ring, white); }
    const done = () => { for (const p of parts) p.remove(); };
    const step = () => {
      const t = performance.now() - start;
      glow.setAttribute('opacity', (t < beam ? 0.55 : Math.max(0, 0.55 - (t - beam) / 300)).toFixed(2)); core.setAttribute('opacity', (t < beam ? 1 : Math.max(0, 1 - (t - beam) / 200)).toFixed(2));
      glow.setAttribute('stroke-width', ((nuke ? 14 : 8) * (1 + Math.sin(t * 0.08) * 0.25)).toFixed(1)); muzzle.setAttribute('opacity', Math.max(0, 1 - t / (beam + 150)).toFixed(2));
      if (!nuke) { const k = Math.min(1, t / 450); flash.setAttribute('r', (6 + 26 * k).toFixed(1)); flash.setAttribute('opacity', (1 - k).toFixed(2)); if (t > 700) return done(); }
      else {
        const v = (t - beam) / 1000; // it goes off as the beam lands
        if (v > 0) {
          if (!boomed) { boomed = true; if (A) A.play('nuke', cam.x, cam.y, cam.z, { gain: 0.7 }); }
          white.setAttribute('opacity', Math.max(0, 0.7 - v * 1.4).toFixed(2));
          flash.setAttribute('r', (pr * 0.55 * Math.min(1, v * 4)).toFixed(1)); flash.setAttribute('opacity', Math.max(0, 1 - v * 2.2).toFixed(2));
          ball.setAttribute('r', (pr * (0.12 + 0.24 * Math.min(1, v * 2))).toFixed(1)); ball.setAttribute('opacity', Math.max(0, 1 - v / 2.6).toFixed(2));
          ring.setAttribute('r', (pr * 1.1 * Math.min(1, v / 1.2)).toFixed(1)); ring.setAttribute('opacity', Math.max(0, 1 - v / 1.2).toFixed(2)); ring.setAttribute('stroke-width', (5 * Math.max(0.2, 1 - v)).toFixed(1));
          cloud.setAttribute('cy', (y1 - pr * 0.25 * Math.min(1, v)).toFixed(1)); cloud.setAttribute('r', (pr * 0.16 * Math.min(1, v * 1.5)).toFixed(1)); cloud.setAttribute('opacity', Math.max(0, 0.9 - v / 3).toFixed(2));
          if (v > 3) return done();
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // held 7 s and let go (Sean): a beam like a pillar, the whole planet bursts - a white-out, a fireball, a shockwave, the
  // pieces flying - and is gone; two seconds later a black hole opens where it was, draws the pieces back in, and the planet
  // gathers back out of it as the hole closes. Light and sound only
  planetBuster(btn) {
    const G = this.globe; if (!G || !G.planetScale || this.busting) return;
    this.busting = true; if (G.knockAll) G.knockAll();
    const music = this.audio && this.audio.music; let cut = false; // the song: stopped at the blast, back once the planet is whole (music.js)
    const NS = 'http://www.w3.org/2000/svg', el = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
    const layer = (id) => { let l = document.getElementById(id); if (!l) { l = el('svg', { id }); document.body.appendChild(l); } return l; };
    const fx = layer('zd-menufx'), top = layer('zd-menuflash');
    if (!document.getElementById('zfxP')) { const d = el('defs', {}); d.innerHTML = '<radialGradient id="zfxP"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff3c0"/><stop offset=".55" stop-color="#ff8a2e"/><stop offset=".8" stop-color="#b02a18" stop-opacity=".6"/><stop offset="1" stop-color="#400" stop-opacity="0"/></radialGradient><radialGradient id="zfxH"><stop offset=".45" stop-color="#000"/><stop offset=".6" stop-color="#3a1060" stop-opacity=".8"/><stop offset="1" stop-color="#8a3bff" stop-opacity="0"/></radialGradient>'; fx.appendChild(d); }
    const u = btn.closest('.ufo').getBoundingClientRect(), x0 = u.left + u.width * 0.5, y0 = u.top + u.height * 226 / 230, [cx, cy] = G.screenCenter(), pr = G.screenRadius();
    const parts = [], add = (l, n) => { l.appendChild(n); parts.push(n); return n; };
    const glow = add(fx, el('line', { x1: x0, y1: y0, x2: cx, y2: cy, stroke: '#c07bff', 'stroke-width': 30, 'stroke-linecap': 'round', opacity: 0.6 }));
    const core = add(fx, el('line', { x1: x0, y1: y0, x2: cx, y2: cy, stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round' }));
    const ball = add(fx, el('circle', { cx, cy, r: 0, fill: 'url(#zfxP)', opacity: 0 })), ring = add(fx, el('circle', { cx, cy, r: 0, fill: 'none', stroke: '#ffe2b0', 'stroke-width': 6, opacity: 0 }));
    const hole = add(fx, el('circle', { cx, cy, r: 0, fill: 'url(#zfxH)' })), disk = add(fx, el('ellipse', { cx, cy, rx: 0, ry: 0, fill: 'none', stroke: '#ffb04a', 'stroke-width': 4, opacity: 0 }));
    const white = add(top, el('rect', { x: 0, y: 0, width: '100%', height: '100%', fill: '#fff', opacity: 0 }));
    const bits = []; for (let n = 0; n < 44; n++) { const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.8; bits.push({ a, s, n: add(fx, el('circle', { cx, cy, r: 1.5 + Math.random() * 3, fill: ['#ffb02e', '#8a7a6a', '#5a4a40', '#fff2c0', '#3a6a3a'][n % 5], opacity: 0 })) }); }
    const cam = this.camera.position, A = this.audio, snd = (n, o) => { if (A) A.play(n, cam.x, cam.y, cam.z, o); };
    snd('laser', { gain: 1, rate: 0.5 });
    const said = {}, once = (k) => !said[k] && (said[k] = true), ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3), start = performance.now();
    const step = () => {
      const t = performance.now() - start;
      // the beam, 0.8 s
      glow.setAttribute('opacity', (t < 800 ? 0.6 : Math.max(0, 0.6 - (t - 800) / 300)).toFixed(2)); glow.setAttribute('stroke-width', (30 * (1 + Math.sin(t * 0.06) * 0.3)).toFixed(1)); core.setAttribute('opacity', (t < 800 ? 1 : Math.max(0, 1 - (t - 800) / 200)).toFixed(2));
      // it bursts: gone at the flash
      if (t >= 800) {
        if (once('boom')) { snd('nuke', { gain: 1, rate: 0.8 }); G.planetScale(0); cut = !!music && music.blast(); }
        const b = t - 800;
        white.setAttribute('opacity', Math.max(0, 1 - b / 1300).toFixed(2));
        ball.setAttribute('r', (pr * (0.7 + 1.1 * ease(b / 600))).toFixed(1)); ball.setAttribute('opacity', Math.max(0, 1 - b / 2200).toFixed(2));
        ring.setAttribute('r', (pr * 3.2 * ease(b / 1600)).toFixed(1)); ring.setAttribute('opacity', Math.max(0, 1 - b / 1600).toFixed(2));
        if (t < 3000) for (const q of bits) { const d = pr * (0.4 + q.s * b / 900); q.n.setAttribute('cx', (cx + Math.cos(q.a) * d).toFixed(1)); q.n.setAttribute('cy', (cy + Math.sin(q.a) * d).toFixed(1)); q.n.setAttribute('opacity', Math.max(0, 1 - b / 2200).toFixed(2)); }
      }
      // two seconds after: a black hole opens, draws the pieces back, and the planet gathers out of it as it closes
      if (t >= 2800) {
        if (once('hole')) snd('thunder', { gain: 0.9, rate: 0.55 });
        const h = t - 2800, open = ease(h / 700) * (t > 5200 ? Math.max(0, 1 - (t - 5200) / 900) : 1), r = pr * 0.34 * open;
        hole.setAttribute('r', (r * 2.1).toFixed(1)); disk.setAttribute('rx', (r * 2.3).toFixed(1)); disk.setAttribute('ry', (r * 0.62).toFixed(1)); disk.setAttribute('opacity', (0.95 * open).toFixed(2));
        disk.setAttribute('transform', 'rotate(' + (-12 + Math.sin(h * 0.004) * 4).toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')'); disk.setAttribute('stroke-dasharray', (8 + Math.sin(h * 0.01) * 4).toFixed(1) + ' 6'); disk.setAttribute('stroke-dashoffset', (-h * 0.08).toFixed(1));
        const k = Math.min(1, h / 1500); // the pieces spiral in
        for (const q of bits) { const a = q.a + h * 0.004 * q.s, d = pr * (0.4 + q.s * 2.2) * (1 - k); q.n.setAttribute('cx', (cx + Math.cos(a) * d).toFixed(1)); q.n.setAttribute('cy', (cy + Math.sin(a) * d * 0.7).toFixed(1)); q.n.setAttribute('opacity', (k < 1 ? 0.9 : 0).toFixed(2)); }
        if (t >= 3600) { if (once('back')) snd('collapse', { gain: 0.8, rate: 0.5 }); G.planetScale(ease((t - 3600) / 2000)); }
        if (t >= 5600 && cut && once('song')) music.resume(); // the planet whole again: the song back
      }
      if (t > 6300) { G.planetScale(1); for (const p of parts) p.remove(); this.busting = false; if (music && music.bustP) music.resume(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // ---------- main menu and unlocks
  showMenu(panel = 'main') {
    if (this.audio && this.audio.music) this.audio.music.setMenu(true); // the theme on the menus
    if (!this.mode || this.mode instanceof Idle) this.profile.mode = panel === 'be' ? 'be' : panel === 'commander' || panel === 'main' ? 'commander' : null; // the level shown is that mode's (it keeps step with its road)
    const pr = this.profile, lvl = pr.level, next = pr.nextXp;
    const rank = '<div class="rank"><span>Commander level <b>' + lvl + '</b></span><span>' + pr.xp.toLocaleString() + ' XP' + (next ? ' / ' + next.toLocaleString() : '') + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.round(pr.progress * 100) + '%"></i></div>' +
      '<div class="next">' + (next ? (next - pr.xp).toLocaleString() + ' XP to level ' + (lvl + 1) + this.nextUnlockText(lvl + 1) : 'Maximum level') + '</div>';
    let body, head = '', legendTop = '';
    const top = (title) => '<div class="mhead"><button class="zd-btn" type="button" data-go="main">\u2039 Back</button><div class="mt">' + title + '</div></div>';
    if (panel === 'travel') { // the places in the world: the big city and the towns
      const here = placeKey();
      body = top('Travel') + '<div class="btns">' + Object.keys(PLACES).map(k => '<button class="zd-btn' + (k === here ? ' main' : '') + '" type="button" data-place="' + k + '">' + PLACES[k].name + (k === here ? ' · you are here' : '') + '<div style="font-size:11px;opacity:0.7;margin-top:2px">' + PLACES[k].blurb + '</div></button>').join('') + '</div>';
    } else if (panel === 'main') { // over the globe: the four ways to play on the deck of a flying saucer (Sean), Legend under it
      const L = legend(), at = Math.round((50 + 50 * L.lean) * 10) / 10, hue = 'hsl(' + Math.round(285 + 70 * L.lean) + ',100%,70%)'; // blue through purple to red
      body = '<div class="ufo">' + SAUCER + '<div class="modes">' + wedgeBtn(0, 'data-play="hero"', MICON.commander + '<b>Defend</b>') +
        wedgeBtn(1, 'data-play="villain"', MICON.be + '<b>Destroy</b>') +
        wedgeBtn(2, 'data-play="sandbox"', MICON.sandbox + '<b>Sandbox</b>') +
        wedgeBtn(3, 'data-play="tv"', MICON.tv + '<b>Watch</b>') + '</div>' + // just the names (Sean: the level shows below)
        '<button class="zd-btn rim l" type="button" data-poses="1">Poses</button><button class="zd-btn rim r" type="button" data-go="roster">Roster</button><button class="orbfire" type="button" aria-label="Fire"></button></div>' +
        '';
      legendTop = '<div class="xp"><div class="lg-top"><span class="h">Hero XP <b>' + L.hero.toLocaleString() + '</b></span><span class="t">Legend<i style="color:' + hue + '">' + L.title + '</i></span><span class="v">Villain XP <b>' + L.villain.toLocaleString() + '</b></span></div>' +
        '<div class="lg-bar" style="--c:' + hue + '"><i style="left:' + Math.min(50, at) + '%;width:' + Math.abs(at - 50) + '%"></i><u style="left:' + at + '%"></u></div></div>' +
        '<div class="foot">Levels won: ' + L.heroWon + ' as heroes · ' + L.villainWon + ' as villains' + (pr.ok ? '' : ' · progress is not being saved on this device') + '</div>'; // at the top under the title (Sean, 2026-11-06), so the saucer sits lower and the globe whole between them
    } else if (panel === 'roster') { // every model, turning on its plinth (roster.js, loaded only now)
      head = top('Roster');
      body = '<div class="rsec"><div class="tag">Bringing out the models...</div></div>';
    } else if (panel === 'be') {
      const bests = pr.data.beBest || {};
      head = top('Be The Disaster');
      body = '<div class="tag">' + Object.keys(BE).filter(k => lvl >= BE_LEVEL[k]).length + ' of ' + Object.keys(BE).length + ' open · one finger drives it, two move the camera</div>' + rank +
        '<div class="list">' + Object.keys(BE).sort((a, b) => BE_LEVEL[a] - BE_LEVEL[b]).map(k => {
          const ok = lvl >= BE_LEVEL[k];
          return '<div class="row' + (ok ? '' : ' locked') + '"><div><div class="n">' + BE[k].name + '</div><div class="d">' + (ok ? BE[k].hint + (bests[k] ? ' · best ' + bests[k].toLocaleString() : '') : (PATH[BE_LEVEL[k] - 2] ? 'Clear ' + PLACES[PATH[BE_LEVEL[k] - 2]].name + ' to unlock' : 'Unlocks at level ' + BE_LEVEL[k])) + '</div></div>' +
            (ok ? '<button class="zd-btn own-go" type="button" data-be="' + k + '">Play</button>' : '<span class="s">L' + BE_LEVEL[k] + '</span>') + '</div>';
        }).join('') + '</div>' +
        '<div class="btns back"><button class="zd-btn" type="button" data-go="main">Back</button></div>';
    } else {
      const units = Object.keys(UNIT_NAMES).sort((a, b) => UNLOCK[a] - UNLOCK[b]).map(id => {
        const need = UNLOCK[id], ok = lvl >= need;
        return '<div class="row' + (ok ? '' : ' locked') + '"><div><div class="n">' + UNIT_NAMES[id] + '</div><div class="d">' + (UNIT_DESC[id] || '') + (ok ? '' : (UNIT_DESC[id] ? ' · ' : '') + 'unlocks at level ' + need) + '</div></div><span class="s">' + (ok ? '✓' : 'L' + need) + '</span></div>';
      }).join('');
      const ups = UPGRADES.map(u => {
        const own = pr.has(u.id), can = pr.canBuy(u.id), locked = lvl < u.level;
        return '<div class="row' + (locked ? ' locked' : '') + '"><div><div class="n">' + u.name + '</div><div class="d">' + u.desc + '</div></div>' +
          (own ? '<button class="zd-btn own" type="button">Owned</button>' : locked ? '<span class="s">L' + u.level + '</span>' : '<button class="zd-btn" type="button" data-buy="' + u.id + '"' + (can ? '' : ' disabled style="opacity:.5"') + '>' + u.cost.toLocaleString() + ' XP</button>') + '</div>';
      }).join('');
      head = top('Units and upgrades');
      body = '<div class="tag">' + pr.bank.toLocaleString() + ' XP to spend</div>' + rank + '<div class="tag" style="margin-top:14px">Units</div>' +
        '<div class="list">' + units + '</div><div class="tag" style="margin-top:16px">Upgrades</div><div class="list">' + ups + '</div>' +
        '<div class="tag" style="margin-top:16px">Threats</div><div class="list">' + Object.keys(HAZARD_LEVEL).map(h => '<div class="row' + (lvl >= HAZARD_LEVEL[h] ? '' : ' locked') + '"><div><div class="n">' + threatName(h) + '</div><div class="d">' + (THREAT_HINT[h] ? THREAT_HINT[h] + ' · ' : '') + (lvl >= HAZARD_LEVEL[h] ? 'Can strike during a round' : 'Starts at level ' + HAZARD_LEVEL[h]) + '</div></div><span class="s">L' + HAZARD_LEVEL[h] + '</span></div>').join('') + '</div>' +
        '<div class="btns back"><button class="zd-btn" type="button" data-go="main">Back</button></div>';
    }
    this.stopRoster(); this.menuPanel = panel;
    this.menu.innerHTML = '<div class="mtitle"><h1 aria-label="Pocket Heroes">' + LOGO + '</h1><div class="tag">Save it, wreck it, or sit back and bet on it!</div>' + legendTop + '</div><div class="box' + (panel === 'roster' ? ' tall' : panel === 'main' ? ' saucer' : '') + '">' + head + '<div class="mbody">' + body + '</div></div>';
    if (panel === 'roster') {
      const cv = document.createElement('canvas'); cv.className = 'rgl'; this.menu.appendChild(cv);
      import('./roster.js').then(m => { if (!cv.isConnected) return; const sec = this.menu.querySelector('.rsec'); sec.innerHTML = ''; this.roster = m.startRoster({ canvas: cv, list: this.menu.querySelector('.mbody'), root: sec }); });
    }
    clearTimeout(this._gone); this.menu.classList.remove('gone'); this.menu.hidden = false; document.body.classList.add('zd-menu-on'); document.body.classList.toggle('zd-main', panel === 'main'); if (this.audio) this.audio.ufo(panel === 'main'); // the main menu: the saucer, humming
    this.dockSide();
    if (this.globe) this.globe.backdrop();
    dragScroll(this.menu.querySelector('.mbody'), 'y');
    this.menu.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => this.showMenu(b.dataset.go); });
    this.menu.querySelectorAll('[data-poses]').forEach(b => { b.onclick = () => { location.href = './poses.html'; }; }); // the Pose Lab, a page of its own
    this.menu.querySelectorAll('[data-play]').forEach(b => { b.onclick = () => this.playMode(b.dataset.play); });
    const orb = this.menu.querySelector('.orbfire'); if (orb) this.orbFire(orb); // the saucer's laser (an Easter egg)
    this.menu.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => travel(b.dataset.place); });
    this.menu.querySelectorAll('[data-be]').forEach(b => { b.onclick = () => this.playMode('be', b.dataset.be); });
    this.menu.querySelectorAll('[data-buy]').forEach(b => { b.onclick = () => { if (pr.buy(b.dataset.buy)) { this.toast('Upgrade bought'); this.showMenu('unlocks'); } }; });
  }

  // the sound and music buttons sit in the menu card (made after the menu at the start: main.js calls this again)
  dockSide() { const side = document.getElementById('zd-side'), slot = this.menu.querySelector('.mside'); if (side) (slot || document.body).appendChild(side); }
  // the end of a round: the result and the buttons at the top, the figures under them (scrolling on a small screen)
  endScreen(el, head, lines, buttons) {
    el.innerHTML = '<div class="box">' + head + '<div class="row2">' + buttons + '</div><div class="stats">' + lines.map(l => '<div class="line"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('') + '</div></div>';
    dragScroll(el.querySelector('.box'), 'y');
  }
  stopRoster() { if (this.roster) { this.roster.stop(); this.roster = null; } }
  menuOff() { if (this.audio && this.audio.music) this.audio.music.setMenu(false); if (this.audio) this.audio.ufo(false); this.stopRoster(); document.body.classList.remove('zd-menu-on'); const side = document.getElementById('zd-side'); if (side && side.parentNode !== document.body) document.body.appendChild(side); }
  // from the menu: Commander and Be The Disaster head for the town where you left off (the first town the first time),
  // Sandbox lets you pick any place on the globe; the menu drops away first
  playMode(which, kind) {
    const G = this.globe;
    if (!G || !G.active) { this.startMode(which, kind); return; }
    this.menu.classList.add('gone'); clearTimeout(this._gone); this._gone = setTimeout(() => { this.menu.hidden = true; this.menu.classList.remove('gone'); }, 350);
    this.menuOff();
    const arrive = (key) => {
      if (!this.people && this.buildWorld) { settle(key, which, kind ? { kind } : null); this.buildWorld(); G.close(); this.startMode(which, kind); return; } // under the clouds: no page load, so the sound carries on
      if (key === placeKey()) { G.close(); this.startMode(which, kind); return; }
      if (this.moveWorld) { this.moveWorld(key, which, kind); G.close(); this.startMode(which, kind); return; }
      G.travelling(key); travel(key, which, kind ? { kind } : null);
    };
    if (which === 'tv') { const ks = Object.keys(PLACES), key = ks[Math.floor(Math.random() * ks.length)]; G.choose({ title: 'DISASTER TV · LIVE', sub: 'The end of the world, as it happens. First: ' + PLACES[key].name, key, arrive }); return; } // the whole world, then down into a town of its own choosing
    if (which === 'sandbox') { G.choose({ title: 'SANDBOX', sub: 'Tap a city to play there \u00B7 win in one to learn its name', arrive, back: () => this.showMenu() }); return; }
    if (which === 'hero' || which === 'villain') { // the story (Sean): straight to the globe with the disasters on it; the fighter is changed from a button on it (storymap.js)
      const map = () => { if (!HS.team(which).length) { pickScreen(which, map, () => this.showMenu()); return; } openMap(this, { side: which, arrive: (kk) => { this.heroGo = true; arrive(kk); }, back: () => this.showMenu(), whoFn: (redraw) => pickScreen(which, () => redraw(), () => redraw()) }); }; map(); return; }
    const key = this.profile.town(which);
    G.choose({ title: (which === 'be' ? 'BE THE DISASTER' : 'COMMANDER') + ' \u00B7 LEVEL ' + (PATH.indexOf(key) + 1), sub: PLACES[key].name, key, road: true, mode: which, status: this.townStatus(which), arrive });
  }
  // how a place stands on the road for a mode (Commander, Be The Disaster): its number, won (a tick), open or locked (the
  // globe puts the name between, if it is known)
  townStatus(mode) {
    if (mode !== 'commander' && mode !== 'be') return null;
    const reach = this.profile.reach(mode), why = 'Win in town ' + (reach + 1) + ' to open the next one';
    return (key) => { const i = PATH.indexOf(key); return { num: i + 1, mark: i < reach ? ' \u2713' : i > reach ? ' \uD83D\uDD12' : '', locked: i > reach || i < 0, why }; };
  }
  // back to the menu: straight up off the town into the clouds (the way in, backwards), then the menu page, which comes out of
  // them pulling back from this town to the whole planet (main.js: globe.pullBack)
  toMenu(q = '') {
    const sky = this.globe && this.globe.sky, home = () => { location.href = location.pathname + q; };
    if (!sky || sky.busy() || !this.people || (this.globe && this.globe.active)) { home(); return; }
    for (const e of document.querySelectorAll('#zd-end')) e.hidden = true;
    this.setFollow(-1); if (this.mode) this.mode.dead = true; // its buttons and fingers go quiet on the way up
    sky.up(() => { sky.constructor.leaving(); home(); });
  }
  // on to another town: up from this one to the globe, then down to it (the page is built again there, same mode)
  journey(key) {
    const end = document.getElementById('zd-end'); if (end) end.hidden = true;
    if (!this.globe) { travel(key, this.modeName); return; }
    if (this.globe.up) this.globe.up(key); else { this.globe.open(); this.globe.after = key; }
  }

  nextUnlockText(level) {
    const units = Object.keys(UNLOCK).filter(id => UNLOCK[id] === level).map(id => UNIT_NAMES[id]);
    const ups = UPGRADES.filter(u => u.level === level).map(u => u.name);
    const all = units.concat(ups), hz = Object.keys(HAZARD_LEVEL).filter(h => HAZARD_LEVEL[h] === level).map(threatName);
    const be = Object.keys(BE_LEVEL).filter(k => BE_LEVEL[k] === level && level > 1).map(k => BE[k].name);
    return (all.length ? ' · unlocks ' + all.join(', ') : '') + (hz.length ? ' · new threat: ' + hz.join(', ') : '') + (be.length ? ' · be the ' + be.join(', ').toLowerCase() : '');
  }

  buildUI() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.top = document.createElement('div'); this.top.id = 'zd-top';
    this.bar = document.createElement('div'); this.bar.id = 'zd-bar';
    const toast = document.createElement('div'); toast.id = 'zd-toast';
    const fps = document.createElement('div'); fps.id = 'zd-fps'; if (!/[?&]fps\b/.test(location.search)) fps.style.display = 'none'; // the frame rate, only with ?fps
    document.body.append(this.top, this.bar, toast, fps);
    const old = document.getElementById('hud'); if (old) old.remove();
    this.el = { toast, fps };
    // the compass, at the top of the right-hand column with the pause button (the districts are named by it): it turns with the view; a tap turns the view to face north
    const cp = this.compass = document.createElement('button'); cp.type = 'button'; cp.id = 'zd-compass'; cp.title = 'Compass: tap to face north'; cp.setAttribute('aria-label', 'Compass: tap to face north');
    cp.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><g class="rose"><path d="M24 9 27.6 24 24 22 20.4 24z" fill="#ff5a3a"/><path d="M24 39 27.6 24 24 26 20.4 24z" fill="#f6ead2" opacity=".5"/>' +
      '<text class="n" x="24" y="6">N</text><text x="42" y="24.5">E</text><text x="24" y="42.5">S</text><text x="6" y="24.5">W</text></g></svg>';
    cp.onclick = () => { const off = this.camera.position.clone().sub(this.controls.target); this.faceNorth = { t: 0, from: Math.atan2(off.x, off.z) }; };
    document.body.appendChild(cp); /* not in the side column: its transform would carry position:fixed with it */ this.rose = cp.querySelector('.rose'); this.roseA = 999;
    // pause: the world and the round clock stop (the camera still moves); a tap goes on
    const pz = this.pauseBtn = document.createElement('button'); pz.type = 'button'; pz.id = 'zd-pause'; pz.title = 'Pause'; pz.setAttribute('aria-label', 'Pause');
    const ps = this.pausedEl = document.createElement('div'); ps.id = 'zd-paused'; ps.hidden = true; ps.innerHTML = '<div style="font-size:22px;margin-bottom:8px">PAUSED</div><div class="row"></div><small>Sound, music and the radio</small><button type="button" data-resume style="display:block;padding:12px 14px;border-radius:10px;border:0;background:linear-gradient(#ffc233,#d9860e);color:#2a1038;font:900 15px system-ui,sans-serif;cursor:pointer;touch-action:manipulation">\u25B6 RESUME</button><button type="button" data-station style="display:block;margin:8px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,194,51,.6);background:rgba(255,194,51,.16);color:#ffe2a0;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation">\u{1F3B6} RADIO STATION</button><button type="button" data-side style="display:block;margin:8px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(159,212,255,.6);background:rgba(159,212,255,.14);color:#cfe8ff;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation"></button><button type="button" data-moves style="display:block;margin:8px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,210,122,.6);background:rgba(255,210,122,.14);color:#ffe2a8;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation">MOVES AND SWIPES</button><button type="button" data-home style="display:block;width:100%;margin:6px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation">MAIN MENU</button>'; ps.addEventListener('click', (e) => e.stopPropagation()); { const q = this.homeBtn = ps.querySelector('[data-home]'); q.onclick = () => { if (q.dataset.sure) { this.leaveToMenu(); return; } q.dataset.sure = '1'; q.textContent = 'LEAVE THIS GAME? TAP AGAIN'; clearTimeout(this.homeT); this.homeT = setTimeout(() => this.homeReset(), 4000); }; } { const q = this.endFightBtn = document.createElement('button'); q.type = 'button'; q.dataset.endfight = '1'; q.style.cssText = 'display:none;width:100%;margin:6px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(255,138,122,.7);background:rgba(255,90,70,.18);color:#ffd8d0;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation'; q.onclick = () => { this.setPaused(false); if (this.fightTest) this.fightTest.endNow(); }; ps.insertBefore(q, this.homeBtn); } ps.querySelector('[data-resume]').onclick = () => this.setPaused(false); ps.querySelector('[data-station]').onclick = () => { if (this.audio) openStation(this.audio.music); }; { const mk = (attr) => { const q = document.createElement('button'); q.type = 'button'; q.setAttribute(attr, ''); q.style.cssText = 'display:block;width:100%;margin:6px auto 2px;padding:10px 14px;border-radius:10px;border:1px solid rgba(120,200,255,.6);background:rgba(120,200,255,.14);color:#d8f0ff;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation'; ps.querySelector('[data-home]').before(q); return q; }; const v = mk('data-flyview'), i = mk('data-flyinv'), sp = mk('data-fightspeed'); sp.textContent = 'Fight speed: ' + fightSpeedName(); sp.onclick = () => { sp.textContent = 'Fight speed: ' + cycleFightSpeed(); }; this.flyOpts = () => { const F = this.flight; if (!F) { v.style.display = i.style.display = 'none'; return; } v.textContent = 'Flying view: ' + F.viewName(); i.textContent = 'Invert (behind, first person): ' + (F.invert ? 'ON' : 'OFF'); }; v.onclick = () => { if (this.flight) { this.flight.cycleView(); this.flyOpts(); } }; i.onclick = () => { if (this.flight) { this.flight.flipInvert(); this.flyOpts(); } }; }
    { const mb = ps.querySelector('[data-moves]'); if (mb) mb.onclick = (ev) => { ev.stopPropagation(); openMoves(this); }; } // the moves and the swipes that start them (movesmenu.js)
    { const DEF = { above: 1.6, side: 1.5, third: 1.5 }, MAX = { above: 1.6, side: 1.8, third: 2.2 }, MIN = 0.6; let Z = {}; try { Z = JSON.parse(localStorage.getItem('zday_fightzoom') || '{}') || {}; } catch (e) { Z = {}; } // how far out each fight view is, times its own distance (Sean, 2026-11-17: third person too close, from above all the way out to begin with, from the side further out); kept on this device
      const zb = document.createElement('div'); zb.style.cssText = 'display:flex;gap:6px;justify-content:center;align-items:center;margin:6px auto 2px'; zb.innerHTML = '<button type="button" data-zo>ZOOM OUT</button><span style="min-width:74px;font:700 12px system-ui,sans-serif;color:#cfe8ff"></span><button type="button" data-zi>ZOOM IN</button>'; for (const q of zb.querySelectorAll('button')) q.style.cssText = 'padding:10px 12px;border-radius:10px;border:1px solid rgba(159,212,255,.6);background:rgba(159,212,255,.14);color:#cfe8ff;font:700 13px system-ui,sans-serif;cursor:pointer;touch-action:manipulation'; const anchor = ps.querySelector('[data-side]'); anchor.parentNode.insertBefore(zb, anchor.nextSibling);
      const v = () => this.fightView || 'above', say = () => { const k = this.zoomK(); zb.querySelector('span').textContent = k >= MAX[v()] - 0.001 ? 'FURTHEST' : k <= MIN + 0.001 ? 'CLOSEST' : 'x' + k.toFixed(1); };
      this.zoomK = () => { const k = Z[v()]; return Math.max(MIN, Math.min(MAX[v()], typeof k === 'number' ? k : DEF[v()])); }; this.zoomBy = (d) => { Z[v()] = Math.max(MIN, Math.min(MAX[v()], Math.round((this.zoomK() + d * 0.1) * 10) / 10)); try { localStorage.setItem('zday_fightzoom', JSON.stringify(Z)); } catch (e) { /* not kept */ } say(); }; this.zoomSay = say;
      zb.querySelector('[data-zo]').onclick = (ev) => { ev.stopPropagation(); this.zoomBy(1); }; zb.querySelector('[data-zi]').onclick = (ev) => { ev.stopPropagation(); this.zoomBy(-1); }; }
    { const sv = ps.querySelector('[data-side]'), VIEWS = ['above', 'side', 'third'], set = (v) => { this.fightView = VIEWS.includes(v) ? v : 'above'; this.sideView = this.fightView === 'side'; this.thirdView = this.fightView === 'third'; sv.textContent = 'FIGHT VIEW: ' + (this.sideView ? 'FROM THE SIDE' : this.thirdView ? 'THIRD PERSON' : 'FROM ABOVE'); if (this.zoomSay) this.zoomSay(); }; try { set(localStorage.getItem('zday_fightview')); } catch (e) { set('above'); } sv.onclick = (ev) => { ev.stopPropagation(); set(VIEWS[(VIEWS.indexOf(this.fightView) + 1) % VIEWS.length]); try { localStorage.setItem('zday_fightview', this.fightView); } catch (e) { /* not kept */ } }; } /* three views: from above, from the side, third person (behind her; Sean, 2026-11-16, to try) */ // the fights seen from the side, to try (fighttest.js and horde.js place read g.sideView)
    pz.onclick = () => this.setPaused(!this.paused); document.body.appendChild(pz); document.body.append(ps); this.setPaused(false);
    const barH = () => document.documentElement.style.setProperty('--zd-bar-h', this.bar.offsetHeight + 'px');
    if (window.ResizeObserver) new ResizeObserver(barH).observe(this.bar); else setInterval(barH, 500);
  }
  addPill(cls, label, id) {
    const d = document.createElement('div'); d.className = 'zd-pill ' + cls;
    d.innerHTML = '<b>0</b>' + (label ? '<i>' + label + '</i>' : '');
    if (id) d.id = id;
    this.top.appendChild(d);
    return d.querySelector('b');
  }
  // a button in the row along the bottom (an icon over its name), or above it for the ones that come and go; cards go
  // in their own row (the caller moves them there)
  addButton(id, html, onClick, cls = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'zd-btn ' + cls; b.id = id; b.onclick = onClick;
    if (EXTRA.has(id) || cls.includes('zd-card')) { b.innerHTML = html; (cls.includes('zd-card') ? this.bar : this.extraRow()).appendChild(b); }
    else { b.innerHTML = (ICON[id] || '') + '<span class="l">' + html + '</span>'; this.row('dock', 'zd-dock').appendChild(b); }
    return b;
  }
  row(key, cls) { if (!this[key] || !this.bar.contains(this[key])) { this[key] = document.createElement('div'); this[key].className = cls; this.bar.appendChild(this[key]); } return this[key]; }
  extraRow() { return this.row('extra', 'zd-extra'); }
  setLabel(b, text) { if (b) (b.querySelector('.l') || b).textContent = text; }
  // a row of cards wider than the screen: drag it, or tap the arrows that show at either end while there are more
  addCardRow() {
    const w = document.createElement('div'); w.className = 'zd-cardwrap';
    w.innerHTML = '<div class="zd-cards"></div><button type="button" class="zd-arr l" aria-label="More on the left">\u2039</button><button type="button" class="zd-arr r" aria-label="More on the right">\u203A</button>';
    this.bar.appendChild(w);
    const row = w.firstChild, by = dragScroll(row, 'x');
    const ends = () => { const m = row.scrollWidth - row.clientWidth; w.classList.toggle('cl', row.scrollLeft > 2); w.classList.toggle('cr', row.scrollLeft < m - 2); };
    row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); setTimeout(ends, 0);
    if (window.ResizeObserver) new ResizeObserver(ends).observe(row);
    w.querySelector('.l').onclick = () => by(-row.clientWidth * 0.7); w.querySelector('.r').onclick = () => by(row.clientWidth * 0.7);
    return row;
  }
  // above the bar while the camera follows something: what it is, and a button to stop
  addFollowChip() {
    const c = this.followChip = document.createElement('div'); c.id = 'zd-followchip'; c.hidden = true;
    c.innerHTML = '<span>Following <b></b></span><button type="button" class="zd-btn" id="zd-stop">\u2715 Stop</button>';
    this.extraRow().appendChild(c); this.stopBtn = c.querySelector('#zd-stop'); this.stopBtn.onclick = () => this.setFollow(-1);
  }
  addSpeedButton() {
    this.speedBtn = this.addButton('zd-speed', '1x', () => { this.speed = this.speed >= 4 ? 1 : this.speed * 2; this.setLabel(this.speedBtn, this.speed + 'x'); });
  }
  setSpeed(s) { this.speed = s; this.setLabel(this.speedBtn, s + 'x'); }

  homeReset() { if (this.homeBtn) { delete this.homeBtn.dataset.sure; this.homeBtn.textContent = 'MAIN MENU'; } }
  // from the pause menu, whatever is going on (Sean). In a town with nothing else holding the camera, up through the clouds as usual; a level, a flight, a fight or the base: straight there
  leaveToMenu() { const d = this.disasters, busy = (this.horde && this.horde.active) || (this.flight && this.flight.active) || (this.fightTest && this.fightTest.active) || (this.base && this.base.active); this.setPaused(false); if (busy || !d) location.href = location.pathname; else this.toMenu(); }
  setPaused(on) {
    this.paused = on; this.pausedEl.hidden = !on; this.pauseBtn.classList.toggle('on', on); this.homeReset(); if (on && this.flyOpts) this.flyOpts(); if (this.endFightBtn) { const T = this.fightTest, up = on && T && T.active && !T.over && !(T.o && T.o.watch); this.endFightBtn.style.display = up ? 'block' : 'none'; if (up) this.endFightBtn.textContent = T.v.hp <= 0 ? 'END THIS FIGHT: YOU WIN' : 'END THIS FIGHT: COUNTS AS A LOSS'; }
    const row = this.pausedEl.querySelector('.row'), side = document.getElementById('zd-side'); for (const id of ['zd-sound', 'zd-music', 'zd-radiob']) { const b = document.getElementById(id); if (b) (on ? row : side).appendChild(b); } // the sound buttons sit in the pause menu (Sean), back on the side (hidden there, shown on the main menu) when play goes on
    this.pauseBtn.innerHTML = on ? svg('<path d="M7 5v14l12-7z"/>') : svg('<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>');
    this.pauseBtn.title = on ? 'Carry on' : 'Pause';
  }
  // a new incident: its name blinks a few times under the numbers with what to do, then a small chip above the bar
  // says what it is, with Show (which takes the camera there)
  alertFlash(name, hint, show) {
    let f = this.el.flash; if (!f) { f = this.el.flash = document.createElement('div'); f.id = 'zd-flash'; f.innerHTML = '<b></b><span></span>'; document.body.appendChild(f); }
    f.style.top = (this.top.getBoundingClientRect().bottom + 10) + 'px';
    const b = f.querySelector('b'); b.textContent = name; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    f.querySelector('span').textContent = hint || ''; f.classList.add('on'); this.placeToast();
    const again = () => { if (f.classList.contains('on')) { f.style.top = (this.top.getBoundingClientRect().bottom + 10) + 'px'; this.placeToast(); } }; // the alert pill may grow and wrap the top bar a moment later
    for (const ms of [60, 400, 1200]) setTimeout(again, ms);
    clearTimeout(this._ft); this._ft = setTimeout(() => { f.classList.remove('on'); this.placeToast(); }, 3200);
    let c = this.el.chip; if (!c || !this.bar.contains(c)) { c = this.el.chip = document.createElement('div'); c.id = 'zd-alertchip'; c.innerHTML = '<i></i><b></b><button type="button" class="zd-btn">Show</button>'; this.extraRow().appendChild(c); }
    c.querySelector('b').textContent = name; c.querySelector('button').onclick = show; c.hidden = false;
    clearTimeout(this._ct); this._ct = setTimeout(() => { c.hidden = true; }, 45000);
  }
  // the compass card turned so N points to the north (-z) as the camera sees it; and the view turning to face north
  compassStep(dt) {
    const tg = this.controls.target, off = this.camera.position.clone().sub(tg);
    if (this.faceNorth) {
      const F = this.faceNorth; F.t += dt; const k = Math.min(1, F.t / 0.6), e = k * k * (3 - 2 * k), wrap = Math.atan2(Math.sin(-F.from), Math.cos(-F.from)), az = F.from + wrap * e, h = Math.hypot(off.x, off.z);
      this.camera.position.x = tg.x + Math.sin(az) * h; this.camera.position.z = tg.z + Math.cos(az) * h; this.camera.lookAt(tg); off.x = Math.sin(az) * h; off.z = Math.cos(az) * h;
      if (k >= 1) this.faceNorth = null;
    }
    const a = Math.round(Math.atan2(off.x, off.z) * 180 / Math.PI * 2) / 2; // north on screen, clockwise from up
    if (a !== this.roseA) { this.roseA = a; this.rose.setAttribute('transform', 'rotate(' + a + ' 24 24)'); }
  }

  // the toast sits under the numbers, or under the incident banner while one is up (they overlapped)
  placeToast() { const t = this.el.toast, f = this.el.flash; t.style.top = f && f.classList.contains('on') ? (f.getBoundingClientRect().bottom + 6) + 'px' : ''; }
  toast(msg, ms = 2600) {
    const t = this.el.toast; t.textContent = msg; t.style.opacity = '1'; this.placeToast();
    clearTimeout(this._tt); this._tt = setTimeout(() => { t.style.opacity = '0'; }, ms);
  }

  bindInput() {
    const dom = this.renderer.domElement;
    const downs = new Map();
    let multi = false;
    dom.addEventListener('pointerdown', (e) => {
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      if (downs.size > 1) multi = true;
    });
    const up = (e) => {
      const d = downs.get(e.pointerId); downs.delete(e.pointerId);
      if (!d) return;
      const wasMulti = multi; if (downs.size === 0) multi = false;
      if (e.type !== 'pointerup' || wasMulti || e.button > 0 || (this.globe && this.globe.active)) return; // up on the globe, taps are the globe's
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10 && performance.now() - d.t < 400) {
        const hit = this.worldPoint(e.clientX, e.clientY);
        if (this.bandGame && this.bandGame.tapStage(e.clientX, e.clientY)) return; // the band's stage (the Sandbox): the offer to play them
        if (hit && !(this.folk && this.folk.tap(e.clientX, e.clientY))) this.mode.tap(hit.x, hit.z); // someone tapped: their card; else the mode's tap
      }
    };
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    // touching the view while following does not let go: it turns and zooms round whoever is followed, and the camera keeps that angle
    this.controls.addEventListener('start', () => { this.zoomTo = 0; if (this.follow >= 0 || this.followSub) this.manualCam = true; });
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  }

  worldPoint(cx, cy) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    return curvedHit(this.ray.ray, new THREE.Vector3()); // onto the ground as drawn, bent by the world's curve
  }

  // pan (and optionally zoom) the camera to a point
  lookAt(x, z, dist = 0) {
    const tg = this.controls.target;
    this.camera.position.x += x - tg.x; this.camera.position.z += z - tg.z; tg.x = x; tg.z = z;
    if (dist) this.zoomTo = dist;
  }

  resetWorld() {
    if (this.disasters) this.disasters.reset();
    this.fire.reset(); this.city.uncharAll(); this.traffic.reset(); this.pendingFires.length = 0; if (this.helis) this.helis.reset();
    this.city.restoreAll();
    this.people.reset();
    if (this.band) this.band.reset(); // the show back on
    if (this.rail) this.rail.reset(); // the line whole again, the trains at its ends
    this.simT = 0; this.shake = 0; this.seen = {}; this.setFollow(-1);
  }

  // following: the view is locked on the subject, one finger (or the left mouse button) turns round it, two pinch to zoom; not following: drag pans
  lockControls(on) {
    const c = this.controls; c.enablePan = !on; c.mouseButtons.LEFT = on ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN; c.touches.ONE = on ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
    if (this.followChip) this.followChip.hidden = !on;
  }
  setFollow(i) {
    this.follow = i; this.followSub = null; this.followSide = i >= 0 ? 'bad' : null; this.manualCam = false; this.lockControls(i >= 0);
    if (this.followBtn) { this.followBtn.classList.toggle('on', i >= 0); this.setLabel(this.followBtn, i >= 0 ? 'Next disaster' : 'Follow disaster'); }
    if (this.goodBtn) { this.goodBtn.classList.remove('on'); this.setLabel(this.goodBtn, 'Follow rescue'); }
    if (this.followChip && i >= 0) this.followChip.querySelector('b').textContent = 'a zombie';
  }

  // what the two follow buttons step through. The bad guys: villains, the kaiju, the worm, riots, alien machines, every
  // other disaster (a tornado, a storm front, a falling meteor, a volcano...), then zombies. The good guys: the super heroes, helicopters, rescue vehicles on the move, then the responders on foot
  // nearest the view (police, firefighters, soldiers, the crews rebuilding)
  subjects(side = 'bad') {
    const out = [], D = this.disasters; if (!D || side === 'person') return out; // a person followed from their card: nobody after them
    if (side === 'good') {
      for (const e of D.list) if (e.alive && e.type === 'heroes') for (const h of e.who) out.push({ obj: h, name: h.name, pos: () => (h.state === 'fly' ? [h.x, h.y + 2.5, h.z] : null) });
      if (this.helis) for (const hl of this.helis.list) out.push({ obj: hl, name: 'Helicopter', kind: 'heli', pos: () => (this.helis.list.includes(hl) && hl.state !== 'out' ? [hl.x, hl.y, hl.z] : null) }); // flying off: done
      const VEH = { police: 'Police car', fire: 'Fire truck', apc: 'Army truck', bus: 'Evacuation bus', chaser: 'Storm chasers', tank: 'Tank', build: 'Construction truck', hazmat: 'Hazmat truck', medic: 'Ambulance', jail: 'Police bus' };
      for (const c of this.traffic.missions) out.push({ obj: c, name: VEH[c.kind] || 'Rescue truck', kind: 'car', pos: () => (!c.gone && c.mode === 0 ? [c.x, 1.5, c.z] : null) });
      const p = this.people, tg = this.controls.target, near = [];
      for (let i = 0; i < p.active; i++) {
        const k = p.kind[i], s = p.st[i];
        if (s === ST.DEAD || s === ST.EVAC || s === ST.EXT || s === ST.AIR) continue;
        const name = k === KIND.OFFICER ? 'Police officer' : k === KIND.SOLDIER ? 'Soldier' : k === KIND.FIREFIGHTER ? (s === ST.HELD ? 'Crew' : 'Firefighter') : null;
        if (name) near.push([Math.hypot(p.x[i] - tg.x, p.z[i] - tg.z), i, name]);
      }
      near.sort((a, b) => a[0] - b[0]);
      for (const [, i, name] of near.slice(0, 10)) { const k0 = p.kind[i]; out.push({ obj: 'p' + i, name, kind: 'foot', pos: () => (p.kind[i] === k0 && p.st[i] !== ST.DEAD && p.st[i] !== ST.EVAC && i < p.active ? [p.x[i], p.y[i] + 1, p.z[i]] : null) }); }
      return out.filter(s => s.pos());
    }
    for (const e of D.list) if (e.alive && e.type === 'villains') for (const v of e.who) out.push({ obj: v, name: v.name, pos: () => (v.gone ? null : [v.x, v.y + 2.5, v.z]) });
    for (const e of D.list) if (e.alive && e.type === 'kaiju') out.push({ obj: e, name: 'Kaiju', pos: () => (e.alive ? [e.x, 30, e.z] : null) });
    for (const e of D.list) if (e.alive && e.type === 'worm') out.push({ obj: e, name: 'Worm', pos: () => (!e.alive || e.phase === 'gone' ? null : e.phase === 'arc' ? [e.x - Math.cos(e.yaw) * 18, Math.max(8, e.y * 0.6), e.z - Math.sin(e.yaw) * 18] : [e.x, Math.max(0, e.y), e.z]) }); // in a leap: the middle of the arc
    for (const e of D.list) if (e.alive && e.type === 'riot' && e.mob) out.push({ obj: e, name: 'Riot', pos: () => (e.alive ? [e.mob.x, 1.5, e.mob.z] : null) });
    for (const e of D.list) if (e.alive && e.type === 'aliens') {
      e.tripods.forEach((t, k) => out.push({ obj: t, name: 'Tripod ' + (k + 1), pos: () => (t.state === 'walk' || t.state === 'drop' ? [t.x, t.y, t.z] : null) }));
      e.saucers.forEach((s, k) => out.push({ obj: s, name: 'Saucer ' + (k + 1), pos: () => (s.state === 'cruise' || s.state === 'act' ? [s.x, s.y, s.z] : null) }));
    }
    const own = new Set(['villains', 'kaiju', 'worm', 'riot', 'aliens', 'heroes']);
    for (const e of D.list) if (e.alive && !own.has(e.type)) { const name = HAZARDS[e.type] ? HAZARDS[e.type].name : e.type === 'nukeblast' ? 'Nuclear blast' : e.type === 'spill' ? 'Toxic spill' : null; if (name) out.push({ obj: e, name, kind: 'disaster', pos: () => this.disasterAt(e) }); }
    return out.filter(s => s.pos());
  }
  // a storm front sweeping the city (tsunami, dust storm, cold wave, solar flare): the point of it level with the view,
  // its heading, and whether it has gone by. Null for anything else
  front(e) {
    const tg = this.controls.target;
    if (e.sw && (e.type === 'tsunami' || e.type === 'haboob' || e.type === 'coldwave')) {
      const sw = e.sw, t = (tg.x - sw.origin.x) * sw.tan.x + (tg.z - sw.origin.y) * sw.tan.y, s = sw.frontAt(t);
      return { x: sw.origin.x + sw.tan.x * t + sw.dir.x * s, z: sw.origin.y + sw.tan.y * t + sw.dir.y * s, dx: sw.dir.x, dz: sw.dir.y, gone: e.phase === 'recede' || e.phase === 'after' || e.phase === 'warn' && e.type === 'tsunami' };
    }
    if (e.type === 'solar' && e.dir) {
      const d = e.dir, o = e.origin, t = (tg.x - o[0]) * -d[1] + (tg.z - o[1]) * d[0];
      return { x: o[0] + d[0] * e.ws - d[1] * t, z: o[1] + d[1] * e.ws + d[0] * t, dx: d[0], dz: d[1], gone: e.ws > e.extent + 60 };
    }
    return null;
  }
  // where the follow camera looks for a disaster: a little ahead of a storm front (so the wall comes on towards the camera),
  // the middle of a tornado's funnel, a falling meteor or missile, where people are afloat in a flood, the spot itself
  disasterAt(e) {
    if (!e.alive) return null;
    const tg = this.controls.target, F = this.front(e);
    if (F) return F.gone ? null : [F.x + F.dx * 45, 12, F.z + F.dz * 45];
    if (e.type === 'tornado') { const tw = e.tw; return tw && tw.phase !== 'gone' ? [tw.x, Math.min(70, (tw.H || 120) * 0.35), tw.z] : null; }
    if (e.type === 'flood') { const s = this.people.swimSpots(1)[0]; return s ? [s[0], 2, s[1]] : [tg.x, 2, tg.z]; }
    const o = e.ball || e.missile; if (o && o.position && (e.phase === 'fall' || e.phase === 'held')) return [o.position.x, o.position.y, o.position.z]; // on its way down
    if (e.x == null) { const p = e.poi && e.poi(tg.x, tg.z); return p ? [p.x, 5, p.z] : null; }
    return [e.x, e.type === 'volcano' ? 40 : 5, e.z];
  }
  // the camera's shot for a disaster: ahead of a front looking back at it, chasing a tornado from behind, standing well
  // back from the rest
  disasterShot(e) {
    const F = this.front(e), P = Math.PI;
    if (F) return { key: 'lead-' + e.type, dist: e.type === 'haboob' ? 700 : 560, pol: 0.94, base: Math.atan2(F.dz, F.dx), off: 0.4, rate: 1.4 };
    if (e.type === 'tornado') return { key: 'tornado', dist: 480, pol: 1.0, base: (this.camDir ? this.camDir.heading : 0) + P, off: 0.55 }; // low enough to see how tall the funnel is
    if (e.type === 'meteor' || e.type === 'nuclear') return { key: 'sky-' + e.type, dist: 560, pol: 1.02 };
    if (e.type === 'sinkhole') return { key: 'sinkhole', dist: 320, pol: 0.62 }; // looking down into the pit
    if (e.type === 'quake') return { key: 'quake', dist: 600, pol: 0.78 };
    if (e.type === 'volcano') return { key: 'volcano', dist: 680, pol: 0.92 };
    if (e.type === 'flood') return { key: 'flood', dist: 380, pol: 0.72 };
    return { key: e.type, dist: 540, pol: 0.86 };
  }
  followSubject(s, side = this.followSide || 'bad') {
    this.follow = -1; this.followSub = s; this.followSide = side; this.dir = null; this.camDir = null; this.zoomTo = 0; this.manualCam = false; this.followIn = false; this.outT = 0; this.lockControls(true);
    const on = side === 'good' ? this.goodBtn : side === 'bad' ? this.followBtn : null, off = side === 'good' ? this.followBtn : this.goodBtn;
    if (side === 'person' && this.followBtn) { this.followBtn.classList.remove('on'); this.setLabel(this.followBtn, 'Follow disaster'); }
    if (on) { on.classList.add('on'); this.setLabel(on, side === 'good' ? 'Next rescue' : 'Next disaster'); }
    if (off) { off.classList.remove('on'); this.setLabel(off, off === this.goodBtn ? 'Follow rescue' : 'Follow disaster'); }
    if (this.followChip) this.followChip.querySelector('b').textContent = s.name;
  }
  // inside the city (what the camera can actually go to: the view is kept over the city)
  inCity(q, m = 12) { const B = this.city.bounds; return !!q && q[0] > B.x0 + m && q[0] < B.x1 - m && q[2] > B.z0 + m && q[2] < B.z1 - m; }
  // the camera's shot for what it follows: how far back, how steeply it looks down (the angle from overhead), and the
  // side it looks from (base +/- off, whichever is nearer where the camera already is; no base: stay on this side)
  shot(s) {
    const o = s.obj, hd = this.camDir ? this.camDir.heading : 0, P = Math.PI;
    if (s.name === 'Kaiju') {
      if (o.state === 'leave') return { key: 'k-leave', dist: 380, pol: 0.82, base: o.yaw + P, off: 0.6 }; // watching it go
      if (o.act && o.act.kind === 'roar') return { key: 'k-roar', dist: 260, pol: 1.03, base: o.yaw, off: 0.3 }; // low, in front, looking up at it
      if (o.act || o.rig.tents.some(q => q.state === 'hold' || q.state === 'whip')) return { key: 'k-act', dist: 290, pol: 0.9, base: o.yaw, off: 0.9 };
      return { key: 'k-walk', dist: 330, pol: 0.93, base: o.yaw, off: 0.7 }; // low three-quarter view: how tall it is
    }
    if (s.name === 'Worm') {
      if (o.phase === 'arc') return { key: 'w-arc', dist: 300, pol: 1.0, base: o.yaw, off: P / 2, rate: 2.2 }; // side on, the whole leap in view (quick: the leap is short)
      return { key: 'w-dig', dist: 320, pol: 0.62, base: o.yaw + P, off: 0.5 }; // from behind and above: the ground caving in ahead of it
    }
    if (o.side === 'hero' && o.job && o.job.m) return { key: 'h-monster', dist: 320, pol: 0.97, base: hd, off: 0.8 }; // the hero and the monster both in view
    const foe = o.side === 'villain' ? o.foe && o.foe() : o.side === 'hero' && o.job ? o.job.v : null;
    if (foe && foe.x != null && !foe.gone) { // a fight up close: side on to the two of them
      const d = Math.hypot(foe.x - o.x, foe.z - o.z);
      if (d < 50 || o.gripped || o.tossed) return { key: 'fight', dist: Math.max(140, d * 2.6), pol: 0.95, base: Math.atan2(foe.z - o.z, foe.x - o.x), off: P / 2 };
    }
    if (o.name === 'Blur') return o.state === 'dash' ? { key: 'b-dash', dist: 270, pol: 0.75, base: hd + P, off: 0.6 } : { key: 'b-rest', dist: 170, pol: 0.92 }; // chasing him from behind
    if (o.name === 'Tyrant') return { key: o.held ? 't-hold' : 't-fly', dist: o.held ? 280 : 240, pol: 0.9, base: hd, off: 0.9 };
    if (o.name === 'Weaver') return { key: 'weaver', dist: 200, pol: 0.86, base: hd, off: 0.8 };
    if (o.side === 'hero') return { key: 'hero', dist: 200, pol: 0.84, base: hd, off: 0.8 };
    if (s.name === 'Riot') return { key: 'riot', dist: 240, pol: 0.72 };
    if (s.name.startsWith('Tripod')) return { key: 'tripod', dist: 280, pol: 0.98, base: hd, off: 0.7 };
    if (s.name.startsWith('Saucer')) return { key: 'saucer', dist: 300, pol: 0.86 };
    if (s.kind === 'car') return { key: 'car', dist: 220, pol: 0.62, base: hd + P, off: 0.4 }; // chasing it down the street, high enough to see over the buildings
    if (s.kind === 'heli') return { key: 'heli', dist: 280, pol: 0.86, base: hd, off: 0.9 };
    if (s.kind === 'foot') return { key: 'foot', dist: 150, pol: 0.62 }; // close enough to watch them work, looking down into the street
    if (s.kind === 'person') return { key: 'person', dist: 110, pol: 0.6 }; // someone from their card: close, down in the street with them
    if (s.kind === 'disaster') return this.disasterShot(o);
    return null;
  }
  // the Follow rescue button: each press the next of them
  cycleGood() {
    const subs = this.subjects('good').filter(s => this.inCity(s.pos(), -40)); // not one still on its way in from far out
    if (!subs.length) { this.toast('No rescuers out yet. Drop a disaster and they will come'); return; }
    let k = this.followSub && this.followSide === 'good' ? subs.findIndex(s => s.obj === this.followSub.obj) + 1 : 0;
    if (k >= subs.length) k = 0;
    this.followSubject(subs[k], 'good');
  }
  // the Follow disaster button
  cycleFollow() {
    const p = this.people, tg = this.controls.target, subs = this.subjects().filter(s => this.inCity(s.pos(), -40));
    if (subs.length) { // each press: the next of them, then the zombies (if any), then round again
      let k = this.followSub && this.followSide === 'bad' ? subs.findIndex(s => s.obj === this.followSub.obj) + 1 : 0;
      if (this.follow >= 0) k = 0;
      if (k >= subs.length && !(p.stats.zombies > 0)) k = 0;
      if (k < subs.length) { this.followSubject(subs[k], 'bad'); return; }
      this.followSub = null;
    }
    let i = -1;
    if (this.follow >= 0) { i = p.nearestZombie(p.x[this.follow], p.z[this.follow], this.follow); if (i < 0) i = this.follow; }
    else i = p.nearestZombie(tg.x, tg.z);
    if (i < 0) { this.toast('No zombies yet. Tap a street to drop one'); return; }
    this.setFollow(i);
    if (this.camera.position.distanceTo(tg) > 260) this.zoomTo = 230;
  }

  // the follow camera as a director: it works out which way the subject is heading, picks a shot for what it is doing
  // (re-aimed when that changes, or every 8 s) and glides round, up or down and in or out to it
  direct(q, dt) {
    const cd = this.camDir && this.camDir.obj === this.followSub.obj ? this.camDir : (this.camDir = { obj: this.followSub.obj, x: q[0], z: q[2], vx: 0, vz: 0, heading: 0 });
    if (dt > 0) {
      const f = Math.min(1, dt * 2); cd.vx += ((q[0] - cd.x) / dt - cd.vx) * f; cd.vz += ((q[2] - cd.z) / dt - cd.vz) * f; cd.x = q[0]; cd.z = q[2];
      if (Math.hypot(cd.vx, cd.vz) > 2) cd.heading = Math.atan2(cd.vz, cd.vx);
    }
    const sh = this.shot(this.followSub); if (!sh || this.manualCam) return; // turned or zoomed by hand: keep that angle
    const tg = this.controls.target, off = this._off.copy(this.camera.position).sub(tg), r = off.length() || 1;
    let pol = Math.acos(Math.min(1, Math.max(-1, off.y / r))), az = Math.atan2(off.z, off.x);
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    if (!this.dir || this.dir.key !== sh.key || this.realT > this.dir.until) {
      let want = null;
      if (sh.base != null) { const a1 = sh.base + sh.off, a2 = sh.base - sh.off; want = Math.abs(wrap(a1 - az)) < Math.abs(wrap(a2 - az)) ? a1 : a2; }
      this.dir = { key: sh.key, az: want, until: this.realT + 8 };
    }
    const k = 1 - Math.exp(-dt * (sh.rate || 0.8)), kd = 1 - Math.exp(-dt * 1.2);
    if (this.dir.az != null) az += wrap(this.dir.az - az) * k;
    pol += (Math.min(1.04, Math.max(0.4, sh.pol)) - pol) * k;
    const fit = Math.min(1.8, Math.max(1, 0.75 / this.camera.aspect)); // a phone held upright sees a narrow slice: stand further back
    const nr = r + (Math.min(1080, Math.max(125, sh.dist * fit)) - r) * kd;
    this.camera.position.set(tg.x + nr * Math.sin(pol) * Math.cos(az), tg.y + nr * Math.cos(pol), tg.z + nr * Math.sin(pol) * Math.sin(az));
  }

  update(dt, fps) {
    const p = this.people, h = 1 / 30, run = this.paused ? 0 : 1;
    { const ph = this.mode.phase ? this.mode.phase() : 0; p.hour = (6 + ((ph - 0.9) % 1 + 1) % 1 * 24) % 24; } // their day runs on the same clock as the sun
    p.danger = !!this.disasters && this.disasters.list.some(e => e.alive && e.type !== 'heroes' && e.type !== 'spill'); // a disaster on: no errands, and those indoors stay in (an outbreak creeps up on people: they carry on)
    const sdt = dt * this.speed * run * (this.slowT > 0 ? 0.3 : 1); // slowT: a beat of slow motion for a big moment (hits.js)
    if (this.slowT > 0) this.slowT -= dt;
    this.acc = Math.min(this.acc + sdt, h * 12);
    let stepped = false;
    while (this.acc >= h) {
      stepped = true;
      p.step(h); this.traffic.step(h); if (this.helis) this.helis.update(h); if (this.disasters) this.disasters.update(h); if (this.rail) this.rail.step(h); this.acc -= h; this.simT += h;
      for (const e of p.events) if (e.type === 'bite') this.traffic.panicNear(e.x, e.z, 20);
      this.mode.afterStep && this.mode.afterStep(h);
    }
    for (let k = this.pendingFires.length - 1; k >= 0; k--) {
      if (this.simT >= this.pendingFires[k].t) { this.fire.igniteBuilding(this.pendingFires[k].k); this.pendingFires.splice(k, 1); }
    }
    this.realT += dt * run;
    p.uTime.value = this.realT;
    if (stepped) this.traffic.sync(this.realT); // cars and people only move on a step (30 a second): no need to rebuild their matrices on the frames between
    if (this.helis) this.helis.sync(sdt);
    if (this.daylight) {
      // a zombie outbreak brings the night with it, for as long as it lasts, so the glowing ones show (Sean); a mode can say for itself (zombieNight)
      const zn = this.mode.zombieNight ? this.mode.zombieNight() : !!this.people && (this.people.stats.zombies >= 8 || (!!this.disasters && this.disasters.list.some(e => e.alive && e.type === 'spill')));
      const want = zn ? 0.66 : this.mode.phase ? this.mode.phase() : 0;
      if (zn !== this.zNight) { if (this.zNight != null) this.dayFwd = true; this.zNight = zn; } // into the night and out of it, always forward: through dusk, through dawn
      if (this.dayP == null || this.dayMode !== this.mode) { this.dayP = want; this.dayMode = this.mode; this.dayFwd = false; } // a new mode starts at its own hour
      else { let d = ((want - this.dayP) % 1 + 1.5) % 1 - 0.5; if (this.dayFwd && d < 0) d += 1; if (Math.abs(d) < 0.004) { this.dayP = want; this.dayFwd = false; } else this.dayP = (this.dayP + Math.sign(d) * Math.min(Math.abs(d), dt * 0.035) + 1) % 1; } // a jump (a new run, a new round, a new town) rolls round over a few seconds, never in one frame (Sean)
      this.daylight.set(this.dayP); if (this.disasters) { this.disasters.weather.apply(dt); this.disasters.afterLight(); } this.daylight.update(); }
    this.fire.update(sdt, this.realT, this.camera, this.renderer);
    if (stepped || p.lookDirty) p.sync();
    if (this.disasters) this.disasters.sync(sdt, this.realT);

    if (this.follow >= 0) {
      let f = this.follow;
      if (p.st[f] !== ST.ZOMBIE && p.st[f] !== ST.FALLING) { f = p.nearestZombie(p.x[f], p.z[f]); this.setFollow(f); }
      if (f >= 0) {
        const tg = this.controls.target, k = 1 - Math.exp(-dt * 3);
        const dx = (p.x[f] - tg.x) * k, dz = (p.z[f] - tg.z) * k;
        tg.x += dx; tg.z += dz; this.camera.position.x += dx; this.camera.position.z += dz;
      }
    }
    this.focusAt = null;
    if (this.followSub) {
      const q = this.followSub.pos();
      const inCity = (p) => this.inCity(p, this.followSide === 'person' ? -60 : 12); // someone from their card may live out on the edge
      if (q && inCity(q)) { this.followIn = true; this.outT = 0; } else this.outT = (this.outT || 0) + dt;
      if (!q || (this.followIn && !inCity(q)) || this.outT > 2.5) { // gone, on its way out of the city, or out there too long: on to another of the same side, or stop
        const side = this.followSide || 'bad', cur = this.followSub.obj, next = this.subjects(side).find(s => s.obj !== cur && inCity(s.pos()));
        if (next) this.followSubject(next, side); else this.setFollow(-1);
      } else {
        const tg = this.controls.target, off = this._off.copy(this.camera.position).sub(tg), u = off.y > 1 ? q[1] / off.y : 0;
        const gx = q[0] - off.x * u, gz = q[2] - off.z * u, k = 1 - Math.exp(-dt * 6); // the ground point that puts it in the middle of the view
        const dx = (gx - tg.x) * k, dz = (gz - tg.z) * k;
        tg.x += dx; tg.z += dz; this.camera.position.x += dx; this.camera.position.z += dz;
        this.focusAt = this._fp.set(q[0], q[1], q[2]); // the depth of field is focused on it, so it stays sharp and what is behind it blurs
        this.direct(q, dt);
      }
    }
    if (this.folk) this.folk.step(dt);
    if (this.zoomTo) {
      const tg = this.controls.target, off = this.camera.position.clone().sub(tg), d = off.length();
      const nd = d + (this.zoomTo - d) * (1 - Math.exp(-dt * 3));
      this.camera.position.copy(tg).addScaledVector(off, nd / d);
      if (Math.abs(nd - this.zoomTo) < 1) this.zoomTo = 0;
    }

    const msgs = this.mode.msgs;
    const dEv = this.disasters ? this.disasters.events : [];
    for (const list of [p.events, this.traffic.events, this.fire.events, this.helis ? this.helis.events : [], dEv]) {
      for (const e of list) {
        if (this.audio) this.audio.event(e);
        if (this.disasters) this.disasters.onEvent(e);
        const handled = this.mode.onEvent ? this.mode.onEvent(e) : false;
        if (list === dEv && e.text && handled !== true) this.toast(e.text, 4200);
        if (msgs[e.type] && !this.seen[e.type]) { this.seen[e.type] = true; this.toast(msgs[e.type], 3200); }
      }
      list.length = 0;
    }
    this.mode.update(sdt, dt);
    if (this.audio) this.audio.update(dt, this);
    if (this.radio) this.radio.update(dt * run, this);
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 0.6); this.post.opts.flash = Math.min(1, this.flash * this.flash); } else this.post.opts.flash = 0;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.2);
    if (fps) this.el.fps.textContent = fps + ' fps';
  }
}

const SANDBOX_MSGS = {
  bite: 'First bite! The victim is infected and will turn soon',
  turned: 'A victim has turned. The outbreak is spreading',
  runover: 'A panicked driver plowed through the street',
  crash: 'Panicked drivers are crashing',
  carfire: 'A wrecked car is burning',
  roof: 'Survivors are barricading themselves on the rooftops',
  breach: 'The horde piled up and reached a rooftop!',
  fire: 'A building has caught fire',
  jump: 'Survivors are jumping from a burning roof',
  pray: 'People are kneeling in the street to pray',
  fightback: 'Some people are fighting back with whatever they can find',
  stolen: 'Someone hotwired a parked car and sped off',
  looting: 'Looters are breaking into the shops and running off with armfuls',
  argue: 'Two neighbours are having a shouting match in the street',
  mourn: 'Someone has lost a friend and stopped in the street',
};
const START_DROPS = 3;

class Sandbox {
  // the kit (kit.js): one pick a slot, the fight test and the horde read it

  constructor(g) {
    this.g = g; this.msgs = SANDBOX_MSGS; this.kind = 'sandbox';
    if (g.disasters) g.disasters.boats.auto = true; // rescue boats come by themselves here
    this.auto = new Responders(g); // and so does everyone else, unless you switch them off
    this.el = {
      h: g.addPill('zd-h', 'Humans'), i: g.addPill('zd-i', 'Infected'), z: g.addPill('zd-z', 'Zombies'), d: g.addPill('zd-d', 'Dead'),
      clock: g.addPill('', '', 'zd-clock'),
    };
    this.helpBtn = g.addButton('zd-help', 'Call the heroes', () => this.callHeroes()); this.helpBtn.hidden = true; // only while there is something they could stop
    g.addFollowChip();
    this.disBtn = g.addButton('zd-disb', 'Disasters', () => {
      if (this.pending) { const was = this.pending; this.pending = null; this.gauge.cancel(); this.close(); g.toast(was === 'zombies' ? 'Done dropping zombies' : 'Cancelled'); return; } // the button cancels a disaster waiting to be placed
      this.showPanel(this.panel.hidden); });
    g.followBtn = g.addButton('zd-find', 'Follow disaster', () => g.cycleFollow());
    g.goodBtn = g.addButton('zd-good', 'Follow rescue', () => g.cycleGood());
    g.addSpeedButton();
    g.addButton('zd-reset', 'Reset', () => this.reset());
    g.addButton('zd-menu-btn', 'Menu', () => g.toMenu());
    this.buildPanel(); this.bindHold();
    if (/[?&]fight=1\b/.test(location.search)) setTimeout(() => { if (g.fightTest && !g.fightTest.active) g.fightTest.start(); }, 1500); // the Pose Lab's Try it in a fight
    setTimeout(() => { if (!g.base) return; g.addButton('zd-levels-b', 'Test levels', () => openLevels(g)); g.addButton('zd-basebtn', 'Home Base', () => g.base.start()); g.addButton('zd-takeoff', 'Take off', () => { const F = g.flight; if (F.active || g.base.active) return; F.heroGame = true; F.start((HS.load().hero || {}).flyer || 'nova'); F.pos.set(g.base.x, g.base.y + 2, g.base.z + g.base.S.d / 2 + 5); F.yaw = Math.PI / 2; F.pitch = 0.8; F.speed = 4; F.thr = 4; F.setView('iso'); g.toast('Up from the base. Land anywhere in the street', 2500); }); /* take-off from the street outside the base (Sean: not from inside) */ g.base.place(); if (!new URLSearchParams(location.search).has('out')) g.base.start(); }, 0); // the Sandbox starts inside the base (base.js); ?out=1 starts in the street
    this.dropsLeft = START_DROPS; this.clock = -1; this.milestone = 0;
    g.toast('Open Disasters to unleash a disaster, then fly a plane, drive a tank or patrol as a police officer', 4500);
  }
  buildPanel() {
    const g = this.g, d = document.createElement('div'); d.id = 'zd-dis'; d.hidden = true;
    d.innerHTML = '<div class="tabs"><button type="button" class="on" data-tab="dis">Disasters</button><button type="button" data-tab="wx">Weather</button><button type="button" data-tab="go">Travel</button></div><div class="pbody">' +
      '<div data-pane="dis"><div class="g cards">' + [{ k: 'zombies', name: 'Toxic spill', attr: 'class="zd-btn zb" data-zb' }].concat(Object.keys(HAZARDS).map(h => ({ k: h, name: HAZARDS[h].name, attr: 'class="zd-btn" data-hz="' + h + '"' })))
        .sort((a, b) => a.name.localeCompare(b.name)) // A to Z, each with its picture
        .map(o => '<button type="button" ' + o.attr + '><span class="th">' + (THUMB[o.k] || '') + '</span><span class="nm">' + (o.k === 'zombies' ? o.name + ' · ' + START_DROPS : o.name) + '</span></button>').join('') + '</div>' +
      '<div class="h">Help</div><div class="g two"><button class="zd-btn auto" type="button" data-auto>Auto responders: On</button><button class="zd-btn hero" type="button" data-hero>Hero signal \u262E</button></div>' +
      '<div class="h">Fly a plane</div><div class="g cards">' + [['stunt', 'Stunt plane'], ['jet', 'F-16 fighter'], ['a10', 'A-10 Warthog'], ['seeder', 'Cloud seeder'], ['b2', 'B-2 bomber'], ['b52', 'B-52 bomber']].map(([k, n]) => '<button class="zd-btn fly" type="button" data-fly="' + k + '"><span class="th">' + THUMB[k] + '</span><span class="nm">' + n + '</span></button>').join('') + '</div>' +
      '<div class="h">Be a hero</div><div class="g cards">' + [['nova', 'Nova'], ['dragonfly', 'Dragonfly'], ['tempo', 'Tempo']].map(([k, n]) => '<button class="zd-btn fly" type="button" data-fly="' + k + '"><span class="th">' + THUMB[k] + '</span><span class="nm">' + n + '</span></button>').join('') + '</div>' + // flown like the planes, villains to fight (flight.js, heroduel.js)
      '<div class="h">Fight test</div><div class="g"><button class="zd-btn fly" type="button" data-fight style="flex-basis:100%">⚔ Nova vs Tyrant: tap, swipe, hold</button><button class="zd-btn fly" type="button" data-horde style="flex-basis:100%">🧟 The horde: Nova vs 300 zombies in the street</button></div><div class="kit"></div>' +
      '<div class="h">Hero lab</div><div class="lab">' + // levels, moves, a villain to spawn, the readout (lab.js)
        ['hero', 'villain'].map(w => '<label>' + (w === 'hero' ? 'Hero' : 'Villain') + ' level <b data-lv="' + w + '">' + LAB[w] + '</b><input type="range" min="1" max="20" value="' + LAB[w] + '" data-lab="' + w + '"></label>').join('') +
        '<div class="g">' + [['spin', 'Spin & toss'], ['kick', 'Kick'], ['laser', 'Laser'], ['drag', 'Neck drag'], ['slam', 'Sky slam'], ['jab', 'Jab combo'], ['upper', 'Uppercut'], ['pound', 'Ground pound'], ['fling', 'Throw into a building'], ['hammer', 'Hammer throw'], ['elbow', 'Elbow drop'], ['freeze', 'Freeze'], ['fire', 'Fire blast'], ['lightning', 'Lightning'], ['sonic', 'Sonic clap'], ['gravity', 'Gravity pulse'], ['wind', 'Wind blast'], ['shield', 'Shield'], ['tk', 'Telekinesis']].map(([k, n]) => '<button class="zd-btn' + (LAB.moves[k] ? ' sel' : '') + '" type="button" data-move="' + k + '">' + n + '</button>').join('') + '</div>' +
        '<div class="g">' + [['blur', 'Spawn Blur'], ['tyrant', 'Spawn Tyrant'], ['weaver', 'Spawn Weaver']].map(([k, n]) => '<button class="zd-btn" type="button" data-spawn="' + k + '">' + n + '</button>').join('') + '<button class="zd-btn" type="button" data-spawn="">All three</button><button class="zd-btn' + (LAB.on ? ' sel' : '') + '" type="button" data-labon>Readout: ' + (LAB.on ? 'On' : 'Off') + '</button><button class="zd-btn' + (LAB.army ? ' sel' : '') + '" type="button" data-labarmy>Rogue army: ' + (LAB.army ? 'On' : 'Off') + '</button></div>' +
        '<div class="hint">Levels take hold when a hero takes off or a villain is spawned. The readout shows under the hero\'s name</div></div>' +
      '<div class="h">The band</div><div class="g"><button class="zd-btn fly" type="button" data-band style="flex-basis:100%"><span class="th">' + THUMB.band + '</span><span class="nm">Play as the band: tap to the beat</span></button></div>' + // rhythm.js
      '<div class="h">Be the disaster</div><div class="g"><button class="zd-btn fly" type="button" data-take style="flex-basis:100%">Take over a unit (saucer, walker, worm, kaiju, tornado)</button></div>' +
      '<div class="h">On the ground</div><div class="g two cards">' + [['tank', 'Tank'], ['cop', 'Police officer']].map(([k, n]) => '<button class="zd-btn fly" type="button" data-drive="' + k + '"><span class="th">' + THUMB[k] + '</span><span class="nm">' + n + '</span></button>').join('') + '</div></div>' +
      '<div data-pane="wx" hidden><div class="g">' + Object.keys(WEATHER).map(w => '<button class="zd-btn" type="button" data-wx="' + w + '">' + WEATHER[w].name.replace('Thunderstorm', 'Storm') + '</button>').join('') + '</div></div>' +
      '<div data-pane="go" hidden><div class="g">' + Object.keys(PLACES).map(k => '<button class="zd-btn' + (k === placeKey() ? ' sel' : '') + '" type="button" data-place="' + k + '">' + PLACES[k].name + '</button>').join('') + '</div></div></div>';
    document.body.appendChild(d); this.panel = d; this.zbBtn = d.querySelector('[data-zb]');
    const body = d.querySelector('.pbody'); dragScroll(body, 'y');
    d.querySelectorAll('[data-tab]').forEach(t => { t.onclick = () => {
      d.querySelectorAll('[data-tab]').forEach(o => o.classList.toggle('on', o === t));
      d.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== t.dataset.tab; }); body.scrollTop = 0;
    }; });
    addEventListener('resize', () => { if (!d.hidden) this.fitPanel(); });
    const autoBtn = d.querySelector('[data-auto]');
    autoBtn.onclick = () => { this.auto.setOn(!this.auto.on); autoBtn.textContent = 'Auto responders: ' + (this.auto.on ? 'On' : 'Off'); autoBtn.classList.toggle('off', !this.auto.on); g.toast(this.auto.on ? 'Responders will answer every disaster and rebuild afterwards' : 'Responders off: nobody comes to help', 3500); };
    d.querySelectorAll('[data-fly]').forEach(b => { b.onclick = () => { this.pending = null; this.close(); if (g.flight) g.flight.start(b.dataset.fly); }; }); // up in a plane (flight.js)
    d.querySelectorAll('[data-lab]').forEach(r => { r.onpointerdown = (e) => e.stopPropagation(); r.oninput = () => { LAB[r.dataset.lab] = +r.value; d.querySelector('[data-lv="' + r.dataset.lab + '"]').textContent = r.value; LAB.save(); }; }); // the hero lab (lab.js)
    d.querySelectorAll('[data-move]').forEach(b => { b.onclick = () => { LAB.moves[b.dataset.move] = !LAB.moves[b.dataset.move]; b.classList.toggle('sel', LAB.moves[b.dataset.move]); LAB.save(); }; });
    d.querySelectorAll('[data-spawn]').forEach(b => { b.onclick = () => { const tg = g.controls.target, k = b.dataset.spawn; this.pending = null; this.close(); g.disasters.start('villains', tg.x, tg.z, k ? { only: k } : {}); g.toast((k ? k[0].toUpperCase() + k.slice(1) : 'Blur, Tyrant and Weaver') + ' at level ' + LAB.villain + (g.flight && g.flight.active ? '' : '. Take off as a hero and press Lock on')); if (this.clock < 0) this.clock = 0; }; });
    d.querySelector('[data-labarmy]').onclick = (e) => { LAB.army = !LAB.army; e.currentTarget.textContent = 'Rogue army: ' + (LAB.army ? 'On' : 'Off'); e.currentTarget.classList.toggle('sel', LAB.army); LAB.save(); }; // they arrive when a hero takes off (army.js)
    d.querySelector('[data-labon]').onclick = (e) => { LAB.on = !LAB.on; e.currentTarget.textContent = 'Readout: ' + (LAB.on ? 'On' : 'Off'); e.currentTarget.classList.toggle('sel', LAB.on); LAB.save(); };
    d.querySelector('[data-take]').onclick = () => { this.pending = null; this.close(); if (g.takeover) g.takeover.pick(); }; // a disaster's own unit, yours (takeover.js)
    d.querySelector('[data-fight]').onclick = () => { this.pending = null; this.close(); if (g.fightTest) g.fightTest.start(); }; d.querySelector('[data-horde]').onclick = () => { this.pending = null; this.close(); if (g.horde) g.horde.start(); };
    { const kp = d.querySelector('.kit'); if (kp) kitPanel(kp, { side: 'hero', sandbox: true }); } // one fight on a bare plaza (fighttest.js)
    d.querySelector('[data-band]').onclick = () => { this.pending = null; this.close(); if (g.bandGame) g.bandGame.start(); }; // the band, played (rhythm.js)
    d.querySelectorAll('[data-drive]').forEach(b => { b.onclick = () => { this.pending = null; this.close(); if (g.drive) g.drive.start(b.dataset.drive); }; }); // on the ground (drive.js)
    d.querySelector('[data-hero]').onclick = () => { const tg = g.controls.target; g.disasters.start('heroes', tg.x, tg.z); this.pending = null; this.close(); if (this.clock < 0) this.clock = 0; }; // the peace sign goes up over the middle of the view
    this.zbBtn.onclick = () => { // armed until the Shamblers run out or you tap Done: every tap on a street drops one
      if (this.dropsLeft <= 0) { g.toast('No Shamblers left. Tap Reset to start over'); return; }
      this.pending = 'zombies'; d.querySelectorAll('[data-hz]').forEach(o => o.classList.remove('sel'));
      this.showPanel(false); this.zombieLabel();
      g.toast('Tap a street: a chemical tanker crashes there and its gas turns people into zombies (' + this.dropsLeft + ' left)', 4500);
    };
    d.querySelectorAll('[data-hz]').forEach(b => { b.onclick = () => {
      const h = b.dataset.hz;
      if (HAZARDS[h].tap) { // out of the way so you can see where it goes
        this.pending = h; d.querySelectorAll('[data-hz]').forEach(o => o.classList.toggle('sel', o.dataset.hz === h));
        this.showPanel(false); g.setLabel(this.disBtn, 'Cancel');
        if (SIZED[h]) { g.controls.enabled = false; g.toast('Press and hold where it goes: the longer you hold, the bigger it gets. Let go to drop it', 4500); } // the finger sizes it instead of moving the camera
        else g.toast('Tap the map where the ' + HAZARDS[h].name.toLowerCase() + ' should strike', 4000);
        return;
      }
      g.disasters.start(h); this.close(); if (this.clock < 0) this.clock = 0;
    }; });
    d.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => { this.close(); if (b.dataset.place !== placeKey()) g.journey(b.dataset.place); }; }); // up to the globe and down to it
    d.querySelectorAll('[data-wx]').forEach(b => { b.onclick = () => { g.disasters.weather.set(b.dataset.wx); g.toast('Weather: ' + WEATHER[b.dataset.wx].name); this.close(); }; });
  }
  zombieLabel() {
    if (this.zbBtn) { this.zbBtn.querySelector('.nm').textContent = 'Toxic spill · ' + this.dropsLeft; this.zbBtn.classList.toggle('empty', this.dropsLeft <= 0); }
    if (this.pending === 'zombies') this.g.setLabel(this.disBtn, 'Done (' + this.dropsLeft + ' left)');
  }
  // the panel sits between the bar and the numbers at the top, and scrolls if the screen is too short for it
  showPanel(on) {
    this.panel.hidden = !on; document.body.classList.toggle('zd-panel', on); this.disBtn.classList.toggle('on', on);
    if (on) this.fitPanel();
  }
  fitPanel() { const top = this.g.top.getBoundingClientRect().bottom; this.panel.style.maxHeight = Math.max(170, innerHeight - this.g.bar.offsetHeight - top - 22) + 'px'; }
  close() { this.showPanel(false); this.g.setLabel(this.disBtn, 'Disasters'); if (!this.gauge.active) this.g.controls.enabled = true; }
  // meteors, tornadoes, black holes, volcanoes, sinkholes and warheads: press, hold to size it (drag to aim), let go and it lands
  bindHold() {
    const g = this.g, dom = g.renderer.domElement;
    this.gauge = new Gauge(g.disasters.ctx.scene);
    dom.addEventListener('pointerdown', (e) => {
      if (this.dead || !this.pending || !SIZED[this.pending] || e.button > 0 || this.gauge.active) return;
      const p = g.worldPoint(e.clientX, e.clientY); if (!p) return;
      this.gauge.start(this.pending, p.x, p.z); this.growId = e.pointerId; this.noTapUntil = Infinity;
    });
    dom.addEventListener('pointermove', (e) => { if (!this.dead && this.gauge.active && e.pointerId === this.growId) { const p = g.worldPoint(e.clientX, e.clientY); if (p) this.gauge.move(p.x, p.z); } });
    const up = (e) => {
      if (this.dead || !this.gauge.active || e.pointerId !== this.growId) return;
      const r = this.gauge.release();
      this.pending = null; this.panel.querySelectorAll('[data-hz]').forEach(o => o.classList.remove('sel'));
      g.disasters.start(r.kind, r.x, r.z, r.opts);
      if (this.clock < 0) this.clock = 0;
      this.noTapUntil = performance.now() + 400; this.close();
    };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  }
  busy() { return !!this.pending || this.gauge.active || performance.now() < (this.noTapUntil || 0); } // a tap now is for a disaster, not a person's card
  tap(x, z) {
    const g = this.g;
    if (this.gauge.active || performance.now() < (this.noTapUntil || 0)) return; // that press was sizing a disaster
    if (this.pending === 'zombies') { // a chemical tanker crashes there
      g.disasters.start('spill', x, z, { max: 26 });
      this.dropsLeft--; if (this.clock < 0) this.clock = 0;
      if (this.dropsLeft <= 0) { this.pending = null; this.close(); g.toast('That was the last tanker'); }
      this.zombieLabel();
      return;
    }
    if (this.pending) {
      const h = this.pending; this.pending = null; this.panel.querySelectorAll('[data-hz]').forEach(o => o.classList.remove('sel'));
      g.disasters.start(h, x, z); this.close(); if (this.clock < 0) this.clock = 0;
      return;
    }
    if (performance.now() > (this.hintAt || 0)) { this.hintAt = performance.now() + 5000; g.toast('Open Disasters to drop zombies or unleash a disaster. Tap a person to see who they are'); }
  }
  onEvent(e) { this.auto.onEvent(e); }
  reset() {
    this.auto.reset();
    this.g.resetWorld();
    this.dropsLeft = START_DROPS; if (this.pending === 'zombies') { this.pending = null; this.close(); } this.zombieLabel();
    this.clock = -1; this.milestone = 0;
    this.g.toast('City reset. Open Disasters to drop zombies or unleash a disaster');
  }
  phase() { return (Math.max(0, this.clock) / 600) % 1; }
  // something the heroes could stop (or help with): super villains, the kaiju or the worm, a meteor or a missile on its way, a tsunami
  threat() {
    const D = this.g.disasters; if (!D) return null;
    for (const e of D.list) {
      if (!e.alive) continue;
      if (e.type === 'villains') { const v = e.who.find(w => !w.gone && !w.beaten && !w.heroLost); if (v) return { x: v.x, z: v.z, name: 'the villains' }; }
      if (((e.type === 'kaiju' && e.state !== 'leave') || (e.type === 'worm' && e.phase !== 'leave' && e.phase !== 'gone')) && !e.heroLost) return { x: e.x, z: e.z, name: 'the ' + (e.type === 'kaiju' ? 'monster' : 'worm') };
      if ((e.type === 'meteor' || e.type === 'nuclear') && (e.phase === 'warn' || e.phase === 'fall') && !e.heroLost) return { x: e.x, z: e.z, name: 'the ' + (e.type === 'meteor' ? 'meteor' : 'missile') };
      if (e.type === 'tsunami' && e.phase !== 'recede') { const c = this.g.controls.target; return { x: c.x, z: c.z, name: 'the wave' }; }
    }
    return null;
  }
  // light the hero signal over the trouble. Not called in time, the disaster runs its course
  callHeroes() {
    const g = this.g, t = this.threat(), c = g.controls.target;
    g.disasters.start('heroes', t ? t.x : c.x, t ? t.z : c.z);
    if (this.clock < 0) this.clock = 0;
  }
  update(sdt, dt) {
    this.gauge.update(dt || 0);
    this.auto.update(sdt);
    { // the Call heroes button: there (and flashing) while there is something for them and they are not already here
      const D = this.g.disasters, here = D && D.list.some(e => e.type === 'heroes' && e.alive && !e.leaving), t = !here && this.threat();
      if (t && this.helpBtn.hidden) this.g.toast('Call the heroes to stop ' + t.name + ', or let it happen', 3500);
      this.helpBtn.hidden = !t; if (t) this.helpBtn.classList.toggle('on', Math.floor(this.g.realT * 2.5) % 2 === 0);
    }
    if (this.gauge.active) { const g = this.g, R = SIZED[this.gauge.kind].ring(this.gauge.v), d = g.camera.position.distanceTo(g.controls.target), want = Math.min(g.controls.maxDistance || 1200, R * 3); if (want > d + 5) g.zoomTo = want; } // pull back to keep the ring in view
    const s = this.g.people.stats;
    if (this.clock >= 0) this.clock += sdt;
    for (const m of [10, 50, 100, 250, 500, 1000, 2000]) if (s.zombies >= m && this.milestone < m) { this.milestone = m; this.g.toast(m + ' zombies roam the city'); }
    this.el.h.textContent = s.humans; this.el.i.textContent = s.infected; this.el.z.textContent = s.zombies; this.el.d.textContent = s.dead;
    if (this.clock >= 0) { const t = Math.floor(this.clock); this.el.clock.textContent = 'T+' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }
    else this.el.clock.textContent = 'Waiting';
  }
}
