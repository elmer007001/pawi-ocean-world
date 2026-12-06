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
  
  if(window.initPawiGame)window.initPawiGame();
}

loadSections();
