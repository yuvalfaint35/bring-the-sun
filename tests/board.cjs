// Exercise the board with immediate animations and no browser or saved progress.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const element = () => ({
  style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},
  animate(){return {finished:Promise.resolve(),cancel(){}}},
  getAnimations:()=>[],setAttribute(){},querySelector:element,cloneNode:element,
  remove(){},append(){},replaceChildren(){},firstChild:{}
});
const items = {};
const document = {
  createElement:element,getElementById:id=>items[id]??=element(),
  querySelector:element,addEventListener(){}
};
const context=vm.createContext({
  document,window:{},parent:{postMessage(){}},location:{search:'?level=8'},
  innerWidth:384,innerHeight:862,matchMedia:()=>({matches:process.argv.includes("--reduced")}),
  addEventListener(){},setTimeout(){},clearTimeout(){},URLSearchParams,assert,setImmediate
});
const run=code=>vm.runInContext(code,context);
run(fs.readFileSync('levels.js','utf8'));
// Fragments are only drawing; the board waits for their clock, not for them.
run('const shatterTimes={crack:0}; const createShatter=()=>({add:()=>()=>{},pieces:()=>[]})');
run(fs.readFileSync('board.js','utf8'));
run(`(async()=>{
  const tick=()=>new Promise(setImmediate);
  await tick();
  for(let i=0;i<50;i++){
    assert(possible());
    assert.equal(runLengths().length,0);
    startRound();
    await tick();
  }
  // This pattern has no legal swaps, even when squares are allowed.
  const deadBoard=()=>grid.forEach(p=>{
    p.type=rows[p.y][p.x]==='b'?5:(p.x+2*p.y)%5;
    paint(p);
  });
  const inventory=()=>grid.map(p=>p.type).sort().join();
  const bearSlots=()=>grid.filter(p=>p.type===5).map(p=>p.y*7+p.x);
  const counters=()=>[moves,lives,runes,collected,charges];
  for(let i=0;i<20;i++){
    deadBoard();
    assert.equal(runLengths().length,0);
    assert(!possible());
    const original=inventory(),bears=bearSlots(),before=counters();
    const mixing=advance();
    assert(!canPlay());
    await mixing;
    assert(canPlay());
    assert.equal(inventory(),original);
    assert.deepEqual(bearSlots(),bears);
    assert.deepEqual(counters(),before);
    assert.equal(runLengths().length,0);
    assert(possible());
    const ready=grid.map(a=>a.type);
    await advance();
    assert.deepEqual(grid.map(a=>a.type),ready);
  }
  if(!reduced){
    deadBoard();
    // Suspend all shuffle flights, then restart before they land.
    const land=[];
    grid.forEach(p=>{
      p.stone.animate=(frames,options)=>{
        assert.equal(options.duration,980);
        assert.notEqual(p.type,5);
        assert.equal(frames.at(-1).transform,'none');
        return {finished:new Promise(resolve=>land.push(resolve))};
      };
    });
    const mixing=advance().catch(handleCancel);
    while(!land.length) await tick();
    assert.equal(land.length,grid.filter(p=>p.type!==5).length);
    assert(busy);
    startRound();
    const restarted=grid.map(a=>a.type);
    land.forEach(resolve=>resolve());
    await mixing;
    await tick();
    assert.deepEqual(grid.map(a=>a.type),restarted);
    assert(canPlay());
  }
  // Use bears as blockers to isolate a square and an overlapping row.
  const clear=()=>grid.forEach(a=>a.type=5);
  clear();
  for(const i of [14,15,21,22]) grid[i].type=0;
  assert.equal(runLengths().length,4);
  grid[16].type=0;
  assert.equal(runLengths().length,5);
  grid[14].locked=true;
  assert.equal(runLengths().length,0);
  grid[14].locked=false;
  clear();
  for(const i of [13,14,20,21]) grid[i].type=0;
  assert.equal(runLengths().length,0);

  // Construct two independent moves, one completing a square.
  const setup=()=>{
    grid.forEach(a=>a.type=(a.x+2*a.y)%5);
    for(const i of [14,15,21,23]) grid[i].type=0;
    grid[22].type=1;
    for(const i of [32,33,27]) grid[i].type=1;
    grid[34].type=4; grid[31].type=2;
    assert.equal(runLengths().length,0);
  };
  setup();
  assert([...validMoves()].some(([a,b])=>a===grid[23] && b===grid[22]));
  const first=swap(grid[22],grid[23]);
  assert.equal(jobs,1);
  assert.equal(moves,28);
  const duplicate=swap(grid[22],grid[23]);
  assert.equal(moves,28);
  const second=swap(grid[27],grid[34]);
  assert.equal(jobs,2);
  assert.equal(moves,27);
  await Promise.all([first,second,duplicate]);
  assert.equal(jobs,0);
  assert(runes>=4);
  assert(grid.every(a=>available(a)));
  assert.equal(runLengths().length,0);

  setup();
  moves=1;
  await Promise.all([swap(grid[22],grid[23]),swap(grid[27],grid[34])]);
  assert.equal(moves,0);
  assert.equal(lives,3);
  assert(ended && !outcome.hidden);
  deadBoard();
  await extra.onclick();
  assert(possible());
  assert.equal(moves,1);
  assert.equal(lives,4);
  assert(!ended);
  moves=0;
  finishRound();
  await Promise.all([retry.onclick(),retry.onclick()]);
  await tick();
  assert(!retry.disabled && outcome.hidden && moves===moveLimit);
  setup();
  moves=1;
  collected=3;runes=16;
  await swap(grid[22],grid[23]);
  assert(ended && !victoryFrame.hidden);
  assert.equal(lives,3);
  assert.equal(moves,0);
})()`).then(()=>console.log('Board tests passed')).catch(e=>{console.error(e);process.exitCode=1});
