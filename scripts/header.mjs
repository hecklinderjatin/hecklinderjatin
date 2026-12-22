import fs from 'node:fs'
import {fileURLToPath} from 'node:url'

// Fetch the calendar only. No repository names or commit details are requested.
async function fetchDays(){
  const token=process.env.GITHUB_TOKEN
  if(!token)throw Error('Set GITHUB_TOKEN or use --snapshot for the offline preview.')
  const query=`query($login:String!) {
    user(login:$login) {
      contributionsCollection {
        contributionCalendar {
          weeks { contributionDays { date contributionCount } }
        }
      }
    }
  }`
  const res=await fetch('https://api.github.com/graphql',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables:{login:'hecklinderjatin'}}),
    signal:AbortSignal.timeout(30000)
  })
  if(!res.ok)throw Error('GitHub returned '+res.status)
  const body=await res.json()
  if(body.errors?.length)throw Error(body.errors[0].message)
  return body.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
}
function snapshot(){
  const data=JSON.parse(fs.readFileSync(new URL('snapshot.json',import.meta.url)))
  return Array.from({length:367},(_,i)=>({
    date:new Date(Date.UTC(2025,11,21+i)).toISOString().slice(0,10),
    contributionCount:data[i%7][Math.floor(i/7)]||0
  }))
}
const days=process.argv.includes('--snapshot')?snapshot():await fetchDays()
if(days.length<365 || days.length>371) throw Error('Incomplete calendar. Keeping the existing banner.')
const endDate=new Date(days.at(-1).date+'T00:00:00Z')
const dateLabel=endDate.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).toUpperCase()
const size=365+endDate.getUTCDay()
const first=endDate.getTime()-(size-1)*86400000
const cells=[]
for(const {date,contributionCount:v} of days){
  const i=(Date.parse(date+'T00:00:00Z')-first)/86400000
  if(!Number.isInteger(i)||!Number.isInteger(v)||v<0||i>=size)throw Error('Invalid contribution day')
  if(i<0)continue
  if(cells.length && i!==cells.at(-1).i+1)throw Error('Discontinuous calendar')
  cells.push({x:58+17*Math.floor(i/7),y:153+17*(i%7),v,i})
}
if(!cells.some(p=>p.v))throw Error('Empty calendar. Keeping the existing banner.')
const sum=cells.reduce((s,p)=>s+p.v,0)
const noun=sum===1?"contribution":"contributions"
const active=cells.filter(p=>p.v)
const colors=['#24253e','#168253','#1eb965','#42e782','#b4ff91']
const level=v=>!v?0:v<=2?1:v<=6?2:v<=12?3:4
const dur=12
const start=3.16
let svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1000" height="328" viewBox="0 0 1000 328" role="img" aria-labelledby="title desc">
<title id="title">Jatin Singh • Build → Ship → Learn</title>
<desc id="desc">A purple snake collects green squares on Jatin's GitHub calendar. ${sum} ${noun} through ${dateLabel}.</desc>
<defs>
<linearGradient id="bg" x2=".9" y2="1"><stop stop-color="#101024"/><stop offset="1" stop-color="#080914"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#5a30c3" stop-opacity=".32"/><stop offset="1" stop-color="#37108e" stop-opacity="0"/></radialGradient>
<linearGradient id="letters" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#e2d7ff"/></linearGradient>
<linearGradient id="body" x2="0" y2="1"><stop stop-color="#d2b4ff"/><stop offset=".36" stop-color="#a372ff"/><stop offset="1" stop-color="#6c37da"/></linearGradient>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
<pattern id="mesh" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M0 34V0H34" stroke="#a18aff" stroke-opacity=".09" fill="none"/></pattern>
<clipPath id="frame"><rect width="1000" height="328" rx="20"/></clipPath>
<path id="star" d="M-2 -9H2V-3H4V-2H9V2H4V3H2V9H-2V3H-4V2H-9V-2H-4V-3H-2Z"/>
</defs>
<g clip-path="url(#frame)">
<rect width="1000" height="328" fill="url(#bg)"/>
<ellipse cx="500" cy="42" rx="508" ry="161" fill="url(#halo)"/>
<rect width="1000" height="139" fill="url(#mesh)"/>
`
const put=str=>svg+=str+'\n'
const glyphs={J:[31,2,2,2,2,18,12],A:[14,17,17,31,17,17,17],T:[31,4,4,4,4,4,4],I:[31,4,4,4,4,4,31],N:[17,25,25,21,19,19,17],S:[15,16,16,14,1,1,30],G:[15,16,16,23,17,17,14],H:[17,17,17,31,17,17,17]}
let x=252,d=''
for(const l of 'JATIN SINGH'){
 if(l===' '){x+=24;continue}
 glyphs[l].forEach((row,y)=>{for(let i=0;i<5;i++)if(row&(16>>i))d+='M'+(x+i*8)+' '+(30+y*8)+'h8v8h-8Z'})
 x+=48
}
put(`<path d="${d}" transform="translate(0 5)" fill="#6d3cce"/><path d="${d}" fill="url(#letters)"/>`)
put('<g font-family="ui-monospace,Consolas,monospace" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="3" fill="#c2abfc"><text x="382" y="121">BUILD</text><text x="500" y="121">SHIP</text><text x="618" y="121">LEARN</text><path d="M430 115h18m-6 -6 6 6 -6 6M552 115h18m-6 -6 6 6 -6 6" stroke="#57ebda" stroke-width="2.5" fill="none"/></g>')
for(const sign of [-1,1]){
 put(`<g transform="translate(500 0) scale(${sign} 1)">`)
 for(const [x,y,s,c] of [[302,56,1,'#a67cff'],[384,92,.7,'#5cf3cb'],[432,40,.43,'#ae93ff'],[352,32,.33,'#53dbf3'],[277,107,.33,'#ae93ff'],[446,111,.26,'#aa85ff']]){
 put(`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><use xlink:href="#star" filter="url(#glow)" opacity=".55"/><use xlink:href="#star"/><animate attributeName="opacity" values="1;.38;1" dur="3s" begin="-${x%31/10}s" repeatCount="indefinite"/></g>`)
 }
 for(const [x,y] of [[327,89],[354,68],[403,46],[459,79],[288,30],[410,119],[323,121]])put(`<rect x="${x}" y="${y}" width="3" height="3" fill="#9483d6"/>`)
 put('</g>')
}
// Visit the active cells in each week from the closest end of the column.
let route=[{x:-45,y:187},{x:45,y:187}]
for(let i=0;i<53;i++){
 const group=active.filter(p=>Math.floor(p.i/7)===i)
 if(!group.length)continue
 const last=route.at(-1)
 if(Math.abs(last.y-group[0].y)>Math.abs(last.y-group.at(-1).y))group.reverse()
 route.push(...group)
}
route.push({x:1100,y:route.at(-1).y})
// Round turns with a small quadratic corner and track distance for pickup timing.
let points=[],length=0
function add(x,y){if(points.length){const p=points.at(-1);length+=Math.hypot(p.x-x,p.y-y)}points.push({x,y})}
function near(p,b){const t=Math.min(.47,9/Math.hypot(b.x-p.x,b.y-p.y));return [p.x+t*(b.x-p.x),p.y+t*(b.y-p.y)]}
add(route[0].x,route[0].y)
for(let j=1;j<route.length-1;j++){
 const p=route[j],a=near(p,route[j-1]),b=near(p,route[j+1])
 for(let k=0;k<=10;k++){let t=k/10,u=1-t;add(u*u*a[0]+2*t*u*p.x+t*t*b[0],u*u*a[1]+2*t*u*p.y+t*t*b[1]);if(k===5)p.distance=length}
}
add(route.at(-1).x,route.at(-1).y)
const path='M'+points.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ')
put(`<defs><path id="route" d="${path}"/></defs>`)
let tiles=''
for(const {x,y} of cells) tiles+=`M${x-4} ${y-6.5}h8q2.5 0 2.5 2.5v8q0 2.5 -2.5 2.5h-8q-2.5 0 -2.5 -2.5v-8q0 -2.5 2.5 -2.5Z`
put(`<path d="${tiles}" fill="${colors[0]}"/>`)
for(const {x,y,v,distance} of active){
 const begin=((distance-10)*dur/length-start-dur).toFixed(4)
 const anim=(vals,keys)=>`<animate attributeName="opacity" values="${vals}" keyTimes="${keys}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`
 put(`<g transform="translate(${x} ${y})"><g fill="${colors[level(v)]}">${v>6?'<rect x="-7" y="-7" width="14" height="14" opacity=".42" filter="url(#glow)"/>':''}<rect x="-6.5" y="-6.5" width="13" height="13" rx="2.5"/>${anim('1;0;0;1;1','0;0.006;0.061;0.098;1')}</g><g opacity="0">${anim('0;1;0;0','0;0.006;0.029;1')}<path stroke="#8effd7" stroke-width="2.4" d="M-9 -9l-4 -4M9 9l4 4M-9 9l-4 4M9 -9l4 -4"/></g></g>`)
}
const motion=(dist,rot=false)=>`<animateMotion dur="${dur}s" begin="${(dist*dur/length-start-dur).toFixed(5)}s" repeatCount="indefinite" rotate="${rot?'auto':'0'}"><mpath xlink:href="#route"/></animateMotion>`
for(let j=14;j>0;j--){
 let r=(8.5-.026*j*j).toFixed(1)
 put(`<g>${motion(6*j)}<circle r="${+r+3}" fill="#7e3aff" opacity=".36" filter="url(#glow)"/><circle r="${r}" fill="${j%3===0?'#8850fa':'#a476ff'}"/><circle cy="-2" r="${r*.57}" fill="#c3a0ff" opacity=".65"/></g>`)
}
put(`<g>${motion(0,true)}<ellipse rx="16" ry="13" fill="#8a46ff" filter="url(#glow)"/><path d="M10 0h9l4 -3m-4 3 4 3" fill="none" stroke="#ff709e" stroke-width="2"><animate attributeName="opacity" values="0;0;1;1;0;0" dur=".75s" repeatCount="indefinite"/></path><rect x="-9" y="-11" width="23" height="22" rx="9" fill="url(#body)" stroke="#d3bcff" stroke-width="1.5"/><g fill="#130e29"><circle cx="6" cy="-5" r="3.7"/><circle cx="6" cy="5" r="3.7"/></g><g fill="#75ffff"><circle cx="7" cy="-5" r="2.1"/><circle cx="7" cy="5" r="2.1"/></g></g>`)
put(`<g font-family="ui-monospace,Consolas,monospace" font-size="15" fill="#aaaac7"><text x="51" y="301"><tspan fill="#65efaa" font-weight="bold">${sum}</tspan> ${noun} in the last year</text><text x="949" y="301" text-anchor="end">${dateLabel}</text></g>`)
put('</g><rect x="1" y="1" width="998" height="326" rx="19" fill="none" stroke="#45316e" stroke-width="2"/></svg>')
const offsets=[0]
for(let i=1;i<points.length;i++)offsets.push(offsets[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y))
function pose(dt,rot){
 const dist=((dt%dur+dur)%dur)/dur*length
 let i=offsets.findIndex((d,k)=>k>0&&d>=dist)
 if(i<1)i=points.length-1
 const u=(dist-offsets[i-1])/(offsets[i]-offsets[i-1])
 const a=points[i-1],b=points[i],x=a.x+u*(b.x-a.x),y=a.y+u*(b.y-a.y)
 return 'translate('+x.toFixed(2)+' '+y.toFixed(2)+')'+(rot?' rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')':'')
}
const idx=svg.indexOf('<g><animateMotion'),end=svg.indexOf('<g font-family',idx)
const snake=svg.slice(idx,end)
function moving(s,t){
 return s.replace(/<g><animateMotion dur="12s" begin="([^"]+)s" repeatCount="indefinite" rotate="([^"]+)">.*?<\/animateMotion>/g,(_,begin,rot)=>'<g transform="'+pose(t-Number(begin),rot==='auto')+'">')
}
const still=moving(snake,0).replace(/<animate .*?\/>/g,'')
const out=svg.slice(0,idx)+'<g><set attributeName="visibility" to="hidden" begin="0s" dur="indefinite"/>'+still+'</g><g visibility="hidden"><set attributeName="visibility" to="visible" begin="0s" dur="indefinite"/>'+snake+'</g>'+svg.slice(end)
fs.writeFileSync(fileURLToPath(new URL('../assets/snake-header.svg',import.meta.url)),out)
console.log('Updated calendar through',dateLabel,'with',sum,'contributions across',active.length,'active days.')
