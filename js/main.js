async function loadSections(){
  const placeholders=[...document.querySelectorAll('[data-section]')];
  await Promise.all(placeholders.map(async placeholder=>{
   try{
    const response=await fetch(placeholder.dataset.section);
    if(!response.ok)throw new Error(`Could not load ${placeholder.dataset.section}`);
    placeholder.outerHTML=await response.text();
   }catch(error){console.error(error)}
  }));
  initializePage();
 }

 function initializePage(){
  const crew=[
   ["Joshua Cardines","#ff6b4a","assets/images/joshua.jpg","https://www.facebook.com/joshua.cardines.823604/"],
   ["Lille Locaylocay","#2fa84f","assets/images/lille.jpeg","https://www.facebook.com/lelantwoahnet"],
   ["Mekaela Patayan","#0b6fa4","assets/images/meka.JPG","https://www.facebook.com/mekaelaambat.patayan?mibextid=wwXIfr&rdid=xQUoJNFres01WEDu&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1HxBjfsUdT%2F%3Fmibextid%3DwwXIfr#"],
   ["Russel-an Polintan","#f2a900","assets/images/russel.jpg","https://www.facebook.com/polintannn?mibextid=wwXIfr&rdid=Nehkd9jhUp9XWKMF&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1ECKjeotEH%2F%3Fmibextid%3DwwXIfr#"],
   ["Riley Bongcawil","#9b5de5","assets/images/riley.jpg","https://www.facebook.com/ewanshell?rdid=zlFkptV6FfEWt0Wl&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1TrzNV8VL6#"]
  ];
  const ini=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2);
  document.getElementById('crew').innerHTML=crew.map(([n,c,image,profile])=>`<div class="mate"><a href="${profile}" target="_blank" rel="noopener noreferrer" aria-label="Visit ${n}'s Facebook profile"><div class="face" style="background:${c}">${image?`<img src="${image}" alt="${n}">`:ini(n)}</div><b>${n}</b></a></div>`).join('');

  const promises=["I will keep beaches clean","I will reduce plastic waste","I will respect Pawikan nesting areas","I will join coastal cleanups","I will spread awareness"];
  const pl=document.getElementById('pl');
  pl.innerHTML=promises.map((p,i)=>`<label><input type="checkbox" id="pr${i}">${p}</label>`).join('');
  let saved=[];try{saved=JSON.parse(localStorage.getItem('pawiPledge')||'[]')}catch(e){}
  const boxes=[...pl.querySelectorAll('input')];
  boxes.forEach((b,i)=>b.checked=!!saved[i]);
  const upd=()=>{const n=boxes.filter(b=>b.checked).length;
   document.getElementById('bar').style.width=(n/boxes.length*100)+'%';
   document.getElementById('count').textContent=n===boxes.length?'All 5 promises made!':`${n} of 5 promises made`;
   document.getElementById('badge').classList.toggle('on',n===boxes.length);
   try{localStorage.setItem('pawiPledge',JSON.stringify(boxes.map(b=>b.checked)))}catch(e){}};
  boxes.forEach(b=>b.addEventListener('change',upd));
  document.getElementById('pledgeForm').addEventListener('submit',e=>e.preventDefault());
  upd();
  
  const gameBoard=document.getElementById('gameBoard');
  const gamePawi=document.getElementById('gamePawi');
  const gameScore=document.getElementById('gameScore');
  const gameTime=document.getElementById('gameTime');
  const gameStatus=document.getElementById('gameStatus');
  const gameStart=document.getElementById('gameStart');
  const gameSetup=document.getElementById('gameSetup');
  const gamePlay=document.getElementById('gamePlay');
  const gameComplete=document.getElementById('gameComplete');
  const gameOver=document.getElementById('gameOver');
  const levelGoals=[5,6,7,8,9,10,11,12,13,15];
  let level=1,score=0,lives=5,timeLeft=25,running=false,paused=false,spawnTimer=null,timer=null,trash=[],pawiX=0,playerName='Explorer';

  const boardWidth=()=>gameBoard.clientWidth;
  const setPawi=()=>{pawiX=Math.max(0,Math.min(boardWidth()-gamePawi.offsetWidth,pawiX));gamePawi.style.left=pawiX+'px'};
  const movePawi=(amount)=>{if(running&&!paused){pawiX+=amount;setPawi()}};
  const clearTrash=()=>{trash.forEach(t=>{clearInterval(t.timer);t.element.remove()});trash=[]};

  function setCharacter(image){gamePawi.src=`assets/images/${image}.png`;} 

  function updateLives(){
   const hearts='♥ '.repeat(lives).trim();
   const gameLives=document.getElementById('gameLives');
   gameLives.textContent=lives>0?hearts:'No lives';
   gameLives.setAttribute('aria-label',`${lives} ${lives===1?'life':'lives'} remaining`);
  }

  function showGameOver(){
   running=false;paused=false;clearInterval(spawnTimer);clearInterval(timer);clearTrash();
   gamePlay.classList.add('game-hidden');gameOver.classList.remove('game-hidden');
   document.getElementById('gameOverText').textContent=`Game over, ${playerName}! You ran out of lives. Would you like to play again?`;
  }

  function loseLife(){
   lives--;updateLives();
   if(lives<=0){showGameOver();return}
   gameStatus.textContent=`Missed it! ${lives} ${lives===1?'life':'lives'} left.`;
  }

  function startLevel(){
   updateLives();
   clearTrash();score=0;running=true;paused=false;
   const goal=levelGoals[level-1];timeLeft=Math.max(15,26-level);
   gameScore.textContent='0';document.getElementById('levelGoal').textContent=goal;document.getElementById('gameTime').textContent=timeLeft;
   document.getElementById('levelLabel').textContent=`Level ${level} of 10`;
   document.getElementById('levelProgress').style.width=((level-1)*10)+'%';
   document.getElementById('gamePause').textContent='Pause';gameStatus.textContent=`Level ${level}: collect ${goal} pieces!`;
   pawiX=(boardWidth()-gamePawi.offsetWidth)/2;setPawi();
   spawnTrash();spawnTimer=setInterval(spawnTrash,Math.max(350,850-level*45));
   timer=setInterval(()=>{if(paused||!running)return;timeLeft--;gameTime.textContent=timeLeft;if(timeLeft<=0)loseLevel()},1000);
  }

  function winLevel(){
   running=false;clearInterval(spawnTimer);clearInterval(timer);clearTrash();
   document.getElementById('levelProgress').style.width=(level*10)+'%';
   if(level===10){showBadge();return}
   gameStatus.textContent=`Level ${level} complete! Get ready for level ${level+1}!`;
   level++;setTimeout(()=>{if(!running)startLevel()},1400);
  }

  function loseLevel(){
   running=false;clearInterval(spawnTimer);clearInterval(timer);clearTrash();
   gameStatus.textContent=`Time is up, ${playerName}! Try Level ${level} again.`;
   setTimeout(()=>startLevel(),1800);
  }

  function showBadge(){
   gamePlay.classList.add('game-hidden');gameComplete.classList.remove('game-hidden');
   document.getElementById('badgeName').textContent=`Congratulations, ${playerName}!`;
   try{localStorage.setItem('masterTurtleProtector',JSON.stringify({name:playerName,completedAt:new Date().toISOString()}))}catch(e){}
  }

  function spawnTrash(){
   if(!running||paused)return;
   const item=document.createElement('span');item.className='game-trash';item.textContent=['🥤','🛍️','🧴','🥡','🧃'][Math.floor(Math.random()*5)];
   item.style.left=Math.random()*Math.max(1,boardWidth()-42)+'px';item.style.top='-45px';gameBoard.appendChild(item);
   let y=-45;const speed=2+level*.22+Math.random()*1.8;
   const timerId=setInterval(()=>{
    if(!running){clearInterval(timerId);item.remove();return}if(paused)return;
    y+=speed;item.style.top=y+'px';
    const ir=item.getBoundingClientRect(),pr=gamePawi.getBoundingClientRect();
    if(ir.left<pr.right&&ir.right>pr.left&&ir.top<pr.bottom&&ir.bottom>pr.top){
     clearInterval(timerId);item.remove();trash=trash.filter(t=>t.element!==item);score++;gameScore.textContent=score;
     if(score>=levelGoals[level-1])winLevel();
    }else if(y>gameBoard.clientHeight){clearInterval(timerId);item.remove();trash=trash.filter(t=>t.element!==item);loseLife()}
   },20);trash.push({element:item,timer:timerId})
  }

  document.getElementById('gameLeft').addEventListener('click',()=>movePawi(-38));
  document.getElementById('gameRight').addEventListener('click',()=>movePawi(38));
  document.getElementById('gamePause').addEventListener('click',()=>{if(!running)return;paused=!paused;document.getElementById('gamePause').textContent=paused?'Resume':'Pause';gameStatus.textContent=paused?'Game paused':'Keep cleaning the ocean!'});
  window.addEventListener('keydown',e=>{if(!running)return;if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a'){e.preventDefault();movePawi(-32)}if(e.key==='ArrowRight'||e.key.toLowerCase()==='d'){e.preventDefault();movePawi(32)}if(e.key==='Escape'||e.key===' ')e.preventDefault()});
  gameBoard.addEventListener('pointerdown',e=>{if(!running||paused)return;const rect=gameBoard.getBoundingClientRect();pawiX=e.clientX-rect.left-gamePawi.offsetWidth/2;setPawi()});

  gameStart.addEventListener('click',()=>{
   playerName=document.getElementById('playerName').value.trim()||'Explorer';
   const selected=document.querySelector('input[name="character"]:checked');
   setCharacter(selected?selected.value:'pawi');level=1;lives=5;updateLives();gameSetup.classList.add('game-hidden');gamePlay.classList.remove('game-hidden');gameComplete.classList.add('game-hidden');gameOver.classList.add('game-hidden');startLevel();
  });
  document.getElementById('gameReplay').addEventListener('click',()=>{gameComplete.classList.add('game-hidden');gameSetup.classList.remove('game-hidden');level=1;score=0;lives=5;updateLives()});
  document.getElementById('gameAgain').addEventListener('click',()=>{gameOver.classList.add('game-hidden');gameSetup.classList.remove('game-hidden');level=1;score=0;lives=5;updateLives()});
  window.addEventListener('resize',setPawi);setPawi();
}

loadSections();
