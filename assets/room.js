'use strict'
const $=id=>document.getElementById(id)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const link=$('lesson').href
const copy=$('copy')
copy.hidden=false
let timer
copy.addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText(link)
    clearTimeout(timer)
    copy.classList.add('copied')
    copy.querySelector('span').textContent='Link copied!'
    $('feedback').textContent='Order in the Court! lesson link copied for Google Classroom.'
    timer=setTimeout(()=>{
      copy.classList.remove('copied')
      copy.querySelector('span').textContent='Copy lesson link'
      $('feedback').textContent=''
    },3200)
  }catch{
    $('address').value=link
    $('linkDialog').showModal()
    $('address').focus()
    $('address').select()
  }
})
$('address').addEventListener('click',()=>{$('address').select()})
// Warm bulbs follow a sagging cord, with the sockets fixed to the local angle.
function decorate(){
 const svg=$('lights'),w=svg.clientWidth,h=svg.clientHeight
 if(!w||!h)return
 const arches=Math.max(2,Math.round(w/510)),n=Math.ceil(w/Math.max(39,h*.83))
 const y=x=>h*(.126+.34*Math.abs(Math.cos(Math.PI*arches*x/w-.21)))
 let d='M-2 '+y(-2),lamps=''
 for(let x=0;x<=w+3;x+=3)d+='L'+x+' '+y(x)
 let r=Math.min(1.27,Math.max(.63,h/79))
 for(let i=0;i<=n;i++){
  let x=w*(i+.42)/n,rot=(y(x+2)-y(x-2))*6+4*Math.sin(i*6.12)
  lamps+='<g transform="translate('+x+' '+y(x)+') rotate('+rot+') scale('+r+')"><rect x="-4.3" y="-1" width="8.6" height="8.3" rx="2" fill="#74492c"/><g class="bulb" style="animation-delay:-'+(i*1.979%4.8)+'s"><circle cy="12" r="34" opacity=".62" fill="url(#halo)"/><ellipse rx="5.9" ry="8.4" cy="13" fill="url(#lamp)"/></g></g>'
 }
 svg.innerHTML='<defs><radialGradient id="halo"><stop stop-color="#ffce5b" stop-opacity=".91"/><stop offset="1" stop-color="#ffb43e" stop-opacity="0"/></radialGradient><radialGradient id="lamp" cx=".46" cy=".6" r=".64"><stop stop-color="#fffef2"/><stop offset=".62" stop-color="#ffefae"/><stop offset="1" stop-color="#ffbe51"/></radialGradient></defs><path d="'+d+'" stroke="#654930" stroke-width="3.7" fill="none"/><path d="'+d+'" stroke="#b9834f" stroke-width="1.25" fill="none"/>'+lamps
}
decorate()
if('ResizeObserver'in window)new ResizeObserver(decorate).observe($('lights'))
else addEventListener('resize',decorate)
for(const card of document.querySelectorAll('.choice')){
 const movie=card.querySelector('video'),open=card.querySelector('.primary')
 let active=false
 function stop(){
   active=false;movie.classList.remove('show');movie.pause()
 }
 function preview(){
   if(active||motion.matches||navigator.connection?.saveData)return
   active=true
   if(!movie.src)movie.src=movie.dataset.src
   movie.muted=true;movie.currentTime=0
   movie.play().then(()=>{if(active)movie.classList.add('show')}).catch(stop)
 }
 movie.addEventListener('ended',stop)
 card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')preview()})
 card.addEventListener('pointerleave',stop)
 open.addEventListener('focus',()=>{if(open.matches(':focus-visible'))preview()})
 open.addEventListener('blur',stop)
 addEventListener('pagehide',stop)
 motion.addEventListener?.('change',stop)
}
