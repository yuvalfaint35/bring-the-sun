// Coordinates in the original 384 x 862 artwork.
const params=new URLSearchParams(location.search);
const level=levels[Number(params.get('level'))-1]?Number(params.get('level')):8;
const config=levels[level-1];
const rows=['..xxx..','.xxxxxx','xxxxxxx','xxxxxxx','xxxxxxx','xxxxxxx','..xxxx.'].map(row=>Array.from(row));
for(const [x,y] of config.bears) rows[y][x]='b';
const sprites = ['green','rose','orange','red','sand','bear'].map(name=>'url(assets/board/'+name+'.png)');
const game = document.getElementById('game');
const scene = document.getElementById('scene');
const cells = document.getElementById('cells');
const menu = document.getElementById('menu');

function fitBoard(){
  scene.style.transform = 'translate(-50%,-50%) scale('+Math.min(innerWidth/384,innerHeight/862)+')';
}
addEventListener('resize',fitBoard);

function dropStones(previewShuffle=false){
  cells.replaceChildren();
  const columns = Array.from({length:7},()=>[]);
  const types = rows.map(()=>[]);
  rows.forEach((row,y)=> Array.from(row).forEach((cell,x)=>{
    if(cell==='.') return;
    const left = Math.round(20.5+x*49);
    const top = Math.round(268+y*49.1);
    const slot = document.createElement('div');
    slot.className='slot';
    slot.style.cssText='left:'+left+'px;top:'+top+'px';
    cells.append(slot);
    // Start with neither a completed line nor a square.
    const options = [0,1,2,3,4].filter(t=>
      !(types[y][x-1]===t && types[y][x-2]===t) &&
      !(types[y-1]?.[x]===t && types[y-2]?.[x]===t) &&
      !(types[y][x-1]===t && types[y-1]?.[x]===t && types[y-1]?.[x-1]===t));
    const rune=previewShuffle?(x+2*y)%5:options[Math.floor(Math.random()*options.length)];
    const type=cell==='b'?5:rune;
    types[y][x]=type;
    const stone=document.createElement('div');
    stone.className='rune';
    stone.style.backgroundImage=sprites[type];
    slot.append(stone);
    slot.classList.toggle("bear",type===5);
    const pos=y*7+x; grid[pos]={slot,stone,type,x,y}; slot.dataset.pos=pos;
    columns[x].unshift({stone,top});
  }));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let delay=120;
  while(columns.some(col=>col.length)){
    const available=columns.filter(col=>col.length);
    const batch=1+Math.floor(Math.random()*Math.min(5,available.length));
    for(let i=0;i<batch;i++){
      const [col]=available.splice(Math.floor(Math.random()*available.length),1);
      const {stone,top}=col.shift();
      stone.style.zIndex=1;
      stone.animate(fallFrames(top+54),{
        duration:450+top*.35+randomBetween(-32,32),delay:delay+randomBetween(0,32),fill:'backwards'
      });
    }
    delay+=115;
  }
}

let grid=[],busy=true,selected,drag,collected=0;
const reduced=window.gameReduced?.() ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
const moveLimit=config.moves;
let moves=0, runes=0, lives=[1,2,3,4].includes(+params.get('lives'))?+params.get('lives'):4, ended=false;
const outcome=document.getElementById('outcome');
const playfield=document.getElementById('playfield');
const victoryFrame=document.getElementById('victoryFrame');
const retry=document.getElementById('retry');
const embedded=parent!==window;
function notifyMap(action,score=0){
  if(embedded) parent.postMessage({game:'sunback',level,action,lives,score},'*');
}
function leave(){
  if(embedded) notifyMap('map');
  else location.href='index.html';
}
document.getElementById('exit').onclick=leave;
document.getElementById('review').onclick=leave;
addEventListener('message',event=>{
  if(victoryFrame.hidden || event.source!==victoryFrame.contentWindow) return;
  if(event.data==='result:map') return leave();
  if(event.data!=='result:next') return;
  if(level===levels.length) return leave();
  if(embedded) notifyMap('next');
  else location.href='board.html?level='+(level+1)+'&lives='+lives;
});
const extra=document.getElementById('extra');
let usedExtra=false;
function currentGoals(){
  return [
    {id:'bears',bar:'bearGoal',icon:'bear',count:collected,target:config.bears.length},
    {id:'runes',bar:'runeGoal',icon:'target',count:runes,target:config.target}
  ];
}
function displayResult(visible,won=false){
  playfield.inert=ended;
  playfield.classList.toggle('blurred',visible);
  document.getElementById('review').hidden=!visible;
  outcome.hidden=!visible || won;
  victoryFrame.hidden=!visible || !won;
  if(!visible) return;
  if(won){
    victoryFrame.src='victory-embed.html?result='+level;
  }else{
    const scores=document.getElementById('scores');
    scores.replaceChildren();
    for(const goal of currentGoals()){
      const score=document.createElement('div');
      score.className='score'+(goal.count<goal.target?' incomplete':'');
      const icon=document.createElement('i');
      icon.className=goal.icon;
      score.append(icon,goal.count+'/'+goal.target);
      score.setAttribute('aria-label',goal.id+' '+goal.count+' / '+goal.target);
      scores.append(score);
    }
    extra.disabled=usedExtra;
    // Yuval's shaky outline on the two buttons of the stone card
    for(const [btn,fill,stroke] of [[extra,'#121a19','#fff'],[retry,'#cda373','#2E3A33']]){
      btn.querySelector(':scope > .rb')?.remove();
      roughen(btn,{fill,stroke,r:10,sw:2.6,amp:1.4});
    }
  }
}
retry.onclick=async()=>{
  if(retry.disabled || outcome.hidden) return;
  retry.disabled=true;
  extra.disabled=true;
  if(!reduced){
    const spin=retry.querySelector('span').animate([
      {transform:'rotate(0deg)'},{transform:'rotate(-12deg)',offset:.2},
      {transform:'rotate(125deg)'}
    ],{duration:330,easing:'ease-in-out',fill:'forwards'});
    await spin.finished.catch(()=>{});
    spin.cancel();
  }
  retry.disabled=false;
  startRound();
};
extra.onclick=()=>{
  if(usedExtra || retry.disabled || outcome.hidden) return;
  usedExtra=true;
  lives++;
  notifyMap('state');
  moves=1;
  cells.classList.remove('cleared');
  for(const a of grid) if(a) a.stone.style.visibility='';
  ended=false;
  displayResult(false);
  updatePanel();
  busy=false;
  return ensurePlayable().catch(handleCancel);
};
function updatePanel(){
  const scores=Object.fromEntries(currentGoals().map(g=>[g.id,g.count+'/'+g.target]));
  for(const [id,value] of Object.entries({moves,lives,...scores})){
    const out=document.getElementById(id);
    if(out.value!==String(value)){
      out.value=String(value);
      if(!reduced) out.animate([{scale:1.22,color:'#ffe089'},{scale:1,color:'white'}],260);
    }
  }
  for(const {bar:id,count,target} of currentGoals()){
    const ratio=count/target;
    const bar=document.querySelector('#'+id+' i');
    const old=parseFloat(bar.style.width)||0;
    bar.style.width=ratio*100+'%';
    if(ratio*100>old && !reduced){
      bar.animate([{filter:'brightness(1)'},{filter:'brightness(2.4) drop-shadow(0 0 5px var(--glow))',offset:.55},{filter:'brightness(1)'}],640);
    }
  }
}
// Keep the original victory chord. Unlock audio during a real player gesture.
let audioContext;
function enableAudio(){
  try{
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
  }catch{}
}
addEventListener('pointerdown',enableAudio,{once:true});
function resultSound(won){
  if(!window.gameSound?.() || !audioContext || audioContext.state!=='running') return;
  const ctx=audioContext;
  const notes=won?[523,659,784,1047,1319]:[294,220,147];
  notes.forEach((pitch,index)=>{
    const start=ctx.currentTime+.32+index*(won ? .06 : .15);
    const tone=ctx.createOscillator(), volume=ctx.createGain();
    tone.frequency.value=pitch;
    tone.type=index%2?'sine':'triangle';
    volume.gain.setValueAtTime(.0001,start);
    volume.gain.exponentialRampToValueAtTime(.07,start+.03);
    volume.gain.exponentialRampToValueAtTime(.001,start+1.1);
    tone.connect(volume).connect(ctx.destination);
    tone.start(start);
    tone.stop(start+1.2);
  });
}
function finishRound(){
  const won=currentGoals().every(g=>g.count>=g.target);
  if(!won && moves>0) return false;
  if(ended) return true;
  if(armed) setHammer(false);
  otherArmed=null;
  Object.values(otherButtons).forEach(b=>b.setAttribute('aria-pressed','false'));
  ended=true;
  if(!won) lives--;
  updatePanel();
  const score=won ? (moves>=8?3:moves>=3?2:1) : 0;
  notifyMap('state',score);
  const round=grid;
  finishBurst(round).then(()=>{
    if(grid!==round || !ended) return;
    displayResult(true,won);
    resultSound(won);
  }).catch(handleCancel);
  return true;
}
function runLengths(board=grid){
  const hits=new Set();
  for(const a of board){
    if(!available(a) || a.type>=5) continue;
    const pos=a.y*7+a.x;
    if(a.x<6 && a.y<6){
      const square=[a,board[pos+1],board[pos+7],board[pos+8]];
      if(square.every(p=>available(p) && p.type===a.type)){
        square.forEach(p=>hits.add(p));
      }
    }
    for(const step of [1,7]){
      const line=[a];
      for(let i=pos+step;available(board[i]) && board[i].type===a.type;i+=step){
        if(step===1 && board[i].y!==a.y) break;
        line.push(board[i]);
      }
      if(line.length>=3) line.forEach(s=>hits.add(s));
    }
  }
  return [...hits];
}
function exchange(a,b){[a.type,b.type]=[b.type,a.type]}
function* validMoves(board=grid){
  for(const [i,a] of board.entries()){
    if(!available(a)) continue;
    for(const step of [1,7]){
      const b=board[i+step];
      if(!available(b) || a.type===b.type || (step===1 && a.y!==b.y)) continue;
      exchange(a,b);
      const hits=runLengths(board);
      exchange(a,b);
      // Point from the rune toward the cell where it completes a line or square.
      if(hits.includes(b)) yield [a,b];
      if(hits.includes(a)) yield [b,a];
    }
  }
}
function possible(board=grid){return !validMoves(board).next().done}

const hintDelay=3000;
let hintTimer,hintAnimation;
function resetHint(){
  clearTimeout(hintTimer);
  hintAnimation?.cancel();
  hintAnimation=null;
  if(!jobs && !busy && !ended && !armed && !drag && menu.hidden && !document.hidden){
    hintTimer=setTimeout(showHint,hintDelay);
  }
}
function showHint(){
  const options=[...validMoves()];
  if(!options.length) return;
  const [from,to]=options[Math.floor(Math.random()*options.length)];
  const nudge=move((to.x-from.x)*7,(to.y-from.y)*7);
  const rest={transform:'none',filter:'brightness(1.05)'};
  const peak={transform:reduced?'none':nudge,filter:'brightness(1.38)'};
  hintAnimation=from.stone.animate([rest,peak,rest,peak,rest],{
    duration:900,easing:'ease-in-out'
  });
  hintAnimation.onfinish=resetHint;
}
document.addEventListener('visibilitychange',resetHint);
function paint(a){
  a.stone.style.backgroundImage=sprites[a.type];
  a.slot.classList.toggle("bear",a.type===5);
  a.stone.hidden=false;
}
const cancelled=Symbol();
function animate(el,frames,ms,delay=0){
  const round=grid;
  return el.animate(frames,{duration:reduced?25:ms,delay:reduced?0:delay,fill:'backwards'}).finished.then(()=>{if(grid!==round) throw cancelled},()=>{throw cancelled});
}
const move=(x,y)=>'translate('+x+'px,'+y+'px)';
const randomBetween=(min,max)=>min+Math.random()*(max-min);
const glyphs=[
  ['#00fff2','M25 10L16 19 24 27 M25 17L33 25 21 37'],
  ['#ff72eb','M18 10V39L30 31 18 23 29 16Z'],
  ['#ff9800','M18 36V9L31 16 18 23 31 36'],
  ['#ff3046','M15 12V35 M15 17L34 31 M34 11V36'],
  ['#ffdf65','M15 9L31 27 15 41 M33 9L17 27 33 41']
];
function fallFrames(distance){
  const tilt=randomBetween(-10,10);
  const bounce=randomBetween(3,Math.min(13,distance*.2));
  return [
    {transform:move(0,-distance)+' rotate('+tilt+'deg)',easing:'cubic-bezier(.38,0,.82,.55)'},
    {transform:'none',offset:.78},
    {transform:move(0,-bounce)+' rotate('+(-tilt*.4)+'deg)',offset:.89},
    {transform:'none'}
  ];
}
function cracks(){
  const cx=randomBetween(16,32),cy=randomBetween(16,32);
  const rays=[];
  for(let side=0;side<4;side++){
    const stops=[3,randomBetween(17,32)];
    if(Math.random()<.4) stops.push(randomBetween(35,42));
    for(const t of stops){
      const [x,y]=[[t,3],[46,t],[49-t,46],[3,49-t]][side];
      const mx=(x+cx)/2+randomBetween(-2,2);
      const my=(y+cy)/2+randomBetween(-2,2);
      rays.push({x,y,mx,my});
    }
  }
  return {cx,cy,rays};
}
async function shatter(a){
  const [color,path]=glyphs[a.type];
  const {cx,cy,rays}=cracks();
  a.slot.style.setProperty('--neon',color);
  // Build up a visible, increasingly violent shake before the stone fractures.
  await animate(a.stone,[
    {transform:'translate(0,0) rotate(0deg)',offset:0},
    {transform:'translate(-1px,0) rotate(-1deg)',offset:.15},
    {transform:'translate(2px,-1px) rotate(2deg)',offset:.3},
    {transform:'translate(-3px,1px) rotate(-3deg)',offset:.45},
    {transform:'translate(4px,-2px) rotate(4deg)',offset:.6},
    {transform:'translate(-5px,2px) rotate(-5deg)',offset:.75},
    {transform:'translate(4px,-1px) rotate(4deg)',offset:.87},
    {transform:'translate(0,0) rotate(0deg)',offset:1}
  ],350);
  a.slot.classList.add('match');
  const lines=rays.map(r=>'M'+cx+' '+cy+'L'+r.mx+' '+r.my+' '+r.x+' '+r.y).join('');
  a.stone.innerHTML='<svg viewBox="0 0 49 49" aria-hidden="true"><path class="glyph" d="'+path+'"/><path class="fracture" d="'+lines+'"/></svg>';
  await animate(a.stone,[{scale:1},{scale:1.08,offset:.6},{scale:.97},{scale:1.05}],250);
  a.slot.classList.remove('match');
  a.stone.replaceChildren();
  // A short shockwave makes the impact read as a blast, not a simple fade.
  const burst=document.createElement('div');
  burst.setAttribute('aria-hidden','true');
  burst.style.cssText='position:absolute;left:0;top:0;width:49px;height:49px;border-radius:50%;pointer-events:none;z-index:7;background:radial-gradient(circle,#fff 0%,var(--neon) 20%,transparent 68%);';
  a.slot.append(burst);
  const impact=animate(burst,[
    {transform:'scale(.45)',opacity:1,filter:'brightness(2.5)'},
    {transform:'scale(1.5)',opacity:.85,offset:.17},
    {transform:'scale(4.5)',opacity:0,filter:'brightness(1)'}
  ],reduced?25:420).finally(()=>burst.remove());
  const pieces=rays.map((r,i)=>{
    const next=rays[(i+1)%rays.length];
    // Keep the fragment clipping on its face so the outer wrapper can glow
    // around the broken silhouette rather than a square tile boundary.
    const shard=document.createElement('div');
    shard.className='shard';
    const face=a.stone.cloneNode();
    face.classList.add('shard-face');
    const points=[[cx,cy],[r.mx,r.my],[r.x,r.y],[next.x,next.y],[next.mx,next.my]];
    face.style.clipPath='polygon('+points.map(([x,y])=>x+'px '+y+'px').join(',')+')';
    shard.style.transformOrigin=r.mx+'px '+r.my+'px';
    shard.append(face);
    a.slot.append(shard);
    // Launch shards much farther outward, then let gravity pull them down.
    const angle=Math.atan2(r.y+next.y-2*cy,r.x+next.x-2*cx);
    const force=randomBetween(155,330);
    const dx=Math.cos(angle)*force+randomBetween(-40,40);
    const vy=Math.sin(angle)*force-randomBetween(180,380);
    const end=730-a.y*49;
    const spin=randomBetween(-1080,1080);
    const frames=Array.from({length:21},(_,j)=>{
      const t=j/20;
      // Hold the newborn fragments in a brief neon flash, then launch.
      const flight=Math.max(0,(t-.08)/.92);
      const arcY=vy*flight+(end-vy)*flight*flight;
      const glow=Math.max(0,1-t/.72);
      const halo=glow>0
        ? ' drop-shadow(0 0 '+(2+glow*4)+'px '+color+') drop-shadow(0 0 '+(3+glow*9)+'px '+color+')'
        : '';
      return {transform:move(dx*flight,arcY)+' rotate('+(spin*flight)+'deg) scale('+(1-.25*flight)+')',
        opacity:t<.74?1:Math.max(0,(1-t)/.26),
        filter:'brightness('+(1+glow*1.75)+') saturate('+(1+glow*.8)+')'+halo};
    });
    return animate(shard,frames,randomBetween(930,1190),randomBetween(0,35)).finally(()=>shard.remove());
  });
  a.stone.hidden=true;
  a.type=null;
  await Promise.all([...pieces,impact]);
}
// Visual-only finale. Restore the stones afterwards so an extra move can
// continue the same board following a failed round.
async function finishBurst(round){
  if(reduced){
    for(const a of round) if(a) a.stone.style.visibility='hidden';
    cells.classList.add('cleared');
    return;
  }
  const stones=round.filter(a=>a && a.type!==null && !a.stone.hidden);
  for(let i=stones.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [stones[i],stones[j]]=[stones[j],stones[i]];
  }
  const palette=['#43ff69','#bd58ff','#ff9800','#ff3046','#ffdf65','#ffc75b'];
  // Keep stones of the same colour together, with a small stagger inside each wave.
  const groups=palette.map((color,type)=>({color,stones:stones.filter(a=>a.type===type)}))
    .filter(group=>group.stones.length);
  let shake;
  async function shakeWave(delay){
    await new Promise(resolve=>setTimeout(resolve,delay));
    if(grid!==round || !ended) return;
    shake?.cancel();
    shake=playfield.animate([
      {transform:'scale(1.10) translate(0,0)',offset:0},
      {transform:'scale(1.10) translate(-15px,8px) rotate(-.8deg)',offset:.12},
      {transform:'scale(1.10) translate(17px,-8px) rotate(.9deg)',offset:.26},
      {transform:'scale(1.10) translate(-12px,6px) rotate(-.6deg)',offset:.42},
      {transform:'scale(1.10) translate(8px,-4px) rotate(.4deg)',offset:.59},
      {transform:'scale(1.10) translate(-4px,2px)',offset:.76},
      {transform:'scale(1.04) translate(0,0)',offset:.92},
      {transform:'none',offset:1}
    ],{duration:440,easing:'linear'});
    await shake.finished.catch(()=>{});
  }
  async function burstStone(a,delay){
    await new Promise(resolve=>setTimeout(resolve,delay));
    if(grid!==round || !ended) return;
    const color=palette[a.type] ?? '#ffc75b';
    const {cx,cy,rays}=cracks();
    const crack=document.createElement('div');
    crack.style.cssText='position:absolute;inset:0;z-index:5;pointer-events:none;border-radius:9px;box-shadow:inset 0 0 9px 2px '+color+',0 0 8px '+color;
    const lines=rays.map(r=>'M'+cx+' '+cy+'L'+r.mx+' '+r.my+' '+r.x+' '+r.y).join('');
    crack.innerHTML='<svg viewBox="0 0 49 49" width="49" height="49"><path d="'+lines+'" fill="none" stroke="white" stroke-width="1.4" style="filter:drop-shadow(0 0 3px '+color+')"/></svg>';
    a.slot.append(crack);
    const debris=[];
    try{
      await animate(a.stone,[
        {transform:'none',filter:'brightness(1.05)'},
        {transform:'translate(-2px,1px) rotate(-2deg)',offset:.25},
        {transform:'translate(3px,-1px) rotate(3deg)',offset:.5},
        {transform:'translate(-3px,1px) rotate(-3deg)',offset:.75},
        {transform:'none',filter:'brightness(2)'}
      ],145);
      crack.remove();
      const flash=document.createElement('div');
      flash.style.cssText='position:absolute;inset:0;z-index:8;border-radius:50%;pointer-events:none;background:radial-gradient(circle,white 0%,'+color+' 22%,transparent 68%);';
      a.slot.append(flash);
      debris.push(flash);
      const ring=document.createElement('div');
      ring.style.cssText='position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;'
        +'border:2.5px solid '+color+';box-shadow:0 0 9px 2px '+color+',inset 0 0 7px '+color+';'
        +'pointer-events:none;z-index:9;box-sizing:border-box;';
      a.slot.append(ring);
      debris.push(ring);
      const ringEffect=animate(ring,[
        {transform:'translate(-50%,-50%) scale(.45)',opacity:1},
        {transform:'translate(-50%,-50%) scale(1.2)',opacity:.9,offset:.22},
        {transform:'translate(-50%,-50%) scale(3.4)',opacity:0}
      ],390);
      const effects=[ringEffect,animate(flash,[
        {transform:'scale(.5)',opacity:1},
        {transform:'scale(1.5)',opacity:.9,offset:.22},
        {transform:'scale(3.5)',opacity:0}
      ],300)];
      for(const [i,r] of rays.entries()){
        const next=rays[(i+1)%rays.length];
        const shard=document.createElement('div');
        shard.className='shard';
        const face=a.stone.cloneNode();
        face.classList.add('shard-face');
        const points=[[cx,cy],[r.mx,r.my],[r.x,r.y],[next.x,next.y],[next.mx,next.my]];
        face.style.clipPath='polygon('+points.map(([x,y])=>x+'px '+y+'px').join(',')+')';
        shard.append(face);
        a.slot.append(shard);
        debris.push(shard);
        const angle=Math.atan2(r.y+next.y-2*cy,r.x+next.x-2*cx);
        const dx=Math.cos(angle)*randomBetween(55,105);
        const dy=Math.sin(angle)*randomBetween(55,95)-randomBetween(25,60);
        const spin=randomBetween(-420,420);
        effects.push(animate(shard,[
          {transform:'none',filter:'brightness(2) drop-shadow(0 0 6px '+color+')',opacity:1},
          {transform:move(dx*.52,dy*.68)+' rotate('+spin*.5+'deg)',filter:'brightness(1.5) drop-shadow(0 0 3px '+color+')',opacity:1,offset:.45},
          {transform:move(dx,dy+115)+' rotate('+spin+'deg) scale(.55)',filter:'brightness(1)',opacity:0}
        ],randomBetween(470,620)));
      }
      a.stone.style.visibility='hidden';
      await Promise.all(effects);
    }finally{
      crack.remove();
      debris.forEach(el=>el.remove());
      a.stone.style.visibility=grid===round && ended?'hidden':'';
    }
  }
  const waveTime=410;
  await Promise.all(groups.flatMap((group,index)=>[
    shakeWave(index*waveTime+145),
    ...group.stones.map((a,i)=>burstStone(a,index*waveTime+i*14))
  ]));
  if(grid===round && ended){
    for(const a of round) if(a) a.stone.style.visibility='hidden';
    cells.classList.add('cleared');
  }
}
function breakRow(hits){return Promise.all(hits.map(shatter))}
function column(x){return grid.filter(a=>a.x===x).reverse()}
// Reserve only the stones in this action. Other areas can resolve independently.
let jobs=0;
function available(a){
  return a && !a.locked && a.type!==null;
}
function canPlay(){
  return !busy && !ended && menu.hidden && moves>0 &&
    (collected<config.bears.length || runes<config.target);
}
function schedule(stones,action){
  const round=grid;
  jobs++;
  for(const a of stones){
    a.locked=true;
    a.slot.classList.add('moving');
    if(selected===a) choose();
    if(drag?.a===a) drag=null;
  }
  resetHint();
  return action().then(()=>{
    if(round!==grid) return;
    for(const a of stones){
      a.locked=false;
      a.slot.classList.remove('moving');
    }
    jobs--;
    return advance();
  }).catch(handleCancel);
}
let targetShake;
function celebrateTarget(targets){
  if(!targets.length || reduced) return Promise.resolve();
  const color=['#43ff69','#bd58ff','#ff9800','#ff3046','#ffdf65'][config.rune];
  // Move the artwork, mist and grid together so the whole board reacts.
  targetShake?.cancel();
  targetShake=playfield.animate([
    {transform:'scale(1.07) translate(0,0)',offset:0},
    {transform:'scale(1.07) translate(-10px,5px) rotate(-.7deg)',offset:.10},
    {transform:'scale(1.07) translate(12px,-6px) rotate(.8deg)',offset:.20},
    {transform:'scale(1.07) translate(-9px,4px) rotate(-.6deg)',offset:.31},
    {transform:'scale(1.07) translate(8px,-4px) rotate(.5deg)',offset:.43},
    {transform:'scale(1.07) translate(-6px,3px) rotate(-.35deg)',offset:.56},
    {transform:'scale(1.07) translate(4px,-2px)',offset:.69},
    {transform:'scale(1.07) translate(-2px,1px)',offset:.81},
    {transform:'scale(1.035) translate(0,0)',offset:.92},
    {transform:'none',offset:1}
  ],{duration:850,easing:'linear'});
  const effects=[targetShake.finished.catch(()=>{})];
  // Each matched target emits its own expanding pair of rings.
  for(const origin of targets){
    for(let i=0;i<2;i++){
      const wave=document.createElement('div');
      wave.setAttribute('aria-hidden','true');
      wave.style.cssText='position:absolute;left:'+(origin.x*49+20.5+24.5)+'px;top:'+(268+origin.y*49.1+24.5)+'px;'
        +'width:90px;height:90px;z-index:8;pointer-events:none;border-radius:50%;border:3px solid '+color+';'
        +'box-shadow:0 0 12px 3px '+color+',inset 0 0 14px '+color+';';
      cells.append(wave);
      const ring=wave.animate([
        {transform:'translate(-50%,-50%) scale(.25)',opacity:1},
        {transform:'translate(-50%,-50%) scale(1.25)',opacity:.9,offset:.25},
        {transform:'translate(-50%,-50%) scale(5.2)',opacity:0}
      ],{duration:620,delay:i*95,easing:'ease-out'});
      effects.push(ring.finished.catch(()=>{}).finally(()=>wave.remove()));
    }
  }
  for(const a of targets){
    const light=document.createElement('div');
    light.setAttribute('aria-hidden','true');
    light.style.cssText='position:absolute;inset:0;z-index:9;pointer-events:none;border-radius:10px;mix-blend-mode:screen;'
      +'background:radial-gradient(ellipse,white 0%,'+color+' 30%,transparent 75%);'
      +'box-shadow:inset 0 0 12px 3px '+color+',0 0 18px 5px '+color+';';
    a.slot.append(light);
    const flash=light.animate([
      {opacity:0,transform:'scale(.9)'},
      {opacity:1,transform:'scale(1.15)',offset:.22},
      {opacity:.85,transform:'scale(1.06)',offset:.55},
      {opacity:0,transform:'scale(1.3)'}
    ],{duration:740,easing:'ease-out'});
    effects.push(flash.finished.catch(()=>{}).finally(()=>light.remove()));
  }
  const goal=document.getElementById('runeGoal');
  const pulse=goal.animate([
    {filter:'brightness(1)',scale:1},
    {filter:'brightness(2.3) drop-shadow(0 0 9px '+color+')',scale:1.25,offset:.3},
    {filter:'brightness(1)',scale:1}
  ],{duration:700,easing:'ease-out'});
  effects.push(pulse.finished.catch(()=>{}));
  return Promise.all(effects);
}
async function clearHits(hits,matched=true){
  const targets=hits.filter(a=>a.type===config.rune);
  const celebration=matched && hits.length>=3 && runes<config.target
    ? celebrateTarget(targets) : Promise.resolve();
  await breakRow(hits);
  runes=Math.min(config.target,runes+targets.length);
  updatePanel();
  await celebration;
}
async function refill(col){
  const remaining=col.filter(a=>a.type!==null).map(a=>({type:a.type,y:a.y}));
  await Promise.all(col.map((a,i)=>{
    const from=remaining[i];
    a.type=from?.type ?? Math.floor(Math.random()*5);
    paint(a);
    const distance=from?(a.y-from.y)*49:300+a.y*49;
    return animate(a.stone,fallFrames(distance),
      240+distance*.52+randomBetween(-25,25),(from?0:(i-remaining.length)*115)+randomBetween(0,32));
  }));
}
async function rescue(bear){
  const round=grid;
  if(!reduced){
    const color='#ffc75b';
    const goal=document.querySelector('#bearGoal .goal-icon');
    const sceneRect=scene.getBoundingClientRect();
    const scale=sceneRect.width/scene.offsetWidth;
    const goalRect=goal.getBoundingClientRect();
    const startX=bear.slot.offsetLeft+24.5;
    const startY=bear.slot.offsetTop+24.5;
    const endX=(goalRect.left+goalRect.width/2-sceneRect.left)/scale;
    const endY=(goalRect.top+goalRect.height/2-sceneRect.top)/scale;
    const ring=document.createElement('div');
    ring.setAttribute('aria-hidden','true');
    ring.style.cssText='position:absolute;left:'+startX+'px;top:'+startY+'px;width:54px;height:54px;'
      +'border:3px solid '+color+';border-radius:50%;pointer-events:none;z-index:10;'
      +'box-shadow:0 0 12px 3px '+color+',inset 0 0 10px '+color+';';
    cells.append(ring);
    const ripple=animate(ring,[
      {transform:'translate(-50%,-50%) scale(.3)',opacity:1},
      {transform:'translate(-50%,-50%) scale(1.3)',opacity:.9,offset:.22},
      {transform:'translate(-50%,-50%) scale(3.3)',opacity:0}
    ],450).finally(()=>ring.remove());
    const flight=bear.stone.cloneNode(true);
    flight.setAttribute('aria-hidden','true');
    flight.style.cssText+=';left:'+(startX-24.5)+'px;top:'+(startY-24.5)+'px;z-index:16;pointer-events:none;';
    cells.append(flight);
    bear.stone.style.visibility='hidden';
    const frames=Array.from({length:19},(_,i)=>{
      const t=i/18;
      const travel=Math.max(0,(t-.18)/.82);
      const eased=travel*travel*(3-2*travel);
      const x=(endX-startX)*eased;
      const y=(endY-startY)*eased-65*Math.sin(Math.PI*travel)-12*Math.sin(Math.PI*Math.min(1,t/.18));
      return {transform:move(x,y)+' scale('+(1+.28*Math.sin(Math.PI*t)-.15*t)+') rotate('+(12*Math.sin(2*Math.PI*t))+'deg)',
        filter:'brightness('+(1.1+.8*Math.sin(Math.PI*t))+') drop-shadow(0 0 6px '+color+')'};
    });
    try{
      await Promise.all([ripple,animate(flight,frames,720)]);
    }finally{
      flight.remove();
      bear.stone.style.visibility='';
    }
    if(grid!==round) throw cancelled;
    const third=collected+1>=config.bears.length;
    const pulse=goal.animate([
      {transform:'scale(1)',filter:'brightness(1)'},
      {transform:'scale('+(third?1.6:1.3)+')',filter:'brightness(2.4) drop-shadow(0 0 9px '+color+')',offset:.3},
      {transform:'scale(1)',filter:'brightness(1)'}
    ],{duration:third?780:420,easing:'ease-out'});
    pulse.finished.catch(()=>{});
    if(third){
      const wave=document.createElement('div');
      wave.style.cssText='position:absolute;left:'+endX+'px;top:'+endY+'px;width:65px;height:65px;'
        +'border:3px solid '+color+';border-radius:50%;z-index:12;pointer-events:none;box-shadow:0 0 16px '+color+';';
      cells.append(wave);
      animate(wave,[
        {transform:'translate(-50%,-50%) scale(.5)',opacity:1},
        {transform:'translate(-50%,-50%) scale(2)',opacity:.85,offset:.25},
        {transform:'translate(-50%,-50%) scale(12)',opacity:0}
      ],700).finally(()=>wave.remove()).catch(handleCancel);
    }
  }
  bear.stone.hidden=true;
  bear.type=null;
  collected++;
  updatePanel();
}
function advance(){
  const work=[];
  for(let x=0;x<7;x++){
    const col=column(x);
    const bottom=col[0];
    if(available(bottom) && bottom.type===5){
      work.push(schedule([bottom],()=>rescue(bottom)));
      continue;
    }
    const hole=col.findIndex(a=>a.type===null);
    if(hole<0) continue;
    const moving=col.slice(hole);
    if(!moving.some(a=>a.locked)){
      work.push(schedule(moving,()=>refill(moving)));
    }
  }
  const hits=runLengths();
  if(hits.length) work.push(schedule(hits,()=>clearHits(hits)));
  if(!jobs){
    if(finishRound()){
      choose();
      drag=null;
    }else{
      return ensurePlayable();
    }
  }
  return Promise.all(work);
}
function choose(a){
  selected?.slot.classList.remove('selected');
  selected=a;
  resetHint();
  a?.slot.classList.add('selected');
}
async function swap(a,b){
  if(!canPlay() || !available(a) || !available(b) || Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1) return;
  choose();
  // Decide and spend the move before the first animation frame. This prevents
  // a second input spending the final move or claiming the same match twice.
  exchange(a,b);
  const hits=runLengths();
  exchange(a,b);
  const valid=hits.includes(a)||hits.includes(b);
  if(valid){
    moves--;
    updatePanel();
  }
  const participants=valid?[...new Set([a,b,...hits])]:[a,b];
  return schedule(participants,async()=>{
    await Promise.all([[a,b],[b,a]].map(([p,q])=>{
      const frames=[{transform:'none'},{transform:move((q.x-p.x)*49,(q.y-p.y)*49)}];
      if(!valid) frames.push({transform:'none'});
      return animate(p.stone,frames,valid?170:310);
    }));
    if(!valid) return;
    exchange(a,b);
    paint(a);paint(b);
    await clearHits(hits);
  });
}
// Test permutations on a copy. The source positions also define the flight
// paths, so every stone that leaves a slot lands in exactly one other slot.
async function shuffledBoard(round){
  const trial=round.map(a=>({x:a.x,y:a.y,type:a.type,source:a}));
  const runes=trial.filter(a=>a.type!==5);
  const sources=runes.map(a=>a.source);
  for(let attempt=1;;attempt++){
    for(let i=sources.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [sources[i],sources[j]]=[sources[j],sources[i]];
    }
    runes.forEach((a,i)=>{
      a.source=sources[i];
      a.type=a.source.type;
    });
    if(!runLengths(trial).length && possible(trial)) return runes;
    // Keep pause/restart responsive even for unusual colour distributions.
    if(attempt%100===0){
      await new Promise(requestAnimationFrame);
      if(round!==grid) throw cancelled;
    }
  }
}
async function ensurePlayable(){
  if(possible()){resetHint();return;}
  const round=grid;
  busy=true;
  drag=null;
  choose();
  const layout=await shuffledBoard(round);
  if(round!==grid) return;
  // Paint each destination and animate from its old position through a spiral.
  const flights=layout.map(({x,y,type,source})=>{
    const dest=round[y*7+x];
    dest.type=type;
    paint(dest);
    if(reduced) return;
    const angle=Math.atan2(source.y-3,source.x-3);
    const radius=22+Math.hypot(source.x-3,source.y-3)*12;
    const arc=(turn,scale)=>move((3-x)*49+radius*Math.cos(angle+turn),
      (3-y)*49+radius*Math.sin(angle+turn))+' scale('+scale+') rotate('+turn*12+'deg)';
    return animate(dest.stone,[
      {transform:move((source.x-x)*49,(source.y-y)*49),easing:'ease-in-out'},
      {transform:arc(.7,.76),offset:.32},
      {transform:arc(1.65,.66),offset:.46,filter:'brightness(1.4)'},
      {transform:arc(2.65,.75),offset:.6,easing:'ease-out'},
      {transform:'scale(1.06)',offset:.92},
      {transform:'none'}
    ],980);
  });
  await Promise.all(flights);
  if(round!==grid) return;
  busy=false;
  resetHint();
}
const hammer=document.getElementById('hammer');
// Boosters chosen in the level popup (?boosters=hammer,spear): one of each goes into the round.
// Opened without the popup, the board keeps its 3 hammers.
const chosen=params.has('boosters')?params.get('boosters').split(',').filter(Boolean):null;
const startCharges=chosen?(chosen.includes('hammer')?1:0):3;
let otherArmed=null;
const otherButtons={};
for(const [id,left] of [['spear',190],['chain',261]]){
  if(!chosen?.includes(id)) continue;
  const slot=document.createElement('button');
  slot.className='picked-booster'; slot.type='button';
  slot.style.left=left+'px'; slot.style.backgroundImage='url(assets/booster_'+id+'.png)';
  slot.setAttribute('aria-label',id);slot.setAttribute('aria-pressed','false');
  slot.innerHTML='<span>1</span>';document.getElementById('playfield').append(slot);
  otherButtons[id]=slot;
  slot.onclick=()=>{
    if(!canPlay() || slot.disabled) return;
    const next=otherArmed===id?null:id;
    setHammer(false);otherArmed=next;
    Object.entries(otherButtons).forEach(([k,b])=>b.setAttribute('aria-pressed',String(k===next)));
    cells.classList.toggle('aiming',!!next);resetHint();
  };
}
let charges=startCharges, armed=false;
const mallet=document.createElement('div');
mallet.className='flying-hammer';
mallet.setAttribute('aria-hidden','true');
function hideMallet(){
  mallet.getAnimations().forEach(animation=>animation.cancel());
  mallet.remove();
}
function showMallet(){
  cells.append(mallet);
  if(!reduced) mallet.animate([
    {transform:'translateY(64px) rotate(12deg) scale(.5)',opacity:0},
    {transform:'translateY(-6px) rotate(-14deg)',offset:.76},
    {transform:'rotate(-6deg)',opacity:1}
  ],280);
}
// Visual-only impact ripple. Nearby stones react to the hit without changing
// their positions in the grid or counting as matched/damaged tiles.
function hammerShockwave(origin){
  if(reduced) return;
  const round=grid;
  const cx=origin.slot.offsetLeft+24.5;
  const cy=origin.slot.offsetTop+24.5;
  const hue=glyphs[origin.type]?.[0] ?? '#bffff1';
  for(const [index,diameter] of [220,325].entries()){
    const ring=document.createElement('div');
    ring.setAttribute('aria-hidden','true');
    ring.style.cssText='position:absolute;left:'+cx+'px;top:'+cy+'px;width:54px;height:54px;'
      +'box-sizing:border-box;border:3px solid '+hue+';border-radius:50%;pointer-events:none;z-index:8;'
      +'box-shadow:0 0 8px 2px '+hue+',inset 0 0 12px '+hue+';'
      +'background:radial-gradient(circle,rgba(255,255,255,.18),transparent 70%);';
    cells.append(ring);
    const scale=diameter/54;
    const animation=ring.animate([
      {transform:'translate(-50%,-50%) scale(.32)',opacity:.95,offset:0},
      {transform:'translate(-50%,-50%) scale(1.65)',opacity:.75,offset:.2},
      {transform:'translate(-50%,-50%) scale('+scale+')',opacity:0}
    ],{duration:480+index*125,delay:index*65,easing:'cubic-bezier(.15,.7,.25,1)'});
    const cleanup=()=>ring.remove();
    animation.onfinish=cleanup;
    animation.oncancel=cleanup;
  }
  // The nudge travels outward and fades. Do not touch locked or active tiles.
  for(const cell of round){
    if(!cell || cell===origin || cell.locked || cell.type===null) continue;
    const dx=cell.slot.offsetLeft+24.5-cx;
    const dy=cell.slot.offsetTop+24.5-cy;
    const distance=Math.hypot(dx,dy);
    if(distance>175 || distance<1) continue;
    // Visibly push the first two rings of stones away from the hit.
    // A 3px displacement reads as no motion at phone scale; use 10-18px.
    const strength=Math.max(.18,1-distance/225);
    const shift=7+15*strength;
    const ux=dx/distance,uy=dy/distance;
    cell.stone.animate([
      {transform:'translate(0,0) scale(1)',filter:'brightness(1)',offset:0},
      {transform:'translate('+(ux*shift*.42)+'px,'+(uy*shift*.42)+'px) scale(1.06)',filter:'brightness(1.45) drop-shadow(0 0 4px '+hue+')',offset:.15},
      {transform:'translate('+(ux*shift)+'px,'+(uy*shift)+'px) scale(1.08)',filter:'brightness(1.85) drop-shadow(0 0 8px '+hue+')',offset:.36},
      {transform:'translate('+(ux*shift*.85)+'px,'+(uy*shift*.85)+'px) scale(1.04)',filter:'brightness(1.25)',offset:.58},
      {transform:'translate('+(-ux*shift*.16)+'px,'+(-uy*shift*.16)+'px) scale(.98)',filter:'brightness(1)',offset:.85},
      {transform:'translate(0,0) scale(1)',filter:'brightness(1)',offset:1}
    ],{duration:650,delay:Math.max(0,(distance-42)*1.15),easing:'ease-out'});
  }
}
async function strike(a){
  mallet.getAnimations().forEach(animation=>animation.cancel());
  const x=a.slot.offsetLeft+24-mallet.offsetLeft-54;
  const y=a.slot.offsetTop+24-mallet.offsetTop-31;
  const side=a.x<3?-1:1;
  const pose=(dx,dy,angle)=>move(x+side*dx,y+dy)+' rotate('+(side*angle-34)+'deg)';
  const impact=pose(0,0,-49);
  mallet.style.transform=impact;
  await animate(mallet,[
    {transform:'rotate(-6deg)',easing:'ease-out'},
    {transform:pose(-62,-78,16),offset:.57},
    {transform:pose(-73,-58,4),offset:.72,easing:'ease-in'},
    {transform:impact}
  ],490);
  hammerShockwave(a);
  animate(mallet,[{transform:impact,opacity:1},{transform:pose(-34,-55,-14),opacity:0}],240)
    .then(hideMallet).catch(handleCancel);
}
function setHammer(active){
  if(active && otherArmed){
    otherArmed=null;
    Object.values(otherButtons).forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  armed=active;
  mallet.style.transform='';
  if(active) showMallet();
  else hideMallet();
  const left=charges-Number(armed);
  hammer.setAttribute('aria-pressed',String(armed));
  hammer.disabled=charges===0;
  hammer.querySelector('span').textContent=left;
  cells.classList.toggle('aiming',armed);
}
hammer.onclick=()=>{
  if(!canPlay() || !charges) return;
  choose();
  drag=null;
  setHammer(!armed);
  resetHint();
  if(!reduced) hammer.animate([{rotate:'0deg'},{rotate:'-14deg'},{rotate:'7deg'},{rotate:'0deg'}],290);
};
async function smash(a){
  if(!armed || !canPlay() || !available(a) || a.type===5) return;
  busy=true;
  return schedule([a],async()=>{
    await strike(a);
    charges--;
    armed=false;
    hammer.setAttribute("aria-pressed","false");
    hammer.disabled=charges===0;
    cells.classList.remove("aiming");
    busy=false;
    await clearHits([a],false);
  });
}
async function useOther(a){
  if(!otherArmed || !canPlay() || !available(a) || a.type===5) return;
  const id=otherArmed;
  const hits=grid.filter(p=>available(p) && p.type!==5 &&
    (id==='spear'?p.x===a.x:(Math.abs(p.x-a.x)+Math.abs(p.y-a.y)<=2)));
  if(!hits.length) return;
  otherArmed=null;
  const button=otherButtons[id];button.disabled=true;button.querySelector('span').textContent='0';
  button.setAttribute('aria-pressed','false');cells.classList.remove('aiming');
  return schedule(hits,async()=>{
    if(!reduced){
      const beam=document.createElement('div');
      beam.style.cssText='position:absolute;pointer-events:none;z-index:14;left:'+(id==='spear'?a.slot.offsetLeft+15:a.slot.offsetLeft-65)+'px;top:'+(id==='spear'?268:a.slot.offsetTop-65)+'px;width:'+(id==='spear'?18:180)+'px;height:'+(id==='spear'?344:180)+'px;background:'+(id==='spear'?'linear-gradient(90deg,transparent,#ffdf85,white,#ffdf85,transparent)':'radial-gradient(circle,transparent 30%,#fbe5a9 34%,transparent 39%,#e8a955 53%,transparent 60%)')+';';
      cells.append(beam);
      await beam.animate([{opacity:0,transform:'scale(.5)'},{opacity:1,offset:.3},{opacity:0,transform:'scale(1.15)'}],420).finished.catch(()=>{});
      beam.remove();
    }
    await clearHits(hits,false);
  });
}
function handleCancel(err){if(err!==cancelled) throw err}
cells.onpointerdown=e=>{
  const a=grid[e.target.closest('.slot')?.dataset.pos];
  if(!available(a) || !canPlay() || !e.isPrimary) return;
  cells.setPointerCapture(e.pointerId);
  drag={a,x:e.clientX,y:e.clientY};
  resetHint();
};
cells.onpointercancel=()=>{drag=null;resetHint()};
cells.onpointerup=e=>{
  if(!drag || !e.isPrimary) return;
  if(!canPlay() || !available(drag.a)){drag=null;return;}
  let {a,x,y}=drag;drag=null;
  x=e.clientX-x;y=e.clientY-y;
  if(otherArmed) return useOther(a).catch(handleCancel);
  if(armed) return smash(a).catch(handleCancel);
  let b;
  if(Math.hypot(x,y)>scene.getBoundingClientRect().width*.04){
    b=grid[a.y*7+a.x+(Math.abs(x)>Math.abs(y)?Math.sign(x):7*Math.sign(y))];
  }else{
    b=selected;
    if(a===b) return choose();
  }
  if(available(b) && Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1) swap(a,b).catch(handleCancel);
  else choose(a);
};
const moveDisplay=document.getElementById('moves');
const hud=document.getElementById('hud');
function roundAnimations(){
  return [...cells.getAnimations({subtree:true}), ...hud.getAnimations({subtree:true})];
}
function revealGoals(){
  hud.classList.remove('dealing');
  if(reduced) return;
  const animations=[];
  for(const [index,id] of ['bearGoal','runeGoal'].entries()){
    const goal=document.getElementById(id);
    const icon=goal.querySelector('.goal-icon');
    const side=index===0?-1:1;
    const color=index===0?'#ff2536':glyphs[config.rune][0];
    const glow=(radius,light)=>'brightness('+light+') drop-shadow(0 0 2px '+color+') drop-shadow(0 0 '+radius+'px '+color+')';
    const pose=(x,y,size,tilt)=>move(side*x,y)+' scale('+size+') rotate('+side*tilt+'deg)';
    const delay=index*105;
    animations.push(icon.animate([
      {transform:pose(4,126,.24,14),opacity:0,easing:'ease-out'},
      {transform:pose(30,89,1.85,4),opacity:1,filter:glow(9,1.24),offset:.21},
      {transform:pose(27,94,1.64,0),filter:glow(5,1.03),offset:.34},
      {transform:pose(27,90,1.76,0),filter:glow(10,1.38),offset:.53,easing:'ease-in-out'},
      {transform:pose(-1,-4,.95,0),filter:glow(4,1.15),offset:.84},
      {transform:pose(0,2,1.08,0),offset:.92},
      {transform:'none',filter:'drop-shadow(0 2px 2px #29180866)'}
    ],{duration:1280,delay,fill:'backwards'}));
    for(const item of goal.querySelectorAll('output,.track')){
      animations.push(item.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
        {duration:280,delay:delay+875,fill:'backwards',easing:'ease-out'}));
    }
  }
  return Promise.allSettled(animations.map(a=>a.finished));
}
async function countUp(round){
  if(!reduced){
    for(const a of moveDisplay.getAnimations()) a.cancel();
    const reel=document.createElement('span');
    reel.className='move-reel';
    reel.textContent=Array.from({length:moveLimit+1},(_,n)=>n).join('\n');
    moveDisplay.replaceChildren(reel);
    const frames=[];
    for(let n=0;n<=moveLimit;n++){
      const transform='translateY('+(-n*67)+'px)';
      const t=n/moveLimit;
      // Leave the last few numbers on screen a little longer.
      const offset=.78*t+.22*t**5;
      frames.push({transform,offset});
      if(n<moveLimit) frames.push({transform,offset:offset+.4/moveLimit});
    }
    const spin=reel.animate(frames,{duration:1650,delay:180,fill:'both'});
    try { await spin.finished; } catch { return; }
  }
  if(grid!==round) return;
  moves=moveLimit;
  moveDisplay.replaceChildren();
  updatePanel();
}
function pauseBoard(paused){
  if(ended) return;
  drag=null;
  menu.hidden=!paused;
  if(paused) menu.querySelectorAll('button').forEach(button=>{
    if(!button.querySelector('.rb')) roughen(button);
  });
  resetHint();
  for(const a of roundAnimations()) paused?a.pause():a.play();
}
document.getElementById('pause').onclick=()=>pauseBoard(true);
document.getElementById('resume').onclick=()=>pauseBoard(false);
document.getElementById('again').onclick=()=>startRound();
addEventListener('keydown',e=>{if(e.key==='Escape') pauseBoard(menu.hidden)});
function startRound(preview=false){
  for(const animation of roundAnimations()) animation.cancel();
  hud.classList.add("dealing");
  cells.classList.remove("landed","cleared");
  moveDisplay.value="0";
  if(!lives){lives=4;notifyMap('state')}
  moves=0;
  jobs=0;
  runes=collected=0;
  charges=startCharges;
  otherArmed=null;
  Object.values(otherButtons).forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed','false');b.querySelector('span').textContent='1'});
  setHammer(false);
  busy=true;
  ended=false;
  usedExtra=false;
  displayResult(false);
  drag=null;
  choose();
  menu.hidden=true;
  document.getElementById('resume').hidden=false;
  document.getElementById('again').textContent='Restart';
  document.getElementById('result').textContent='Paused';
  updatePanel();
  const previewShuffle=preview==='shuffle';
  do {grid=[];dropStones(previewShuffle)} while(!previewShuffle && !possible());
  const round=grid;
  const landing=Promise.allSettled(cells.getAnimations({subtree:true}).map(a=>a.finished)).then(()=>{
    if(grid!==round) return;
    cells.classList.add("landed");
    return revealGoals();
  });
  Promise.allSettled([countUp(round),landing]).then(()=>{
    if(grid!==round) return;
    if(preview==='failed' || preview==='won'){
      moves=0;
      runes=config.target;
      collected=config.bears.length-(preview==='failed'?1:0);
      for(const a of grid.filter(a=>a.type===5).slice(0,collected)){
        for(let type=0;type<5;type++){
          a.type=type;
          if(!runLengths().length) break;
        }
        paint(a);
      }
      finishRound();
    }else {
      busy=false;
      if(preview==='goals' && !reduced){
        // Standalone preview repeats until the first interaction.
        const replay=setTimeout(()=>{
          removeEventListener('pointerdown',stop);
          removeEventListener('keydown',stop);
          if(grid===round && menu.hidden) startRound('goals');
        },2000);
        function stop(){
          clearTimeout(replay);
          removeEventListener('pointerdown',stop);
          removeEventListener('keydown',stop);
        }
        addEventListener('pointerdown',stop);
        addEventListener('keydown',stop);
      }
      if(previewShuffle) advance().catch(handleCancel);
      else resetHint();
    }
  });
}
fitBoard();
scene.style.setProperty('--target',sprites[config.rune]);
scene.style.setProperty('--target-color',glyphs[config.rune][0]);
document.title='Bring the Sun · Level '+level;
startRound(embedded?false:location.hash.slice(1));
