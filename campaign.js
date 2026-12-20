const saveKey='bring-the-sun.progress.v1';
const stage=document.getElementById('stage');
const phone=document.getElementById('phone');
let active=null;
function restore(){
  try {
    const state=JSON.parse(localStorage.getItem(saveKey));
    if(Array.isArray(state?.scores) && state.scores.length<=levels.length &&
       state.scores.every(n=>[1,2,3].includes(n)) && Number.isInteger(state.lives) &&
       state.lives>=0 && state.lives<=4) return state;
  } catch {}
  // The supplied map starts at shield 8.
  return {scores:[3,2,3,1,3,2,3],lives:4};
}
const progress=restore();
function save(){
  try {localStorage.setItem(saveKey,JSON.stringify(progress))} catch {}
}
function currentLevel(){
  return Math.min(levels.length,progress.scores.length+1);
}

function flyArrows(shield,impact){
  const arrows=shield.querySelectorAll('img[src$="arrow_new_down.png"]');
  arrows.forEach((arrow,i)=>{
    const shaft=arrow.parentElement;
    const angle=parseFloat(shaft.style.transform.split('(')[1])*Math.PI/180;
    const dx=165*Math.sin(angle), dy=-165*Math.cos(angle);
    const delay=impact+i*24;
    shaft.animate([
      {translate:dx+'px '+dy+'px',opacity:0},
      {opacity:1,offset:.22},
      {translate:'0 3px',offset:.88},
      {translate:'0 0'}
    ],{duration:112,delay:delay-98,fill:'backwards',easing:'linear'});
    shaft.previousElementSibling.animate([{opacity:0},{opacity:1}],
      {duration:12,delay,fill:'backwards'});
  });
  shield.animate([{scale:1},{scale:.92},{scale:1.035},{scale:1}],
    {duration:125,delay:impact});
}

async function mapIntro(){
  const sc=phone.querySelector('.map-scroll');
  const river=sc.firstElementChild;
  const shields=Array.from(phone.querySelectorAll('[data-level]')).slice(0,currentLevel());
  const end=sc.scrollTop;
  const start=sc.scrollHeight-sc.clientHeight;
  const step=Math.min(90,1200/Math.max(1,shields.length-1));
  const duration=step*(shields.length-1)+270;
  stage.inert=true;
  stage.classList.add('arriving');
  // Keep the HUD still. Shift the river so each shield meets its arrows in view.
  const position=top=>'translateY('+(end-top)+'px)';
  const path=[{transform:position(start)}];
  shields.forEach((shield,i)=>{
    const impact=110+i*step;
    const center=shield.parentElement.offsetTop+shield.parentElement.offsetHeight/2;
    const top=Math.min(start,Math.max(end,center-sc.clientHeight*.49));
    path.push({offset:impact/duration,transform:position(top)});
    if(progress.scores[i]) flyArrows(shield,impact);
  });
  path.push({transform:'translateY(0)'});
  const target=shields.at(-1);
  target.animate([{scale:1},{scale:1.15},{scale:1}],
    {duration:180,delay:duration-160,easing:'ease-out'});
  const sweep=river.animate(path,{duration});
  try {await sweep.finished}
  finally {
    stage.classList.remove('arriving');
    stage.inert=false;
  }
}

async function showMap(achievement){
  stage.inert=false;
  comp.props.level=currentLevel();
  comp._scrolledFor=null;
  fit();
  render();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  await mapIntro();
  if(!achievement?.fresh) return;
  const shield=phone.querySelector('[data-level="'+achievement.level+'"]');
  // A sun shard flies from the shield into the stone in the HUD
  const stone=phone.querySelector('img[aria-label^="Sun pieces"]');
  const piece=document.createElement('img');
  piece.src='assets/hud_shard.png'; piece.alt='';
  piece.style.cssText='position:absolute;left:176px;top:46px;width:38px;height:42px;pointer-events:none;filter:drop-shadow(0 0 8px rgba(250,160,40,.9))';
  stone.parentElement.append(piece);
  const a=shield.getBoundingClientRect(), b=piece.getBoundingClientRect();
  const scale=phone.getBoundingClientRect().width/390;
  const x=(a.left+a.width/2-b.left-b.width/2)/scale;
  const dy=(a.top+a.height/2-b.top-b.height/2)/scale;
  piece.animate([{transform:'translate('+x+'px,'+dy+'px) scale(2)',opacity:0},
    {opacity:1,offset:.12},{transform:'none',opacity:1,offset:.85},{transform:'scale(.6)',opacity:0}],
    {duration:950,delay:0,easing:'ease-in-out',fill:'both'}).finished.then(()=>piece.remove(),()=>piece.remove());
  stone.animate([{scale:1},{scale:1.18},{scale:1}],{duration:480,delay:800});
}
// Tapping a level opens the level popup first; its PLAY starts the round
function askToPlay(level){
  if(active || stage.inert || level!==currentLevel()) return;
  openLevelPopup(level,(boosters)=>playLevel(level,boosters));
}
function playLevel(level,boosters=[]){
  if(active || stage.inert || level!==currentLevel()) return;
  if(progress.lives===0){progress.lives=4;save()}
  const frame=document.createElement('iframe');
  frame.title='Level '+level;
  frame.id='round';
  frame.src='board.html?level='+level+'&lives='+progress.lives+'&boosters='+boosters.join(',');
  active={frame,level};
  stage.inert=true;
  document.body.append(frame);
  frame.focus();
}
phone.addEventListener('click',event=>{
  if(event.target.closest('[data-play], [data-level]:enabled')) askToPlay(currentLevel());
});
addEventListener('message',event=>{
  if(!active || event.source!==active.frame.contentWindow) return;
  const data=event.data;
  if(data?.game!=='sunback' || data.level!==active.level) return;
  const {frame,level}=active;
  if(data.action==='state'){
    if(Number.isInteger(data.lives) && data.lives>=0 && data.lives<=4) progress.lives=data.lives;
    if([1,2,3].includes(data.score) && !active.achievement){
      active.achievement={level,fresh:level>progress.scores.length};
      progress.scores[level-1]=Math.max(progress.scores[level-1] || 0,data.score);
    }
    save();
    return;
  }
  if(data.action!=='map' && !(data.action==='next' && active.achievement)) return;
  const reward=active.achievement;
  active=null;
  frame.remove();
  stage.inert=false;
  if(data.action==='next' && level<levels.length) showMap(reward).then(()=>askToPlay(level+1));
  else showMap(reward);
});
addEventListener('resize',fit);
// Back from the shop's X: reopen this level's popup straight away
const backTo=Number(new URLSearchParams(location.search).get('popup'));
if(backTo) history.replaceState(null,'',location.pathname);
showMap().then(()=>{ if(backTo===currentLevel()) askToPlay(backTo); });
