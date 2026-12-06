/* Pawi's Ocean Cleanup: shared game engine for the website section and the game app (app.html). */
(function(){
 const DIFF={
  easy:  {key:'easy',  label:'Easy',  lives:5,speed:.82,hazard:.6, spawn:1.2},
  normal:{key:'normal',label:'Normal',lives:4,speed:1,  hazard:1,  spawn:1},
  hard:  {key:'hard',  label:'Hard',  lives:3,speed:1.2,hazard:1.45,spawn:.85}
 };
 const LEVELS=10;
 const TRASH=['🥤','🛍️','🧴','🥡','🧃'];
 const HAZARDS=[
  {icon:'🪝',name:'fishing hook',from:2},
  {icon:'🕸️',name:'ghost net',from:3},
  {icon:'🛢️',name:'oil spill',from:6}
 ];
 const POWERS=[
  {icon:'🛡️',type:'shield',time:8,text:'Shield on! Dangers can\'t hurt you.'},
  {icon:'🐚',type:'slow',time:6,text:'Slow motion! The ocean calms down.'},
  {icon:'🧲',type:'magnet',time:7,text:'Trash magnet! Trash floats toward you.'},
  {icon:'❤️',type:'life',time:0,text:'Extra life!'}
 ];
 const TIPS=[
  'Catch every piece of trash before it reaches the reef!',
  'Fishing hooks 🪝 are coming. Dodge them!',
  'Ghost nets 🕸️ trap real turtles. Stay away!',
  'The current makes the trash sway.',
  '⛈️ Storm level! The current pushes you around.',
  'Dangers now follow you. Keep moving!',
  'Oil spills 🛢️ hurt sea life. Some trash zig-zags now!',
  'Faster and faster. Stay focused!',
  'Almost there, Protector!',
  '⛈️ Final storm level! Save the ocean!'
 ];

 const levelConfig=(n,d)=>{
  const trashEvery=Math.max(.62,1.5-n*.088)*d.spawn;
  const goal=4+n*2;
  return {
   goal,
   trashEvery,
   time:Math.round(goal*trashEvery*1.35)+6,
   hazardEvery:n<2?Infinity:Math.max(.7,2.9-n*.23)/d.hazard,
   speed:(100+n*19)*d.speed,
   drift:n>=4?16+n*5:0,
   zig:n>=7,
   chase:n>=6?(n-5)*16*d.hazard:0,
   storm:n===5||n===10||(d.key==='hard'&&n>=8)
  };
 };

 function initPawiGame(){
  const $=id=>document.getElementById(id);
  const board=$('gameBoard');
  if(!board||board.dataset.ready)return;
  board.dataset.ready='1';

  const turtle=$('gamePawi'),banner=$('gameBanner'),statusEl=$('gameStatus'),pauseBtn=$('gamePause');
  const screens={setup:$('gameSetup'),play:$('gamePlay'),over:$('gameOver'),done:$('gameComplete')};
  const show=name=>Object.entries(screens).forEach(([k,el])=>el.classList.toggle('game-hidden',k!==name));

  let st=null,raf=0,last=0,W=0,H=0,tw=90,th=70,itemSize=42;
  const keys={left:false,right:false};
  let btnDir=0,dragX=null,dragging=false;

  const textCache=new Map();
  const setText=(id,value)=>{value=String(value);if(textCache.get(id)!==value){textCache.set(id,value);$(id).textContent=value}};
  const say=msg=>{statusEl.textContent=msg};

  // ---------- best scores ----------
  const selectedDiff=()=>(document.querySelector('input[name="difficulty"]:checked')||{}).value||'normal';
  const readBest=()=>{try{return JSON.parse(localStorage.getItem('pawiBestScores')||'{}')}catch(e){return{}}};
  const showBest=()=>{$('bestScore').textContent=`${readBest()[selectedDiff()]||0} (${DIFF[selectedDiff()].label})`};
  const saveBest=()=>{
   const best=readBest(),prev=best[st.d.key]||0;
   if(st.points<=prev)return false;
   best[st.d.key]=st.points;
   try{localStorage.setItem('pawiBestScores',JSON.stringify(best))}catch(e){}
   return true;
  };
  document.querySelectorAll('input[name="difficulty"]').forEach(r=>r.addEventListener('change',showBest));
  showBest();

  // ---------- helpers ----------
  const measure=()=>{
   W=board.clientWidth;H=board.clientHeight;
   tw=turtle.offsetWidth||90;th=turtle.offsetHeight||70;
   itemSize=W<560?38:42;
   if(st)st.tx=Math.max(0,Math.min(W-tw,st.tx));
  };
  const mult=()=>Math.min(5,1+Math.floor(st.combo/4));

  function updateLives(){
   const el=$('gameLives');
   el.textContent=st.lives>0?'♥ '.repeat(st.lives).trim():'No lives';
   el.setAttribute('aria-label',`${st.lives} ${st.lives===1?'life':'lives'} remaining`);
  }

  function hud(){
   setText('gameCleaned',st.cleaned);
   setText('levelGoal',st.c.goal);
   setText('gameTime',Math.max(0,Math.ceil(st.time)));
   setText('gamePoints',st.points);
   const m=mult();
   setText('gameCombo',`Combo x${m}`);
   $('gameCombo').classList.toggle('hot',m>1);
   const p=st.powers;
   setText('gamePower',[p.shield>0&&`🛡️ ${Math.ceil(p.shield)}s`,p.slow>0&&`🐚 ${Math.ceil(p.slow)}s`,p.magnet>0&&`🧲 ${Math.ceil(p.magnet)}s`].filter(Boolean).join('  '));
   turtle.classList.toggle('shielded',p.shield>0);
   board.classList.toggle('storm',st.c.storm);
   board.classList.toggle('slowmo',p.slow>0);
  }

  function showBanner(html){banner.innerHTML=html;banner.classList.remove('game-hidden')}
  const hideBanner=()=>banner.classList.add('game-hidden');

  function pop(text,x,y,cls){
   const el=document.createElement('span');
   el.className='game-pop'+(cls?' '+cls:'');
   el.textContent=text;
   el.style.left=x+'px';el.style.top=y+'px';
   board.appendChild(el);
   el.addEventListener('animationend',()=>el.remove());
  }

  function shake(){
   board.classList.remove('game-hit');void board.offsetWidth;board.classList.add('game-hit');
  }

  const clearItems=()=>{st.items.forEach(i=>i.el.remove());st.items=[]};

  // ---------- spawning ----------
  function spawn(kind){
   const c=st.c,n=st.level;
   let icon,type=null;
   if(kind==='trash')icon=TRASH[Math.random()*TRASH.length|0];
   else if(kind==='hazard'){const pool=HAZARDS.filter(h=>n>=h.from);type=pool[Math.random()*pool.length|0];icon=type.icon}
   else{
    const pool=POWERS.filter(p=>p.type!=='life'||st.lives<st.maxLives);
    type=pool[Math.random()*pool.length|0];icon=type.icon;
   }
   const el=document.createElement('span');
   el.className=`game-item game-${kind}`;
   el.textContent=icon;
   el.style.width=el.style.height=itemSize+'px';
   board.appendChild(el);
   const scale=H/340;
   const wild=kind==='trash'&&c.zig&&Math.random()<.4;
   st.items.push({
    el,kind,type,
    x0:Math.random()*Math.max(1,W-itemSize),x:0,y:-itemSize,
    vy:c.speed*scale*(kind==='power'?.75:kind==='hazard'?1.08:1)*(.85+Math.random()*.35),
    amp:c.drift?Math.random()*c.drift*(wild?2.2:1):0,
    freq:(wild?2.6:1.2)+Math.random()*1.4,
    phase:Math.random()*6.28,age:0
   });
  }

  // ---------- game flow ----------
  function startGame(){
   const d=DIFF[selectedDiff()];
   const sel=document.querySelector('input[name="character"]:checked');
   turtle.src=`assets/images/${sel?sel.value:'pawi'}.png`;
   st={
    d,player:$('playerName').value.trim()||'Explorer',
    level:1,lives:d.lives,maxLives:d.lives+1,points:0,combo:0,bestCombo:0,
    items:[],powers:{shield:0,slow:0,magnet:0},clock:0,tx:0,paused:false
   };
   updateLives();
   show('play');
   measure();
   startLevel();
   cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(loop);
  }

  function startLevel(){
   const c=st.c=levelConfig(st.level,st.d);
   clearItems();
   Object.assign(st,{cleaned:0,time:c.time,trashT:.4,hazardT:c.hazardEvery*.6,powerT:5+Math.random()*5,phase:'intro',wait:2.2,next:()=>{st.phase='play';hideBanner()}});
   st.powers={shield:0,slow:0,magnet:0};
   st.tx=(W-tw)/2;dragX=null;
   setText('levelLabel',`${st.level} / ${LEVELS}`);
   $('levelProgress').style.width=((st.level-1)*100/LEVELS)+'%';
   pauseBtn.textContent='Pause';
   showBanner(`<b>Level ${st.level}</b><span>${TIPS[st.level-1]}</span><small>Clean ${c.goal} pieces in ${c.time}s</small>`);
   say(`Level ${st.level}: clean ${c.goal} pieces of trash!`);
   hud();
  }

  function levelClear(){
   const bonus=Math.ceil(st.time)*5+st.level*50;
   st.points+=bonus;
   clearItems();
   $('levelProgress').style.width=(st.level*100/LEVELS)+'%';
   if(st.level===LEVELS){finish(true);return}
   st.phase='wait';st.wait=2;
   st.next=()=>{st.level++;startLevel()};
   showBanner(`<b>Level ${st.level} clear! 🎉</b><span>Time bonus +${bonus}</span>`);
   say(`Great job, ${st.player}! Get ready for level ${st.level+1}.`);
   hud();
  }

  function timeUp(){
   clearItems();
   st.lives--;st.combo=0;updateLives();shake();
   if(st.lives<=0){finish(false);return}
   st.phase='wait';st.wait=2.2;st.next=startLevel;
   showBanner(`<b>Time's up! ⏰</b><span>You lost a life. Try level ${st.level} again.</span>`);
   say(`Time is up, ${st.player}! ${st.lives} ${st.lives===1?'life':'lives'} left.`);
  }

  function hurt(msg){
   st.lives--;st.combo=0;updateLives();shake();
   turtle.classList.remove('hurt');void turtle.offsetWidth;turtle.classList.add('hurt');
   if(st.lives<=0){finish(false);return}
   say(`${msg} ${st.lives} ${st.lives===1?'life':'lives'} left.`);
  }

  function finish(won){
   st.phase='over';
   cancelAnimationFrame(raf);
   clearItems();hideBanner();
   const isBest=saveBest();
   const summary=`Points: ${st.points} · Best combo: x${Math.min(5,1+Math.floor(st.bestCombo/4))} (${st.bestCombo} in a row) · ${st.d.label} mode${isBest?' · 🏆 New best score!':''}`;
   if(won){
    show('done');
    $('badgeName').textContent=`Congratulations, ${st.player}!`;
    $('gameCompleteScore').textContent=summary;
    try{localStorage.setItem('masterTurtleProtector',JSON.stringify({name:st.player,difficulty:st.d.key,points:st.points,completedAt:new Date().toISOString()}))}catch(e){}
   }else{
    show('over');
    $('gameOverText').textContent=`Game over, ${st.player}! You reached level ${st.level}. Would you like to play again?`;
    $('gameOverScore').textContent=summary;
   }
  }

  function togglePause(force){
   if(!st||st.phase==='over')return;
   st.paused=force===undefined?!st.paused:force;
   pauseBtn.textContent=st.paused?'Resume':'Pause';
   board.classList.toggle('paused',st.paused);
   say(st.paused?'Game paused. Press Resume or Space to keep playing.':'Keep cleaning the ocean!');
   keys.left=keys.right=false;btnDir=0;
  }

  // ---------- main loop ----------
  function loop(now){
   const dt=Math.min(.05,(now-last)/1000);last=now;
   if(!st.paused)update(dt);
   if(st.phase!=='over')raf=requestAnimationFrame(loop);
  }

  function update(dt){
   st.clock+=dt;
   const c=st.c,p=st.powers;
   const wind=c.storm?Math.sin(st.clock*.8)*W*.2:0;

   // turtle movement
   const dir=(keys.right||btnDir>0?1:0)-(keys.left||btnDir<0?1:0);
   const speed=Math.max(380,W*.85);
   let moved=0;
   if(dir){st.tx+=dir*speed*dt;dragX=null;moved=dir}
   else if(dragX!==null){
    const diff=dragX-st.tx,step=speed*1.7*dt;
    if(Math.abs(diff)<=step){st.tx=dragX;if(!dragging)dragX=null}else{st.tx+=Math.sign(diff)*step;moved=Math.sign(diff)}
   }
   if(st.phase==='play')st.tx+=wind*.5*dt;
   st.tx=Math.max(0,Math.min(W-tw,st.tx));
   turtle.style.transform=`translateX(${st.tx}px) rotate(${moved*7}deg)`;

   if(st.phase!=='play'){
    st.wait-=dt;
    if(st.wait<=0&&st.next){const fn=st.next;st.next=null;fn()}
    hud();return;
   }

   // timers
   st.time-=dt;
   for(const k of ['shield','slow','magnet'])p[k]=Math.max(0,p[k]-dt);
   if(st.time<=0){timeUp();return}

   st.trashT-=dt;if(st.trashT<=0){spawn('trash');st.trashT=c.trashEvery*(.8+Math.random()*.4)}
   st.hazardT-=dt;if(st.hazardT<=0){spawn('hazard');st.hazardT=c.hazardEvery*(.75+Math.random()*.5)}
   if(st.level>=2){st.powerT-=dt;if(st.powerT<=0){spawn('power');st.powerT=9+Math.random()*6}}

   // items
   const slow=p.slow>0?.5:1;
   const tCenter=st.tx+tw/2,ty=H-12-th;
   const box={l:st.tx+tw*.14,r:st.tx+tw*.86,t:ty+th*.2,b:ty+th};
   for(let i=st.items.length-1;i>=0;i--){
    const it=st.items[i];
    it.age+=dt*slow;
    it.y+=it.vy*slow*dt;
    it.x0+=wind*.3*dt;
    const centre=it.x+itemSize/2;
    if(it.kind==='hazard'&&c.chase)it.x0+=Math.sign(tCenter-centre)*c.chase*slow*dt;
    if(it.kind==='trash'&&p.magnet>0&&it.y>H*.2)it.x0+=(tCenter-centre)*2.6*dt;
    it.x0=Math.max(0,Math.min(W-itemSize,it.x0));
    it.x=Math.max(0,Math.min(W-itemSize,it.x0+it.amp*Math.sin(it.age*it.freq+it.phase)));
    it.el.style.transform=`translate(${it.x}px,${it.y}px)`;

    // circle vs box collision
    const r=itemSize*.4,cx=it.x+itemSize/2,cy=it.y+itemSize/2;
    const nx=Math.max(box.l,Math.min(cx,box.r)),ny=Math.max(box.t,Math.min(cy,box.b));
    if((cx-nx)**2+(cy-ny)**2<r*r){
     st.items.splice(i,1);it.el.remove();
     collect(it,cx,cy);
     if(st.phase!=='play')return;
     continue;
    }
    if(it.y>H){
     st.items.splice(i,1);it.el.remove();
     if(it.kind==='trash'){pop('Missed!',cx,H-30,'bad');hurt('Missed a piece of trash!');if(st.phase!=='play')return}
    }
   }
   hud();
  }

  function collect(it,x,y){
   if(it.kind==='trash'){
    st.combo++;st.bestCombo=Math.max(st.bestCombo,st.combo);
    const pts=10*mult()+st.level*2;
    st.points+=pts;st.cleaned++;
    pop(`+${pts}`,x,y,mult()>1?'combo':'');
    if(st.combo>0&&st.combo%4===0&&mult()<=5)say(`Combo x${mult()}! Keep catching!`);
    if(st.cleaned>=st.c.goal)levelClear();
   }else if(it.kind==='hazard'){
    if(st.powers.shield>0){pop('Blocked!',x,y,'good');say(`Your shield blocked the ${it.type.name}!`);return}
    pop('Ouch!',x,y,'bad');
    hurt(`Ouch! You hit a ${it.type.name}.`);
   }else{
    const t=it.type;
    if(t.type==='life'){st.lives=Math.min(st.maxLives,st.lives+1);updateLives()}
    else st.powers[t.type]=t.time;
    st.points+=25;
    pop(t.icon,x,y,'good');
    say(t.text);
   }
  }

  // ---------- input ----------
  const playing=()=>st&&st.phase!=='over'&&!screens.play.classList.contains('game-hidden');
  window.addEventListener('keydown',e=>{
   if(!playing()||e.target.matches('input,textarea'))return;
   const k=e.key.toLowerCase();
   if(k==='arrowleft'||k==='a'){keys.left=true;e.preventDefault()}
   else if(k==='arrowright'||k==='d'){keys.right=true;e.preventDefault()}
   else if(k===' '||k==='p'||k==='escape'){e.preventDefault();if(!e.repeat)togglePause()}
  });
  window.addEventListener('keyup',e=>{
   const k=e.key.toLowerCase();
   if(k==='arrowleft'||k==='a')keys.left=false;
   if(k==='arrowright'||k==='d')keys.right=false;
  });
  window.addEventListener('blur',()=>{keys.left=keys.right=false;btnDir=0});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing()&&!st.paused)togglePause(true)});

  const holdButton=(id,dir)=>{
   const b=$(id);
   b.addEventListener('pointerdown',e=>{e.preventDefault();btnDir=dir;b.setPointerCapture(e.pointerId)});
   ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>{if(btnDir===dir)btnDir=0}));
   b.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(playing()&&!st.paused)st.tx+=dir*40}});
  };
  holdButton('gameLeft',-1);holdButton('gameRight',1);
  pauseBtn.addEventListener('click',()=>togglePause());

  const dragTo=e=>{const rect=board.getBoundingClientRect();dragX=e.clientX-rect.left-tw/2};
  board.addEventListener('pointerdown',e=>{if(!playing()||st.paused)return;dragging=true;board.setPointerCapture(e.pointerId);dragTo(e)});
  board.addEventListener('pointermove',e=>{if(dragging&&playing()&&!st.paused)dragTo(e)});
  ['pointerup','pointercancel'].forEach(ev=>board.addEventListener(ev,()=>{dragging=false}));

  turtle.addEventListener('load',measure);
  window.addEventListener('resize',measure);

  $('gameStart').addEventListener('click',startGame);
  const backToSetup=()=>{show('setup');showBest()};
  $('gameReplay').addEventListener('click',backToSetup);
  $('gameAgain').addEventListener('click',backToSetup);
 }

 window.initPawiGame=initPawiGame;
})();
