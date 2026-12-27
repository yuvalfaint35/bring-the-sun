(function(){
 const key='sun-ui-settings';
 const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
 const write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
 window.gameSound=()=>read().sound!==false;
 window.gameReduced=()=>read().motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const icons={
 journey:'<path d="M9 9l14-4 15 5 15-5v41l-15 5-15-5-14 5z"/><path d="M23 6v39m15-34v39" fill="none"/><path d="M13 33q10-14 18-6t17-8" fill="none"/>',
 shop:'<path d="M12 23h40l-4 28H16z"/><path d="M22 25v-9q0-12 10-12t10 12v9" fill="none"/>',
 ranks:'<path d="M18 9h28l-3 19q-3 10-11 12-9-2-12-12z"/><path d="M18 13H7v9q0 9 14 10m25-19h11v9q0 9-14 10M32 40v9m-12 3h24" fill="none"/>',
 team:'<path d="M5 34Q5 14 20 12q15 2 15 22l-7 4-5-8H13l-3 8z"/><path d="M29 34q0-19 15-22 15 3 15 22l-7 4-5-8H37l-3 8z"/><path d="M9 24h19m7 0h19" fill="none"/>',
 settings:'<path d="M27 5h10l2 8 7 3 7-4 6 9-6 6v9l6 6-6 9-8-4-7 3-2 8H26l-2-8-7-3-7 4-6-9 6-6v-9l-6-6 6-9 8 4 7-3z"/><path d="M23 32l7 7 12-15" fill="none"/>'
 };
 function decorate(){
 document.querySelectorAll('nav.tabbar .tab').forEach(b=>{
 const img=b.querySelector('img'), shape=icons[b.dataset.tab]; if(!img||!shape||b.dataset.drawn)return;
 b.dataset.drawn='1';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','carved-tab-icon');
 svg.innerHTML='<g fill="#baa479" stroke="#30291f" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">'+shape+'</g>';
 img.replaceWith(svg);
 });
 }
 const style=document.createElement('style');style.textContent=`
 .tabbar .carved-tab-icon{width:46px;height:46px;filter:drop-shadow(0 3px 1px #30271b99);transition:transform .25s,translate .25s}
 .tabbar .tab[data-tab=journey] .carved-tab-icon{width:56px;height:56px}
 .tabbar .tab.on .carved-tab-icon{translate:0 -10px;transform:rotate(-7deg)}
 .tabbar .tab[data-tab=journey].on .carved-tab-icon{translate:0 -17px}
 .tabbar .tab:not(.on):active .carved-tab-icon{transform:scale(.93)}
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
 const observer=new MutationObserver(decorate);
 function watch(){const nav=document.querySelector('nav.tabbar');if(nav){observer.observe(nav,{childList:true,subtree:true});decorate()}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
 if(window.gameReduced()) document.documentElement.classList.add('reduce-game');
 const motionStyle=document.createElement('style');motionStyle.textContent='.reduce-game *, .reduce-game *::before,.reduce-game *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}';document.head.append(motionStyle);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate);else decorate();
})();
