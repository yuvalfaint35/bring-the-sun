// A stone breaks in four painted stages: whole, cracked, big chunks, small rocks.
// Every fragment is a cut-out of the painting. All of them are drawn on one canvas,
// because a single match throws several hundred fragments.
// A regular stone falls down. A stone that counts for a goal comes apart, and its chunks fly up into that goal's meter.
const shatterTimes={crack:190,goal:1330};
function createShatter({host,width,height,cell,art,gravity=2300,folder='assets/shards/',version=1,pixels}){
  const canvas=document.createElement('canvas');
  canvas.className='shatter';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const names=['green','rose','orange','red','sand'];
  const load=src=>{const image=new Image();image.src=src;return image};
  const sheets=names.map(name=>load(folder+name+'.webp?v='+version));
  const wholes=names.map(name=>load('assets/board/'+name+'.png'));
  const dusts=['150,205,180','205,175,180','255,205,130','245,165,145','235,215,175'].map(rgb=>{
    const puff=document.createElement('canvas');
    puff.width=puff.height=64;
    const pen=puff.getContext('2d'), fade=pen.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'rgba('+rgb+',.4)');
    fade.addColorStop(.5,'rgba('+rgb+',.16)');
    fade.addColorStop(1,'rgba('+rgb+',0)');
    pen.fillStyle=fade;
    pen.fillRect(0,0,64,64);
    return puff;
  });
  const random=(min,max)=>min+Math.random()*(max-min);
  const active=new Set();
  const unit=art/49; // speeds below are for the 49px board stone
  let frame=0;

  function plan(type,x,y,goal){
    const data=shardData[names[type]];
    const hit={x:random(.38,.62),y:random(.34,.58)};
    const chunks=data.chunks.map(piece=>{
      const cx=piece[0]+piece[2]/2, cy=piece[1]+piece[3]/2;
      const dx=cx-hit.x, dy=cy-hit.y;
      return {piece,cx,cy,vx:dx*random(95,135),vy:dy*70-random(4,26),spin:random(-.55,.55)+dx*.7,
        // The lower part loses its support first, so the stone gives way from below.
        drop:(1-cy)*85+random(0,25),
        // Chunks crumble one by one, some only in mid-air, so big pieces and rubble fall together.
        crumble:random(130,390)};
    });
    const rocks=data.rocks.map(piece=>{
      const cx=piece[0]+piece[2]/2, cy=piece[1]+piece[3]/2;
      const size=Math.max(piece[2],piece[3]);
      const chunk=chunks[piece[8]];
      const angle=Math.atan2(cy-hit.y,cx-hit.x)+random(-.9,.9);
      // Small bits are thrown, big rocks mostly just fall.
      const push=chunk?random(18,85)*(1.35-Math.min(size,.3)*3):random(60,190);
      return {piece,cx,cy,chunk,vx:Math.cos(angle)*push,vy:Math.sin(angle)*push-(chunk?0:random(30,110)),
        spin:random(-1,1)*Math.min(11,.75/size),wait:chunk?random(0,80):random(0,40)};
    });
    let flyers=[];
    if(goal){
      // The big painted chunks fly whole, so they still read as stone; every third small rock trails behind.
      // Each lets go at its own moment, so they stream into the meter instead of landing as one lump.
      chunks.forEach(chunk=>Object.assign(chunk,{launch:random(130,360),share:1/chunks.length,end:.5}));
      flyers=rocks.filter((rock,i)=>i%3===0);
      for(const rock of flyers){
        if(rock.chunk) rock.chunk.crumble=0;
        Object.assign(rock,{launch:random(190,420),share:0,end:.6});
      }
      for(const piece of [...chunks,...flyers]) Object.assign(piece,{flight:random(490,620),bend:random(-46,46)});
    }
    const puffs=Array.from({length:12},()=>{
      const angle=random(0,Math.PI*2);
      return {x:.5+Math.cos(angle)*random(.1,.42),y:.5+Math.sin(angle)*random(.1,.42),
        vx:Math.cos(angle)*random(10,34),vy:Math.sin(angle)*16-random(2,16),
        size:random(.22,.5),start:random(0,110),life:random(380,620)};
    });
    // The jagged front along which the cracks run out from the hit.
    const front=Array.from({length:22},(_,i)=>({angle:(i+random(-.35,.35))/22*Math.PI*2,reach:random(.62,1.15)}));
    return {type,x,y,data,hit,chunks,rocks:goal?flyers:rocks,puffs,front,goal,sparks:[]};
  }

  function drawPiece(sheet,piece,x,y,angle,size=1){
    const w=piece[2]*art*size,h=piece[3]*art*size;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(sheet,piece[4],piece[5],piece[6],piece[7],-w/2,-h/2,w,h);
    ctx.restore();
  }
  // Where a chunk is t ms after the split: it opens a little, then falls.
  function chunkAt(chunk,t,pull){
    const s=t/1000, fall=Math.max(0,t-chunk.drop)/1000;
    return {x:chunk.vx*s*unit,y:(chunk.vy*s+pull*fall*fall/2)*unit,angle:chunk.spin*s};
  }
  // Rocks on their way to a goal only sag before they are drawn up.
  const pullOn=stone=>stone.goal?gravity*.35:gravity;
  function chunkPlace(stone,chunk,t){
    const p=chunkAt(chunk,t,pullOn(stone));
    return {x:stone.x+chunk.cx*art+p.x,y:stone.y+chunk.cy*art+p.y,angle:p.angle};
  }
  function rockAt(stone,rock,t){
    const {chunk}=rock, {x,y}=stone, pull=pullOn(stone);
    if(chunk){
      if(t<chunk.crumble) return null;
      const p=chunkAt(chunk,t,pull);
      const own=Math.max(0,t-chunk.crumble-rock.wait)/1000;
      const rx=(rock.cx-chunk.cx)*art, ry=(rock.cy-chunk.cy)*art;
      // Until it comes loose a rock turns together with its chunk.
      const held=Math.min(t,chunk.crumble+rock.wait)/1000*chunk.spin;
      const cos=Math.cos(held),sin=Math.sin(held);
      return {x:x+chunk.cx*art+p.x+rx*cos-ry*sin+rock.vx*own*unit,
        y:y+chunk.cy*art+p.y+rx*sin+ry*cos+rock.vy*own*unit,angle:held+rock.spin*own};
    }
    const s=Math.max(0,t-rock.wait)/1000;
    if(!s) return null;
    return {x:x+rock.cx*art+rock.vx*s*unit,y:y+rock.cy*art+(rock.vy*s+pull*s*s/2)*unit,angle:rock.spin*s};
  }
  function flyToGoal(stone,flyer,t){
    if(flyer.landed) return;
    const {goal}=stone;
    flyer.from ??= (flyer.share?chunkPlace:rockAt)(stone,flyer,flyer.launch);
    const {from}=flyer, end=goal.point();
    const age=(t-flyer.launch)/flyer.flight;
    if(age>=1){
      flyer.landed=true;
      if(flyer.share){
        stone.sparks.push({x:end.x,y:end.y,start:t,size:random(11,15)});
        goal.land(flyer.share);
      }
      return;
    }
    // Sags first, then is pulled in faster and faster.
    const at=u=>{
      const v=1-u, dx=end.x-from.x;
      const b={x:from.x+flyer.bend,y:from.y+34}, c={x:end.x-dx*.12+flyer.bend*.5,y:end.y+110};
      return {x:v*v*v*from.x+3*v*v*u*b.x+3*v*u*u*c.x+u*u*u*end.x,
        y:v*v*v*from.y+3*v*v*u*b.y+3*v*u*u*c.y+u*u*u*end.y};
    };
    const u=age**1.55, p=at(u);
    for(let i=3;i>0;i--){
      const tail=at(Math.max(0,u-i*.028)), size=(flyer.share?20-i*3:10-i*2)*(1-.35*u);
      ctx.globalAlpha=Math.min(1,age*3)*(.75-i*.17);
      ctx.drawImage(dusts[stone.type],tail.x-size/2,tail.y-size/2,size,size);
    }
    ctx.globalAlpha=1;
    drawPiece(sheets[stone.type],flyer.piece,p.x,p.y,from.angle+flyer.spin*age*(flyer.share?3:.6),1-(1-flyer.end)*u);
  }
  function drawSparks(stone,t){
    ctx.globalCompositeOperation='lighter';
    for(const spark of stone.sparks){
      const age=(t-spark.start)/190;
      if(age>=1) continue;
      const size=spark.size*(.6+age);
      ctx.globalAlpha=(1-age)*.6;
      ctx.drawImage(dusts[stone.type],spark.x-size/2,spark.y-size/2,size,size);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  function drawStone(stone,time){
    const {x,y,data,hit}=stone, sheet=sheets[stone.type];
    const {crack}=shatterTimes;
    if(time<crack){
      const grow=Math.min(1,time/(crack*.72));
      // Short, stiff tremble while the cracks spread.
      const shake=Math.sin(time*.19)*.017*art*(time/crack);
      ctx.save();
      ctx.translate(x+shake,y+Math.cos(time*.27)*shake*.4);
      ctx.drawImage(wholes[stone.type],0,0,art,art);
      ctx.beginPath();
      for(const {angle,reach} of stone.front){
        const r=(.06+grow*grow*1.2)*reach*art;
        ctx.lineTo(hit.x*art+Math.cos(angle)*r,hit.y*art+Math.sin(angle)*r);
      }
      ctx.closePath();
      ctx.clip();
      const c=data.crack;
      ctx.drawImage(sheet,c[0],c[1],c[2],c[3],0,0,art,art);
      ctx.restore();
    }else{
      const t=time-crack;
      for(const chunk of stone.chunks){
        if(stone.goal && t>=chunk.launch){flyToGoal(stone,chunk,t);continue;}
        if(!stone.goal && t>=chunk.crumble) continue;
        const p=chunkPlace(stone,chunk,t);
        drawPiece(sheet,chunk.piece,p.x,p.y,p.angle);
      }
      for(const rock of stone.rocks){
        if(stone.goal && t>=rock.launch){flyToGoal(stone,rock,t);continue;}
        const p=rockAt(stone,rock,t);
        if(p) drawPiece(sheet,rock.piece,p.x,p.y,p.angle);
      }
      drawSparks(stone,t);
      for(const puff of stone.puffs){
        const age=(t-puff.start)/puff.life;
        if(age<=0 || age>=1) continue;
        const s=age*puff.life/1000, size=puff.size*art*(.5+1.1*Math.sqrt(age));
        ctx.globalAlpha=(1-age)**1.4*Math.min(1,age*8);
        ctx.drawImage(dusts[stone.type],x+puff.x*art+puff.vx*s*unit-size/2,
          y+puff.y*art+puff.vy*s*unit-size/2,size,size);
        ctx.globalAlpha=1;
      }
    }
  }
  function fit(){
    // The scene is scaled to the window, so match the real pixels on screen.
    const box=canvas.getBoundingClientRect();
    const scale=pixels ?? Math.min(3,(box.width||width)/width*devicePixelRatio);
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.setTransform(w/width,0,0,h/height,0,0);
  }
  function draw(){
    ctx.clearRect(0,0,width,height);
    for(const stone of active) drawStone(stone,stone.time());
  }
  function tick(){
    draw();
    if(active.size) frame=requestAnimationFrame(tick);
    else {frame=0;canvas.remove();}
  }
  return {
    canvas,
    // time() gives the ms since the break began. The caller owns the clock, so pausing it freezes the fragments.
    // goal: {point() gives the meter's position in the scene, land(share) is called as each rock arrives}.
    add(type,left,top,time,goal){
      const inset=(cell-art)/2;
      const stone=plan(type,left+inset,top+inset,goal);
      stone.time=time;
      active.add(stone);
      if(!canvas.isConnected) host.append(canvas);
      if(!frame){fit();draw();frame=requestAnimationFrame(tick);}
      return ()=>active.delete(stone);
    }
  };
}
