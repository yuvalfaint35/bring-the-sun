// A stone breaks in four painted stages: whole, cracked, big chunks, small rocks.
// Every fragment is a cut-out of the painting. All of them are drawn on one canvas,
// because a single match throws several hundred fragments.
const shatterTimes={crack:190};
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

  function plan(type,x,y){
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
    const puffs=Array.from({length:12},()=>{
      const angle=random(0,Math.PI*2);
      return {x:.5+Math.cos(angle)*random(.1,.42),y:.5+Math.sin(angle)*random(.1,.42),
        vx:Math.cos(angle)*random(10,34),vy:Math.sin(angle)*16-random(2,16),
        size:random(.22,.5),start:random(0,110),life:random(380,620)};
    });
    // The jagged front along which the cracks run out from the hit.
    const front=Array.from({length:22},(_,i)=>({angle:(i+random(-.35,.35))/22*Math.PI*2,reach:random(.62,1.15)}));
    return {type,x,y,data,hit,chunks,rocks,puffs,front};
  }

  function drawPiece(sheet,piece,x,y,angle){
    const w=piece[2]*art,h=piece[3]*art;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(sheet,piece[4],piece[5],piece[6],piece[7],-w/2,-h/2,w,h);
    ctx.restore();
  }
  // Where a chunk is t ms after the split: it opens a little, then falls.
  function chunkAt(chunk,t){
    const s=t/1000, fall=Math.max(0,t-chunk.drop)/1000;
    return {x:chunk.vx*s*unit,y:(chunk.vy*s+gravity*fall*fall/2)*unit,angle:chunk.spin*s};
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
        if(t>=chunk.crumble) continue;
        const p=chunkAt(chunk,t);
        drawPiece(sheet,chunk.piece,x+chunk.cx*art+p.x,y+chunk.cy*art+p.y,p.angle);
      }
      for(const rock of stone.rocks){
        const {chunk}=rock;
        if(chunk){
          if(t<chunk.crumble) continue;
          const p=chunkAt(chunk,t);
          const own=Math.max(0,t-chunk.crumble-rock.wait)/1000;
          const rx=(rock.cx-chunk.cx)*art, ry=(rock.cy-chunk.cy)*art;
          // Until it comes loose a rock turns together with its chunk.
          const held=Math.min(t,chunk.crumble+rock.wait)/1000*chunk.spin;
          const cos=Math.cos(held),sin=Math.sin(held);
          drawPiece(sheet,rock.piece,x+chunk.cx*art+p.x+rx*cos-ry*sin+rock.vx*own*unit,
            y+chunk.cy*art+p.y+rx*sin+ry*cos+rock.vy*own*unit,held+rock.spin*own);
        }else{
          const s=Math.max(0,t-rock.wait)/1000;
          if(!s) continue;
          drawPiece(sheet,rock.piece,x+rock.cx*art+rock.vx*s*unit,
            y+rock.cy*art+(rock.vy*s+gravity*s*s/2)*unit,rock.spin*s);
        }
      }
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
    add(type,left,top,time){
      const inset=(cell-art)/2;
      const stone=plan(type,left+inset,top+inset);
      stone.time=time;
      active.add(stone);
      if(!canvas.isConnected) host.append(canvas);
      if(!frame){fit();draw();frame=requestAnimationFrame(tick);}
      return ()=>active.delete(stone);
    }
  };
}
