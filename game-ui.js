(function(){
 const key='sun-ui-settings';
 const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
 const write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
 window.gameSound=()=>read().sound!==false;
 window.gameReduced=()=>read().motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const style=document.createElement('style');style.textContent=`
 .game-dialog{position:fixed;inset:0;z-index:1000;background:#090d0cbb;display:grid;place-items:center;font-family:Norse,Georgia,serif;color:#ede1c4}
 .game-dialog[hidden]{display:none!important}
 .game-dialog article{box-sizing:border-box;width:min(330px,90vw);padding:23px;background:#484035;border:3px solid #a38d68;border-radius:17px;box-shadow:0 8px 30px #0009}
 .game-dialog h2{font-size:30px;margin:0 0 15px}
 .game-dialog p{font:15px/1.5 system-ui,sans-serif}
 .game-dialog button,.game-dialog input{font:inherit}
 .game-dialog button{background:#7b694b;color:#fff0d0;border:2px solid #b49b72;border-radius:12px;padding:9px 16px;cursor:pointer}
 .game-dialog label{display:flex;justify-content:space-between;align-items:center;padding:11px 0;font-size:20px}
 .game-dialog input[type=checkbox]{width:22px;height:22px;accent-color:#5ea480}
 .game-dialog footer{text-align:right;margin-top:16px}
 .game-dialog ol{padding-left:26px;line-height:1.8}
 `;document.head.append(style);
 function open(id){
 let d=document.getElementById('game-dialog');
 if(!d){d=document.createElement('div');d.id='game-dialog';d.className='game-dialog';d.hidden=true;document.body.append(d)}
 const labels={settings:'Settings',ranks:'Ranks',team:'Team'};
 let state=read(),body='';
 if(id==='settings') body='<label>Sound <input type="checkbox" id="ui-sound" '+(state.sound!==false?'checked':'')+'></label><label>Animations <input type="checkbox" id="ui-motion" '+(state.motion!==false?'checked':'')+'></label><p>Animation preferences apply when you open the next screen.</p>';
 if(id==='ranks'){
 let progress={scores:[]};try{progress=JSON.parse(localStorage.getItem('bring-the-sun.progress.v1'))||progress}catch{}
 const scores=progress.scores||[];
 body='<p>Your journey</p><ol>'+scores.map((n,i)=>'<li>Level '+(i+1)+' · '+n+'/3 arrows</li>').join('')+'</ol><p>Total arrows: '+scores.reduce((a,b)=>a+b,0)+'</p>';
 }
 if(id==='team') body='<p>Team emblem and local team name.</p><label>Team name</label><input id="ui-team" maxlength="24" placeholder="Enter team name" style="width:100%;box-sizing:border-box;padding:8px">';
 d.innerHTML='<article role="dialog" aria-modal="true" aria-label="'+labels[id]+'"><h2>'+labels[id]+'</h2>'+body+'<footer><button id="ui-close">Done</button></footer></article>';
 if(id==='settings') for(const [el,k] of [['ui-sound','sound'],['ui-motion','motion']]) d.querySelector('#'+el).onchange=e=>{let v=read();v[k]=e.target.checked;write(v);document.documentElement.classList.toggle('reduce-game',window.gameReduced())};
 if(id==='team'){let el=d.querySelector('#ui-team');el.value=state.team||'';el.oninput=()=>{let v=read();v.team=el.value;write(v)}}
 d.hidden=false;let close=()=>{d.hidden=true;document.querySelector('[data-tab="'+id+'"]')?.focus()};
 d.querySelector('#ui-close').onclick=close;d.onclick=e=>{if(e.target===d)close()};d.onkeydown=e=>{if(e.key==='Escape')close()};d.querySelector('#ui-close').focus();
 }
 document.addEventListener('click',e=>{let b=e.target.closest('nav.tabbar .tab');if(b&&['settings','ranks','team'].includes(b.dataset.tab)){e.preventDefault();open(b.dataset.tab)}});
 if(window.gameReduced()) document.documentElement.classList.add('reduce-game');
 const motionStyle=document.createElement('style');motionStyle.textContent='.reduce-game *, .reduce-game *::before,.reduce-game *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}';document.head.append(motionStyle);
})();
