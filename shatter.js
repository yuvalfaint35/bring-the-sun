// A tile breaks into the pieces of its painted broken version (assets/shards, cut from the paintings).
// Everything is drawn on one canvas, above the board and the counters.
// A regular tile falls down. A tile that counts for a goal sends its pieces up into that goal's meter.
const shatterTimes={crack:190,goal:1250};
function createShatter({host,width,height,cell,gravity=2300,folder='assets/shards/',version=2,pixels}){
  const canvas=document.createElement('canvas');
  canvas.className='shatter';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  // The size of each tile's picture inside its cell, as in board.css.
  const stone={w:47,h:47}, bear={w:40,h:40*965/888};
  const tiles=[['green','150,205,180'],['rose','205,175,180'],['orange','255,205,130'],
    ['red','245,165,145'],['sand','235,215,175'],['bear','250,170,130']].map(([name,rgb])=>{
    const load=src=>{const image=new Image();image.src=src;return image};
    const dust=document.createElement('canvas');
    dust.width=dust.height=64;
    const pen=dust.getContext('2d'), fade=pen.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'rgba('+rgb+',.4)');
    fade.addColorStop(.5,'rgba('+rgb+',.16)');
    fade.addColorStop(1,'rgba('+rgb+',0)');
    pen.fillStyle=fade;
    pen.fillRect(0,0,64,64);
    return {...(name==='bear'?bear:stone),data:shardData[name],dust,
      sheet:load(folder+name+'.webp?v='+version),whole:load('assets/board/'+name+'.png')};
  });
  const random=(min,max)=>min+Math.random()*(max-min);
  const active=new Set();
  let frame=0;

  function plan(type,left,top,goal){
    const tile=tiles[type], {w,h,data}=tile;
    const x=left+(cell-w)/2, y=top+(cell-h)/2;
    const place=([px,py,pw,ph,...source])=>({source,w:pw*w,h:ph*h,
      home:{x:x+(px+pw/2)*w,y:y+(py+ph/2)*h},dx:px+pw/2-.5,dy:py+ph/2-.5});
    const pieces=data.pieces.map(place).map(p=>({...p,
      // Pushed away from the middle, with a small hop. The lower pieces lose their support first.
      vx:p.dx*random(150,230)+random(-14,14),vy:p.dy*90-random(25,75),
      spin:p.dx*random(3,6.5)+random(-1.2,1.2),drop:(.4-p.dy)*85+random(0,25)}));
    // The crumbs painted between the pieces.
    const chips=data.chips.map(place).map(p=>{
      const angle=Math.atan2(p.dy,p.dx)+random(-.6,.6), push=random(70,190);
      return {...p,chip:true,vx:Math.cos(angle)*push,vy:Math.sin(angle)*push-random(40,120),
        spin:random(-9,9),drop:random(0,30)};
    });
    if(goal) for(const p of [...pieces,...chips]){
      // Each piece lets go at its own moment, so they stream into the meter instead of landing as one lump.
      Object.assign(p,{launch:random(130,400),flight:random(520,640),bend:random(-46,46),
        end:p.chip?.7:.45,share:p.chip?0:1/pieces.length});
    }
    const puffs=Array.from({length:12},()=>{
      const angle=random(0,Math.PI*2);
      return {x:x+w*(.5+Math.cos(angle)*random(.1,.42)),y:y+h*(.5+Math.sin(angle)*random(.1,.42)),
        vx:Math.cos(angle)*random(10,34),vy:Math.sin(angle)*16-random(2,16),
        size:w*random(.22,.5),start:random(0,110),life:random(380,620)};
    });
    // The jagged front along which the break runs out from the middle.
    const front=Array.from({length:22},(_,i)=>({angle:(i+random(-.35,.35))/22*Math.PI*2,reach:random(.62,1.15)}));
    return {tile,x,y,w,h,pieces,chips,puffs,front,goal,sparks:[]};
  }

  function drawPiece(tile,p,{x,y,angle=0},size=1){
    const w=p.w*size,h=p.h*size;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(tile.sheet,...p.source,-w/2,-h/2,w,h);
    ctx.restore();
  }
  // Where a piece is t ms after the break: it opens a little, then falls.
  function placeAt(broken,p,t){
    const s=t/1000, fall=Math.max(0,t-p.drop)/1000;
    // Pieces on their way to a goal only sag before they are drawn up.
    const pull=broken.goal?gravity*.35:gravity;
    return {x:p.home.x+p.vx*s,y:p.home.y+p.vy*s+pull*fall*fall/2,angle:p.spin*s};
  }
  function flyToGoal(broken,p,t){
    if(p.landed) return;
    const {goal,tile}=broken;
    p.from ??= placeAt(broken,p,p.launch);
    const {from}=p, end=goal.point();
    const age=(t-p.launch)/p.flight;
    if(age>=1){
      p.landed=true;
      if(p.share){
        broken.sparks.push({x:end.x,y:end.y,start:t,size:random(13,18)});
        goal.land(p.share);
      }
      return;
    }
    // Sags first, then is pulled in faster and faster.
    const at=u=>{
      const v=1-u, dx=end.x-from.x;
      const b={x:from.x+p.bend,y:from.y+34}, c={x:end.x-dx*.12+p.bend*.5,y:end.y+110};
      return {x:v*v*v*from.x+3*v*v*u*b.x+3*v*u*u*c.x+u*u*u*end.x,
        y:v*v*v*from.y+3*v*v*u*b.y+3*v*u*u*c.y+u*u*u*end.y};
    };
    const u=age**1.55;
    for(let i=3;i>0;i--){
      const tail=at(Math.max(0,u-i*.028)), size=(p.chip?10-i*2:26-i*4)*(1-.35*u);
      ctx.globalAlpha=Math.min(1,age*3)*(.75-i*.17);
      ctx.drawImage(tile.dust,tail.x-size/2,tail.y-size/2,size,size);
    }
    ctx.globalAlpha=1;
    drawPiece(tile,p,{...at(u),angle:from.angle+p.spin*age*1.1},1-(1-p.end)*u);
  }
  function drawSparks({sparks,tile},t){
    ctx.globalCompositeOperation='lighter';
    for(const spark of sparks){
      const age=(t-spark.start)/190;
      if(age>=1) continue;
      const size=spark.size*(.6+age);
      ctx.globalAlpha=(1-age)*.6;
      ctx.drawImage(tile.dust,spark.x-size/2,spark.y-size/2,size,size);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  function drawCrack(broken,time){
    const {tile,x,y,w,h}=broken, {crack}=shatterTimes;
    const grow=Math.min(1,time/(crack*.72));
    // Short, stiff tremble while the break spreads.
    const shake=Math.sin(time*.19)*.8*(time/crack);
    const outline=()=>broken.front.forEach(({angle,reach},i)=>{
      const r=(.06+grow*grow*1.2)*reach*w;
      ctx[i?'lineTo':'moveTo'](x+w/2+Math.cos(angle)*r,y+h/2+Math.sin(angle)*r);
    });
    ctx.save();
    ctx.translate(shake,Math.cos(time*.27)*shake*.4);
    // Whole outside the front, broken inside it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x-w,y-h,w*3,h*3);
    outline();
    ctx.closePath();
    ctx.clip('evenodd');
    ctx.drawImage(tile.whole,x,y,w,h);
    ctx.restore();
    ctx.beginPath();
    outline();
    ctx.closePath();
    ctx.clip();
    // The pieces start slightly larger, almost touching, and the gaps open up to the painted ones.
    const open=1.1-.1*(time/crack);
    for(const p of broken.pieces) drawPiece(tile,p,p.home,open);
    ctx.restore();
  }
  function drawTile(broken,time){
    const {crack}=shatterTimes;
    if(time<crack) return drawCrack(broken,time);
    const t=time-crack, {tile}=broken;
    for(const p of [...broken.chips,...broken.pieces]){
      if(broken.goal && t>=p.launch) flyToGoal(broken,p,t);
      else drawPiece(tile,p,placeAt(broken,p,t));
    }
    drawSparks(broken,t);
    for(const puff of broken.puffs){
      const age=(t-puff.start)/puff.life;
      if(age<=0 || age>=1) continue;
      const s=age*puff.life/1000, size=puff.size*(.5+1.1*Math.sqrt(age));
      ctx.globalAlpha=(1-age)**1.4*Math.min(1,age*8);
      ctx.drawImage(tile.dust,puff.x+puff.vx*s-size/2,puff.y+puff.vy*s-size/2,size,size);
      ctx.globalAlpha=1;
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
    for(const broken of active) drawTile(broken,broken.time());
  }
  function tick(){
    draw();
    if(active.size) frame=requestAnimationFrame(tick);
    else {frame=0;canvas.remove();}
  }
  return {
    canvas,
    // time() gives the ms since the break began. The caller owns the clock, so pausing it freezes the pieces.
    // goal: {point() gives the meter's position in the scene, land(share) is called as each piece arrives}.
    add(type,left,top,time,goal){
      const broken=plan(type,left,top,goal);
      broken.time=time;
      active.add(broken);
      if(!canvas.isConnected) host.append(canvas);
      if(!frame){fit();draw();frame=requestAnimationFrame(tick);}
      return ()=>active.delete(broken);
    },
    // The same pieces as elements placed in a cell, for effects that are not drawn on the canvas.
    pieces(type){
      const {w,h,data,sheet}=tiles[type];
      return data.pieces.map(([px,py,pw,ph,sx,sy,sw])=>{
        const el=document.createElement('div'), scale=pw*w/sw;
        el.className='shard';
        el.style.cssText='left:'+((cell-w)/2+px*w)+'px;top:'+((cell-h)/2+py*h)+'px;width:'+pw*w+'px;height:'+ph*h+'px;'
          +'background:url('+sheet.src+') '+(-sx*scale)+'px '+(-sy*scale)+'px/'+data.size[0]*scale+'px auto no-repeat';
        return {el,dx:px+pw/2-.5,dy:py+ph/2-.5};
      });
    }
  };
}
