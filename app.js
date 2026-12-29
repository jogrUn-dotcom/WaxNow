// WaxNow. Appen snakker direkte med databasen (Supabase). Tilgangsreglene ligger i schema.sql.
"use strict";
{
const $=s=>document.querySelector(s),app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const days=s=>{const[y,m,d]=s.split('-').map(Number),[a,b,c]=today().split('-').map(Number);return Math.round((Date.UTC(y,m-1,d)-Date.UTC(a,b-1,c))/864e5)};
const MND=['jan.','feb.','mars','april','mai','juni','juli','aug.','sep.','okt.','nov.','des.'];
const fdate=s=>/^\d{4}-\d\d-\d\d$/.test(s)?`${+s.slice(8)}. ${MND[s.slice(5,7)-1]||''} ${s.slice(0,4)}`:'Uten dato';
const season=s=>{if(!/^\d{4}-\d\d/.test(s))return'Uten dato';let y=+s.slice(0,4);if(+s.slice(5,7)<8)y--;return`Vinteren ${y}/${String(y+1).slice(2)}`};
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.').replace('−','-'));return isFinite(n)?n:null};
const deg=v=>{const n=num(v);return n==null?'–':(n>0?'+':n<0?'−':'')+String(Math.abs(n)).replace('.',',')+'°'};

// Datoer 2027 fra skiclassics.com, worldloppet.com, lillehammer.com og gotrail.run
const RACES=[
['Markatrimmen','2027-02-06','Bymarka, Trondheim','40 km'],
['Marcialonga','2027-01-31','Val di Fiemme og Fassa, Italia','70 km'],
['Grenaderløpet','2027-02-13','Nittedal–Asker','90 km'],
['Marka Rundt','2027-02-14','Bymarka, Trondheim','40 km'],
['Jizerská 50','2027-02-14','Bedřichov, Tsjekkia','50 km'],
['Holmenkollmarsjen','2027-02-20','Sørkedalen, Oslo',''],
['Vasaloppet','2027-03-07','Sälen–Mora, Sverige','90 km'],
['TurBirken','2027-03-19','Rena–Lillehammer','53 km'],
['Birkebeinerrennet','2027-03-20','Rena–Lillehammer','53 km'],
['Reistadløpet','2027-04-03','Troms','35 km'],
['Summit 2 Senja','2027-04-04','Senja','60 km']].sort((a,b)=>a[1]<b[1]?-1:1);
const SNOW=['Nysnø','Finkornet','Omdannet','Grovkornet','Kunstsnø','Kram','Våt snø','Is og skare'];
const FORE=['Hardt spor','Løst spor','Tørt','Fuktig','Vått','Isete','Blankt','Snøfokk','Skiftende'];
const WX=['Sol','Delvis skyet','Overskyet','Lett snø','Tett snø','Regn','Sludd','Tåke'];
const ZONE=['Kort','Middels','Lang','Uten (blanke ski)'];
const STYLE=['Klassisk','Staking','Skøyting'];
// Slipnavn og råd fra butikkenes egne sider, desember 2026
const SLIP=[
['Bull Ski & Kajakk','https://bullsuperski.no/blogg/slipene-som-gir-deg-sukse-i-skiloypa/',[['BSK 5','Skøyting og staking på kald, tørr snø'],['BSK 6','Allround på skøyting og staking, kaldslip på klassisk'],['BSK 7','Allround på klassisk, grov eller våt snø på skøyting og staking'],['BSK 8F','Skøyting og staking når snøen er svært våt eller grov'],['BSK 8','Klassisk på grov eller våt snø rundt null og varmere'],['BSK Zero','Tilbys på klassiske ski. Butikken oppgir ikke føre på siden']]],
['Oslo Sportslager','https://oslosportslager.no/LANGRENN-1/slip-og-prepp-6958/index.jsp',[['OS6','Klassisk, finkornet snø i streng kulde'],['OS7','Klassisk, bred slip som kan rilles mot null'],['OS7,5','Klassisk, hvitfin. Litt grovere enn blå, også til dekket klister'],['OS8','Klassisk, klisterføre fra −2 til +6'],['OS6s','Skøyting, tørr og finkornet snø fra omtrent −8 og kaldere'],['OS7s','Skøyting, allround'],['OS8s','Skøyting, 0 grader og varmere'],['OS 3.0','Staking, den fineste av de tre'],['OS 3.5','Staking, anbefalt til Vasaloppet og Birken i 2026'],['OS 4.0','Staking, den groveste av de tre']]],
['Milslukern','https://www.milslukern.no/langrenn/sliping',[['Milslukern Grønn','Omtrent −10 til −20, finkornet snø'],['Milslukern Blå','Allround rundt −5'],['Milslukern Zero','Føre er ikke hentet inn'],['Milslukern Hvitfin','Allround mot fuktigere føre, også langløp som blir våtere'],['Milslukern Hvit','Rundt 0 og litt fuktig'],['Milslukern Rød','Skikkelig vått føre']]],
['Braasport','https://braasport.no/produkter/utstyr/skismoring-og-prepp/slip-og-prepp/steinslip/steinslip-langrenn-klassisk/',[['Braa Grønn','Skøyting, ekstrem kulde og tørr snø'],['Braa Blå','Allround på skøyting, kald allround på klassisk'],['Braa Violett','Varm allround, mest valgt på klassisk'],['Braa Hvit','Litt finere varmslip, også felleski og zeroski'],['Braa Rød','Klister og vått føre']]],
['Foss Sport','https://www.foss-sport.no/foss-sport/146348/skiservice-slip-av-langrennski-vi-sliper-dine-langrennski',[['FS Blå','Kald natursnø, −2 til −15'],['FS Violett','Allround på kornete og fin snø'],['FS Hvit','Fuktig eller fallende snø rundt null'],['FS Rød','Fuktig og omdannet snø']]],
['NRP Sport','https://www.nrpsport.no/service/skiservice/skislip',[['NRP G3','Kald snø, gjerne under −10'],['NRP G25','Kalde forhold, ny i 2026'],['NRP B11','Allround'],['NRP B3','Allround, best på litt omdannet snø'],['NRP R1','Gjennomvåt snø og regn']]],
// Fabrikkslip: fjerde felt er forbeholdet som vises i appen
['Fischer','https://sapporo-skid.com/pdf/2026_catalogue/fischer.pdf',[['Fischer P5-1','Universal, +5 til −10, alle snøtyper'],['Fischer C1-1','Kald universal, under −5'],['Fischer P1-1','Nysnø, +3 til −5'],['Fischer P3-1','Våt nysnø, 0 og varmere'],['Fischer P3-2','Gammel våt snø, 0 og varmere'],['Fischer P3-3','Svært våt snø, fra +5'],['Fischer P5-0','Tørr og fin snø, 0 til −5'],['Fischer P5-9','Klassisk, gammel våt snø, 0 og varmere'],['Fischer P10-1','Tørr snø under 0'],['Fischer P11-2','Alle snøtyper, +2 til −8'],['Fischer P22-6','Overgangsslip, alle snøtyper, +5 til −5'],['Fischer C3-1','Kunstsnø under −5'],['Fischer C12-7','Finkornet snø, 0 til −10'],['Fischer DTG Plus','Dypere og grovere, for varmt og fuktig føre'],['Fischer DTG Cold','Flat og fin, for streng kulde og fin snø'],['Fischer DTG Plus Coarse','Den groveste, over 0 på grov og våt snø']],'Dagens katalog bruker DTG Plus, Cold og Plus Coarse. Føret for P- og C-kodene kommer fra forhandlere og er ikke bekreftet av Fischer.'],
['Madshus','http://vikersundlangrenn.no/wp-content/uploads/2018/09/Madshus-slip-2018.pdf',[['Madshus M61F','Kaldslip, luft fra omtrent −1 og kaldere'],['Madshus M61','Universal, luft omtrent +2 til −6'],['Madshus M63','Varmslip, luft +1 og varmere']],'Fra slipmenyen for 2017/18. Nyere ski kan ha andre koder.'],
['Atomic','',[['Atomic AC3','Kald (C for cold)'],['Atomic AM8','Middels (M for medium)'],['Atomic AW9','Varm (W for warm)']],'Kodene er fra en forhandler, 2025/26. Temperaturer er ikke funnet.'],
['Salomon','https://albertamastersassociation.com/salomon-s-lab-select-factory-order/',[['Salomon SL22','Universal, 0 til −15']],'Gjelder S/LAB med universalspenn.'],
['Rossignol','',[['Rossignol Universal 2.0','Universal. Temperaturer er ikke funnet']],'Oppgitt av forhandlere for X-ium Premium.']];
const FAB=6;
const ALLSLIP=SLIP.flatMap(b=>b[2].map(x=>x[0])),shopOf=v=>(SLIP.find(b=>b[2].some(x=>x[0]===v))||[''])[0];
// Felt: navn, dato, sted, distanse, arrangør, id (bare egne renn), nettside, notat
const own2=r=>[r.name,r.date,r.place,r.dist,r.org,r.id,r.url,r.note];
const races=()=>[...S.races.map(own2),...RACES.filter(r=>!S.races.some(o=>o.name.toLowerCase()===r[0].toLowerCase()&&o.date===r[1]))].sort((a,b)=>a[1]<b[1]?-1:1);
const raceBy=n=>{n=n.trim().toLowerCase();const l=races().filter(r=>r[0].toLowerCase()===n);return l.find(r=>r[1]>=today())||l[l.length-1]};

const str=v=>typeof v==='string'||typeof v==='number'?String(v).slice(0,3000):'';
const arr=v=>Array.isArray(v)?v.slice(0,30):[];
const lay=v=>arr(v).map(l=>({p:str(l&&l.p),n:str(l&&l.n)}));
const KEYS=['id','race','org','date','place','dist','style','tAir','tEnd','tSnow','hum','wx','wind','ski','zone','zoneN','slip','rill','rGlid','rFeste','again','res','note','src','wnote'];
const norm=(o,id)=>{o=o&&typeof o==='object'?o:{};const e={};for(const k of KEYS)e[k]=str(o[k]);if(id)e.id=id;e.snow=arr(o.snow).map(str);e.fore=arr(o.fore).map(str);e.auto=arr(o.auto).map(str);e.glid=lay(o.glid);e.feste=lay(o.feste);e.share=o.share===true;return e};
const blank=()=>norm({id:uid(),style:'Klassisk',glid:[{}],feste:[{}]});

const S={tipcat:'Proff',tipOpen:'',auth:'inn',code:'',shops:[],allShops:[],ov:null,hasCode:true,blocked:false,user:'',races:[],rc:null,rid:'',shop:null,tab:'logg',view:'',logs:[],skis:[],shared:[],tips:[],me:null,owner:false,ready:false,loadErr:false,q:'',group:'Vinter',find:{t:-5,snow:[]},draft:null,tip:null,sk:null,open:null,race:''};
let busy=false;

const zoneW={Kort:[128,186],Middels:[120,196],Lang:[108,208]};
const tcol=t=>t==null?'var(--wx)':t<=-10?'var(--w0)':t<=-3?'var(--w1)':t<=0?'var(--w2)':'var(--w3)';
const temp=e=>num(e.tSnow)??num(e.tAir);
let sid=0;
function ski(e,hero){
 const i='s'+sid++,t=temp(e),z=(e.style==='Staking'||e.style==='Skøyting'||/^Uten/.test(e.zone))?null:(zoneW[e.zone]||zoneW.Middels);
 const base=hero?'#fff':'var(--line)',glide=hero?'#dbe4ff':'light-dark(#b9c3e6,#3b4788)',kick=hero?'#ff4a38':tcol(t);
 return `<svg class="ski" viewBox="0 0 320 30" aria-hidden="true"><defs><clipPath id="${i}"><path d="M4 16Q4 8 14 8L286 10Q304 10 316 2Q318 1 318 4Q308 23 288 23L14 24Q4 24 4 16Z"/></clipPath></defs><g clip-path="url(#${i})"><rect width="320" height="30" fill="${glide}"/>${z?`<rect x="${z[0]}" width="${z[1]-z[0]}" height="30" fill="${kick}"/>`:''}<rect y="15.4" width="292" height="1.6" fill="${base}"/><rect y="21" width="320" height="4" fill="#0a1030" opacity=".18"/></g></svg>`}
const wax=l=>l.filter(x=>x.p).map(x=>x.p+(x.n?` (${x.n})`:'')).join(' + ');
const toast=(m)=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,4200)};
const chips=(k,opts,sel)=>`<div class="chips" data-chips="${k}">${opts.map(o=>`<button type="button" data-v="${esc(o)}" aria-pressed="${[].concat(sel).includes(o)}">${esc(o)}</button>`).join('')}</div>`;

function card(e,src,extra){
 return `<button class="log" data-open="${esc(src+':'+(e.key||e.id))}"><span class="t"><span><h3>${esc(e.race||'Uten navn')}</h3><span class="mute small">${fdate(e.date)}${e.by!==undefined?` · ${esc(e.name)}`:''}${days0(e)}</span></span><span class="num" style="color:${tcol(temp(e))}">${deg(temp(e))}<small>${num(e.tSnow)!=null?'snø':'luft'}</small></span></span>${ski(e)}
 <p><b>Glid:</b> ${esc(wax(e.glid)||'ikke ført')}</p><p><b>Feste:</b> ${esc(wax(e.feste)||(e.style==='Klassisk'?'ikke ført':'uten feste'))}</p>
 <p class="mute small">${esc([...e.snow,...e.fore].join(', '))}${e.rGlid||e.rFeste?`${e.snow.length||e.fore.length?' · ':''}${[e.rGlid&&'glid '+e.rGlid+'/5',e.rFeste&&'feste '+e.rFeste+'/5'].filter(Boolean).map(esc).join(', ')}`:''}${extra?' · '+esc(extra):''}</p></button>`}
const days0=e=>/^\d{4}-\d\d-\d\d$/.test(e.date)&&days(e.date)>0?' · planlagt':'';

const TABS=[['logg','Logg','M5 4h14v16H5zM9 9h6M9 13h6'],['fore','Likt føre','M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M15.5 15.5L21 21'],['delt','Felles','M8.5 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7M2 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2.500 1 4 3 4 5.500'],['tips','Smøretips','M6 8h12v12H6zM8 8V4h8v4M9 13h6'],['ski','Mine ski','M7 21V6q0-3 2.500-3v18zM14 21V6q0-3 2.500-3v18z']];
$('#tabs').innerHTML=TABS.map(t=>`<button data-tab="${t[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[2]}"/></svg>${t[1]}</button>`).join('');

function render(top){if(top)S.shop=null;
 document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===S.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 const p=[...new Set([...S.logs,...S.shared].flatMap(e=>[...e.glid,...e.feste].map(l=>l.p)).filter(Boolean))].sort();
 $('#products').innerHTML=p.map(x=>`<option value="${esc(x)}">`).join('');
 $('#racelist').innerHTML=[...new Set(races().map(r=>r[0]))].map(n=>`<option value="${esc(n)}">`).join('');
 app.innerHTML=S.view==='raceform'?vRaceForm():S.view==='race'?vRace():S.view==='form'?vForm():S.view==='detail'?vDetail():S.view==='tip'?vTip():S.view==='tipdetail'?vTipDetail():S.view==='admin'?vAdmin():S.view==='konto'?vKonto():S.view==='auth'?vAuth():S.view==='code'?vCode():S.view==='skiform'?vSkiForm():({logg:vLogg,fore:vFore,delt:vDelt,tips:vTips,ski:vSki})[S.tab]();
 if(top)scrollTo(0,0)}
// Nye data tegnes bare når ingen skjema er åpne eller felt i bruk
const refresh=()=>{if(['form','tip','skiform','raceform','auth','code','konto'].includes(S.view))return;if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return lists();render()};
const lists=()=>{if($('#list'))$('#list').innerHTML=S.tab==='logg'?logList():S.tab==='fore'?foreList():S.tab==='delt'?sharedList():S.tab==='tips'&&!S.view?tipList(S.tips.filter(t=>isV(t)===(S.tipcat==='Proff')).sort((a,b)=>b.ts-a.ts),S.tipcat==='Proff'):''};
const go=(tab,view='')=>{S.tab=tab;S.view=view;render(1)};

function vLogg(){
 const all=races(),next=all.filter(r=>r[1]>=today()),old=all.filter(r=>r[5]&&r[1]<today()).reverse(),n=next[0],d=n?days(n[1]):0;
 return `<div class="hero"><div class="wrap"><div class="top"><span class="brand">WaxNow</span><button data-konto>${S.me?esc(S.user||'Min konto'):'Logg inn'}</button></div>
 <h1>${n?`${esc(n[0])} ${d===0?'er i dag':d===1?'er i morgen':`om ${d} dager`}`:'Hva smurte du med?'}</h1>${ski({zone:'Lang',style:'Klassisk'},1)}
 <button class="btn" data-new>Logg et renn</button></div></div>
 <div class="wrap"><section style="padding-bottom:0"><h2>Kommende renn</h2>${next.length+old.length?`<div class="races">${[...next,...old].map(r=>`<button ${r[5]?`data-race="${esc(r[5])}"`:`data-new="${esc(r[0])}"`}><b>${esc(r[0])}</b><span class="small mute">${fdate(r[1])}${r[3]?'<br>'+esc(r[3]):''}${r[5]?`<br>Lagt til av deg${r[1]<today()?', gått':''}`:''}</span></button>`).join('')}</div>`:''}<p style="margin-top:12px"><button class="btn alt" data-racenew>Legg til renn</button></p></section>
 <section><h2 style="margin-bottom:14px">Mine renn</h2>${S.logs.length?`<div class="f"><label for="q">Søk</label><input id="q" type="search" placeholder="Renn, smurning, ski eller føre" value="${esc(S.q)}"></div>${chips('group',['Vinter','Renn','Snøtype','Slip'],S.group)}`:''}
 <div id="list">${logList()}</div>${S.logs.length?'<p style="margin-top:22px"><button class="btn alt" data-csv>Last ned loggen (CSV)</button></p>':''}</section></div>`}
function logList(){
 if(!S.logs.length)return !S.me?`<div class="empty"><h3>Logg inn for å lagre renn</h3><p>Du trenger bare brukernavn og passord. Smøretips og delte renn kan alle lese.</p><button class="btn" data-konto>Logg inn eller lag bruker</button></div>`:S.ready?`<div class="empty"><h3>Loggen er tom</h3><p>Legg inn et renn, gjerne et gammelt du husker. Neste gang føret ligner, finner du oppskriften igjen under Likt føre.</p><button class="btn" data-new>Logg det første rennet</button></div>`:S.loadErr?'':'<p class="mute" style="padding:20px 0">Henter loggen …</p>';
 const q=S.q.toLowerCase().trim(),hit=S.logs.filter(e=>!q||q.split(/\s+/).every(w=>JSON.stringify([e.race,e.org,e.place,e.snow,e.fore,e.glid,e.feste,e.note,e.ski,e.slip,shopOf(e.slip),e.date,e.wx,e.zone,e.zoneN]).toLowerCase().includes(w))).sort((a,b)=>a.date<b.date?1:-1);
 if(!hit.length)return '<p class="mute" style="padding:20px 0">Ingen renn passer søket.</p>';
 const g=new Map();for(const e of hit)for(const k of S.group==='Vinter'?[season(e.date)]:S.group==='Renn'?[e.race||'Uten navn']:S.group==='Slip'?[e.slip||'Ikke ført']:e.snow.length?e.snow:['Ikke ført']){if(!g.has(k))g.set(k,[]);g.get(k).push(e)}
 return [...g].map(([k,v])=>`<div class="season"><h2>${esc(k)}</h2><span class="mute">${v.length} renn</span></div>${v.map(e=>card(e,'m')).join('')}`).join('')}

function vFore(){return `<div class="head"><div class="wrap"><h1>Likt føre</h1><p>Still inn forholdene, så får du det som ble brukt sist det var omtrent slik.</p></div></div>
 <div class="wrap"><section><div class="f"><label for="ft">Snøtemperatur <span class="num" id="ftv" style="font-size:34px;margin-left:8px">${deg(S.find.t)}</span></label><input id="ft" type="range" min="-25" max="8" value="${S.find.t}" aria-describedby="ftv"></div>
 <span class="lab">Snøtype</span>${chips('fsnow',SNOW,S.find.snow)}<div id="list">${foreList()}</div></section></div>`}
function score(e){const t=temp(e);if(t==null)return null;const d=t-S.find.t,o=S.find.snow.length?S.find.snow.filter(s=>e.snow.includes(s)).length/S.find.snow.length:1;return{d,s:Math.max(0,1-Math.abs(d)/9)*.6+o*.4,o}}
function foreList(){
 const all=[...S.logs.filter(e=>wax(e.glid)||wax(e.feste)).map(e=>({e,src:'m'})),...S.shared.filter(e=>e.by!==S.me).map(e=>({e,src:'s'}))].map(x=>({...x,m:score(x.e)})).filter(x=>x.m&&Math.abs(x.m.d)<=8&&(x.m.o>0)).sort((a,b)=>b.m.s-a.m.s).slice(0,12);
 const tips=S.tips.filter(t=>{const a=num(t.from),b=num(t.to);if(a==null&&b==null)return false;const lo=Math.min(a??b,b??a),hi=Math.max(a??b,b??a);return S.find.t>=lo&&S.find.t<=hi&&(!S.find.snow.length||!t.snow.length||t.snow.some(s=>S.find.snow.includes(s)))});
 return `<div class="season"><h2>Nærmest i loggene</h2><span class="mute">${all.length} renn</span></div>${all.length?all.map(({e,src,m})=>card(e,src,Math.abs(m.d)<.5?'samme temperatur':`${String(Math.round(Math.abs(m.d))).replace('.',',')}° ${m.d>0?'varmere':'kaldere'}`)).join(''):'<p class="mute" style="padding:18px 0">Ingen loggede renn innenfor 8 grader med denne snøtypen ennå.</p>'}${tips.length?`<div class="season"><h2>Smøretips for føret</h2></div>${tips.map(tipCard).join('')}`:''}`}

function vDelt(){const rs=[...new Set(S.shared.map(e=>e.race).filter(Boolean))].sort();
 return `<div class="head"><div class="wrap"><h1>Hva brukte de andre?</h1><p>Renn som skiløpere har valgt å dele i etterkant.</p></div></div><div class="wrap"><section>${rs.length?`<label for="fr">Renn</label><select id="fr"><option value="">Alle renn</option>${rs.map(r=>`<option ${r===S.race?'selected':''}>${esc(r)}</option>`).join('')}</select>`:''}<div id="list">${sharedList()}</div></section></div>`}
function sharedList(){const l=S.shared.filter(e=>!S.race||e.race===S.race).sort((a,b)=>a.date<b.date?1:-1);
 return l.length?l.map(e=>card(e,'s')).join(''):`<div class="empty"><h3>Ingen har delt ennå</h3><p>Slå på «Del med alle» når du logger et renn. Alt annet i loggen din er privat.</p><button class="btn" data-new>Logg et renn</button></div>`}

const okurl=u=>/^https:\/\/[^\s]+$/i.test(u);
// Proff = tipset er publisert av et medlem av en godkjent butikk. Databasen håndhever dette.
const isV=t=>!!t.shop;
const who=t=>esc(isV(t)?t.firm:t.name);
const canTip=t=>isV(t)?S.shops.some(s=>s.id===t.shop):t.by===S.me;
const cond=t=>[t.from||t.to?(t.from&&t.to?`${deg(t.from)} til ${deg(t.to)}`:deg(t.from||t.to)):'',...t.snow].filter(Boolean).map(esc).join(' · ');
function tipCard(t){return `<button class="log" data-tip="${esc(t.by+'|'+t.id)}"><h3>${isV(t)?who(t):esc(t.race||'Alle renn')}</h3><span class="tag ${isV(t)?'ok':''}">${isV(t)?'Proff · '+esc(t.race||'Alle renn'):'Løpertips fra '+who(t)}</span><p class="mute small">${[cond(t),t.date?fdate(t.date):'','oppdatert '+when(t.ts)].filter(Boolean).join(' · ')}</p><p>${esc(t.text.length>110?t.text.slice(0,110).trimEnd()+' …':t.text)}</p></button>`}
const tipAt=k=>S.tips.find(t=>t.by+'|'+t.id===k);
function vTipDetail(){const t=tipAt(S.tipOpen);if(!t){S.view='';return S.tab==='fore'?vFore():vTips()}const pr=t.prod.filter(p=>p.p);
 return `<div class="head"><div class="wrap"><button class="btn alt" data-back style="margin-bottom:18px">Tilbake</button><h1>${esc(t.race||'Alle renn')}</h1><p>${isV(t)?'Profftips fra ':'Løpertips fra '}${who(t)}</p></div></div><div class="wrap"><section><p class="mute">${[cond(t),t.date?fdate(t.date):''].filter(Boolean).join(' · ')}</p><p style="margin:12px 0 20px;white-space:pre-line;overflow-wrap:anywhere">${esc(t.text)}</p>
 ${pr.length?`<h2>Produkter</h2><ul style="padding-left:20px">${pr.map(p=>`<li style="padding:6px 0">${okurl(p.n)?`<a href="${esc(p.n)}" target="_blank" rel="noopener noreferrer nofollow">${esc(p.p)}</a>`:esc(p.p)}</li>`).join('')}</ul>`:''}
 <p class="small mute" style="margin-bottom:18px">Oppdatert ${when(t.ts)}</p><div class="row">${canTip(t)?`<button class="btn alt" data-tipedit="${esc(t.id)}">Rediger</button>`:''}${canTip(t)||S.owner?`<button class="btn alt" data-tipdel="${esc(t.by+'|'+t.id)}">Slett</button>`:''}${S.me&&!canTip(t)?`<button class="btn alt" data-report="tip:${esc(t.id)}">Rapporter</button>`:''}</div></section></div>`}

const when=ts=>{const m=Math.round((Date.now()-ts)/6e4);if(m<1)return'nå';if(m<60)return`for ${m} min siden`;if(m<1440)return`for ${Math.round(m/60)} t siden`;const d=new Date(ts);return`${d.getDate()}. ${MND[d.getMonth()]}`};
const page=(h,p,b,back=1)=>`<div class="head"><div class="wrap">${back?'<button class="btn alt" data-back style="margin-bottom:18px">Tilbake</button>':''}<h1>${h}</h1>${p?`<p>${p}</p>`:''}</div></div><div class="wrap"><section>${b}</section></div>`;
const pin=(id,l,ac,o='')=>`<div class="f"><label for="${id}">${l}</label><input id="${id}" type="password" autocomplete="${ac}" ${o} required></div>`;
const uin=`<div class="f"><label for="a-user">Brukernavn</label><input id="a-user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" required></div>`;
function vAuth(){const a=S.auth;return page({inn:'Logg inn',ny:'Lag bruker',glemt:'Glemt passord'}[a],{inn:'',ny:'Du trenger ikke e-post. Bruk gjerne et brukernavn som ikke er ditt fulle navn.',glemt:'Bruk gjenopprettingskoden du fikk da du laget brukeren.'}[a],
 `<form id="authform">${uin}${a==='glemt'?`<div class="f"><label for="a-code">Gjenopprettingskode</label><input id="a-code" autocomplete="off" autocapitalize="characters" required></div>`:''}${pin('a-pass',a==='inn'?'Passord':a==='ny'?'Passord, minst 8 tegn':'Nytt passord, minst 8 tegn',a==='inn'?'current-password':'new-password',a==='inn'?'':'minlength="8" maxlength="72"')}
 ${a==='ny'?'<label class="tick f"><input type="checkbox" id="a-ok" required><span>Jeg har lest <a href="personvern.html" target="_blank" rel="noopener">personvernerklæringen</a></span></label>':''}<button class="btn" id="save">${{inn:'Logg inn',ny:'Lag bruker',glemt:'Bytt passord'}[a]}</button></form>
 <div class="row" style="margin-top:26px">${a!=='inn'?'<button class="btn alt" data-auth="inn">Jeg har bruker</button>':'<button class="btn alt" data-auth="ny">Lag ny bruker</button>'}${a!=='glemt'?'<button class="btn alt" data-auth="glemt">Glemt passord</button>':''}</div>`)}
function vCode(){return page('Ta vare på koden','Den er den eneste måten å få tilbake kontoen på hvis du glemmer passordet.',`<div class="codebox">${esc(S.code)}</div><p class="mute" style="margin-bottom:18px">Lagre den i et passordprogram eller skriv den ned. Den vises bare nå, og en ny kode gjør den gamle ugyldig.</p><div class="row"><button class="btn" data-codeok>Jeg har lagret koden</button><button class="btn alt" data-copycode>Kopier</button></div>`,0)}
function vKonto(){return page(esc(S.user||'Min konto'),S.blocked?'Kontoen er sperret for å publisere. Din egen logg virker som før.':'',`
 ${S.hasCode?'':'<div class="empty" style="margin:0 0 26px"><h3>Du mangler gjenopprettingskode</h3><p>Uten den er kontoen tapt hvis du glemmer passordet.</p><button class="btn" data-newcode>Lag kode</button></div>'}
 ${S.owner?'<div class="f"><button class="btn" data-admin>Administrer WaxNow</button></div>':''}
 <h2>Butikk</h2>${S.shops.map(s=>`<article class="tip"><h3>${esc(s.name)}</h3><p>Du kan publisere profftips for butikken.</p><p class="small mute">${s.members.map(m=>esc(m.username)).join(', ')}</p><div class="row"><button class="btn alt" data-shopcode="${esc(s.id)}">Lag kode til kollega</button>${s.members.map(m=>`<button class="btn alt" data-unmember="${esc(s.id+'|'+m.id)}">${m.id===S.me?'Forlat butikken':'Fjern '+esc(m.username)}</button>`).join('')}</div></article>`).join('')}
 <form id="shopform" style="margin:14px 0 30px"><label for="a-shop">Har du fått en butikkode?</label><div class="row"><input id="a-shop" autocomplete="off" autocapitalize="characters" style="flex:1 1 200px;width:auto" required><button class="btn alt" id="save">Koble til</button></div></form>
 <h2>Loggen din</h2><div class="row" style="margin:14px 0"><button class="btn alt" data-csv>Last ned (CSV)</button></div><div class="f"><label for="csvin">Hent inn renn fra en CSV-fil fra WaxNow</label><input id="csvin" type="file" accept=".csv,text/csv"></div>
 <h2 style="margin-top:30px">Sikkerhet</h2><form id="passform" style="margin-top:14px">${pin('a-new','Nytt passord, minst 8 tegn','new-password','minlength="8" maxlength="72"')}<button class="btn alt">Bytt passord</button></form>
 <div class="row" style="margin:20px 0 30px"><button class="btn alt" data-newcode>Lag ny gjenopprettingskode</button><button class="btn alt" data-logout>Logg ut</button></div>
 <h2>Slett konto</h2><p class="mute" style="margin:8px 0 14px">Sletter brukeren, loggen, skiene og alt du har delt. Det kan ikke angres.</p><button class="btn alt" data-delme>Slett konto</button><p style="margin-top:26px"><a href="personvern.html">Personvern</a></p>`)}
function vAdmin(){const o=S.ov;if(!o)return page('Administrer','','<p class="mute">Henter …</p>');return page('Administrer',`${o.users} brukere. Bare du ser denne siden.`,`
 <h2>Butikker</h2><form id="newshop" style="margin:14px 0"><div class="g"><div class="w h"><label for="n-name">Butikkens navn</label><input id="n-name" maxlength="60" required autocomplete="off"></div><div class="w h"><label for="n-url">Nettside</label><input id="n-url" inputmode="url" placeholder="https://" autocomplete="off"></div></div><button class="btn" id="save">Legg til og lag kode</button></form>
 ${o.shops.map(s=>`<article class="tip"><h3>${esc(s.name)}</h3><p class="small mute">${s.tips} tips · ${s.members.length?s.members.map(m=>esc(m.username)).join(', '):'ingen har brukt koden ennå'}</p><div class="row"><button class="btn alt" data-shopcode="${esc(s.id)}">Ny kode</button>${s.members.map(m=>`<button class="btn alt" data-unmember="${esc(s.id+'|'+m.id)}">Fjern ${esc(m.username)}</button>`).join('')}<button class="btn alt" data-delshop="${esc(s.id)}">Slett butikk</button></div></article>`).join('')}
 <div class="season"><h2>Rapportert</h2><span class="mute">${o.reports.length}</span></div>${o.reports.map(x=>`<article class="tip"><h3>${esc(x.username)}</h3><p class="small mute">${x.kind==='tip'?'Smøretips':'Delt renn'} · ${x.n} rapporter${x.hidden?' · skjult':''}</p><p>${esc(String(x.data.text||x.data.note||x.data.race||'').slice(0,400))}</p>${x.reasons?`<p class="small mute">Grunn: ${esc(x.reasons)}</p>`:''}<div class="row"><button class="btn alt" data-mod="${esc(x.kind+'|'+x.target+'|0')}">Behold</button><button class="btn alt" data-mod="${esc(x.kind+'|'+x.target+'|1')}">Skjul</button><button class="btn alt" data-block="${esc(x.author)}|1">Sperr bruker</button></div></article>`).join('')||'<p class="mute" style="padding:14px 0">Ingenting venter.</p>'}
 ${o.blocked.length?`<div class="season"><h2>Sperret</h2></div>${o.blocked.map(u=>`<article class="tip"><h3>${esc(u.username)}</h3><button class="btn alt" data-block="${esc(u.id)}|0">Opphev sperring</button></article>`).join('')}`:''}`)}
function vTips(){const pro=S.tipcat==='Proff',l=S.tips.filter(t=>isV(t)===pro).sort((a,b)=>b.ts-a.ts);
 return `<div class="head"><div class="wrap"><h1>Smøretips</h1><p>${pro?'Råd fra butikker og andre som tilbyr smøretjenester til skirenn.':'Råd fra andre skiløpere som bruker appen.'}</p></div></div><div class="wrap"><section>${chips('tipcat',['Proff','Løpertips'],S.tipcat)}
 <div class="row" style="margin-top:18px">${pro?(S.shops.length?'<button class="btn" data-tipnew="pro">Legg inn profftips</button>':''):'<button class="btn" data-tipnew="">Del et løpertips</button>'}</div>
 <div id="list">${tipList(l,pro)}</div></section></div>`}
const tipList=(l,pro)=>l.length?l.map(tipCard).join(''):`<div class="empty"><h3>${pro?'Ingen profftips ennå':'Ingen løpertips ennå'}</h3><p style="margin-bottom:0">${pro?'Her kommer råd per renn med temperatur, snøtype og produktlenker. Jobber du i en butikk med butikkode, kobler du deg til under kontoen din.':'Del hva du ville smurt med til et renn eller et bestemt føre. Tipset dukker også opp under Likt føre når forholdene passer.'}</p></div>`;
const tipNorm=(o,id,by)=>{o=o&&typeof o==='object'?o:{};return{id,by,shop:o.shop||'',firm:str(o.firm),name:str(o.name),race:str(o.race),from:str(o.from),to:str(o.to),date:str(o.date),text:str(o.text),snow:arr(o.snow).map(str),prod:lay(o.prod),ts:+o.ts||0}};

const inp=(k,l,o={})=>`<div class="${o.c||''}"><label for="f-${k}">${l}</label><input id="f-${k}" data-k="${k}" value="${esc(o.v)}" type="${o.t||'text'}" ${o.a||''} autocomplete="off"></div>`;
const tin=(k,l,v,au)=>`<div><label for="f-${k}">${l}</label><div class="deg"><button type="button" data-sign="${k}" aria-label="Bytt fortegn på ${l.toLowerCase()}">±</button><input id="f-${k}" data-k="${k}" inputmode="decimal" value="${esc(v)}" class="${au?'autof':''}" autocomplete="off"></div></div>`;
const sel=(k,l,opts,v,c='')=>`<div class="${c}"><label for="f-${k}">${l}</label><select id="f-${k}" data-k="${k}"><option value="">Velg</option>${[...new Set([...opts,v].filter(Boolean))].map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
const layers=(k,l,a,b)=>`<div id="L-${k}">${l.map((x,i)=>`<div class="layer"><div><input id="f-${k}-${i}-p" data-l="${k},${i},p" list="${k==='prod'?'':'products'}" value="${esc(x.p)}" placeholder="${a}" aria-label="${a} ${i+1}" autocomplete="off"><input id="f-${k}-${i}-n" data-l="${k},${i},n" value="${esc(x.n)}" placeholder="${b}" aria-label="${b} ${i+1}" autocomplete="off"></div><button type="button" class="x" data-rm="${k},${i}" aria-label="Fjern rad ${i+1}">×</button></div>`).join('')}<button type="button" class="btn alt" data-add="${k}">${k==='prod'?'Legg til produkt':'Legg til lag'}</button></div>`;
const rate=(k,v)=>`<div class="rate" data-chips="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-v="${n}" aria-pressed="${v==n}" aria-label="${n} av 5">${n}</button>`).join('')}</div>`;
const slipDesc=v=>{for(const b of SLIP)for(const x of b[2])if(x[0]===v)return x[1];return''};
const mine=()=>[...new Set([...S.logs,...S.skis].map(e=>e.slip).filter(v=>v&&!ALLSLIP.includes(v)))].sort();
function slipBox(v){const own=mine(),shop=S.shop??(shopOf(v)||(own.includes(v)?'Egne':'')),b=SLIP.find(x=>x[0]===shop),l=b?b[2].map(x=>x[0]):shop==='Egne'?own:[];
 return `<div id="slipbox"><label for="shop">Slip</label><select id="shop"><option value="">Velg butikk eller skimerke</option>${[['Butikker',SLIP.slice(0,FAB)],['Fabrikkslip',SLIP.slice(FAB)]].map(g=>`<optgroup label="${g[0]}">${g[1].map(x=>`<option ${x[0]===shop?'selected':''}>${esc(x[0])}</option>`).join('')}</optgroup>`).join('')}${own.length?`<option value="Egne" ${shop==='Egne'?'selected':''}>Egne slip jeg har skrevet inn</option>`:''}</select>${l.length?`<div class="chips" style="margin-top:12px">${l.map(x=>`<button type="button" data-slip="${esc(x)}" aria-pressed="${x===v}">${esc(b?.[3]?x.replace(b[0]+' ',''):x)}</button>`).join('')}</div>`:''}<p class="small mute" id="slipd" style="margin-top:10px">${esc(slipDesc(v))}</p>${b&&(b[1]||b[3])?`<p class="small">${b[3]?`<span class="mute">${esc(b[3])}</span> `:''}${b[1]?`<a href="${b[1]}" target="_blank" rel="noopener noreferrer">${b[3]?'Se kilden':'Se slipene hos '+esc(b[0])}</a>`:''}</p>`:''}</div>`}
const slipField=v=>`<div class="f">${slipBox(v)}<div style="margin-top:12px"><label for="f-slip">Eller skriv inn slip selv</label><input id="f-slip" data-k="slip" value="${esc(v)}" placeholder="F.eks. et annet verksted" autocomplete="off"></div></div>`;
const slipSync=()=>{const v=cur().slip;document.querySelectorAll('[data-slip]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.slip===v));if($('#slipd'))$('#slipd').textContent=slipDesc(v)};
const slipDraw=()=>{if($('#slipbox'))$('#slipbox').outerHTML=slipBox(cur().slip)};
const zoneField=(z,n)=>`<div class="f"><span class="lab">Trykksone</span>${chips('zone',ZONE,z)}<div style="margin-top:12px"><label for="f-zoneN">Eller beskriv trykksonen selv</label><input id="f-zoneN" data-k="zoneN" value="${esc(n||'')}" placeholder="F.eks. 38 cm foran og 20 cm bak" autocomplete="off"></div></div>`;
function vForm(){const e=S.draft,A=k=>e.auto.includes(k),have=S.logs.some(l=>l.id===e.id);
 return `<div class="head"><div class="wrap"><h1>${have?'Rediger renn':'Logg et renn'}</h1><p>Bare rennet og datoen må være med. Resten kan du fylle på etterpå.</p></div></div><div class="wrap"><section><form id="form">
 <h2>Rennet</h2><div class="g">${inp('race','Renn',{v:e.race,c:'h w',a:'list="racelist" placeholder="F.eks. Marcialonga"'})}${inp('date','Dato',{v:e.date,t:'date',c:'h w'})}${inp('place','Sted',{v:e.place,c:'h w'})}${inp('org','Arrangør',{v:e.org,c:'h w'})}${inp('dist','Distanse',{v:e.dist,c:'h w'})}</div><div class="f">${chips('style',STYLE,e.style)}</div>
 <h2>Vær</h2>${`<div class="auto"><p id="wmsg">${e.wnote?esc(e.wnote):'Hent lufttemperatur, fuktighet, vind og vær for sted og dato. Feltene du har fylt ut selv, blir ikke endret.'}${okurl(e.src)?` <a href="${esc(e.src)}" target="_blank" rel="noopener noreferrer">Se kilden</a>`:''}</p><button type="button" class="btn alt" id="wbtn">Hent vær automatisk</button></div>`}
 <div class="g">${tin('tAir','Luft ved start',e.tAir,A('tAir'))}${tin('tEnd','Luft ved mål',e.tEnd,A('tEnd'))}${tin('tSnow','Snøtemperatur',e.tSnow,A('tSnow'))}${inp('hum','Fuktighet %',{v:e.hum,a:'inputmode="numeric"'})}${sel('wx','Vær',WX,e.wx,'h')}${inp('wind','Vind',{v:e.wind,c:'h',a:'placeholder="F.eks. 4 m/s"'})}</div>
 <h2>Snø og føre</h2><div class="f"><span class="lab">Snøtype</span>${chips('snow',SNOW,e.snow)}</div><div class="f"><span class="lab">Føreforhold</span>${chips('fore',FORE,e.fore)}</div>
 <h2>Ski</h2>${S.skis.length?`<div class="f"><label for="pick">Hent fra Mine ski</label><select id="pick"><option value="">Velg par</option>${S.skis.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></div>`:''}<div class="g">${inp('ski','Skipar',{v:e.ski,c:'w'})}</div>${zoneField(e.zone,e.zoneN)}${slipField(e.slip)}<div class="g">${inp('rill','Håndstruktur (rill)',{v:e.rill,c:'w',a:'placeholder="F.eks. 2 mm rett på bakski"'})}</div>
 <h2>Glid</h2><div class="f">${layers('glid',e.glid,'Produkt','Detaljer, f.eks. temperatur på jern')}</div>
 <div id="festebox" ${e.style==='Klassisk'?'':'hidden'}><h2>Feste</h2><div class="f">${layers('feste',e.feste,'Produkt','Detaljer, f.eks. 3 tynne lag')}</div></div>
 <h2>Etter rennet</h2><div class="g"><div class="w h"><span class="lab">Glid, 1–5</span>${rate('rGlid',e.rGlid)}</div><div class="w h"><span class="lab">Feste, 1–5</span>${rate('rFeste',e.rFeste)}</div></div>
 <div class="f"><span class="lab">Ville du smurt likt igjen?</span>${chips('again',['Ja','Med justering','Nei'],e.again)}</div><div class="g">${inp('res','Tid eller plassering',{v:e.res,c:'w'})}</div>
 <div class="f"><label for="f-note">Kommentar</label><textarea id="f-note" data-k="note" placeholder="Hva fungerte, og hva ville du endret?">${esc(e.note)}</textarea></div>
 ${S.me?`<label class="tick"><input type="checkbox" id="f-share" data-k="share" ${e.share?'checked':''}><span>Del med alle, også kommentaren. Brukernavnet ditt vises</span></label>`:''}
 <div class="save"><button class="btn" id="save">Lagre renn</button><button type="button" class="btn alt" data-cancel>Avbryt</button></div></form></section></div>`}

const find=k=>{const i=k.indexOf(':'),s=k.slice(0,i),id=k.slice(i+1);return s==='m'?S.logs.find(e=>e.id===id):S.shared.find(e=>e.key===id)};
function vDetail(){const e=S.open&&find(S.open);if(!e){S.view='';return({logg:vLogg,fore:vFore,delt:vDelt}[S.tab]||vLogg)()}
 const mine=S.open[0]==='m',r=[['Arrangør',e.org],['Glid',wax(e.glid)],['Feste',wax(e.feste)],['Ski',e.ski],['Trykksone',[e.zone,e.zoneN].filter(Boolean).join(', ')],['Slip',e.slip],['Håndstruktur',e.rill],['Stilart',e.style],['Luft ved start',e.tAir&&deg(e.tAir)],['Luft ved mål',e.tEnd&&deg(e.tEnd)],['Snøtemperatur',e.tSnow&&deg(e.tSnow)],['Fuktighet',e.hum&&e.hum+' %'],['Vær',e.wx],['Vind',e.wind],['Snøtype',e.snow.join(', ')],['Føre',e.fore.join(', ')],['Karakter glid',e.rGlid&&e.rGlid+' av 5'],['Karakter feste',e.rFeste&&e.rFeste+' av 5'],['Smurt likt igjen',e.again],['Resultat',e.res],['Kommentar',e.note]].filter(x=>x[1]);
 return `<div class="head"><div class="wrap"><button class="btn alt" data-back style="margin-bottom:18px">Tilbake</button><h1>${esc(e.race||'Uten navn')}</h1><p>${[fdate(e.date),e.place,e.dist].filter(Boolean).map(esc).join(' · ')}</p></div></div><div class="wrap"><section>${ski(e)}<dl style="margin:18px 0 24px">${r.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
 <div class="row">${mine?'<button class="btn" data-edit>Rediger</button>':''}<button class="btn ${mine?'alt':''}" data-copy>Bruk som mal</button>${mine?'<button class="btn alt" data-del>Slett</button>':S.me&&e.by!==S.me?`<button class="btn alt" data-report="log:${esc(e.key)}">Rapporter</button>`:''}</div></section></div>`}

function vRaceForm(){const x=S.rc;return `<div class="head"><div class="wrap"><h1>${S.races.some(o=>o.id===x.id)?'Rediger renn':'Legg til renn'}</h1><p>Rennet kommer i din egen liste og fyller ut loggen når du velger det.</p></div></div><div class="wrap"><section><form id="raceform"><div class="g">${inp('name','Navn på renn',{v:x.name,c:'w h',a:'required'})}${inp('date','Dato',{v:x.date,t:'date',c:'w h',a:'required'})}${inp('org','Arrangør',{v:x.org,c:'w h',a:'placeholder="F.eks. klubb eller skilag"'})}${inp('place','Sted',{v:x.place,c:'w h'})}${inp('dist','Distanse',{v:x.dist,c:'w h',a:'placeholder="F.eks. 42 km"'})}${inp('url','Nettside',{v:x.url,c:'w h',a:'inputmode="url" placeholder="https://"'})}</div><div class="f"><label for="f-note">Notat</label><textarea id="f-note" data-k="note" placeholder="F.eks. starttid, løypeprofil eller påmeldingsfrist">${esc(x.note)}</textarea></div><div class="save"><button class="btn" id="save">Lagre renn</button><button type="button" class="btn alt" data-cancel>Avbryt</button></div></form></section></div>`}
function vRace(){const x=S.races.find(o=>o.id===S.rid);if(!x){S.view='';return vLogg()}const l=[['Dato',fdate(x.date)],['Arrangør',x.org],['Sted',x.place],['Distanse',x.dist],['Notat',x.note]].filter(a=>a[1]);
 return `<div class="head"><div class="wrap"><button class="btn alt" data-back style="margin-bottom:18px">Tilbake</button><h1>${esc(x.name)}</h1></div></div><div class="wrap"><section><dl style="margin-bottom:20px">${l.map(a=>`<dt>${a[0]}</dt><dd>${esc(a[1])}</dd>`).join('')}</dl>${okurl(x.url)?`<p style="margin-bottom:20px"><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Åpne nettsiden</a></p>`:''}<div class="row"><button class="btn" data-newid="${esc(x.id)}">Logg dette rennet</button><button class="btn alt" data-raceedit>Rediger</button><button class="btn alt" data-racedel>Slett</button></div></section></div>`}

function vTip(){const t=S.tip;return `<div class="head"><div class="wrap"><h1>${t.shop?'Profftips':'Løpertips'}</h1><p>Synlig for alle som bruker appen.</p></div></div><div class="wrap"><section><form id="tipform"><div class="g">${!t.saved&&S.shops.length?`<div class="w h"><label for="f-shop">Publiser som</label><select id="f-shop" data-k="shop"><option value="">Meg selv (løpertips)</option>${S.shops.map(f=>`<option value="${esc(f.id)}" ${f.id===t.shop?'selected':''}>${esc(f.name)}</option>`).join('')}</select></div>`:''}${inp('race','Renn (tomt for alle)',{v:t.race,c:'w h',a:'list="racelist"'})}${tin('from','Fra temperatur',t.from)}${tin('to','Til temperatur',t.to)}${inp('date','Gjelder dato',{v:t.date,t:'date',c:'w h'})}</div>
 <div class="f"><span class="lab">Snøtype</span>${chips('snow',SNOW,t.snow)}</div><div class="f"><label for="f-text">Råd</label><textarea id="f-text" data-k="text" required>${esc(t.text)}</textarea></div><div class="f"><span class="lab">Produkter</span>${layers('prod',t.prod,'Produktnavn','https://lenke til produktet')}</div><div class="save"><button class="btn" id="save">Publiser tips</button><button type="button" class="btn alt" data-cancel>Avbryt</button></div></form></section></div>`}

function vSki(){return `<div class="head"><div class="wrap"><h1>Mine ski</h1><p>Lagre parene én gang, så hentes trykksone og slip rett inn i loggen.</p></div></div><div class="wrap"><section><button class="btn" data-skinew>Legg til ski</button>${S.skis.map(s=>{const n=S.logs.filter(e=>e.ski===s.name);return `<article class="tip"><h3>${esc(s.name)}</h3>${ski({zone:s.zone,style:s.style})}<p>${[s.style,s.len&&s.len+' cm',(s.zone||s.zoneN)&&'trykksone '+[s.zone.toLowerCase(),s.zoneN].filter(Boolean).join(', '),s.slip&&'slip '+s.slip].filter(Boolean).map(esc).join(' · ')}</p>${s.note?`<p class="mute">${esc(s.note)}</p>`:''}<p class="small mute">${n.length?`Brukt i ${n.length} renn`:'Ikke brukt i loggen ennå'}</p><div class="row"><button class="btn alt" data-skiedit="${esc(s.id)}">Rediger</button><button class="btn alt" data-skidel="${esc(s.id)}">Slett</button></div></article>`}).join('')||'<div class="empty"><h3>Ingen ski lagt inn</h3><p style="margin-bottom:0">Gi hvert par et navn du kjenner igjen, for eksempel «Kaldski» eller «Klisterski».</p></div>'}</section></div>`}
function vSkiForm(){const s=S.sk;return `<div class="head"><div class="wrap"><h1>Skipar</h1></div></div><div class="wrap"><section><form id="skiform"><div class="g">${inp('name','Navn, merke og modell',{v:s.name,c:'w h',a:'required'})}${inp('len','Lengde (cm)',{v:s.len,a:'inputmode="numeric"'})}</div><div class="f"><span class="lab">Stilart</span>${chips('style',STYLE,s.style)}</div>${zoneField(s.zone,s.zoneN)}${slipField(s.slip)}<div class="f"><label for="f-note">Notat</label><textarea id="f-note" data-k="note" placeholder="F.eks. sist slipt, spenn, best på kaldt føre">${esc(s.note)}</textarea></div><div class="save"><button class="btn" id="save">Lagre ski</button><button type="button" class="btn alt" data-cancel>Avbryt</button></div></form></section></div>`}

const cur=()=>S.view==='form'?S.draft:S.view==='tip'?S.tip:S.view==='skiform'?S.sk:S.view==='raceform'?S.rc:null;
const keep=()=>{try{S.draft?localStorage.setItem('waxnow-utkast',JSON.stringify(S.draft)):localStorage.removeItem('waxnow-utkast')}catch{}};
const put=(k,v)=>{const o=cur();o[k]=v;const f=$('#f-'+k);if(f)f.value=v;keep()};
function newLog(race,id){S.draft=blank();const r=id?races().find(x=>x[5]===id):race&&raceBy(race);if(r)Object.assign(S.draft,{race:r[0],date:r[1],place:r[2],dist:r[3],org:r[4]||''});S.view='form';render(1);keep()}
const fail=e=>{console.warn(e);toast(e?.msg||(e?.net?'Ingen kontakt med nettet. Prøv igjen når du har dekning.':'Kunne ikke lagre. Prøv igjen.'))};
const needLogin=()=>{if(S.me)return false;S.auth='inn';S.view='auth';render(1);toast('Logg inn først. Utkastet ditt er tatt vare på.');return true};
const strip=o=>{const c={...o};for(const k of['id','by','key','name','share','auto'])delete c[k];return c};
const saveItem=(kind,o)=>api('/rest/v1/items?on_conflict=user_id,id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:{id:o.id,kind,data:o}});
const delItem=id=>api(`/rest/v1/items?user_id=eq.${S.me}&id=eq.${encodeURIComponent(id)}`,{method:'DELETE'});
const putLog=e=>api('/rest/v1/logs?on_conflict=user_id,id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:{id:e.id,data:{...strip(e),auto:e.auto},shared:!!e.share}});
const twice=(b,f)=>{if(b.dataset.sure)return f();b.dataset.sure=1;const t=b.textContent;b.textContent='Trykk igjen for å slette';setTimeout(()=>{delete b.dataset.sure;b.textContent=t},3500)};
async function saveLog(b){const e=JSON.parse(JSON.stringify(S.draft));if(!e.race.trim()||!e.date){toast('Fyll inn renn og dato.');$(!e.race.trim()?'#f-race':'#f-date').focus();return}
 if(needLogin())return;
 e.glid=e.glid.filter(l=>l.p||l.n);e.feste=e.style==='Klassisk'?e.feste.filter(l=>l.p||l.n):[];
 b.disabled=true;b.textContent='Lagrer …';
 try{await putLog(e)}catch(x){b.disabled=false;b.textContent='Lagre renn';return fail(x)}
 S.logs=S.logs.filter(l=>l.id!==e.id);
 if(!S.logs.some(l=>l.id===e.id))S.logs.push(norm(e));S.draft=null;S.open='m:'+e.id;S.tab='logg';S.view='detail';keep();render(1);toast('Rennet er lagret.');cache();loadPublic()}

// Posisjon for renn der stedet i listen ikke er ett enkelt navn: [breddegrad, lengdegrad] nær start
const POS={'Markatrimmen':[63.41,10.26],'Marka Rundt':[63.41,10.26],'Marcialonga':[46.38,11.66],'Grenaderløpet':[60.06,10.87],'Jizerská 50':[50.79,15.14],'Holmenkollmarsjen':[60.02,10.62],'Vasaloppet':[61.16,13.26],'TurBirken':[61.13,11.37],'Birkebeinerrennet':[61.13,11.37],'Reistadløpet':[69.06,18.54],'Summit 2 Senja':[69.23,17.98]};
const wcode=c=>c<=1?'Sol':c===2?'Delvis skyet':c===3?'Overskyet':c<=48?'Tåke':[56,57,66,67].includes(c)?'Sludd':[75,86].includes(c)?'Tett snø':(c>=71&&c<=77)||c===85?'Lett snø':'Regn';
const getJSON=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw{code:r.status};return r.json()};
async function weather(b){const e=S.draft;if(busy)return;if(!e.date||!(e.place||e.race))return toast('Fyll inn sted og dato først.');
 const d=days(e.date),m=$('#wmsg');if(d>14){m.textContent=`Rennet er om ${d} dager. Varselet finnes fra omtrent to uker før.`;return}
 busy=true;b.disabled=true;b.textContent='Henter vær …';
 try{const known=RACES.find(r=>r[0]===e.race&&(!e.place||r[2]===e.place)),pos=known&&POS[known[0]];let la,lo,navn;
  if(pos)[la,lo]=pos,navn=known[2];else{const q=(e.place||e.race).split(/[,–/]| og /)[0].trim(),g=(await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language=no&format=json&name='+encodeURIComponent(q))).results?.[0];
   if(!g){m.textContent=`Fant ikke stedet «${q}». Prøv nærmeste tettsted.`;return}la=g.latitude;lo=g.longitude;navn=[g.name,g.admin1,g.country].filter(Boolean).join(', ')}
  const host=d<-7?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast';
  const h=(await getJSON(`${host}?latitude=${la}&longitude=${lo}&start_date=${e.date}&end_date=${e.date}&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=auto`)).hourly;
  if(S.draft!==e)return;const t=(k,i)=>h?.[k]?.[i],f=v=>v==null?null:String(Math.round(v*10)/10).replace('.',',');
  const w={tAir:f(t('temperature_2m',8)),tEnd:f(t('temperature_2m',13)),hum:t('relative_humidity_2m',8)==null?null:String(Math.round(t('relative_humidity_2m',8))),wx:t('weather_code',8)==null?null:wcode(t('weather_code',8)),wind:t('wind_speed_10m',8)==null?null:Math.round(t('wind_speed_10m',8))+' m/s'};
  let n=0;for(const k in w){if(w[k]==null||(e[k]&&!e.auto.includes(k)))continue;e[k]=w[k];if(!e.auto.includes(k))e.auto.push(k);n++}
  e.src='https://open-meteo.com/';e.wnote=n?`${d>0?'Varsel':'Beregnet vær'} for ${navn}, kl. 8 og 13. Tallene er fra en værmodell og kan avvike i løypa. Snøtemperatur må du måle selv.`:'Fant ingen nye værdata. Fyll inn det du husker.';
  if(S.view==='form'){const y=scrollY;render();scrollTo(0,y);keep()}
 }catch(x){console.warn(x);if(m.isConnected)m.textContent='Klarte ikke å hente været. Fyll inn selv, eller prøv igjen.'}
 finally{busy=false;const w=$('#wbtn');if(w){w.disabled=false;w.textContent='Hent vær automatisk'}}}

document.addEventListener('submit',async ev=>{ev.preventDefault();const b=$('#save');if(b?.disabled&&ev.target.id!=='passform')return;if(ev.target.id==='form')return saveLog(b);
 const id=ev.target.id;if(id==='authform')return doAuth(b);if(id==='passform')return doPass();
 if(needLogin())return;b.disabled=true;
 try{if(ev.target.id==='raceform'){const x={...S.rc};for(const k in x)x[k]=String(x[k]).trim();if(!x.name||!x.date){b.disabled=false;return toast('Fyll inn navn og dato.')}if(/^www\.|^http:\/\//i.test(x.url))x.url='https://'+x.url.replace(/^http:\/\//i,'');if(x.url&&!okurl(x.url)){b.disabled=false;return toast('Nettsiden må begynne med https://')}
  await saveItem('race',x);S.races=[...S.races.filter(o=>o.id!==x.id),x];S.rc=null;S.rid=x.id;go('logg','race');toast('Rennet er lagt til.')}
 else if(id==='shopform'){const n=await rpc('redeem_shop_code',{p_code:$('#a-shop').value});await status();S.tipcat='Proff';go('tips');return toast('Du kan nå publisere for '+n+'.')}
 else if(id==='newshop'){const u=$('#n-url').value.trim(),n=$('#n-name').value.trim();if(u&&!okurl(u)){b.disabled=false;return toast('Nettsiden må begynne med https://')}const c=await rpc('admin_create_shop',{p_name:n,p_url:u});S.ov=await rpc('admin_overview');render();return shopCode(c)}
 else if(ev.target.id==='skiform'){const s={...S.sk};if(!s.name.trim())throw 0;await saveItem('ski',s);S.skis=[...S.skis.filter(x=>x.id!==s.id),s];S.sk=null;go('ski');toast('Skiene er lagret.')}
 else{const t=JSON.parse(JSON.stringify(S.tip));t.prod=t.prod.filter(p=>p.p);if(t.prod.some(p=>p.n&&!okurl(p.n))){b.disabled=false;return toast('Produktlenker må begynne med https://')}const data={};for(const k of['race','from','to','date','text','snow','prod'])data[k]=t[k];if(t.saved)await api('/rest/v1/tips?id=eq.'+t.id,{method:'PATCH',prefer:'return=representation',body:{data}}).then(r=>{if(!r.length)throw{msg:'Du kan ikke endre dette tipset.'}});else await api('/rest/v1/tips',{method:'POST',body:{shop_id:t.shop||null,data}});S.tipcat=t.shop?'Proff':'Løpertips';await loadPublic();S.tip=null;go('tips');toast('Tipset er publisert.')}keep()}catch(x){b.disabled=false;fail(x)}});

document.addEventListener('input',ev=>{const t=ev.target,o=cur();
 if(t.id==='q'){S.q=t.value;return lists()}if(t.id==='ft'){S.find.t=+t.value;$('#ftv').textContent=deg(S.find.t);return lists()}
 if(!o)return;if(t.dataset.l){const[k,i,p]=t.dataset.l.split(',');o[k][i][p]=t.value;return keep()}
 const k=t.dataset.k;if(!k)return;o[k]=t.type==='checkbox'?t.checked:t.value;if(o.auto&&o.auto.includes(k)){o.auto=o.auto.filter(x=>x!==k);t.classList.remove('autof')}
 if(k==='slip')slipSync();
 if(S.view==='form'&&k==='race'){const r=raceBy(t.value);if(r){if(!o.org&&r[4])put('org',r[4]);if(!o.date)put('date',r[1]);if(!o.place)put('place',r[2]);if(!o.dist)put('dist',r[3])}}keep()});
document.addEventListener('change',ev=>{const t=ev.target;if(t.id==='fr'){S.race=t.value;lists()}
 if(t.id==='shop'){S.shop=t.value;slipDraw();$('#shop').focus();return}
 if(t.id==='csvin'){const f=t.files[0];if(f)importCSV(f).catch(x=>{console.warn(x);toast(x?.msg||'Filen kunne ikke leses.')});t.value='';return}
 if(t.id==='pick'){const s=S.skis.find(x=>x.id===t.value);if(s){put('ski',s.name);put('slip',s.slip);put('zoneN',s.zoneN);S.shop=null;slipDraw();S.draft.zone=s.zone;$('[data-chips=zone]').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===s.zone));keep()}}});

document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.slip){put('slip',cur().slip===d.slip?'':d.slip);return slipSync()}
 const c=b.closest('[data-chips]');if(c&&d.v){const k=c.dataset.chips,v=d.v;
  if(k==='tipcat'){S.tipcat=v;return render()}if(k==='group'){S.group=v}else if(k==='fsnow'){const a=S.find.snow;a.includes(v)?a.splice(a.indexOf(v),1):a.push(v);b.setAttribute('aria-pressed',a.includes(v));return lists()}
  else{const o=cur();if(Array.isArray(o[k])){o[k]=o[k].includes(v)?o[k].filter(x=>x!==v):[...o[k],v];b.setAttribute('aria-pressed',o[k].includes(v));return keep()}o[k]=o[k]===v&&k!=='style'?'':v;keep()}
  c.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===(k==='group'?S.group:cur()[k])));if(k==='group')lists();if(k==='style'&&$('#festebox'))$('#festebox').hidden=v!=='Klassisk';return}
 if(d.tab){if(S.view==='form'&&S.draft)toast('Utkastet er tatt vare på. Trykk Logg et renn for å fortsette.');S.view='';go(d.tab);return poll()}
 if('new'in d){let o=null;try{o=JSON.parse(localStorage.getItem('waxnow-utkast'))}catch{}if(!d.new&&(S.draft||o)){S.draft=S.draft||norm(o);S.view='form';return render(1)}return newLog(d.new)}
 if(d.open){S.open=d.open;S.view='detail';return render(1)}
 if('back'in d)return go(S.tab);
 if('cancel'in d){const v=S.view;S.tip=S.sk=S.rc=null;if(v==='form')S.draft=null;S.view='';keep();return go(v==='tip'?'tips':v==='skiform'?'ski':S.tab)}
 if('edit'in d){S.draft=norm(find(S.open));for(const k of['glid','feste'])if(!S.draft[k].length)S.draft[k]=[{p:'',n:''}];S.view='form';render(1);return keep()}
 if('copy'in d){const e=find(S.open),n=norm({...blank(),style:e.style,ski:S.open[0]==='m'?e.ski:'',zone:e.zone,zoneN:e.zoneN,slip:e.slip,rill:e.rill,glid:e.glid.length?e.glid:[{}],feste:e.feste.length?e.feste:[{}]});S.draft=n;S.view='form';render(1);keep();return toast('Smurning og ski er kopiert. Velg nytt renn.')}
 if('del'in d)return twice(b,async()=>{const e=find(S.open);try{await api(`/rest/v1/logs?user_id=eq.${S.me}&id=eq.${encodeURIComponent(e.id)}`,{method:'DELETE'});S.logs=S.logs.filter(l=>l.id!==e.id);S.shared=S.shared.filter(l=>!(l.by===S.me&&l.id===e.id));cache();go('logg');toast('Rennet er slettet.')}catch(x){fail(x)}});
 if(d.add){const o=cur();o[d.add].push({p:'',n:''});redo(d.add);$(`#f-${d.add}-${o[d.add].length-1}-p`).focus();return keep()}
 if(d.rm){const[k,i]=d.rm.split(',');cur()[k].splice(+i,1);redo(k);return keep()}
 if(d.sign){const v=String(cur()[d.sign]||'').replace('−','-');put(d.sign,v.startsWith('-')?v.slice(1):'-'+v);return $('#f-'+d.sign).focus()}
 if(b.id==='wbtn')return weather(b);
 if('racenew'in d){S.rc={id:uid(),name:'',date:'',org:'',place:'',dist:'',url:'',note:''};S.view='raceform';return render(1)}
 if(d.race){S.rid=d.race;S.view='race';return render(1)}
 if(d.newid)return newLog('',d.newid);
 if('raceedit'in d){S.rc={...S.races.find(x=>x.id===S.rid)};S.view='raceform';return render(1)}
 if('racedel'in d)return twice(b,async()=>{try{await delItem(S.rid);S.races=S.races.filter(x=>x.id!==S.rid);go('logg');toast('Rennet er fjernet fra listen. Loggen er ikke endret.')}catch(x){fail(x)}});
 if('skinew'in d){S.sk={id:uid(),name:'',len:'',slip:'',style:'Klassisk',zone:'',zoneN:'',note:''};S.view='skiform';return render(1)}
 if(d.skiedit){S.sk={...S.skis.find(s=>s.id===d.skiedit)};S.view='skiform';return render(1)}
 if(d.skidel)return twice(b,async()=>{try{await delItem(d.skidel);S.skis=S.skis.filter(s=>s.id!==d.skidel);render()}catch(x){fail(x)}});
 if('tipnew'in d){if(needLogin())return;S.tip=tipNorm({prod:[{}],shop:d.tipnew?S.shops[0].id:''},'',S.me);S.view='tip';return render(1)}
 if(d.tip){S.tipOpen=d.tip;S.view='tipdetail';return render(1)}
 if('konto'in d){S.auth='inn';S.view=S.me?'konto':'auth';render(1);if(S.me)status().then(()=>S.view==='konto'&&!/INPUT/.test(document.activeElement?.tagName)&&render()).catch(()=>{});return}
 if(d.auth){S.auth=d.auth;return render(1)}
 if('codeok'in d){S.code='';return go('logg')}
 if('copycode'in d)return navigator.clipboard.writeText(S.code).then(()=>toast('Koden er kopiert.')).catch(()=>toast('Marker koden og kopier selv.'));
 if('newcode'in d)return rpc('new_recovery_code').then(c=>{S.code=c;S.hasCode=true;S.view='code';render(1)}).catch(fail);
 if('logout'in d)return logout();
 if('delme'in d)return twice(b,()=>rpc('delete_account').then(()=>{logout(1);toast('Kontoen er slettet.')}).catch(fail));
 if('admin'in d){S.view='admin';S.ov=null;render(1);return rpc('admin_overview').then(o=>{S.ov=o;if(S.view==='admin')render()}).catch(fail)}
 const again=()=>Promise.all([status(),S.owner&&S.view==='admin'?rpc('admin_overview').then(o=>S.ov=o):0,loadPublic()]).then(()=>render());
 if(d.shopcode)return rpc('shop_new_code',{p_shop:d.shopcode}).then(shopCode).catch(fail);
 if(d.unmember)return twice(b,()=>{const[a,u]=d.unmember.split('|');return rpc('shop_remove_member',{p_shop:a,p_user:u}).then(again).catch(fail)});
 if(d.delshop)return twice(b,()=>rpc('admin_delete_shop',{p_shop:d.delshop}).then(again).catch(fail));
 if(d.mod){const[k,t,h]=d.mod.split('|');return rpc('admin_report',{p_kind:k,p_target:t,p_hide:h==='1'}).then(again).catch(fail)}
 if(d.block){const[u,on]=d.block.split('|');return rpc('admin_block',{p_user:u,p_on:on==='1'}).then(again).catch(fail)}
 if(d.report){const i=d.report.indexOf(':');return rpc('report',{p_kind:d.report.slice(0,i),p_target:d.report.slice(i+1),p_reason:''}).then(()=>{b.disabled=true;b.textContent='Rapportert'}).catch(fail)}
 if(d.tipedit){S.tip=JSON.parse(JSON.stringify(S.tips.find(t=>t.id===d.tipedit)));S.tip.saved=1;if(!S.tip.prod.length)S.tip.prod=[{p:'',n:''}];S.view='tip';return render(1)}
 if(d.tipdel)return twice(b,()=>{const[u,id]=d.tipdel.split('|');return api('/rest/v1/tips?id=eq.'+id,{method:'DELETE'}).then(()=>{S.tips=S.tips.filter(t=>!(t.by===u&&t.id===id));go('tips');toast('Tipset er slettet.')}).catch(fail)});
 if('csv'in d){const H=CSVK,N=['Dato','Renn','Arrangør','Sted','Distanse','Stilart','Luft start','Luft mål','Snøtemperatur','Fuktighet','Vær','Vind','Snøtype','Føre','Ski','Trykksone','Trykksone, egne mål','Slip','Håndstruktur','Glid','Feste','Karakter glid','Karakter feste','Smurt likt igjen','Resultat','Kommentar'];
  const q=v=>{v=String(v??'');if(/^[=+@]|^-(?!\d)/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const blob=new Blob(['\ufeff'+[N,...[...S.logs].sort((a,b)=>a.date<b.date?-1:1).map(e=>H.map(k=>k==='glid'||k==='feste'?wax(e[k]):Array.isArray(e[k])?e[k].join(', '):e[k]))].map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='waxnow-logg.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
});
const redo=k=>{const o=cur(),T={glid:['Produkt','Detaljer, f.eks. temperatur på jern'],feste:['Produkt','Detaljer, f.eks. 3 tynne lag'],prod:['Produktnavn','https://lenke til produktet']}[k];$('#L-'+k).outerHTML=layers(k,o[k],...T)};

const note=m=>{$('#notet').textContent=m||'';$('#note').hidden=!m};

const CSVK=['date','race','org','place','dist','style','tAir','tEnd','tSnow','hum','wx','wind','snow','fore','ski','zone','zoneN','slip','rill','glid','feste','rGlid','rFeste','again','res','note'];
// Leser CSV-filen appen selv lager, også fra versjonen inne i Claude
async function importCSV(f){if(needLogin())return;if(f.size>5e6)throw{msg:'Filen er for stor.'};
 const s=(await f.text()).replace(/^\ufeff/,''),rows=[];let c='',row=[],q=false;
 for(let i=0;i<s.length;i++){const x=s[i];if(q){if(x==='"'){if(s[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"')q=true;else if(x===';'){row.push(c);c=''}else if(x==='\n'){row.push(c.replace(/\r$/,''));rows.push(row);row=[];c=''}else c+=x}
 if(c||row.length){row.push(c);rows.push(row)}
 if(rows[0]?.[0]!=='Dato'||rows[0].length!==CSVK.length)throw{msg:'Dette ser ikke ut som en CSV-fil fra WaxNow.'};
 const wl=v=>v?v.split(' + ').map(x=>{const m=/^(.*?)(?: \((.*)\))?$/.exec(x);return{p:m[1],n:m[2]||''}}):[],li=v=>v?v.split(', '):[];let n=0;
 for(const r of rows.slice(1)){if(!r[0]||!r[1])continue;const o={};CSVK.forEach((k,i)=>{const v=(r[i]||'').replace(/^'(?=[=+@-])/,'');o[k]=k==='glid'||k==='feste'?wl(v):k==='snow'||k==='fore'?li(v):v});
  if(S.logs.some(l=>l.date===o.date&&l.race===o.race))continue;const e=norm(o,uid());await putLog(e);S.logs.push(e);n++}
 cache();go('logg');toast(n?`${n} renn er hentet inn.`:'Alle rennene lå inne fra før.')}

// ---------- Innlogging og database ----------
const C=window.WAXNOW||{},URL0=String(C.SUPABASE_URL||'').replace(/\/+$/,''),KEY=C.SUPABASE_KEY||'';
let ses=null,refreshing=null;try{ses=JSON.parse(localStorage.getItem('waxnow-okt'))}catch{}
const setSes=s=>{ses=s?{a:s.access_token,r:s.refresh_token,exp:Date.now()+(s.expires_in||3600)*1000,id:s.user?.id||ses?.id}:null;try{ses?localStorage.setItem('waxnow-okt',JSON.stringify(ses)):localStorage.removeItem('waxnow-okt')}catch{}};
async function raw(path,{method='GET',body,prefer,token}={}){let res;const h={apikey:KEY};if(token)h.Authorization='Bearer '+token;if(body!==undefined)h['Content-Type']='application/json';if(prefer)h.Prefer=prefer;
 try{res=await fetch(URL0+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)})}catch{throw{net:1}}
 const t=await res.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
 if(!res.ok)throw{status:res.status,code:j?.error_code||j?.code,msg:j?.code==='P0001'?j.message:j?.code==='23505'?'Finnes allerede.':'',raw:j};return j}
// Flere faner kan fornye samtidig: les økten på nytt før den kastes
async function token(){if(!ses)return null;if(ses.exp-Date.now()>60000)return ses.a;
 refreshing??=(async()=>{try{const l=JSON.parse(localStorage.getItem('waxnow-okt'));if(l&&l.exp-Date.now()>60000){ses=l;return}}catch{}
  const old=ses.r;try{setSes(await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:old}}))}catch(e){if(e.net||e.status>=500||e.status===429)throw e;
   let l=null;try{l=JSON.parse(localStorage.getItem('waxnow-okt'))}catch{}if(l&&l.r!==old)ses=l;else{logout(1);throw{msg:'Du er logget ut. Logg inn på nytt.'}}}})().finally(()=>refreshing=null);
 await refreshing;return ses?.a}
const api=async(p,o={})=>raw(p,{...o,token:await token()});
const rpc=(f,b={})=>api('/rest/v1/rpc/'+f,{method:'POST',body:b});
const mail=u=>u+'@'+C.LOGIN_DOMAIN;
async function doAuth(b){const u=$('#a-user').value.trim().toLowerCase(),p=$('#a-pass').value,a=S.auth;
 if(!/^[a-z0-9_-]{3,20}$/.test(u))return toast('Brukernavnet må ha 3–20 tegn: a–z, tall, bindestrek eller understrek.');
 b.disabled=true;try{
  if(a==='glemt'){const c=await raw('/rest/v1/rpc/reset_password',{method:'POST',body:{p_username:u,p_code:$('#a-code').value,p_password:p}});S.code=c}
  if(a==='ny'){const s=await raw('/auth/v1/signup',{method:'POST',body:{email:mail(u),password:p}});if(!s?.access_token)throw{msg:'Brukeren er laget, men innlogging feilet. Eieren må slå av «Confirm email» i Supabase.'};setSes(s)}
  else setSes(await raw('/auth/v1/token?grant_type=password',{method:'POST',body:{email:mail(u),password:p}}));
  S.me=ses.id;S.ready=false;if(a==='ny'){try{S.code=await rpc('new_recovery_code')}catch{}}
  await load();const dr=S.draft;S.view=S.code?'code':dr?'form':'';S.tab='logg';render(1);
 }catch(x){b.disabled=false;console.warn(x);if(a==='glemt'&&S.code){S.view='code';return render(1)}
  toast(x.net?'Ingen kontakt med nettet.':x.msg||(x.status===429?'For mange forsøk. Vent litt og prøv igjen.':x.code==='invalid_credentials'?'Feil brukernavn eller passord.':x.code==='weak_password'?'Passordet er for svakt. Bruk minst 8 tegn og ikke et vanlig ord.':a==='ny'&&(x.code==='user_already_exists'||x.status===500)?'Brukernavnet er opptatt.':x.code==='signup_disabled'?'Registrering er stengt.':'Noe gikk galt. Prøv igjen.'))}}
async function doPass(){const f=$('#a-new');try{await api('/auth/v1/user',{method:'PUT',body:{password:f.value}});f.value='';toast('Passordet er byttet.')}catch(x){toast(x.msg||(x.code==='same_password'?'Velg et annet passord enn det du har.':x.code==='weak_password'?'Passordet er for svakt.':x.code==='reauthentication_needed'?'Logg ut og inn igjen, og prøv på nytt.':'Kunne ikke bytte passord.'))}}
function logout(quiet){if(ses&&!quiet)raw('/auth/v1/logout?scope=local',{method:'POST',token:ses.a}).catch(()=>{});setSes(null);try{localStorage.removeItem('waxnow-buffer');localStorage.removeItem('waxnow-utkast')}catch{}
 Object.assign(S,{me:null,user:'',owner:false,shops:[],logs:[],skis:[],races:[],draft:null,ov:null,code:'',blocked:false,hasCode:true});go('logg')}
const shopCode=c=>{S.shopc=c;const m=`<div class="codebox">${esc(c)}</div><p>Gi koden til butikken. De lager bruker, åpner kontoen sin og skriver den inn. Den virker i 14 dager og kan brukes av flere ansatte.</p><p style="margin:14px 0 0"><button class="btn alt" data-back>Ferdig</button></p>`;app.innerHTML=page('Butikkode','Vises bare nå.',m,0);scrollTo(0,0)};

// ---------- Henting ----------
// Egen logg mellomlagres på enheten, så den kan leses uten dekning
const cache=()=>{try{if(S.me)localStorage.setItem('waxnow-buffer',JSON.stringify({me:S.me,user:S.user,logs:S.logs,skis:S.skis,races:S.races}))}catch{}};
const skiN=(o,id)=>{const x={id};for(const k of['name','len','slip','style','zone','zoneN','note'])x[k]=str(o[k]);return x},raceN=(o,id)=>{const x={id};for(const k of['name','date','org','place','dist','url','note'])x[k]=str(o[k]);return x};
async function status(){if(!S.me)return;const s=await rpc('my_status');if(!s){logout(1);return}S.user=s.username;S.owner=s.admin;S.blocked=s.blocked;S.hasCode=s.has_code;S.shops=s.shops}
async function loadOwn(){if(!S.me)return;const[l,i]=await Promise.all([api(`/rest/v1/logs?select=id,data,shared&user_id=eq.${S.me}&limit=1000`),api(`/rest/v1/items?select=id,kind,data&user_id=eq.${S.me}&limit=1000`),status()]);
 S.logs=l.map(r=>norm({...r.data,share:r.shared},r.id));S.skis=i.filter(r=>r.kind==='ski').map(r=>skiN(r.data,r.id));S.races=i.filter(r=>r.kind==='race').map(r=>raceN(r.data,r.id));cache()}
async function loadPublic(){const[l,t]=await Promise.all([api('/rest/v1/logs?select=id,user_id,data,profiles(username)&shared=is.true&order=updated_at.desc&limit=500'),api('/rest/v1/tips?select=id,user_id,shop_id,data,updated_at,profiles(username),shops(name)&order=updated_at.desc&limit=500')]);
 S.shared=l.map(r=>({...norm(r.data,r.id),by:r.user_id,key:r.user_id+'/'+r.id,name:str(r.profiles?.username)||'Skiløper'}));
 S.tips=t.map(r=>tipNorm({...r.data,shop:r.shop_id,firm:r.shops?.name,name:r.profiles?.username||'Skiløper',ts:Date.parse(r.updated_at)},r.id,r.user_id))}
let lastPoll=0;
async function load(){lastPoll=Date.now();try{await Promise.all([loadOwn(),loadPublic()]);S.ready=true;S.loadErr=false;note('')}catch(x){console.warn(x);S.loadErr=true;note(x.net?'Ingen dekning. Du ser det som ble hentet sist.':x.msg||'Får ikke kontakt med databasen akkurat nå.')}refresh()}
const poll=()=>{if(Date.now()-lastPoll>30000&&!document.hidden)load()};
document.addEventListener('visibilitychange',poll);addEventListener('online',()=>{lastPoll=0;poll()});setInterval(poll,60000);

if(!/^https:\/\//.test(URL0)||!KEY||!C.LOGIN_DOMAIN){$('nav').hidden=true;app.innerHTML=page('WaxNow er ikke satt opp ennå','','<p>Fyll ut <b>config.js</b> med adressen og nøkkelen fra Supabase. Oppskriften står i README.md.</p>',0)}
else{if(ses){S.me=ses.id;try{const c=JSON.parse(localStorage.getItem('waxnow-buffer'));if(c?.me===S.me){S.user=str(c.user);S.logs=c.logs.map(e=>norm(e,e.id));S.skis=c.skis.map(x=>skiN(x,x.id));S.races=c.races.map(x=>raceN(x,x.id));S.ready=true}}catch{}}
 try{const d=JSON.parse(localStorage.getItem('waxnow-utkast'));if(d)S.draft=norm(d)}catch{}
 render();load()}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
