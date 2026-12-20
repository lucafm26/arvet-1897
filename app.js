'use strict';
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), E=esc;
const clone=x=>JSON.parse(JSON.stringify(x)), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const tr=(de,en)=>lang==='en'?en:de, formatDate=x=>{if(!x)return '—';const z=new Date(x+'T12:00:00');return isNaN(z)?x:z.toLocaleDateString(lang==='en'?'en-GB':'de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}, val=x=>x===undefined||x===null||x===''?'—':E(x), money=x=>x===undefined||x===null||x===''?'—':Number(x).toLocaleString(lang==='en'?'en-GB':'de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const league='Superettan', club='IFK Norrköping', key='det-vita-arvet-v1';
let archiveStore=null;
function openArchive(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(Error('IndexedDB unavailable'));let req=indexedDB.open('det-vita-arvet-archive',1);req.onupgradeneeded=()=>req.result.createObjectStore('records');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Storage blocked'))})}
function readArchive(store){return new Promise((resolve,reject)=>{let r=store.transaction('records','readonly').objectStore('records').get('archive');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function writeArchive(store,value){return new Promise((resolve,reject)=>{let t=store.transaction('records','readwrite');t.objectStore('records').put(value,'archive');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
const lists=['players','matches','table','transfers','finance','news','goals','awards','notes','staff','competitions'];
const emptySeason=(name)=>({name:String(name),date:'',league:'',coach:'',players:[],matches:[],table:[],transfers:[],finance:[],news:[],goals:[],awards:[],notes:[],staff:[],competitions:[]});
const seed=()=>({version:1,active:'2027',club:{name:club,city:'Norrköping',founded:1897,stadium:'Östgötaporten',capacity:16000,built:1903,pitch:'105 × 68 m',heating:'Ja',training:'Großartig',youth:'Großartig',facilities:'Durchschnittlich',offices:'Brauchbare Einrichtungen',avgAttendance:6460,seasonTickets:3300,recordAttendance:32234,chairman:'Martin Gyllix',sportDirector:'Henrik Jurelius',trophies:[{name:'Allsvenskan',count:13,last:'2015'},{name:'Svenska Cupen',count:6,last:'1994'},{name:'Superettan',count:2,last:'2026'},{name:'Svenska Supercupen',count:1,last:'2015'}]},seasons:{'2027':{...emptySeason('2027'),date:'2027-02-26',league,coach:'Joris Wieland',matches:[{id:'m-norrby-2027-02-28',date:'2027-02-28',time:'15:00',opponent:'Norrby IF',venue:'A',competition:'Svenska Cupen',stadium:'Borås Arena',for:'',against:'',notes:'',scorers:'',lineup:'',attendance:''}],table:['Falkenbergs FF','GIF Sundsvall','Helsingborgs IF',club,'IFK Värnamo','IK Brage','IK Oddevold','Landskrona BoIS','Ljungskile SK','Nordic United FC','Norrby IF','Örebro SK'].map((team,i)=>({id:'t'+i,team,rank:i+1,played:'',won:'',drawn:'',lost:'',gf:'',ga:'',diff:0,points:0})),staff:[{id:'staff-1',name:'Joris Wieland',role:'Cheftrainer'},{id:'staff-2',name:'Martin Gyllix',role:'Vorstandsvorsitzender'},{id:'staff-3',name:'Henrik Jurelius',role:'Sportdirektor'}],competitions:[{id:'comp-1',name:'Superettan',status:'Vor Saisonstart'},{id:'comp-2',name:'Svenska Cupen',status:'Nächstes Spiel: Norrby IF'}],news:[{id:'n1',date:'2027-02-26',title:'Fälth wird zum jüngsten IFK Norrköping-Spieler aller Zeiten',category:'Verein',body:'Schlagzeile aus der FM-Vereinsübersicht vom 26.02.2027. Weitere Details wurden noch nicht importiert.'}],notes:[{id:'note-1',date:'2027-02-26',title:'Beginn des Vereinsarchivs',body:'Ausgangsstand aus der FM-Vereinsübersicht. Die sichtbaren Vereinsdaten wurden übernommen; Kader und vollständige Spiel- sowie Tabellendaten folgen per Import.'}]}},updated:'',sync:{url:'',enabled:false,minutes:5},lang:'de'});
let db;try{db=JSON.parse(localStorage.getItem(key))||seed()}catch{db=seed()};let lang=db.lang||'de', active=db.active, view=(location.hash.slice(1)||'home'), playerFilter='', playerPositionFilter='', playerSort='name', rosterMode='cards', fixtureFilter='all', dataTimer, toastTimer;
const S=()=>db.seasons[active]||db.seasons[Object.keys(db.seasons)[0]];
function save(quiet=false){db.active=active;db.lang=lang;db.updated=new Date().toISOString();if(archiveStore){let copy=clone(db);writeArchive(archiveStore,copy).then(()=>{if(!quiet)toast(tr('Gespeichert','Saved'))}).catch(()=>{toast(tr('Speichern fehlgeschlagen – bitte Backup exportieren.','Save failed – export a backup now.'))});return true}try{localStorage.setItem(key,JSON.stringify(db));if(!quiet)toast(tr('Gespeichert','Saved'));return true}catch(e){toast(tr('Speicher voll – bitte sofort ein Backup exportieren.','Storage full – export a backup now.'));return false}}
function toast(msg){$('#toast').textContent=msg;$('#toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').style.display='none',4500)}
const pages=[['home','Startseite','Home'],['squad','1. Mannschaft','First team'],['youth','Nachwuchs','Academy'],['matches','Matchcenter','Match centre'],['competitions','Wettbewerbe','Competitions'],['transfers','Transfers','Transfers'],['finance','Finanzen','Finances'],['infrastructure','Infrastruktur','Facilities'],['awards','Auszeichnungen','Awards'],['chronicle','Chronik','Chronicle'],['trophies','Trophäenschrank','Trophy cabinet'],['staff','Trainer & Team','Staff']];
function go(p){view=p;location.hash=p;render();window.scrollTo({top:0,behavior:'instant'})}
function btn(label,action,style=''){return '<button type="button" class="'+style+'" data-action="'+action+'">'+label+'</button>'}
function empty(text,action,label){return '<div class="empty">'+text+(action?btn(label||tr('Eintrag hinzufügen','Add entry'),action,'blue'):'')+'</div>'}
function panel(title,content,action){return '<section class="panel"><h2>'+title+(action?'<button data-action="'+action+'" aria-label="'+tr('Öffnen','Open')+'">›</button>':'')+'</h2>'+content+'</section>'}
function title(name,sub,actions=''){return '<div class="sectionhead"><div><h1>'+name+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div><div class="actions">'+actions+'</div></div>'}
function metric(label,v){return '<div class="metric"><div class="label">'+label+'</div><b>'+v+'</b></div>'}
const done=m=>m.for!==''&&m.against!==''&&m.for!=null&&m.against!=null&&Number.isFinite(Number(m.for))&&Number.isFinite(Number(m.against));
const result=m=>!done(m)?'':Number(m.for)>Number(m.against)?'W':Number(m.for)===Number(m.against)?'D':'L';
const sortedMatches=()=>[...S().matches].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
const nextMatch=()=>sortedMatches().find(m=>!done(m)), played=()=>sortedMatches().filter(done), lastMatch=()=>played().at(-1);
function score(m){return done(m)?E(m.for)+' : '+E(m.against):'– : –'}
function matchRow(m){return '<div class="matchline"><div><b>'+crestLabel(m.opponent)+'</b><br><span class="meta">'+formatDate(m.date)+' · '+E(m.competition||'')+' · '+E(m.venue||'')+'</span></div>'+btn(done(m)?score(m):'›','match:'+E(m.id),done(m)?'result '+result(m):'blue')+'</div>'}
function miniTable(){let t=[...S().table].sort((a,b)=>(+a.rank||999)-(+b.rank||999));if(!t.length)return empty(tr('Noch keine Tabelle importiert.','No standings imported.'),'go:competitions',tr('Tabelle öffnen','Open standings'));let ix=t.findIndex(r=>r.team===club);let rows=ix<5?t.slice(0,5):t.slice(Math.min(ix-2,t.length-5),Math.min(ix-2,t.length-5)+5);return '<div class="tablewrap"><table class="mini-table"><thead><tr><th>#</th><th>'+tr('Verein','Club')+'</th><th class="num">'+tr('SP','P')+'</th><th class="num">'+tr('DIF','GD')+'</th><th class="num">'+tr('PKT','PTS')+'</th></tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.team===club?'own':'')+'"><td>'+val(r.rank)+'</td><td>'+crestLabel(r.team,true)+'</td><td class="num">'+val(r.played)+'</td><td class="num">'+val(r.diff)+'</td><td class="num">'+val(r.points)+'</td></tr>').join('')+'</tbody></table></div>'}
function form(){let f=played().slice(-5).map(result);return '<div class="form">'+[...Array(Math.max(0,5-f.length)).fill(''),...f].map(r=>'<span class="'+r+'" title="'+(r==='W'?tr('Sieg','Win'):r==='D'?tr('Remis','Draw'):r==='L'?tr('Niederlage','Loss'):tr('Offen','Pending'))+'">'+(r==='W'?tr('S','W'):r==='D'?tr('U','D'):r==='L'?tr('N','L'):'–')+'</span>').join('')+'</div>'}
const silverware=[
 ['Superettan','plate','Tommy Svenssons pris'],
 ['Allsvenskan','league','Lennart Johanssons pokal'],
 ['Svenska Cupen','cup','Gustaf VI Adolfs pokal'],
 ['Svenska Supercupen','supercup','Svenska Supercupen'],
 ['Conference League','conference','UEFA Conference League'],
 ['Europa League','europa','UEFA Europa League'],
 ['Champions League','champions','UEFA Champions League']
];
function winningYears(){
 return [...new Set(['2027-0',...(Array.isArray(db.club.saveWins)?db.club.saveWins:[])])]
 .filter(key=>typeof key==='string'&&/^\d{4}-[0-6]$/.test(key)&&+key.slice(0,4)>=2027).sort()
}
function showcase(){
 const wins=winningYears();
 function shelf(ids,label){
  return '<section class="exhibits" aria-label="'+label+'">'+ids.map(i=>{
   const [name,file,cup]=silverware[i],years=wins.filter(k=>k.endsWith('-'+i)).map(k=>k.slice(0,4));
   const caption=years.length?years.length+' × '+years.join(' · '):tr('Noch nicht gewonnen','Not yet won');
   return '<figure class="relic '+(years.length?'won':'waiting')+'"><img src="assets/cabinet/'+file+(i>3?'.png':'.webp')+'" alt="'+cup+'"><figcaption><b>'+name+'</b><span>'+caption+'</span></figcaption></figure>'
  }).join('')+'</section>'
 }
 return '<div class="museum"><div class="engraving">IFK NORRKÖPING</div>'+shelf([1,0,2,3],tr('Schweden','Sweden'))+shelf([4,5,6],tr('Europa','Europe'))+'</div>'
}
function honours(){
 return title(tr('Trophäenschrank','Trophy cabinet'),tr('Seit Spielbeginn · ','Since the start of the save · ')+winningYears().length+tr(' Titel',winningYears().length===1?' title':' titles'),btn(tr('Titel verwalten','Manage titles'),'trophyEdit','blue')+btn(tr('Auszeichnungen','Awards'),'go:awards'))+showcase()
}
function trophyEdit(){
 const wins=winningYears();
 showDialog(tr('Titel verwalten','Manage titles'),'<form id="winForm" class="fieldgrid"><label>'+tr('Wettbewerb','Competition')+'<select name="cup">'+silverware.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></label><label>'+tr('Saison','Season')+'<input required type="number" min="2027" max="9999" name="year" value="'+E(active)+'"></label><button class="blue" type="submit">'+tr('Titel hinzufügen','Add title')+'</button></form><p id="winNotice" role="status"></p>'+wins.map(key=>'<div class="listrow">'+silverware[key[5]][0]+' · '+key.slice(0,4)+(key==='2027-0'?'':btn(tr('Entfernen','Remove'),'removeWin:'+key,'danger'))+'</div>').join(''));
 $('#winForm').onsubmit=e=>{
 e.preventDefault();const f=new FormData(e.target),key=Number(f.get('year'))+'-'+f.get('cup');
 if(wins.includes(key)){$('#winNotice').textContent=tr('Titel bereits eingetragen.','Title already recorded.');return}
 db.club.saveWins=[...wins,key];save();$('#dialog').close();render()
 }
}
const stadiumPhotoCheck=new Image();stadiumPhotoCheck.onload=()=>document.documentElement.classList.add('stadium-photo-ready');stadiumPhotoCheck.src='https://upload.wikimedia.org/wikipedia/commons/e/e0/Nyaparken.jpg';
function homeSection(title,content,action,label,cls=''){
 return '<section class="heritage-section '+cls+'"><div class="heritage-section-head"><h2>'+title+'</h2>'+(action?btn(label,action,'heritage-link'):'')+'</div>'+content+'</section>';
}
const clubCrests = {
  "gefle if": [
    "https://assets.football-logos.cc/logos/sweden/1500x1500/gefle.ed2000df.png",
    "https://assets.football-logos.cc/logos/sweden/512x512/gefle.cdd7eb18.png"
  ],
  "pargas if": [
    "https://images.seeklogo.com/logo-png/38/1/pargas-idrottsforening-logo-png_seeklogo-384190.png"
  ],
  "if kamraterna abo": [
    "https://images.seeklogo.com/logo-png/0/1/aifk-turku-logo-png_seeklogo-4921.png"
  ],
  "shakhtar": [
    "https://a.espncdn.com/i/teamlogos/soccer/500-dark/493.png"
  ],
  "mjallby aif": [
    "https://assets.app.veo.co/crests/mjallby-aif/MJALLBY.png",
    "https://a.espncdn.com/i/teamlogos/soccer/500/20301.png"
  ],
  "falkenbergs ff": [
    "https://toppng.com/public/uploads/preview/falkenbergs-ff-vector-logo-11574286316mj2kuyzuaf.png",
    "https://www.eurofotbal.cz/res/img/team-logo/f1wPXIyK-8CTmUesg.png"
  ],
  "ik oddevold": [
    "https://storage.googleapis.com/connectedleaguedata.appspot.com/teamImages%2FIKO%2Flsx0zoe6-oddevoldlogo.png"
  ],
  "sandvikens if": [
    "https://storage.googleapis.com/connectedleaguedata.appspot.com/teamImages%2FSANDIF%2Flqnq3pfk-sandviken.png"
  ],
  "nordic united fc": [
    "https://assets.football-logos.cc/logos/sweden/1500x1500/nordic-united-fc.f15d8009.png"
  ],
  "ifk varnamo": [
    "https://ifkvarnamo.se/image/logo.png"
  ],
  "landskrona bois": [
    "https://cdn.freebiesupply.com/logos/large/2x/landskrona-bois-logo-png-transparent.png"
  ],
  "helsingborgs if": [
    "https://storage.googleapis.com/connectedleaguedata.appspot.com/teamImages%2FHIF%2Fl7q0t20t-HIF_emblem.png"
  ],
  "ljungskile sk": [
    "https://images.seeklogo.com/logo-png/51/1/ljungskile-sk-logo-png_seeklogo-512588.png"
  ],
  "norrby if": [
    "https://upload.wikimedia.org/wikipedia/commons/8/82/Norrby_IF_logo.svg",
    "https://cdn.prod.website-files.com/68f550992570ca0322737dc2/6a5a1c2565a1ab28669d06dd_norrby-if-logo-footylogos.png"
  ],
  "ostersunds fk": [
    "https://images.seeklogo.com/logo-png/10/1/ostersunds-fk-logo-png_seeklogo-104527.png",
    "https://www.tvmatchen.nu/media/teams/KP17isrK.jpeg"
  ],
  "ik brage": [
    "https://www.logotypes101.com/logos/677/B81EBE0482C2818C6A1B9F643A5E82A4/Brage.png"
  ],
  "gif sundsvall": [
    "https://www.logotypes101.com/logos/103/D76F23217039D46E701A59AC3413D79E/gif_sundsvall%20%5BConverted%5D.png"
  ],
  "osters if": [
    "https://a.espncdn.com/combiner/i?img=%2Fi%2Fteamlogos%2Fsoccer%2F500%2F2936.png"
  ],
  "orebro sk": [
    "https://assets.football-logos.cc/logos/sweden/1500x1500/orebro.0d852b02.png"
  ],
  "varbergs bois": [
    "https://www.ogol.com.br/img/logos/equipas/65496_imgbank_1690531697.png"
  ],
  "ifk norrkoping": [
    "assets/crest.png"
  ],
  "aik": [
    "https://assets.footylogos.com/previews/aik/aik-logo-footylogos-1200.webp"
  ],
  "bk hacken": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/21124.png",
    "https://a.espncdn.com/combiner/i?img=%2Fi%2Fteamlogos%2Fsoccer%2F500%2F21124.png"
  ],
  "degerfors if": [
    "https://a.espncdn.com/i/teamlogos/soccer/500/20856.png",
    "https://a.espncdn.com/combiner/i?img=%2Fi%2Fteamlogos%2Fsoccer%2F500%2F20856.png"
  ],
  "djurgardens if": [
    "https://stockholmlive.com/uploads/2024/04/dif-logotyp-12050-1024x1024.png"
  ],
  "gais": [
    "https://vectorportal.com/storage/gais_4121.jpg"
  ],
  "halmstads bk": [
    "https://assets.football-logos.cc/logos/sweden/1500x1500/halmstad.f33ebc82.png"
  ],
  "hammarby if": [
    "https://cdn.sanity.io/images/8k2hu6rb/production/593554089985bcfcf5edc61852544e9d979f7b33-444x454.png?auto=format&dpr=2&q=60"
  ],
  "if elfsborg": [
    "https://toppng.com/uploads/preview/if-elfsborg-vector-logo-11574286913pkjvi31hvo.png"
  ],
  "ifk goteborg": [
    "https://toppng.com/uploads/preview/ifk-goteborg-vector-logo-115742869094lvyi5wcsi.png",
    "https://ultras-schal.com/cdn/shop/collections/IFK-favicon_1200x1200.png?v=1644752999"
  ],
  "ik sirius": [
    "https://assets.footylogos.com/previews/ik-sirius/ik-sirius-logo-footylogos-1200.webp"
  ],
  "malmo ff": [
    "https://www.pngmart.com/files/22/Malmo-FF-PNG-HD.png"
  ],
  "vasteras sk": [
    "https://storage.googleapis.com/connectedleaguedata.appspot.com/teamImages%2FVSK%2Fllcaaiyn-vsk.png"
  ],
  "silkeborg if": [
    "https://cdn.freebiesupply.com/logos/large/2x/silkeborg-logo-png-transparent.png"
  ],
  "orgryte is": [
    "https://data-20ca4.kxcdn.com/teamImages%2FOIS%2Fme1h9yq7-ois2026.png"
  ],
  "fc helsingor": [
    "https://file.dbu.dk/images/club/1781/FCHelsing%C3%B8r.png"
  ],
  "herrestads aif": [
    "https://images.seeklogo.com/logo-png/61/1/herrestads-aif-logo-png_seeklogo-613435.png"
  ]
};
const crestKey=name=>String(name||'').replace(/[øØ]/g,'o').replace(/[.]/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const crestAliases={"aik stockholm": "aik", "aik solna": "aik", "hacken": "bk hacken", "degerfors": "degerfors if", "djurgarden": "djurgardens if", "djurgardens if ff": "djurgardens if", "dif": "djurgardens if", "falkenberg": "falkenbergs ff", "falkenbergs": "falkenbergs ff", "gais goteborg": "gais", "halmstad": "halmstads bk", "hammarby": "hammarby if", "hammarby fotboll": "hammarby if", "elfsborg": "if elfsborg", "goteborg": "ifk goteborg", "sirius": "ik sirius", "ik sirius fk": "ik sirius", "malmo": "malmo ff", "mjallby": "mjallby aif", "norrby": "norrby if", "vasteras sk fk": "vasteras sk", "vasteras": "vasteras sk", "silkeborg": "silkeborg if", "orgryte": "orgryte is", "ois": "orgryte is", "orgryte is fotboll": "orgryte is", "helsingor": "fc helsingor", "fc helsingoer": "fc helsingor", "herrestad": "herrestads aif", "herrestads": "herrestads aif", "herrestad aif": "herrestads aif",'shakhtar donetsk':'shakhtar','fc shakhtar donetsk':'shakhtar','abo ifk':'if kamraterna abo','aifk turku':'if kamraterna abo','ifk abo':'if kamraterna abo','varbergs bois fc':'varbergs bois','gefle if ff':'gefle if','ljungskile sk herrfotboll':'ljungskile sk'};
function fixtureCrest(name,compact=false){
 const key=crestKey(name), sources=clubCrests[crestAliases[key]||key];
 if(!sources)return '';
 return '<img class="fixture-crest'+(compact?' compact-crest':'')+'" src="'+E(sources[0])+'" '+(sources[1]?'data-fallback="'+E(sources[1])+'" ':'')+'alt="" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;delete this.dataset.fallback}else{this.hidden=true}">';
}
function crestLabel(name,small=true,omitOwn=false){
 return '<span class="crest-label">'+(omitOwn&&crestKey(name)===crestKey(club)?'':fixtureCrest(name,small))+'<span>'+E(name)+'</span></span>';
}
function nextFixtureCard(n){
 const home=n.venue==='A'?n.opponent:club,away=n.venue==='A'?club:n.opponent;
 const team=(name,label)=>'<div class="feature-team '+(name===club?'feature-team-own':'')+'">'+fixtureCrest(name)+'<strong>'+E(name)+'</strong><span>'+label+'</span></div>';
 return '<div class="feature-fixture"><div class="fixture-competition">'+E(n.competition||'')+'</div><div class="fixture-versus">'+team(home,n.venue==='N'?'':tr('Heim','Home'))+'<span class="versus-text">VS</span>'+team(away,n.venue==='N'?'':tr('Auswärts','Away'))+'</div><div class="fixture-data"><div><span>'+tr('Datum','Date')+'</span><strong>'+formatDate(n.date)+'</strong></div><div><span>'+tr('Anstoß','Kick-off')+'</span><strong>'+val(n.time)+'</strong></div><div><span>'+tr('Stadion','Venue')+'</span><strong>'+val(n.stadium)+'</strong></div></div>'+btn(tr('Spieldetails','Match details'),'match:'+E(n.id),'blue fixture-detail')+'</div>';
}
function home(){
 let n=nextMatch(),l=lastMatch(),s=S(),news=[...s.news].sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 let upcoming=sortedMatches().filter(m=>!done(m)&&m.id!==n?.id).slice(0,5);
 let homeMatch=l?.venue==='A'?l?.opponent:club,awayMatch=l?.venue==='A'?club:l?.opponent;
 let resultCard=l?'<div class="last-fixture"><div class="meta">'+E(l.competition||'')+' · '+formatDate(l.date)+'</div><div class="last-score">'+crestLabel(homeMatch,true)+'<strong class="result '+result(l)+'">'+(l.venue==='A'?E(l.against)+' : '+E(l.for):score(l))+'</strong>'+crestLabel(awayMatch,true)+'</div>'+btn(tr('Spielbericht','Match report'),'match:'+E(l.id),'heritage-link')+'</div>':'<p class="heritage-muted">'+tr('Noch kein Ergebnis erfasst.','No result recorded.')+'</p>';
 let newsCards=news.length?news.slice(0,4).map((a,i)=>'<button type="button" class="editorial-news" data-action="read:news:'+E(a.id)+'">'+(i===0&&a.id==='n1'?'<img src="assets/falth.webp" alt="Fälth">':'')+'<span><small>'+formatDate(a.date)+(a.category?' · '+E(a.category):'')+'</small><strong>'+E(a.title)+'</strong></span></button>').join(''):'<p class="heritage-muted">'+tr('Keine Meldungen vorhanden.','No news available.')+'</p>';
 let goals=s.goals.length?'<ul class="goals">'+s.goals.map(g=>'<li><span class="goalmark">'+(g.status==='Erreicht'?'✓':'◇')+'</span><div>'+E(g.title)+'<div class="meta">'+E(g.status||'')+'</div></div></li>').join('')+'</ul>':'<p class="heritage-muted">'+tr('Noch keine Saisonziele festgelegt.','No goals set.')+'</p>';
 let photo='<figure class="heritage-stadium"><div class="heritage-photo" role="img" aria-label="'+E(db.club.stadium)+'"></div><figcaption><div><h2>'+E(db.club.stadium)+'</h2><p>'+Number(db.club.capacity).toLocaleString(lang==='de'?'de-DE':'en-GB')+' '+tr('Plätze','seats')+' · '+tr('Baujahr','Built')+' '+E(db.club.built)+'</p></div><small class="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:Nyaparken.jpg" target="_blank" rel="noopener noreferrer">Foto: Magnus.bark</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a></small><small class="photo-fallback">'+tr('Stadionillustration (Foto nicht geladen)','Stadium illustration (photo unavailable)')+'</small></figcaption></figure>';
 return '<div class="heritage-home"><section class="heritage-hero">'+photo+'<div class="heritage-intro"><div class="heritage-kicker">ARVET FRÅN 1897</div><h1>'+tr('Saison','Season')+' '+E(active)+'</h1><p class="intro-league">'+E(s.league||'')+'</p><div class="intro-coach">'+(String(s.coach||'').trim().toLowerCase()==='joris wieland'?'<img class="intro-coach-portrait" src="assets/joris-wieland.webp" alt="Joris Wieland" width="250" height="250">':'')+'<div class="intro-coach-name"><span>'+tr('Cheftrainer','Head coach')+'</span><strong>'+val(s.coach)+'</strong></div></div><p class="intro-copy">'+tr('Seit 1897. Fußball, Tradition und Leidenschaft in Östergötland.','Since 1897. Football, tradition and passion in Östergötland.')+'</p></div></section><div class="heritage-grid">'+
 homeSection(tr('Nächstes Spiel','Next match'),n?nextFixtureCard(n):empty(tr('Kein Spiel angesetzt.','No scheduled match.'),'edit:matches',tr('Spiel anlegen','Add match')),'go:matches',tr('Spielplan','Fixtures'),'feature-match')+
 homeSection(E(s.league||tr('Liga','League')),miniTable(),'go:competitions',tr('Tabelle','Standings'),'feature-table')+
 homeSection(tr('Letztes Spiel','Last match'),resultCard+'<div class="form-summary"><h3>'+tr('Formkurve','Form')+'</h3>'+form()+'</div>','go:matches',tr('Ergebnisse','Results'))+
 homeSection(tr('Nächste Termine','Upcoming fixtures'),upcoming.length?upcoming.map(m=>'<button class="heritage-fixture-row" data-action="match:'+E(m.id)+'">'+fixtureCrest(m.opponent,true)+'<span class="upcoming-team"><strong>'+E(m.opponent)+'</strong><small>'+E(m.competition||'')+' · '+E(m.venue||'')+'</small></span><b>'+formatDate(m.date)+'</b></button>').join(''):'<p class="heritage-muted">'+tr('Keine weiteren Termine erfasst.','No further fixtures recorded.')+'</p>','go:matches',tr('Alle Spiele','All fixtures'))+
 homeSection(tr('Vereinsnachrichten','Club news'),newsCards+btn(tr('Nachricht hinzufügen','Add news'),'edit:news','heritage-link'),'go:chronicle',tr('Archiv','Archive'))+
 homeSection(tr('Saisonziele','Season goals'),goals+btn(tr('Ziel festlegen','Set goal'),'edit:goals','heritage-link'),'go:chronicle',tr('Chronik','Chronicle'))+
 '</div><section class="heritage-history"><div><h2>'+tr('Tradition seit 1897','Tradition since 1897')+'</h2><p>'+tr('Vereinschronik','Club history')+'</p><div class="history-actions">'+btn(tr('Vereinsarchiv','Club archive'),'go:chronicle','heritage-link')+'</div></div><img src="assets/heritage.webp" alt="'+tr('Historisch inspirierte Vereinsillustration','Heritage illustration')+'"></section>'+'</div>';
}

const attrs={
technical:[['corners','Ecken','Corners'],['crossing','Flanken','Crossing'],['dribbling','Dribbling','Dribbling'],['finishing','Abschluss','Finishing'],['firstTouch','Ballannahme','First touch'],['freeKick','Freistöße','Free kicks'],['heading','Kopfball','Heading'],['longShots','Weitschüsse','Long shots'],['longThrows','Weite Einwürfe','Long throws'],['marking','Deckung','Marking'],['passing','Passen','Passing'],['penalty','Elfmeter','Penalties'],['tackling','Tackling','Tackling'],['technique','Technik','Technique']],
mental:[['aggression','Aggressivität','Aggression'],['anticipation','Antizipation','Anticipation'],['bravery','Mut','Bravery'],['composure','Nervenstärke','Composure'],['concentration','Konzentration','Concentration'],['decisions','Entscheidungen','Decisions'],['determination','Zielstrebigkeit','Determination'],['flair','Flair','Flair'],['leadership','Führungsqualitäten','Leadership'],['offTheBall','Ohne Ball','Off the ball'],['positioning','Stellungsspiel','Positioning'],['teamwork','Teamwork','Teamwork'],['vision','Übersicht','Vision'],['workRate','Einsatzfreude','Work rate']],
physical:[['acceleration','Antritt','Acceleration'],['agility','Beweglichkeit','Agility'],['balance','Balance','Balance'],['jumping','Sprunghöhe','Jumping reach'],['naturalFitness','Grundfitness','Natural fitness'],['pace','Schnelligkeit','Pace'],['stamina','Ausdauer','Stamina'],['strength','Kraft','Strength']],
goalkeeping:[['aerialReach','Lufthoheit','Aerial reach'],['command','Strafraumbeherrschung','Command of area'],['communication','Kommunikation','Communication'],['eccentricity','Exzentrizität','Eccentricity'],['handling','Ballsicherheit','Handling'],['kicking','Abschlag','Kicking'],['oneOnOnes','Eins gegen Eins','One on ones'],['reflexes','Reflexe','Reflexes'],['rushingOut','Herauslaufen','Rushing out'],['punching','Fausten','Punching'],['throwing','Abwurf','Throwing']]};
const attrTitle={technical:['Technisch','Technical'],mental:['Mental','Mental'],physical:['Physisch','Physical'],goalkeeping:['Torwart','Goalkeeping']};const allAttrs=Object.values(attrs).flat();
const statFields=[['apps','Spiele','Apps'],['starts','Startelf','Starts'],['minutes','Minuten','Minutes'],['goals','Tore','Goals'],['assists','Vorlagen','Assists'],['rating','Ø-Note','Avg rating'],['cleanSheets','Zu null','Clean sheets'],['yellow','Gelb','Yellow'],['red','Rot','Red']];
function imageUrl(x){return typeof x==='string'&&(/^(https?:\/\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(x))?E(x):''}
const squadCutoutFaces=Object.freeze({"2000212053":"assets/faces/2000212053.webp","93135499":"assets/faces/93135499.webp","61078249":"assets/faces/61078249.png","89072194":"assets/faces/89072194.png","93006869":"assets/faces/93006869.png","93023833":"assets/faces/93023833.png","93023835":"assets/faces/93023835.png","93057524":"assets/faces/93057524.png","93084650":"assets/faces/93084650.png","93122982":"assets/faces/93122982.png","93123233":"assets/faces/93123233.png","2000090647":"assets/faces/2000090647.png","2000153170":"assets/faces/2000153170.png","2000160247":"assets/faces/2000160247.png","2000165263":"assets/faces/2000165263.png","2000167497":"assets/faces/2000167497.png","2000170002":"assets/faces/2000170002.png","2000182035":"assets/faces/2000182035.png","2000186697":"assets/faces/2000186697.png","2000203583":"assets/faces/2000203583.png","2000238184":"assets/faces/2000238184.png","2000256756":"assets/faces/2000256756.png","2000263732":"assets/faces/2000263732.png","2000318921":"assets/faces/2000318921.png","2000350259":"assets/faces/2000350259.png","2000376066":"assets/faces/2000376066.png","2000487296":"assets/faces/2000487296.png","2000502383":"assets/faces/2000502383.png","2000502387":"assets/faces/2000502387.png","2000519948":"assets/faces/2000519948.png","2000523327":"assets/faces/2000523327.png","2000524473":"assets/faces/2000524473.png","2000449000":"assets/faces/2000449000.webp"});
function imagePlayerId(p){
const name=String(p.name||'').trim().toLowerCase();
return name==='alfredo sotres'?'2000212053':name==='erik ahlstrand'?'93135499':String(p.id)
}
function playerPhoto(p){let id=imagePlayerId(p),cutout=Object.hasOwn(squadCutoutFaces,id)?squadCutoutFaces[id]:'',src=cutout||imageUrl(p.photo);return '<div class="playerphoto'+(cutout?' cutout-photo':'')+'">'+(src?'<img loading="lazy" src="'+src+'" alt="'+E(p.name)+'">':E((p.name||'?').split(' ').map(x=>x[0]).slice(0,2).join('')))+'</div>'}
const nationPairs=[["Ascension","Ascension Island"],["Vereinigte Arabische Emirate","United Arab Emirates"],["Antigua und Barbuda","Antigua & Barbuda"],["Albanien","Albania"],["Armenien","Armenia"],["Antarktis","Antarctica"],["Argentinien","Argentina"],["Amerikanisch-Samoa","American Samoa"],["Österreich","Austria"],["Australien","Australia"],["Ålandinseln","Åland Islands"],["Aserbaidschan","Azerbaijan"],["Bosnien und Herzegowina","Bosnia & Herzegovina"],["Bangladesch","Bangladesh"],["Belgien","Belgium"],["Bulgarien","Bulgaria"],["Brunei Darussalam","Brunei"],["Bolivien","Bolivia"],["Karibische Niederlande","Caribbean Netherlands"],["Brasilien","Brazil"],["Myanmar","Myanmar (Burma)"],["Bouvetinsel","Bouvet Island"],["Botsuana","Botswana"],["Kanada","Canada"],["Kokosinseln","Cocos (Keeling) Islands"],["Kongo-Kinshasa","Congo - Kinshasa"],["Zentralafrikanische Republik","Central African Republic"],["Kongo-Brazzaville","Congo - Brazzaville"],["Schweiz","Switzerland"],["Cookinseln","Cook Islands"],["Kamerun","Cameroon"],["Kolumbien","Colombia"],["Clipperton-Insel","Clipperton Island"],["Serbien","Serbia"],["Kuba","Cuba"],["Cabo Verde","Cape Verde"],["Weihnachtsinsel","Christmas Island"],["Zypern","Cyprus"],["Tschechien","Czechia"],["Deutschland","Germany"],["Dschibuti","Djibouti"],["Dänemark","Denmark"],["Dominikanische Republik","Dominican Republic"],["Algerien","Algeria"],["Ceuta und Melilla","Ceuta & Melilla"],["Estland","Estonia"],["Ägypten","Egypt"],["Westsahara","Western Sahara"],["Spanien","Spain"],["Äthiopien","Ethiopia"],["Europäische Union","European Union"],["Finnland","Finland"],["Fidschi","Fiji"],["Falklandinseln","Falkland Islands"],["Mikronesien","Micronesia"],["Färöer","Faroe Islands"],["Frankreich","France"],["Gabun","Gabon"],["Vereinigtes Königreich","United Kingdom"],["Georgien","Georgia"],["Französisch-Guayana","French Guiana"],["Grönland","Greenland"],["Äquatorialguinea","Equatorial Guinea"],["Griechenland","Greece"],["Südgeorgien und die Südlichen Sandwichinseln","South Georgia & South Sandwich Islands"],["Sonderverwaltungsregion Hongkong","Hong Kong SAR China"],["Heard und McDonaldinseln","Heard & McDonald Islands"],["Kroatien","Croatia"],["Ungarn","Hungary"],["Kanarische Inseln","Canary Islands"],["Indonesien","Indonesia"],["Irland","Ireland"],["Indien","India"],["Britisches Territorium im Indischen Ozean","British Indian Ocean Territory"],["Irak","Iraq"],["Island","Iceland"],["Italien","Italy"],["Jamaika","Jamaica"],["Jordanien","Jordan"],["Kenia","Kenya"],["Kirgisistan","Kyrgyzstan"],["Kambodscha","Cambodia"],["Komoren","Comoros"],["St. Kitts und Nevis","St. Kitts & Nevis"],["Nordkorea","North Korea"],["Südkorea","South Korea"],["Kaimaninseln","Cayman Islands"],["Kasachstan","Kazakhstan"],["Libanon","Lebanon"],["Litauen","Lithuania"],["Luxemburg","Luxembourg"],["Lettland","Latvia"],["Libyen","Libya"],["Marokko","Morocco"],["Republik Moldau","Moldova"],["Madagaskar","Madagascar"],["Marshallinseln","Marshall Islands"],["Nordmazedonien","North Macedonia"],["Mongolei","Mongolia"],["Sonderverwaltungsregion Macau","Macao SAR China"],["Nördliche Marianen","Northern Mariana Islands"],["Mauretanien","Mauritania"],["Malediven","Maldives"],["Mexiko","Mexico"],["Mosambik","Mozambique"],["Neukaledonien","New Caledonia"],["Norfolkinsel","Norfolk Island"],["Niederlande","Netherlands"],["Norwegen","Norway"],["Neuseeland","New Zealand"],["Französisch-Polynesien","French Polynesia"],["Papua-Neuguinea","Papua New Guinea"],["Philippinen","Philippines"],["Polen","Poland"],["St. Pierre und Miquelon","St. Pierre & Miquelon"],["Pitcairninseln","Pitcairn Islands"],["Palästinensische Autonomiegebiete","Palestinian Territories"],["Katar","Qatar"],["Äußeres Ozeanien","Outlying Oceania"],["Simbabwe","Zimbabwe"],["Rumänien","Romania"],["Russland","Russia"],["Ruanda","Rwanda"],["Saudi-Arabien","Saudi Arabia"],["Salomonen","Solomon Islands"],["Seychellen","Seychelles"],["Schweden","Sweden"],["Singapur","Singapore"],["Slowenien","Slovenia"],["Spitzbergen und Jan Mayen","Svalbard & Jan Mayen"],["Slowakei","Slovakia"],["Südsudan","South Sudan"],["São Tomé und Príncipe","São Tomé & Príncipe"],["Syrien","Syria"],["Turks- und Caicosinseln","Turks & Caicos Islands"],["Tschad","Chad"],["Französische Süd- und Antarktisgebiete","French Southern Territories"],["Tadschikistan","Tajikistan"],["Tunesien","Tunisia"],["Türkei","Türkiye"],["Trinidad und Tobago","Trinidad & Tobago"],["Tansania","Tanzania"],["Amerikanische Überseeinseln","U.S. Outlying Islands"],["Vereinte Nationen","United Nations"],["Vereinigte Staaten","United States"],["Usbekistan","Uzbekistan"],["Vatikanstadt","Vatican City"],["St. Vincent und die Grenadinen","St. Vincent & Grenadines"],["Britische Jungferninseln","British Virgin Islands"],["Amerikanische Jungferninseln","U.S. Virgin Islands"],["Wallis und Futuna","Wallis & Futuna"],["Pseudo-Akzente","Pseudo-Accents"],["Jemen","Yemen"],["Südafrika","South Africa"],["Sambia","Zambia"],["Unbekannte Region","Unknown Region"],["Kap Verde","Cape Verde"],["Elfenbeinküste","Ivory Coast"],["Hongkong","Hong Kong"],["Macau","Macao"],["Nordirland","Northern Ireland"],["Schottland","Scotland"],["Moldau","Moldova"],["Palästina","Palestine"],["USA","United States"],["Botswana","Botswana"],["Brunei","Brunei"],["England","England"],["Wales","Wales"],["Tahiti","Tahiti"]];
const footPairs=[['Links','Left'],['Rechts','Right'],['Beide gleich stark','Both equally strong'],['Beidfüßig','Either'],['Beide','Both']];
function playerLabel(v,pairs){if(!v)return '';let key=String(v).trim().toLowerCase();let pair=pairs.find(row=>row.some(x=>x.toLowerCase()===key));return pair?tr(...pair):v}
function nationLabel(v){return String(v??'').split(/([,;/])/).map(x=>x.trim()?playerLabel(x.trim(),nationPairs):x).join('').replace(/([,;/])(?=\S)/g,'$1 ')}
function displayStat(p,k){if(k!=='rating')return val(p[k]);let raw=String(p.rating??'').trim().replace(',','.');return raw&&Number.isFinite(+raw)?Number(raw).toLocaleString(tr('de-DE','en-GB'),{minimumFractionDigits:2,maximumFractionDigits:2}):'—'}
function playercard(p){return '<article class="playercard" tabindex="0" role="button" data-action="player:'+E(p.id)+'">'+(p.number?'<span class="number">'+E(p.number)+'</span>':'')+playerPhoto(p)+'<div class="playercaption"><b>'+E(p.name)+'</b><small>'+[posLabel(p.position),p.age?String(p.age)+' '+tr('J.','yrs'):null,nationLabel(p.nationality)].filter(Boolean).map(E).join(' · ')+'</small><div class="meta">'+tr('Tore','Goals')+': '+val(p.goals)+' · '+tr('Ø-Note','Rating')+': '+displayStat(p,'rating')+'</div></div></article>'}
const rosterPositions=[
 ['GK','Torwart','Goalkeeper','gk'],
 ['DL','Linksverteidiger','Left back','def'],['DC','Innenverteidiger','Centre back','def'],['DR','Rechtsverteidiger','Right back','def'],
 ['WBL','Flügelverteidiger links','Left wing-back','def'],['WBR','Flügelverteidiger rechts','Right wing-back','def'],
 ['DM','Defensives Mittelfeld','Defensive midfield','mid'],['ML','Linkes Mittelfeld','Left midfield','mid'],['MC','Zentrales Mittelfeld','Central midfield','mid'],['MR','Rechtes Mittelfeld','Right midfield','mid'],
 ['AML','Offensives Mittelfeld links','Left attacking midfield','mid'],['AMC','Offensives Mittelfeld zentral','Central attacking midfield','mid'],['AMR','Offensives Mittelfeld rechts','Right attacking midfield','mid'],
 ['STC','Stürmer','Striker','att']
];
const positionDE={GK:'TW',DL:'LV',DC:'IV',DR:'RV',WBL:'LAV',WBR:'RAV',DM:'DM',ML:'LM',MC:'ZM',MR:'RM',AML:'OML',AMC:'OMZ',AMR:'OMR',STC:'ST',ST:'ST',DCL:'IVL',DCR:'IVR',MCL:'ZML',MCR:'ZMR'};
const positionEN=Object.fromEntries(Object.entries(positionDE).reverse().map(([k,v])=>[v,k]));
function posLabel(value){return String(value??'').replace(/[a-z]+/gi,x=>(lang==='de'?positionDE:positionEN)[x.toUpperCase()]||x)}
function rosterPositionCodes(p){return String(p.position||'').toUpperCase().split(/[,;\/]+/).map(x=>positionEN[x.trim()]||x.trim()).filter(Boolean)}
function rosterPositionMatches(p,filter){if(!filter)return true;let codes=rosterPositionCodes(p);return filter.startsWith('group:')?rosterPositions.some(([code,,,group])=>group===filter.slice(6)&&codes.includes(code)):codes.includes(filter)}
function rosterPositionRank(p){let codes=rosterPositionCodes(p),i=rosterPositions.findIndex(([code])=>codes.includes(code));return i===-1?rosterPositions.length:i}
function rosterPositionSelect(players){let opt=(v,label)=>'<option value="'+E(v)+'" '+(playerPositionFilter===v?'selected':'')+'>'+E(label)+'</option>',known=rosterPositions.map(r=>r[0]),extra=[...new Set(players.flatMap(rosterPositionCodes))].filter(code=>!known.includes(code)).sort();return '<select id="playerPositionFilter" aria-label="'+tr('Position filtern','Filter by position')+'">'+opt('',tr('Alle Positionen','All positions'))+'<optgroup label="'+tr('Mannschaftsteile','Position groups')+'">'+[['gk','Torwart','Goalkeeper'],['def','Abwehr','Defence'],['mid','Mittelfeld','Midfield'],['att','Sturm','Attack']].map(([v,d,e])=>opt('group:'+v,tr(d,e))).join('')+'</optgroup><optgroup label="'+tr('Einzelpositionen','Individual positions')+'">'+rosterPositions.map(([v,d,e])=>opt(v,tr(d,e)+' ('+posLabel(v)+')')).join('')+extra.map(v=>opt(v,posLabel(v))).join('')+'</optgroup></select>'}
function lineFlag(value){
const n=nationLabel(value).split(/[,;/]/)[0].trim();
const codes={'Schweden':'SE','Sweden':'SE','Norwegen':'NO','Norway':'NO','Dänemark':'DK','Denmark':'DK','Island':'IS','Iceland':'IS','Finnland':'FI','Finland':'FI','Spanien':'ES','Spain':'ES','Luxemburg':'LU','Luxembourg':'LU','Tunesien':'TN','Tunisia':'TN','Senegal':'SN','Gambia':'GM','Lettland':'LV','Latvia':'LV','Nordmazedonien':'MK','North Macedonia':'MK','Deutschland':'DE','Germany':'DE'};
const code=n==='England'?'ENG':codes[n];
return code?'<img width="24" height="22" style="vertical-align:middle" class="lineFlag" src="assets/flags/'+code+'.png" title="'+E(n)+'" alt="'+E(n)+'">':E(n);
}
function lineSquad(ps){
const groups=[['gk','Torhüter','Goalkeepers'],['def','Abwehr','Defence'],['mid','Mittelfeld','Midfield'],['att','Angriff','Attack'],['other','Weitere','Other']];
const group=p=>rosterPositionCodes(p).map(c=>({TW:'gk',IV:'def',LV:'def',RV:'def',ZM:'mid',OM:'mid',ST:'att',MS:'att'})[c]||rosterPositions.find(r=>r[0]===c)?.[3]).find(Boolean)||'other';
return groups.map(([key,de,en])=>{
const rows=ps.filter(p=>group(p)===key);
return rows.length?'<section class="lineGroup"><h2>'+tr(de,en)+'</h2><div>'+rows.map(p=>{
const names=String(p.name||'—').trim().split(/\s+/),first=names.length>1?names.shift():'';
return '<button type="button" class="linePlayer" data-action="player:'+E(p.id)+'">'+playerPhoto(p)+'<span><small>'+E(first)+'</small><strong>'+E(names.join(' '))+'</strong><span>'+[posLabel(p.position),p.age?p.age+tr(' J.',' yrs'):null].filter(Boolean).map(E).join(' · ')+' '+lineFlag(p.nationality)+'</span></span></button>';
}).join('')+'</div></section>':'';
}).join('');
}
function rosterPlayers(youth=false){return S().players.filter(p=>!(String(active)==='2027'&&(['2000021342','2000021350'].includes(String(p.id))||/^tobias\s+lauritsen$/i.test(String(p.name).trim())))&&(youth?p.team!=='First':p.team==='First'||!p.team))}
function squads(youth){let ps=rosterPlayers(youth);let teams=youth?['U19','Reserve']:['First'];let f=playerFilter.toLowerCase(),allPlayers=ps;ps=ps.filter(p=>(!youth?rosterPositionMatches(p,playerPositionFilter):true)&&(!f||[p.name,p.position,posLabel(p.position),p.nationality,nationLabel(p.nationality),p.team].some(v=>String(v||'').toLowerCase().includes(f))));ps.sort((a,b)=>playerSort==='position'?rosterPositionRank(a)-rosterPositionRank(b)||String(a.name).localeCompare(String(b.name)):playerSort==='name'?String(a.name).localeCompare(String(b.name)):playerSort==='number'?(Number(a.number)||999)-(Number(b.number)||999):(numberValue(b[playerSort])||0)-(numberValue(a[playerSort])||0));if(!youth&&rosterMode==='cards'){
const manage=btn(tr('Spieler hinzufügen','Add player'),'edit:players:First','blue')+btn(tr('Datenimport','Import data'),'data');
return '<div class="lineHead">'+title(tr('1. Mannschaft','First team'),tr('Saison','Season')+' '+E(active)+' · '+ps.length+' '+tr('Spieler','players'))+
'<div class="lineTools"><input id="playerFilter" aria-label="'+tr('Spieler suchen','Search players')+'" placeholder="'+tr('Spieler suchen …','Search players …')+'" value="'+E(playerFilter)+'">'+rosterPositionSelect(allPlayers)+btn(tr('Statistiken','Statistics'),'roster:table')+
'<details><summary>'+tr('Verwalten','Manage')+'</summary><div>'+manage+'<label>'+tr('Sortieren nach','Sort by')+'<select id="playerSort" aria-label="'+tr('Sortieren nach','Sort by')+'">'+[['name',tr('Name','Name')],['position',tr('Position (Tor bis Sturm)','Position (goal to attack)')],['number',tr('Rückennummer','Shirt number')],['age',tr('Alter','Age')],['goals',tr('Tore','Goals')],['assists',tr('Vorlagen','Assists')],['rating',tr('Ø-Note','Avg rating')],['value',tr('Marktwert','Value')]].map(([v,t])=>'<option value="'+v+'" '+(playerSort===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'+'</label></div></details></div></div>'+(ps.length?lineSquad(ps):empty(tr('Keine Spieler für diese Auswahl.','No players match this selection.')));
}return title(youth?tr('Nachwuchs','Academy'):tr('1. Mannschaft','First team'),tr('Saison','Season')+' '+E(active)+' · '+ps.length+' '+tr('Spieler','players'),btn(tr('Spieler hinzufügen','Add player'),'edit:players:'+(youth?'U19':'First'),'blue')+btn(tr('Datenimport','Import data'),'data'))+'<div class="toolbar"><input id="playerFilter" placeholder="'+tr('Name, Position, Nationalität …','Name, position, nationality …')+'" value="'+E(playerFilter)+'">'+(!youth?rosterPositionSelect(allPlayers):'')+'<select id="playerSort" aria-label="'+tr('Sortieren nach','Sort by')+'">'+[['name',tr('Name','Name')],['position',tr('Position (Tor bis Sturm)','Position (goal to attack)')],['number',tr('Rückennummer','Shirt number')],['age',tr('Alter','Age')],['goals',tr('Tore','Goals')],['assists',tr('Vorlagen','Assists')],['rating',tr('Ø-Note','Avg rating')],['value',tr('Marktwert','Value')]].map(([v,t])=>'<option value="'+v+'" '+(playerSort===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'+btn((youth?tr('Karten','Cards'):tr('Kader','Squad')),'roster:cards',rosterMode==='cards'?'blue':'')+btn(tr('Statistiken','Statistics'),'roster:table',rosterMode==='table'?'blue':'')+'</div>'+(!ps.length?panel(tr('Kader','Squad'),((allPlayers.length&&(playerFilter||(!youth&&playerPositionFilter)))?empty(tr('Keine Spieler für diese Auswahl.','No players match this selection.')):empty(tr('Es wurden noch keine vollständigen Spielerdaten importiert.','Full player data has not been imported yet.'),'data',tr('Kader importieren','Import squad')))):teams.map(team=>{let rows=ps.filter(p=>team==='First'?p.team==='First'||!p.team:p.team===team);return rows.length?'<section style="margin-bottom:15px">'+(youth?'<h2 style="font-family:Georgia">'+E(team)+'</h2>':'')+(rosterMode==='cards'?'<div class="cards">'+rows.map(playercard).join('')+'</div>':panel(tr('Spielerstatistik','Player statistics'),'<div class="tablewrap"><table><thead><tr><th>#</th><th>'+tr('Spieler','Player')+'</th><th>POS</th>'+statFields.map(([k,d,e])=>'<th class="num" data-action="sort:'+k+'" style="cursor:pointer">'+tr(d,e)+' ↕</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr class="clickable" role="button" tabindex="0" data-action="player:'+E(p.id)+'"><td>'+val(p.number)+'</td><td><b>'+E(p.name)+'</b></td><td>'+val(posLabel(p.position))+'</td>'+statFields.map(([k])=>'<td class="num">'+displayStat(p,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'))+'</section>':''}).join(''))}
function attrView(p){let snapshots=[...(p.history||[])].sort((a,b)=>String(a.date).localeCompare(String(b.date))),prior=snapshots.filter(s=>s.date<(p.attrDate||S().date||'9999')).at(-1);let group=p.position?.toUpperCase().match(/^(TW|GK|TOR)/)?['goalkeeping','mental','physical']:['technical','mental','physical'];return '<div class="attrs">'+group.map(g=>'<div class="attrbox"><h3>'+tr(...attrTitle[g])+'</h3>'+attrs[g].map(([k,d,e])=>{let a=p.attributes?.[k],old=prior?.attributes?.[k],delta=a!=null&&old!=null?Number(a)-Number(old):0;return '<div class="attrrow"><span>'+tr(d,e)+'</span><b class="'+(a==null||a===''?'a0':a<=5?'a1':a<=10?'a2':a<=15?'a3':'a4')+'">'+(delta?'<span class="delta '+(delta<0?'neg':'')+'">'+(delta>0?'+':'')+delta+'</span> ':'')+val(a)+'</b></div>'}).join('')+'</div>').join('')+'</div>'}
function profileRow(label,value){return '<div class="editorial-fact"><dt>'+label+'</dt><dd>'+value+'</dd></div>'}
function editorialPitch(position){
 const coords={GK:[8,50],DL:[23,18],DC:[23,50],DR:[23,82],WBL:[37,18],WBR:[37,82],DM:[39,50],ML:[51,18],MC:[51,50],MR:[51,82],AML:[73,18],AMC:[73,50],AMR:[73,82],STC:[89,50]};
 let codes=String(position||'').toUpperCase().split(/[,;\/]+/).map(x=>positionEN[x.trim()]||x.trim()).filter(x=>coords[x]);
 if(!codes.length)return '';
 return '<div class="editorial-pitch" role="img" aria-label="'+E(posLabel(position))+'"><i class="halfway"></i><i class="centre-circle"></i><i class="penalty left"></i><i class="penalty right"></i>'+[...new Set(codes)].map(x=>'<span class="position-marker" style="left:'+coords[x][0]+'%;top:'+coords[x][1]+'%" title="'+E(posLabel(x))+'"></span>').join('')+'</div>';
}
function profileStat(p,k,d,e){return '<div><dt>'+tr(d,e)+'</dt><dd>'+displayStat(p,k)+'</dd></div>'}
const editorialActionImages=Object.freeze({"2000212053":"assets/action/2000212053-2027.png","93135499":"assets/action/93135499-2027.png","61078249":"assets/action/61078249-2027.png","89072194":"assets/action/89072194-2027.webp","93006869":"assets/action/93006869-2027.webp","93023833":"assets/action/93023833-2027.webp","93023835":"assets/action/93023835-2027.webp","93057524":"assets/action/93057524-2027.webp","93084650":"assets/action/93084650-2027.webp","93122982":"assets/action/93122982-2027.webp","93123233":"assets/action/93123233-2027.webp","2000090647":"assets/action/2000090647-2027.webp","2000153170":"assets/action/2000153170-2027.webp","2000160247":"assets/action/2000160247-2027.webp","2000165263":"assets/action/2000165263-2027.webp","2000167497":"assets/action/2000167497-2027.webp","2000170002":"assets/action/2000170002-2027.webp","2000182035":"assets/action/2000182035-2027.webp","2000186697":"assets/action/2000186697-2027.webp","2000203583":"assets/action/2000203583-2027.webp","2000238184":"assets/action/2000238184-2027.webp","2000256756":"assets/action/2000256756-2027.webp","2000263732":"assets/action/2000263732-2027.webp","2000318921":"assets/action/2000318921-2027.webp","2000350259":"assets/action/2000350259-2027.webp","2000376066":"assets/action/2000376066-2027.webp","2000487296":"assets/action/2000487296-2027.webp","2000502383":"assets/action/2000502383-2027.webp","2000502387":"assets/action/2000502387-2027.webp","2000519948":"assets/action/2000519948-2027.webp","2000523327":"assets/action/2000523327-2027.webp","2000524473":"assets/action/2000524473-2027.webp","2000449000":"assets/action/2000449000-2027.png"});
function showPlayer(id){
 let p=S().players.find(x=>String(x.id)===String(id));if(!p)return;
 let names=String(p.name||'').trim().split(/\s+/),surname=names.length>1?names.pop():'',first=names.join(' '),pic=(imageUrl(p.photo)||(Object.hasOwn(squadCutoutFaces,imagePlayerId(p))?squadCutoutFaces[imagePlayerId(p)]:'')),actionPic=Object.hasOwn(editorialActionImages,imagePlayerId(p))?editorialActionImages[imagePlayerId(p)]:'';
 let stats=statFields.filter(([k])=>['apps','goals','assists','rating'].includes(k)),otherStats=statFields.filter(([k])=>!['apps','goals','assists','rating'].includes(k));
 let fact=(de,en,v)=>profileRow(tr(de,en),v);
 let age=p.age!=null&&p.age!==''?E(p.age)+' '+tr('Jahre','years'):'—';
 let details=fact('Alter','Age',age+(p.birth?' <small>('+E(formatDate(p.birth))+')</small>':''))+fact('Nationalität','Nationality',val(nationLabel(p.nationality)))+fact('Größe','Height',p.height?E(p.height)+' cm':'—')+fact('Starker Fuß','Preferred foot',val(playerLabel(p.foot,footPairs)))+fact('Im Verein seit','Joined',E(formatDate(p.joined)))+fact('Vertrag bis','Contract end',E(formatDate(p.contract)))+fact('Marktwert','Market value',money(p.value))+fact('Gehalt','Wage',p.wage!=null&&p.wage!==''?money(p.wage)+' / '+tr('Woche','week'):'—');
 let portrait=actionPic?'<figure class="editorial-action-figure"><div class="editorial-portrait editorial-action-photo"><img src="'+actionPic+'" alt="'+E(p.name)+' – '+tr('KI-generierte Spielszene','AI-generated match scene')+'"></div><figcaption>'+tr('KI-generierte Spielszene · Saison 2027','AI-generated match scene · 2027 season')+'</figcaption></figure>':'<div class="editorial-portrait">'+(pic?'<img src="'+pic+'" alt="'+E(p.name)+'">':'<div class="editorial-no-photo"><span>'+E((p.name||'?').split(/\s+/).map(x=>x[0]).slice(0,2).join(''))+'</span><small>'+tr('Kein Spielerfoto hinterlegt','No player portrait uploaded')+'</small></div>')+'</div>';
 let head='<aside class="editorial-player-identity">'+portrait+'<div class="editorial-name">'+(p.number!=null&&p.number!==''?'<div class="editorial-number">#'+E(p.number)+'</div>':'')+'<h2><span>'+E(first)+'</span>'+(surname?'<strong>'+E(surname)+'</strong>':'')+'</h2><p>'+val(posLabel(p.position))+(p.nationality?' · '+E(nationLabel(p.nationality)):'')+'</p></div>'+(p.notes?'<section class="editorial-notes"><h3>'+tr('Kurzporträt','Player notes')+'</h3><p>'+E(p.notes)+'</p></section>':'')+'<button class="editorial-upload" data-action="portrait:'+E(p.id)+'">'+tr('Porträt hinterlegen','Upload portrait')+'</button></aside>';
 let body='<div class="editorial-profile"><div class="editorial-profile-grid">'+head+'<div class="editorial-player-details"><div class="editorial-top"><section><h3>'+tr('Spielerprofil','Player profile')+'</h3><dl class="editorial-facts">'+details+'</dl></section><section class="editorial-side"><h3>'+tr('Positionen','Positions')+'</h3>'+editorialPitch(p.position)+'<p class="editorial-position">'+val(posLabel(p.position))+'</p><h3>'+tr('Saisondaten','Season data')+' '+E(active)+'</h3><dl class="editorial-statline">'+stats.map(([k,d,e])=>profileStat(p,k,d,e)).join('')+'</dl><dl class="editorial-extra-stats">'+otherStats.map(([k,d,e])=>profileStat(p,k,d,e)).join('')+'</dl></section></div><section class="editorial-attributes"><div class="editorial-sectionhead"><h3>'+tr('Attribute','Attributes')+'</h3><small>'+tr('Stand','As of')+': '+E(formatDate(p.attrDate||S().date))+'</small></div>'+attrView(p)+'</section></div></div><div class="editorial-profile-actions">'+btn(tr('Profil bearbeiten','Edit profile'),'edit:players:'+E(p.id),'blue')+btn(tr('Attribute aktualisieren','Update attributes'),'attributes:'+E(p.id))+btn(tr('Entwicklung','Development'),(academyYouth(p.team)?'academyDev:':'history:')+E(p.id))+btn(tr('Löschen','Delete'),'delete:players:'+E(p.id),'danger')+'</div></div>';
 showDialog((p.team&&p.team!=='First'?tr('Nachwuchs','Academy'):tr('1. Mannschaft','First team'))+' · '+tr('Spielerprofil','Player profile'),body);$('#dialog').classList.add('nordic-profile-dialog');
}
function historyCells(records,key){
 let last=null;
 return records.map(row=>{
  const n=academyAttrValue(row.attributes?.[key]);
  if(n===null)return '<td>—</td>';
  const diff=last===null?0:n-last;
  last=n;
  if(!diff)return '<td>'+n+'</td>';
  return '<td><strong class="'+(diff>0?'histGain':'histLoss')+'">'+n+' <small>'+(diff>0?'+':'−')+Math.abs(diff)+'</small></strong></td>';
 }).join('');
}
function fourMonthHistory(p){
 const records=academySnapshots(p);
 if(!records.length)return [];
 const start='2027-02-26'; // Beginning of this save's club archive
 const until=academyDate(S().date)?S().date:records.at(-1).date;
 const selected=[records[0]];
 let cursor=0;
 for(let months=4;;months+=4){
  const date=new Date(start);
  date.setUTCMonth(date.getUTCMonth()+months);
  const target=date.toISOString().slice(0,10);
  if(target>until)break;
  while(cursor+1<records.length&&records[cursor+1].date<=target)cursor++;
  if(records[cursor]!==selected.at(-1))selected.push(records[cursor]);
 }
 return selected;
}
function playerHistory(id){let p=S().players.find(x=>String(x.id)===String(id));if(!p)return;let h=fourMonthHistory(p);showDialog(tr('Entwicklung','Development')+' · '+E(p.name),h.length?'<p class="meta">'+tr('Erster Stand und danach alle vier Monate ab Archivbeginn. Angezeigt wird das tatsächliche Erfassungsdatum.','First record and four-month intervals from the start of the archive. Dates reflect actual records.')+'</p><div class="tablewrap historyGrid"><table><thead><tr><th>'+tr('Attribut','Attribute')+'</th>'+h.map(s=>'<th>'+formatDate(s.date)+'</th>').join('')+'</tr></thead><tbody>'+allAttrs.filter(([k])=>h.some(s=>s.attributes?.[k]!=null)).map(([k,d,e])=>'<tr><td>'+tr(d,e)+'</td>'+historyCells(h,k)+'</tr>').join('')+'</tbody></table></div>':empty(tr('Noch keine Attribut-Snapshots erfasst.','No snapshots recorded yet.'))); }
function matchPage(){let ms=sortedMatches().filter(m=>fixtureFilter==='all'||fixtureFilter==='played'&&done(m)||fixtureFilter==='upcoming'&&!done(m)||m.competition===fixtureFilter);let playedMs=played();let w=playedMs.filter(m=>result(m)==='W').length,d=playedMs.filter(m=>result(m)==='D').length,l=playedMs.filter(m=>result(m)==='L').length;return title(tr('Matchcenter','Match centre'),E(active)+' · '+E(S().league||''),btn(tr('Spiel hinzufügen','Add match'),'edit:matches','blue')+btn(tr('Import','Import'),'data'))+'<div class="metricgrid">'+metric(tr('Spiele','Matches'),playedMs.length)+metric(tr('Siege','Wins'),w)+metric(tr('Remis','Draws'),d)+metric(tr('Niederlagen','Losses'),l)+metric(tr('Tore','Goals'),playedMs.reduce((a,m)=>a+Number(m.for),0)+' : '+playedMs.reduce((a,m)=>a+Number(m.against),0))+'</div><div class="toolbar"><select id="fixtureFilter" aria-label="'+tr('Spiele filtern','Filter matches')+'">'+[['all',tr('Alle Spiele','All fixtures')],['played',tr('Ergebnisse','Results')],['upcoming',tr('Anstehend','Upcoming')],...[...new Set(S().matches.map(m=>m.competition).filter(Boolean))].map(x=>[x,x])].map(([v,t])=>'<option value="'+E(v)+'" '+(fixtureFilter===v?'selected':'')+'>'+E(t)+'</option>').join('')+'</select></div>'+panel(tr('Spielplan & Ergebnisse','Fixtures & results'),ms.length?'<div class="tablewrap"><table><thead><tr><th>'+tr('Datum','Date')+'</th><th>'+tr('Wettbewerb','Competition')+'</th><th>H/A</th><th>'+tr('Gegner','Opponent')+'</th><th>'+tr('Ergebnis','Result')+'</th><th>'+tr('Stadion','Stadium')+'</th></tr></thead><tbody>'+ms.map(m=>'<tr class="clickable" role="button" tabindex="0" data-action="match:'+E(m.id)+'"><td>'+formatDate(m.date)+'</td><td>'+val(m.competition)+'</td><td>'+val(m.venue)+'</td><td><b>'+crestLabel(m.opponent)+'</b></td><td><span class="result '+result(m)+'">'+score(m)+'</span></td><td>'+val(m.stadium)+'</td></tr>').join('')+'</tbody></table></div>':empty(tr('Keine Spiele in dieser Ansicht.','No fixtures in this view.')))}
function matchReportScorers(m){
 const raw=String(m.scorers||'').trim();if(!raw)return '<p class="mr-muted">'+tr('Noch nicht erfasst.','Not recorded.')+'</p>';
 const groups=raw.split(/\r?\n/).filter(Boolean).map(line=>{const sep=line.indexOf(':');return sep>0?{team:line.slice(0,sep).trim(),names:line.slice(sep+1).trim()}:null});
 if(groups.some(g=>!g||![club,m.opponent].includes(g.team)))return '<p class="mr-raw">'+E(raw)+'</p>';
 return groups.map(g=>'<div class="mr-scorer-group"><h4>'+E(g.team)+'</h4>'+(/^(Keine|None)$/i.test(g.names)?'<p class="mr-muted">'+tr('Keine Tore','No goals')+'</p>':'<ul class="mr-scorers">'+g.names.split(',').map(s=>{const v=s.trim(),p=v.match(/^(.*?)\s*\((\d+)\)$/);return '<li><span>'+E(p?p[1]:v)+'</span>'+(p?'<b>×'+E(p[2])+'</b>':'')+'</li>'}).join('')+'</ul>')+'</div>').join('')+(done(m)&&Number(m.against)>0&&!groups.some(g=>g.team===m.opponent)?'<p class="mr-muted">'+tr('Gegnerische Torschützen nicht vollständig erfasst.','Opposing scorers not fully recorded.')+'</p>':'');
}
function matchReportLineup(m){
 const raw=String(m.lineup||'').trim();if(!raw)return '<p class="mr-muted">'+tr('Noch nicht erfasst.','Not recorded.')+'</p>';
 const parsed=raw.match(/^Startelf:\s*([^\r\n]+)(?:\r?\nEingewechselt:\s*([^\r\n]+))?$/i);
 if(!parsed)return '<p class="mr-raw">'+E(raw)+'</p>';
 const players=parsed[1].split(',').map(s=>s.trim()).filter(Boolean),subs=(parsed[2]||'').split(',').map(s=>s.trim()).filter(Boolean);
 return '<h4>'+tr('Startelf','Starting XI')+'</h4><ul class="mr-starters">'+players.map(n=>'<li>'+E(n)+'</li>').join('')+'</ul>'+(subs.length?'<h4 class="mr-subheading">'+tr('Eingewechselt','Substitutes on')+'</h4><ul class="mr-subs">'+subs.map(s=>{const p=s.match(/^(.*?)\s*\((\d+)\. Min\.\)$/);return '<li><span class="mr-subminute">'+(p?E(p[2])+'′':'')+'</span><span class="mr-subicon" aria-hidden="true">↑</span><span>'+E(p?p[1]:s)+'</span></li>'}).join('')+'</ul>':'');
}
function matchReportStats(m){
 const raw=String(m.matchStats||'').trim();if(!raw)return '<p class="mr-muted">'+tr('Noch keine Spielstatistiken verfügbar.','No match statistics available.')+'</p>';
 const lines=raw.split(/\r?\n/), labels={'Schüsse':'Shots','Schüsse aufs Tor':'Shots on target','Ballbesitz (%)':'Possession (%)','xG':'xG','Ecken':'Corners','Fouls':'Fouls','Gelb':'Yellow cards','Rot':'Red cards'};
 if(lines[0].trim()!=='IFK : Gegner')return '<p class="mr-raw">'+E(raw)+'</p>';
 const rows=lines.slice(1).filter(Boolean).map(l=>l.match(/^(.+?):\s*(\d+(?:[.,]\d+)?)\s*:\s*(\d+(?:[.,]\d+)?)$/));
 if(!rows.length||rows.some(r=>!r))return '<p class="mr-raw">'+E(raw)+'</p>';
 const away=m.venue==='A',fmt=(v,percent)=>E(v)+(percent?' %':'');
 return '<div class="mr-stat-head"><b>'+E(away?m.opponent:club)+'</b><b>'+E(away?club:m.opponent)+'</b></div>'+rows.map(r=>{const a=Number(r[away?3:2].replace(',','.')),b=Number(r[away?2:3].replace(',','.')),total=a+b,percent=r[1]==='Ballbesitz (%)',left=total?100*a/total:0,right=total?100*b/total:0;
 return '<div class="mr-stat"><div class="mr-stat-values"><strong>'+fmt(r[away?3:2],percent)+'</strong><span>'+E(tr(percent?'Ballbesitz':r[1],percent?'Possession':(labels[r[1]]||r[1])))+'</span><strong>'+fmt(r[away?2:3],percent)+'</strong></div><div class="mr-bars" aria-hidden="true"><i class="'+(away?'mr-opponent':'mr-own')+'" style="width:'+left+'%"></i><i class="'+(away?'mr-own':'mr-opponent')+'" style="width:'+right+'%"></i></div></div>'}).join('');
}
function matchDetail(id){
 const m=S().matches.find(x=>x.id===id);if(!m)return;
 const away=m.venue==='A',home=away?m.opponent:club,visitor=away?club:m.opponent,meta=[[tr('Anstoß','Kick-off'),m.time],[tr('Stadion','Venue'),m.stadium],[tr('Zuschauer','Attendance'),m.attendance]].filter(([_,v])=>v!==undefined&&v!==null&&v!==''&&v!=='—'&&v!=='–');
 const section=(title,body)=>'<section class="mr-section"><h3>'+title+'</h3>'+body+'</section>';
 showDialog(E(m.competition||tr('Spiel','Match'))+' · '+formatDate(m.date),'<div class="match-report"><div class="mr-scoreboard">'+crestLabel(home,false)+'<strong class="mr-score">'+(done(m)?E(away?m.against:m.for)+' : '+E(away?m.for:m.against):'– : –')+'</strong>'+crestLabel(visitor,false)+'</div>'+(meta.length?'<div class="mr-meta">'+meta.map(([l,v])=>'<span>'+E(l)+' <b>'+E(v)+'</b></span>').join('')+'</div>':'')+'<div class="mr-grid"><div>'+section(tr('Aufstellung','Lineup'),matchReportLineup(m))+'</div><div>'+section(tr('Torschützen & Ereignisse','Scorers & events'),matchReportScorers(m))+section(tr('Spielstatistiken','Match statistics'),matchReportStats(m))+'</div></div>'+section(tr('Spielbericht','Match report'),m.notes?'<p class="mr-raw">'+E(m.notes)+'</p>':'<p class="mr-muted">'+tr('Noch kein Spielbericht erfasst.','No match report recorded.')+'</p>')+'<div class="formfoot">'+btn(tr('Spiel bearbeiten','Edit match'),'edit:matches:'+E(m.id),'blue')+btn(tr('Löschen','Delete'),'delete:matches:'+E(m.id),'danger')+'</div></div>');
 $('#dialog').classList.add('match-report-dialog');
}
function compPage(){let s=S();let t=[...s.table].sort((a,b)=>(Number(a.rank)||999)-(Number(b.rank)||999));return title(tr('Wettbewerbe','Competitions'),E(active)+' · '+E(s.league||''),btn(tr('Tabelleneintrag','Add table row'),'edit:table','blue')+btn(tr('Wettbewerb hinzufügen','Add competition'),'edit:competitions'))+'<div class="two">'+panel(E(s.league||tr('Tabelle','Standings')),t.length?'<div class="tablewrap"><table><thead><tr>'+['#',tr('Verein','Club'),...(lang==='de'?['SP','S','U','N','T','GT','DIF','PKT']:['P','W','D','L','GF','GA','GD','PTS'])].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+t.map(r=>'<tr class="clickable '+(r.team===club?'own':'')+'" data-action="edit:table:'+E(r.id)+'">'+['rank','team','played','won','drawn','lost','gf','ga','diff','points'].map(k=>'<td>'+(k==='team'?crestLabel(r.team,true):val(r[k]))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(t.length<16&&active==='2027'?'<div class="notice">'+t.length+tr(' von 16 Vereinen erfasst.',' of 16 clubs recorded.')+'</div>':''):empty(tr('Keine Tabelle vorhanden.','No standings.')))+panel(tr('Wettbewerbe','Competitions'),s.competitions.map(c=>'<div class="listrow"><div><strong>'+E(c.name)+'</strong><div class="meta">'+val(lang==='en'?String(c.status||'').replace(/^Vor Saisonstart$/,'Pre-season').replace(/^Nächstes Spiel:/,'Next match:'):c.status)+'</div></div>'+btn(tr('Bearbeiten','Edit'),'edit:competitions:'+E(c.id),'subtle')+'</div>').join('')||empty(tr('Keine Wettbewerbe.','No competitions.')))+'</div>'}
function transferPage(){let ts=S().transfers;let inc=ts.filter(t=>t.direction==='Zugang'),out=ts.filter(t=>t.direction==='Abgang');let sum=rs=>rs.reduce((x,t)=>x+(Number(t.fee)||0),0);let table=rs=>rs.length?'<div class="tablewrap"><table><thead><tr><th>'+tr('Spieler','Player')+'</th><th>'+tr('Verein','Club')+'</th><th>'+tr('Datum','Date')+'</th><th>'+tr('Typ','Type')+'</th><th>'+tr('Ablöse','Fee')+'</th></tr></thead><tbody>'+rs.map(t=>'<tr class="clickable" role="button" tabindex="0" data-action="edit:transfers:'+E(t.id)+'"><td><b>'+E(t.name)+'</b></td><td>'+val(t.club)+'</td><td>'+formatDate(t.date)+'</td><td>'+val(t.type)+'</td><td>'+money(t.fee)+'</td></tr>').join('')+'</tbody></table></div>':empty(tr('Noch keine Transfers erfasst.','No transfers recorded.'));return title(tr('Transfers','Transfers'),tr('Transferhistorie der Saison','Transfer history for season')+' '+E(active),btn(tr('Transfer erfassen','Add transfer'),'edit:transfers','blue'))+'<div class="metricgrid">'+metric(tr('Zugänge','Arrivals'),inc.length)+metric(tr('Abgänge','Departures'),out.length)+metric(tr('Ausgaben','Spent'),money(sum(inc)))+metric(tr('Einnahmen','Received'),money(sum(out)))+metric(tr('Transfersaldo','Net transfer balance'),money(sum(out)-sum(inc)))+'</div><div class="two equal">'+panel(tr('Zugänge','Arrivals'),table(inc))+panel(tr('Abgänge','Departures'),table(out))+'</div>'}
function financial(){let fs=[...S().finance].sort((a,b)=>String(a.date).localeCompare(String(b.date))),last=fs.at(-1),max=Math.max(1,...fs.map(f=>Math.abs(Number(f.balance)||0)));return title(tr('Finanzen','Finances'),tr('Finanzentwicklung und Budgetverlauf','Financial development and budgets')+' · '+E(active),btn(tr('Finanzstand erfassen','Add financial snapshot'),'edit:finance','blue'))+'<div class="metricgrid">'+metric(tr('Kontostand','Bank balance'),money(last?.balance))+metric(tr('Transferbudget','Transfer budget'),money(last?.transferBudget))+metric(tr('Gehaltsbudget / Woche','Wage budget / week'),money(last?.wageBudget))+metric(tr('Gehaltskosten / Woche','Weekly wages'),money(last?.wages))+'</div>'+panel(tr('Kontostand im Verlauf','Balance over time'),fs.length?'<div class="chart">'+fs.slice(-12).map(f=>'<div class="barcol"><span>'+money(f.balance)+'</span><div class="bar '+(Number(f.balance)<0?'neg':'')+'" style="height:'+Math.max(1,Math.abs(Number(f.balance)||0)/max*83)+'%"></div><span>'+formatDate(f.date)+'</span></div>').join('')+'</div><div class="tablewrap"><table><thead><tr><th>'+tr('Datum','Date')+'</th><th>'+tr('Kontostand','Balance')+'</th><th>'+tr('Transferbudget','Transfer budget')+'</th><th>'+tr('Gehaltsbudget','Wage budget')+'</th><th>'+tr('Gehälter','Wages')+'</th><th>'+tr('Einnahmen','Income')+'</th><th>'+tr('Ausgaben','Expenses')+'</th></tr></thead><tbody>'+fs.map(f=>'<tr class="clickable" role="button" tabindex="0" data-action="edit:finance:'+E(f.id)+'"><td>'+formatDate(f.date)+'</td>'+['balance','transferBudget','wageBudget','wages','income','expense'].map(k=>'<td>'+money(f[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty(tr('Importiere oder erfasse den ersten Finanzstand aus dem FM.','Import or record your first FM financial snapshot.')))}
const infraFields=[
 ['stadium','Stadion','Stadium','text',true],['city','Stadt','City','text'],['capacity','Kapazität','Capacity','number'],['built','Baujahr','Built','number'],['pitch','Spielfeld','Pitch dimensions','text'],['heating','Rasenheizung','Undersoil heating','text'],
 ['facilities','Stadionzustand','Stadium condition','text'],['training','Trainingseinrichtungen','Training facilities','text'],['youth','Jugendeinrichtungen','Youth facilities','text'],['youthCoaching','Jugendtraining','Junior coaching','text'],['youthRecruitment','Jugendrekrutierung','Youth recruitment','text'],['offices','Geschäftsräume','Corporate facilities','text'],
 ['avgAttendance','Ø Zuschauer (FM)','Avg attendance (FM)','number'],['seasonTickets','Dauerkarten','Season tickets','number'],['recordAttendance','Zuschauerrekord','Record attendance','number']
];
const infraLevels=['training','youth','youthCoaching','youthRecruitment','facilities','offices'];
const infraStatus=['Geplant','Genehmigt','In Umsetzung','Abgeschlossen','Abgebrochen'];
const infraStatusEn=['Planned','Approved','In progress','Completed','Cancelled'];
const facilityTerms=Object.entries({
'Ja':'Yes','Nein':'No','Vorhanden':'Available','Nicht vorhanden':'Unavailable','Keine':'None','Kein':'None','Unbekannt':'Unknown','Großartig':'Excellent','Durchschnittlich':'Average','Brauchbare Einrichtungen':'Adequate facilities','Brauchbar':'Adequate','Hervorragend':'Superb','Ausgezeichnet':'Excellent','Sehr gut':'Very good','Gut':'Good','Ordentlich':'Decent','Angemessen':'Adequate','Ausreichend':'Adequate','Schlecht':'Poor','Sehr schlecht':'Very poor','Unterdurchschnittlich':'Below average','Überdurchschnittlich':'Above average','Einfach':'Basic','Bescheiden':'Modest','Modern':'Modern','Erstklassig':'Top class','Weltklasse':'World class','Exzellent':'Excellent','Solide':'Solid','Einfachste':'Basic','Minimal':'Minimal','Begrenzt':'Limited','Umfangreich':'Extensive','Außergewöhnlich':'Exceptional','Gut etabliert':'Well established','Etabliert':'Established','Grundlegend':'Basic','Naturrasen':'Natural grass','Kunstrasen':'Artificial turf','Hybridrasen':'Hybrid grass','Rasen':'Grass','Neubau':'New construction','Stadionausbau':'Stadium expansion','Trainingszentrum':'Training centre','Jugendakademie':'Youth academy','Rasenheizung':'Undersoil heating'
});
function infraText(v){
 if(lang!=='en'||!v)return v;
 let key=String(v).trim().toLowerCase();
 let pair=facilityTerms.find(([de])=>de.toLowerCase()===key);
 if(pair)return pair[1];
 let m=key.match(/^(.+?) (trainingseinrichtungen|jugendeinrichtungen|einrichtungen|geschäftsräume|jugendrekrutierung|jugendtraining)$/);
 if(!m)return v;
 let adj=facilityTerms.find(([de])=>[de.toLowerCase(),de.toLowerCase()+'e',de.toLowerCase()+'es',de.toLowerCase()+'en'].includes(m[1]));
 let noun=infraFields.find(f=>f[1].toLowerCase()===m[2]);
 return adj?adj[1]+' '+(noun?noun[2].toLowerCase():'facilities'):v
}
const infraRows=(obj,keys)=>keys.map(k=>{let f=infraFields.find(x=>x[0]===k);return '<div class="infra-row"><span>'+tr(f[1],f[2])+'</span><strong>'+ (f[3]==='number'?infraNum(obj[k]):val(['stadium','city'].includes(k)?obj[k]:infraText(obj[k])))+'</strong></div>'}).join('');
function infraNum(x){return x!==''&&x!=null&&Number.isFinite(Number(x))?Number(x).toLocaleString(lang==='de'?'de-DE':'en-GB'):'—'}
function infraHistory(){return Array.isArray(db.club.infrastructureHistory)?db.club.infrastructureHistory:[]}
function infraProjects(){return Array.isArray(db.club.infrastructureProjects)?db.club.infrastructureProjects:[]}
function infraRecord(c,date,season){return {date,season,values:Object.fromEntries(infraFields.map(([k])=>[k,c[k]??'']))}}
function infraSaveRecord(c,date,season){let next=infraRecord(c,date,season);db.club.infrastructureHistory=[...infraHistory().filter(r=>r.date!==date||r.season!==season),next].sort((a,b)=>a.date.localeCompare(b.date));}
function infraProjectLabel(status){let i=infraStatus.indexOf(status);return i<0?val(status):tr(infraStatus[i],infraStatusEn[i])}
function infrastructure(){
 let c=db.club, history=infraHistory().slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))), projects=infraProjects().slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 let recent=history[0];
 let stadium='<figure class="heritage-stadium infra-stadium"><div class="heritage-photo" role="img" aria-label="Östgötaporten"></div><figcaption><div class="meta">'+(c.stadium!=='Östgötaporten'?tr('Bisherige Vereinsheimat: Östgötaporten','Historic club home: Östgötaporten'):'')+'</div><small class="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:Nyaparken.jpg" target="_blank" rel="noopener noreferrer">'+tr('Foto','Photo')+': Magnus.bark</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a></small></figcaption></figure>';
 let historyTable=history.length?'<div class="tablewrap"><table class="infra-history"><thead><tr><th>'+tr('Datum / Saison','Date / season')+'</th><th>'+tr('Stadion / Kapazität','Stadium / capacity')+'</th><th>'+tr('Training','Training')+'</th><th>'+tr('Jugend','Youth')+'</th><th>'+tr('Rekrutierung','Recruitment')+'</th><th>'+tr('Jugendtraining','Junior coaching')+'</th><th></th></tr></thead><tbody>'+history.map((r,i)=>'<tr><td>'+E(formatDate(r.date))+'<div class="meta">'+E(r.season)+'</div></td><td>'+val(r.values?.stadium)+'<div class="meta">'+infraNum(r.values?.capacity)+'</div></td>'+['training','youth','youthRecruitment','youthCoaching'].map(k=>'<td>'+val(infraText(r.values?.[k]))+'</td>').join('')+'<td>'+btn(tr('Details','Details'),'infraSnapshot:'+E(r.season)+':'+E(r.date),'heritage-link')+'</td></tr>').join('')+'</tbody></table></div>':empty(tr('Noch kein Infrastrukturstand archiviert. Erfasse den ersten Stand anhand der FM-Vereinsübersicht.','No facilities snapshot archived. Record the first snapshot from the FM club overview.'),'infraEdit',tr('Stand erfassen','Record snapshot'));
 let projectList=projects.length?projects.map(r=>'<article class="infra-project"><div class="infra-project-head"><h3>'+E(infraText(r.name))+'</h3><span class="infra-status" data-status="'+infraStatus.indexOf(r.status)+'">'+infraProjectLabel(r.status)+'</span></div><div class="meta">'+E(formatDate(r.date))+' · '+E(r.season)+'</div><div class="infra-project-numbers">'+metric(tr('Kosten','Cost'),money(r.cost))+metric(tr('Fertigstellung','Completion'),val(r.completion?formatDate(r.completion):''))+'</div>'+(r.notes?'<p>'+E(infraText(r.notes))+'</p>':'')+btn(tr('Bearbeiten','Edit'),'infraProject:'+E(r.id),'heritage-link')+'</article>').join(''): '<p class="heritage-muted">'+tr('Noch keine Ausbaumaßnahmen erfasst.','No development projects recorded.')+'</p>';
 return '<div class="infra-page">'+title(tr('Infrastruktur','Facilities'),E(c.city)+' · '+tr('Aktueller Vereinsstand','Current club information')+(recent?' · '+tr('Letzter erfasster Stand','Last recorded')+' '+E(formatDate(recent.date)):''),btn(tr('Stand erfassen / bearbeiten','Record / edit snapshot'),'infraEdit','blue'))+
 '<div class="infra-hero">'+stadium+'<section class="infra-stadium-info"><h2>'+E(c.stadium)+'</h2><div class="infra-capacity"><strong>'+infraNum(c.capacity)+'</strong><span>'+tr('Plätze','capacity')+'</span></div>'+infraRows(c,['built','pitch','heating','facilities'])+'</section></div>'+
 '<div class="infra-cols"><section class="infra-section"><h2>'+tr('Trainingszentrum & Akademie','Training centre & academy')+'</h2>'+infraRows(c,['training','youth','youthCoaching','youthRecruitment','offices'])+'</section><section class="infra-section"><h2>'+tr('Zuschauer & Dauerkarten','Attendance & season tickets')+'</h2>'+infraRows(c,['avgAttendance','seasonTickets','recordAttendance'])+'</section></div>'+
 '<section class="infra-section"><div class="infra-section-head"><h2>'+tr('Ausbau & Bauprojekte','Development projects')+'</h2>'+btn(tr('Projekt hinzufügen','Add project'),'infraProject','blue')+'</div><div class="infra-projects">'+projectList+'</div></section>'+
 '<section class="infra-section"><div class="infra-section-head"><h2>'+tr('Infrastruktur im Saisonverlauf','Facilities history')+'</h2></div>'+historyTable+'</section></div>'
}
function infraEdit(){
 let c=db.club;formDialog(tr('Infrastrukturstand erfassen','Record facilities snapshot'),[['snapshotDate','FM-Datum','FM date','date',true],...infraFields],{...c,...Object.fromEntries([...infraLevels,'heating','pitch'].map(k=>[k,infraText(c[k])])),snapshotDate:S().date},v=>{
  for(let k of [...infraLevels,'heating','pitch'])if(v[k]===infraText(c[k]))v[k]=c[k];
  let date=v.snapshotDate;delete v.snapshotDate;
  if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date)||infraFields.some(([k,,,type])=>type==='number'&&v[k]!==''&&(!Number.isInteger(Number(v[k]))||Number(v[k])<0))){toast(tr('Bitte ein FM-Datum und gültige, nichtnegative Zahlen angeben.','Enter an FM date and valid non-negative whole numbers.'));return}
  let next={...c,...v};infraSaveRecord(next,date,active);let newest=infraHistory().at(-1);if(newest?.date===date&&newest?.season===active)Object.assign(c,v);save();$('#dialog').close();render();
 },'<p class="meta">'+tr('Der Stand wird mit FM-Datum und Saison archiviert. Der neueste Stand wird als aktueller Vereinsstand angezeigt.','The snapshot is archived with its FM date and season. The newest snapshot becomes the current club information.')+'</p>')
}
function infraSnapshot(season,date){let r=infraHistory().find(x=>x.season===season&&x.date===date);if(!r)return;showDialog(tr('Infrastrukturstand','Facilities snapshot')+' · '+E(formatDate(r.date)), '<div class="meta">'+tr('Saison','Season')+' '+E(r.season)+'</div>'+infraRows(r.values||{},infraFields.map(f=>f[0])))}
function infraProject(id){
 let old=infraProjects().find(r=>r.id===id);formDialog(tr(old?'Bauprojekt bearbeiten':'Bauprojekt hinzufügen',old?'Edit development project':'Add development project'),[['name','Projekt','Project','text',true],['date','FM-Datum','FM date','date',true],['status','Status','Status','select',infraStatus],['cost','Kosten (€)','Cost (€)','number'],['completion','Geplante / tatsächliche Fertigstellung','Planned / actual completion','date'],['notes','Notizen','Notes','textarea']],old||{date:S().date,status:infraStatus[0]},v=>{
  if(!v.name.trim()||!v.date||!infraStatus.includes(v.status)||(v.cost!==''&&(!Number.isFinite(Number(v.cost))||Number(v.cost)<0))){toast(tr('Bitte gültigen Namen, Datum und Kosten angeben.','Enter a valid name, date and cost.'));return}
  let row={...old,...v,name:v.name.trim(),id:old?.id||uid(),season:old?.season||active};db.club.infrastructureProjects=[...infraProjects().filter(r=>r.id!==row.id),row];save();$('#dialog').close();render()
 },old?'<div class="formfoot">'+btn(tr('Projekt löschen','Delete project'),'infraDelete:'+E(old.id),'danger')+'</div>':'')
}
function infraDelete(id){if(!infraProjects().some(r=>r.id===id)||!confirm(tr('Dieses Bauprojekt wirklich löschen?','Delete this development project?')))return;db.club.infrastructureProjects=infraProjects().filter(r=>r.id!==id);save();$('#dialog').close();render()}
function recordList(list,type,emptyText){return list.length?[...list].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).map(n=>'<div class="listrow"><div><div class="meta">'+(n.date?formatDate(n.date)+' · ':'')+E(n.category||n.status||'')+'</div><strong>'+E(n.title||n.name)+'</strong>'+(n.body?'<div class="small muted">'+E(n.body).slice(0,170)+(n.body.length>170?'…':'')+'</div>':'')+'</div><div class="actions">'+btn('›','read:'+type+':'+E(n.id),'subtle')+btn(tr('Bearbeiten','Edit'),'edit:'+type+':'+E(n.id),'subtle')+'</div></div>').join(''):empty(emptyText)}
function chronicle(){let s=S();let archive=Object.entries(db.seasons).sort(([a],[b])=>b.localeCompare(a));return title(tr('Vereinschronik','Club archive'),tr('Spielzeiten, Meilensteine und Saisonziele','Seasons, milestones and season goals'),btn(tr('Neue Saison','New season'),'newSeason','blue')+btn(tr('Meilenstein hinzufügen','Add milestone'),'edit:notes'))+'<div class="two"><div class="stack">'+panel(tr('Saisonarchiv','Season archive'),archive.map(([name,a])=>{let m=a.matches.filter(done);return '<div class="listrow"><div><strong>'+E(name)+'</strong><div class="meta">'+E(a.league||'')+' · '+m.length+' '+tr('Spiele','matches')+' · '+E(a.coach||'')+'</div></div>'+btn(name===active?tr('Aktiv','Active'):tr('Öffnen','Open'),'season:'+E(name),name===active?'blue':'')+'</div>'}).join(''))+panel(tr('Meilensteine','Milestones'),recordList(s.notes,'notes',tr('Noch keine Meilensteine.','No milestones.'))+btn(tr('Hinzufügen','Add'),'edit:notes'))+panel(tr('Nachrichtenarchiv','News archive'),recordList(s.news,'news',tr('Keine Meldungen.','No news.'))+btn(tr('Meldung hinzufügen','Add news'),'edit:news'))+'</div><div class="stack">'+panel(tr('Saisonziele','Season goals'),recordList(s.goals,'goals',tr('Keine Ziele festgelegt.','No goals set.'))+btn(tr('Ziel hinzufügen','Add goal'),'edit:goals'))+panel(tr('Saisondaten','Season details'),'<div class="listrow"><span>'+tr('FM-Datum','FM date')+'</span><strong>'+formatDate(s.date)+'</strong></div><div class="listrow"><span>'+tr('Liga','League')+'</span><strong>'+val(s.league)+'</strong></div><div class="listrow"><span>'+tr('Trainer','Coach')+'</span><strong>'+val(s.coach)+'</strong></div>'+btn(tr('Bearbeiten','Edit'),'seasonEdit','blue'))+'</div></div>'}
const awardKinds=['Verein','Individuell','Trainer','Nachwuchs'];
function awardLabel(k){return tr(k,({Verein:'Club',Individuell:'Individual',Trainer:'Manager',Nachwuchs:'Academy'})[k]||k)}
const awardMonths=[['Juni','June'],['August','August'],['September','September']];
const nymanPrizes=[
 ['Spieler des Jahres','Player of the Year','player-year',/spieler des jahres|player of the year|årets spelare/i],
 ['Torschützenkönig','Top Scorer','boot',/torschützenkönig|top scorer|golden boot|skytteligavinnare/i]
];
function missingNyman(){
 if(String(active)!=='2027')return [];
 return nymanPrizes.filter(p=>!S().awards.some(a=>/nyman/i.test([a.recipient,a.title].join(' '))&&p[3].test(a.title))).map(p=>({title:p[0]+' · 2027',date:'2027-12-06',category:'Individuell',recipient:'Christoffer Nyman',body:'Superettan'}))
}
function nymanPanel(){
 if(String(active)!=='2027'||(awardFilter&&awardFilter!=='Individuell'))return '';
 const prize=([de,en,file])=>'<figure><img src="assets/cabinet/'+file+'.webp" alt=""><figcaption>'+tr(de,en)+'</figcaption></figure>';
 return '<aside class="awardLead wieland nyman">'+prize(nymanPrizes[0])+'<div><small>SUPERETTAN · 2027</small><h2>Christoffer Nyman</h2><time datetime="2027-12-06">'+tr('6. Dezember 2027','6 December 2027')+'</time><div class="wonMonths">'+tr('28 Spiele · 22 Tore · Ø-Note 7,22','28 appearances · 22 goals · Average rating 7.22')+'</div>'+(missingNyman().length?btn(tr('Ins Archiv übernehmen','Add to archive'),'nymanImport'):'')+'</div>'+prize(nymanPrizes[1])+'</aside>'
}
function awardTitle(a){
 const prize=nymanPrizes.find(p=>a.title===p[0]+' · 2027');
 if(prize)return tr(prize[0],prize[1])+' · 2027';
 const m=awardMonths.find(pair=>a.title==='Trainer des Monats · '+pair[0]+' 2027');
 return m?tr(a.title,'Manager of the Month · '+m[1]+' 2027'):a.title
}
function missingHonours(){
 if(String(active)!=='2027')return [];
 return ['2027-07-01','2027-09-01','2027-10-01'].flatMap((date,i)=>{
 const pair=awardMonths[i];

 if(S().awards.some(a=>{
 const t=[a.title,a.recipient,a.body].join(' ').toLowerCase();
 return /wieland/.test(t)&&/trainer des monats|manager of the month|månadens tränare/.test(t)&&
 (pair.some(m=>t.includes(m.toLowerCase()))||(!/juni|june|august|september/.test(t)&&(a.date===date||a.date?.slice(0,7)===['2027-06','2027-08','2027-09'][i])))
 }))return [];
 return [{date,category:'Trainer',recipient:'Joris Wieland',title:'Trainer des Monats · '+pair[0]+' 2027',body:'Superettan'}]
 })
}
let awardFilter='';
function awardsPage(){
 const rows=[...S().awards].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const pending=missingHonours();
 const shown=rows.filter(a=>!awardFilter||a.category===awardFilter);
 return title(tr('Auszeichnungen','Awards'),tr('Saison','Season')+' '+E(active),btn(tr('Auszeichnung hinzufügen','Add award'),'edit:awards','blue')+btn(tr('Trophäenschrank','Trophy cabinet'),'go:trophies'))+
 (String(active)==='2027'&&(!awardFilter||awardFilter==='Trainer')?
 '<aside class="awardLead wieland"><img class="coach" src="assets/joris-wieland.webp" alt=""><div><small>SUPERETTAN</small><h2>Joris Wieland</h2><strong>'+tr('Trainer des Monats','Manager of the Month')+'</strong><div class="wonMonths">'+awardMonths.map(pair=>'<span>'+tr(...pair)+' 2027</span>').join('')+'</div>'+
 (pending.length?btn(tr('Ins Archiv übernehmen','Add to archive'),'awardImport'):'')+'</div><img class="prize" src="assets/cabinet/wieland.webp" alt="Månadens tränare · Joris Wieland"></aside>':'')+
 nymanPanel()+
 '<div class="awardFilters">'+['',...awardKinds].map((k,i)=>btn((k?awardLabel(k):tr('Alle','All'))+' · '+[...rows,...pending,...missingNyman()].filter(a=>!k||a.category===k).length,'awardFilter:'+i,awardFilter===k?'blue':'')).join('')+'</div>'+
 (shown.length?shown.map(a=>'<article class="awardLine"><div class="meta">'+(a.date?E(formatDate(a.date)):'—')+'<br>'+E(awardLabel(a.category||''))+'</div><div><h2>'+E(awardTitle(a))+'</h2><strong>'+E(a.recipient||'')+'</strong>'+(a.body?'<p>'+E(a.body)+'</p>':'')+'</div>'+btn(tr('Bearbeiten','Edit'),'edit:awards:'+E(a.id))+'</article>').join(''):String(active)==='2027'&&['','Individuell','Trainer'].includes(awardFilter)?'':empty(tr('Keine Auszeichnungen in dieser Auswahl.','No awards in this selection.')))
}

function staff(){let s=S(),m=played();let w=m.filter(x=>result(x)==='W').length;return title(tr('Trainer & Mitarbeiter','Coach & staff'),E(active),btn(tr('Mitarbeiter hinzufügen','Add staff'),'edit:staff','blue')+btn(tr('Trainer bearbeiten','Edit coach'),'seasonEdit'))+'<div class="two">'+panel(E(s.coach||tr('Cheftrainer','Head coach')),'<div class="meta">'+tr('Cheftrainer · Saisonbilanz','Head coach · season record')+'</div><div class="metricgrid">'+metric(tr('Spiele','Matches'),m.length)+metric(tr('Siege','Wins'),w)+metric(tr('Siegquote','Win rate'),m.length?(100*w/m.length).toFixed(1)+'%':'—')+metric(tr('Punkte / Spiel','Points per game'),m.length?((3*w+m.filter(x=>result(x)==='D').length)/m.length).toFixed(2):'—')+'</div>'+form())+panel(tr('Mitarbeiterstab','Staff'),s.staff.map(p=>'<div class="listrow"><div><strong>'+E(p.name)+'</strong><div class="meta">'+val(p.role)+'</div></div>'+btn(tr('Bearbeiten','Edit'),'edit:staff:'+E(p.id),'subtle')+'</div>').join('')||empty(tr('Keine Mitarbeiter erfasst.','No staff recorded.')))+'</div>'}
/* Academy: read existing season records and preserve confirmed team observations. */
let academyTab='U19',academyFilter='',academySort='name',academyDir=1,academyPlayer='',academyPeriod='all';
const academyYouth=t=>t==='U19'||t==='Reserve';
const academyDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const academyValue=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))?Number(v):null;
const academyAttrValue=v=>{let n=academyValue(v);return Number.isInteger(n)&&n>=1&&n<=20?n:null};
function academySnapshots(p,archive=db){
 const entries=new Map();
 for(const season of Object.values(archive.seasons||{})){
  const player=season.players?.find(x=>String(x.id)===String(p.id));
  if(!player)continue;
  for(const h of [...(Array.isArray(player.history)?player.history:[]),{date:player.attrDate,attributes:player.attributes}]){
   if(!academyDate(h?.date)||!h.attributes||typeof h.attributes!=='object')continue;
   const safe=Object.fromEntries(allAttrs.map(([k])=>[k,academyAttrValue(h.attributes[k])]).filter(([,v])=>v!==null));
   if(Object.keys(safe).length)entries.set(h.date,{date:h.date,attributes:{...(entries.get(h.date)?.attributes||{}),...safe}});
  }
 }
 return [...entries.values()].filter(h=>!academyDate(S().date)||h.date<=S().date).sort((a,b)=>a.date.localeCompare(b.date));
}
function academyChanges(p){
 const h=academySnapshots(p);if(h.length<2)return null;
 const latest=h.at(-1),prior=h.at(-2),changes=allAttrs.flatMap(([k,d,e])=>{let a=academyAttrValue(latest.attributes[k]),b=academyAttrValue(prior.attributes[k]);return a===null||b===null?[]:[{key:k,label:tr(d,e),value:a,delta:a-b}]});
 return changes.length?{changes,from:prior.date,to:latest.date}:null;
}
function academyTeamObservations(p){
 return (Array.isArray(p?.academyTeams)?p.academyTeams:[]).filter(o=>academyDate(o?.date)&&['U19','Reserve','First'].includes(o.team));
}
function academyTrackTeam(next,row,old,priorArchive,seasonName,date){
 if(!academyDate(date)||!['U19','Reserve','First'].includes(row.team)||!/^\d+$/.test(String(row.id||'')))return;
 let byDate=new Map();
 for(const [year,s] of Object.entries(priorArchive.seasons||{})){
  const p=s.players?.find(x=>String(x.id)===String(row.id));if(!p)continue;
  for(const o of academyTeamObservations(p))if(o.date<=date)byDate.set(o.date,o.team);
  // A dated pre-update roster entry is a baseline, never an inferred promotion date.
  if(!academyTeamObservations(p).length&&academyDate(s.date)&&s.date<date&&['U19','Reserve','First'].includes(p.team))byDate.set(s.date,p.team);
 }
 for(const o of academyTeamObservations(old))if(o.date<=date)byDate.set(o.date,o.team);
 for(const o of academyTeamObservations(next))byDate.set(o.date,o.team);
 const latest=[...byDate].sort(([a],[b])=>a.localeCompare(b)).at(-1);
 if(latest&&latest[0]>date)return; // preserve newer archived observations
 byDate.set(date,row.team);
 let observations=[...byDate].sort(([a],[b])=>a.localeCompare(b)).map(([date,team])=>({date,team}));
 next.academyTeams=observations.filter((o,i,a)=>i===0||o.team!==a[i-1].team);
}
function academyPromotions(){
 const all=new Map();for(const s of Object.values(db.seasons))for(const p of s.players||[]){
  const id=String(p.id);if(!/^\d+$/.test(id))continue;
  let entry=all.get(id)||{name:p.name,observations:new Map()};
  if(p.name)entry.name=p.name;
  for(const o of academyTeamObservations(p))if(!academyDate(S().date)||o.date<=S().date)entry.observations.set(o.date,o.team);
  all.set(id,entry);
 }
 let promoted=[],hasTracking=false;
 for(const [id,p] of all){
  const h=[...p.observations].sort(([a],[b])=>a.localeCompare(b));
  if(h.some(([date,team])=>academyYouth(team)&&date.slice(0,4)<=String(active)))hasTracking=true;
  const hit=h.find(([date,team],i)=>i>0&&date.slice(0,4)===String(active)&&team==='First'&&academyYouth(h[i-1][1]));
  if(hit)promoted.push({id,name:p.name,date:hit[0]});
 }
 return {promoted,hasTracking};
}
function academyFace(p){
 const id=String(p.id),src=Object.hasOwn(squadCutoutFaces,id)?squadCutoutFaces[id]:imageUrl(p.photo);
 return '<span class="academy-face">'+(src?'<img loading="lazy" src="'+src+'" alt="">':E((p.name||'?').split(/\s+/).map(x=>x[0]).slice(0,2).join('')))+'</span>';
}
function academyDelta(p){
 const c=academyChanges(p);if(!c)return '<span class="academy-muted">—</span>';
 return netLabel(c.changes.reduce((sum,x)=>sum+x.delta,0));
}
function academyNumber(p,k){return academyValue(p[k])}
function academyRoster(players){
 const q=academyFilter.trim().toLocaleLowerCase(),rows=players.filter(p=>!q||[p.name,p.position,posLabel(p.position),p.nationality,nationLabel(p.nationality)].some(v=>String(v||'').toLocaleLowerCase().includes(q)));
 const cols=[['name','Spieler','Player'],['position','Position','Position'],['age','Alter','Age'],['apps','Spiele','Apps'],['minutes','Minuten','Minutes'],['goals','Tore','Goals'],['assists','Vorlagen','Assists'],['rating','Ø-Note','Avg rating'],['development','Entw.','Dev.']];
 const sortValue=p=>academySort==='development'?(()=>{let c=academyChanges(p);return c?c.changes.reduce((a,v)=>a+v.delta,0):null})():['name','position'].includes(academySort)?String(p[academySort]||''):academyNumber(p,academySort);
 rows.sort((a,b)=>{let x=sortValue(a),y=sortValue(b);if(x===null||x==='')return y===null||y===''?0:1;if(y===null||y==='')return -1;return academyDir*(typeof x==='string'?x.localeCompare(y,lang):x-y)||String(a.name).localeCompare(String(b.name),lang)});
 const head=cols.map(([k,d,e])=>'<th aria-sort="'+(academySort===k?(academyDir===1?'ascending':'descending'):'none')+'"><button class="academy-sort" data-action="academySort:'+k+'">'+tr(d,e)+(academySort===k?' '+(academyDir===1?'↑':'↓'):'')+'</button></th>').join('');
 const table='<div class="tablewrap academy-tablewrap"><table class="academy-table"><thead><tr>'+head+'</tr></thead><tbody>'+rows.map(p=>'<tr><td><button class="academy-playerlink" data-action="player:'+E(p.id)+'">'+academyFace(p)+'<span><b>'+E(p.name)+'</b><small>'+val(nationLabel(p.nationality))+'</small></span></button></td><td>'+val(posLabel(p.position))+'</td>'+['age','apps','minutes','goals','assists','rating'].map(k=>'<td class="num">'+displayStat(p,k)+'</td>').join('')+'<td><button class="academy-devlink" data-action="academyDev:'+E(p.id)+'" aria-label="'+E(tr('Entwicklung: ','Development: ')+p.name)+'">'+academyDelta(p)+'</button></td></tr>').join('')+'</tbody></table></div>';
 return '<section class="academy-section"><div class="academy-sectionhead"><h2>'+tr('Nachwuchskader','Academy squad')+' · '+E(academyTab)+'</h2><input id="academyFilter" type="search" aria-label="'+tr('Spieler suchen','Search players')+'" placeholder="'+tr('Name, Position, Nationalität …','Name, position, nationality …')+'" value="'+E(academyFilter)+'"></div>'+(rows.length?table:'<p class="academy-empty">'+(players.length?tr('Keine passenden Spieler.','No matching players.'):tr('Keine Spieler für diese Mannschaft importiert.','No players imported for this team.'))+'</p>')+'<p class="academy-muted">'+tr('Entw.: Punkte seit der vorherigen Erfassung. — = keine Vergleichsdaten.','Dev.: net points since the previous record. — = no comparison data.')+'</p></section>';
}
function academyChart(points){
 if(!points.length)return '<p class="academy-empty">'+tr('Keine Messwerte im gewählten Zeitraum.','No values in this period.')+'</p>';
 const W=720,H=230,left=43,right=18,top=16,bottom=34,ms=points.map(p=>Date.parse(p.date)),a=ms[0],b=ms.at(-1);
 const values=points.map(p=>p.value),step=Math.max(1,Math.ceil((Math.max(...values)-Math.min(...values))/5));
 const low=Math.min(-step,Math.floor(Math.min(...values)/step)*step),high=Math.max(step,Math.ceil(Math.max(...values)/step)*step);
 const x=t=>left+(b===a?(W-left-right)/2:(Date.parse(t)-a)/(b-a)*(W-left-right)),y=n=>top+(high-n)/(high-low)*(H-top-bottom);
 const ticks=Array.from({length:1+(high-low)/step},(_,i)=>low+i*step).map(n=>'<line x1="'+left+'" y1="'+y(n)+'" x2="'+(W-right)+'" y2="'+y(n)+'" stroke="#b6a382" stroke-opacity=".45"/><text x="'+(left-9)+'" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>').join('');
 return '<div class="academy-chart"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+E(tr('Gesamtentwicklung in Punkten','Overall change in points'))+'">'+ticks+(points.length>1?'<polyline points="'+points.map(p=>x(p.date)+','+y(p.value)).join(' ')+'" fill="none" stroke="#173d65" stroke-width="2.5" stroke-linejoin="round"/>':'')+points.map(p=>'<circle cx="'+x(p.date)+'" cy="'+y(p.value)+'" r="4" fill="#173d65"><title>'+E(formatDate(p.date)+': '+p.value)+'</title></circle>').join('')+'<text x="'+left+'" y="'+(H-8)+'">'+E(formatDate(points[0].date))+'</text>'+(points.length>1?'<text x="'+(W-right)+'" y="'+(H-8)+'" text-anchor="end">'+E(formatDate(points.at(-1).date))+'</text>':'')+'</svg></div>';
}
function growth(p){
 let h=academySnapshots(p);
 if(academyPeriod!=='all'&&h.length){
  const cutoff=new Date(academyDate(S().date)?S().date:h.at(-1).date),day=cutoff.getUTCDate();
  cutoff.setUTCMonth(cutoff.getUTCMonth()-Number(academyPeriod),1);
  const last=new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0));
  cutoff.setUTCDate(Math.min(day,last.getUTCDate()));
  h=h.filter(x=>Date.parse(x.date)>=+cutoff);
 }
 if(h.length<2)return [];
 const start=h[0].attributes,end=h.at(-1).attributes;
 const keys=Object.keys(start).filter(k=>Object.hasOwn(end,k));
 if(!keys.length)return [];
 return h.filter(x=>keys.every(k=>Object.hasOwn(x.attributes,k))).map(x=>({date:x.date,value:keys.reduce((sum,k)=>sum+x.attributes[k]-start[k],0)}));
}
function netLabel(n){
 return n==null?'—':'<span class="'+(n>0?'academy-up':n<0?'academy-down':'')+'">'+(n>0?'+':'')+n+'</span>';
}
function academyDevelopment(players){
 const rows=players.map(p=>{const points=growth(p);return {p,points,total:points.at(-1)?.value}}).sort((a,b)=>(b.total??-Infinity)-(a.total??-Infinity)||a.p.name.localeCompare(b.p.name,lang));
 const current=rows.find(r=>String(r.p.id)===academyPlayer);
 const periods=[['all',tr('Gesamte Karriere','Entire career')],...['1','3','6','12'].map(m=>[m,m+' '+(m==='1'?tr('Monat','month'):tr('Monate','months'))])];
 const header='<div class="academy-sectionhead"><h2>'+tr('Gesamtentwicklung','Overall development')+'</h2><label>'+tr('Zeitraum','Period')+' <select id="academyPeriod">'+periods.map(([v,label])=>'<option value="'+v+'" '+(academyPeriod===v?'selected':'')+'>'+label+'</option>').join('')+'</select></label></div>';
 let detail='';
 if(current){
  const {p,points,total}=current;
  detail='<div class="academy-chart-summary">'+academyFace(p)+'<div><b>'+E(p.name)+'</b><small>'+E(p.team)+'</small></div><strong>'+netLabel(total)+'</strong></div>'+(points.length?academyChart(points):'<p>'+tr('Noch keine vergleichbaren Stände in diesem Zeitraum.','No comparable records in this period yet.')+'</p>')+'<div class="growthButtons">'+btn(tr('Spielerprofil','Player profile'),'player:'+p.id)+btn(tr('Kurve schließen','Close chart'),'growthClose')+'</div>';
 }
 return '<section class="academy-section" id="growthTop" tabindex="-1">'+header+detail+'<p class="academy-muted">'+tr('Veränderung in Punkten vom ersten bis zum letzten vergleichbaren Stand. Wähle einen Spieler für die Verlaufskurve.','Net points from the first to the last comparable record. Select a player to view the chart.')+'</p><div class="growthList"><div class="growthHead"><span>'+tr('Spieler','Player')+'</span><span>'+tr('Alter','Age')+'</span><span>'+tr('Mannschaft','Team')+'</span><span>'+tr('Gesamt ↓','Total ↓')+'</span></div>'+rows.map(({p,total})=>'<button class="growthRow" data-action="growth:'+E(p.id)+'" aria-expanded="'+(current?.p===p)+'"><span>'+academyFace(p)+'<b>'+E(p.name)+'</b></span><span>'+val(p.age)+'</span><span>'+E(p.team)+'</span><strong>'+netLabel(total)+'</strong></button>').join('')+'</div><p class="academy-muted">'+(rows.length?tr('— Kein Vergleich möglich','— No comparison available'):tr('Noch keine Nachwuchsspieler erfasst.','No academy players recorded yet.'))+'</p></section>';
}
function academyPage(){
 const youth=S().players.filter(p=>academyYouth(p.team)),players=youth.filter(p=>p.team===academyTab),scope=academyTab==='development'?youth:players;
 const ages=scope.map(p=>academyNumber(p,'age')).filter(a=>a!==null&&a>0),avg=ages.length?(ages.reduce((a,b)=>a+b,0)/ages.length).toLocaleString(lang==='de'?'de-DE':'en-GB',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
 const {promoted,hasTracking}=academyPromotions();
 return '<div class="academy-page">'+title(tr('Nachwuchsakademie','Academy'),tr('Saison','Season')+' '+E(active),btn(tr('Spieler hinzufügen','Add player'),'edit:players:'+(academyTab==='Reserve'?'Reserve':'U19'),'blue')+btn(tr('Datenimport','Import data'),'data'))+'<div class="academy-tabs" aria-label="'+tr('Akademiebereiche','Academy sections')+'">'+[['U19','U19'],['Reserve','Reserve'],['development',tr('Entwicklung','Development')]].map(([v,l])=>'<button class="'+(academyTab===v?'blue':'')+'" aria-pressed="'+(academyTab===v)+'" data-action="academyTab:'+v+'">'+l+(v==='development'?'':' <span>'+youth.filter(p=>p.team===v).length+'</span>')+'</button>').join('')+'</div><div class="academy-metrics">'+[[''+tr('Erfasste Spieler','Recorded players'),scope.length],[''+tr('Durchschnittsalter','Average age'),avg],[''+tr('Beförderungen · Saison','Promotions · season'),hasTracking||promoted.length?promoted.length:'—']].map(([l,v])=>'<div><span>'+l+'</span><b>'+v+'</b></div>').join('')+'</div>'+(academyTab==='development'?academyDevelopment(youth.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),lang))):academyRoster(players))+'<section class="academy-section"><h2>'+tr('Wechsel in den Profikader','Promotions to the first team')+'</h2>'+(promoted.length?'<ul class="academy-promotions">'+promoted.map(p=>'<li><b>'+E(p.name)+'</b><span>'+tr('Erfasst am','Recorded on')+' '+E(formatDate(p.date))+'</span></li>').join('')+'</ul>':'<p class="academy-muted">'+tr('Noch keine dokumentierten Wechsel aus U19 oder Reserve in die 1. Mannschaft.','No recorded moves from U19 or reserve to the first team yet.')+'</p>')+'</section></div>';
}
function academyBind(){
 const f=$('#academyFilter');if(f)f.oninput=()=>{const pos=f.selectionStart;academyFilter=f.value;render();const n=$('#academyFilter');n.focus();try{n.setSelectionRange(pos,pos)}catch{}};
 for(const [id,set] of [['academyPeriod',v=>academyPeriod=v]]){const el=$('#'+id);if(el)el.onchange=()=>{set(el.value);render()}}
}

function render(){if(!pages.some(p=>p[0]===view))view='home';document.body.classList.toggle('home-view',view==='home');$('#nav').innerHTML=pages.filter(p=>['home','squad','youth','infrastructure','awards','trophies'].includes(p[0])).map(([id,d,e])=>'<button class="'+(id===view?'active':'')+'" data-action="go:'+id+'">'+tr(d,e)+'</button>').join('');$('#seasonSelect').innerHTML=Object.keys(db.seasons).sort().reverse().map(y=>'<option '+(y===active?'selected':'')+' value="'+E(y)+'">'+E(y)+'</option>').join('');$('#saveDate').textContent=S().date?formatDate(S().date):tr('Kein FM-Datum','No FM date');$('#dataLabel').textContent=tr('Daten','Data');$('#lang').textContent=lang==='de'?'DE / EN':'EN / DE';document.documentElement.lang=lang;
$('#nav').setAttribute('aria-label',tr('Hauptnavigation','Main navigation'));
$('#seasonSelect').setAttribute('aria-label',tr('Saison','Season'));
$('#lang').title=tr('Auf Englisch umschalten','Switch to German');
$('#dataBtn').title=tr('Datenverwaltung','Data management');$('#footerStatus').textContent=(db.updated?tr('Lokal gespeichert','Saved locally'):tr('Ausgangsstand','Initial state'))+' · '+tr('Saison','Season')+' '+active;let f={home,squad:()=>squads(false),youth:academyPage,matches:matchPage,competitions:compPage,transfers:transferPage,finance:financial,infrastructure,awards:awardsPage,chronicle,trophies:honours,staff};$('#main').innerHTML=f[view]();if(view==='youth')academyBind();let pf=$('#playerFilter');if(pf)pf.oninput=()=>{let pos=pf.selectionStart;playerFilter=pf.value;render();let n=$('#playerFilter');n.focus();n.setSelectionRange(pos,pos)};if($('#playerPositionFilter'))$('#playerPositionFilter').onchange=e=>{playerPositionFilter=e.target.value;render()};if($('#playerSort'))$('#playerSort').onchange=e=>{playerSort=e.target.value;render()};if($('#fixtureFilter'))$('#fixtureFilter').onchange=e=>{fixtureFilter=e.target.value;render()}}
function showDialog(t,body){$('#dialog').classList.remove('nordic-profile-dialog','match-report-dialog');$('#modal').innerHTML='<div class="dialoghead"><h2>'+t+'</h2><button data-action="close" aria-label="'+tr('Schließen','Close')+'">×</button></div>'+body;if(!$('#dialog').open)$('#dialog').showModal();$('#dialog').scrollTop=0}
const fields={
players:[['id','FM-ID','FM ID','text'],['name','Name','Name','text',true],['team','Mannschaft','Team','select',['First','Reserve','U19']],['number','Rückennummer','Shirt number','number'],['position','Position','Position','text'],['age','Alter','Age','number'],['birth','Geburtsdatum','Date of birth','date'],['nationality','Nationalität','Nationality','text'],['height','Größe (cm)','Height (cm)','number'],['foot','Starker Fuß','Preferred foot','text'],['value','Marktwert (€)','Market value (€)','number'],['wage','Gehalt pro Woche (€)','Weekly wage (€)','number'],['contract','Vertrag bis','Contract end','date'],['joined','Im Verein seit','Joined','date'],['photo','Porträt-URL','Portrait URL','text'],...statFields.map(([k,d,e])=>[k,d,e,'number']),['notes','Notizen','Notes','textarea']],
matches:[['opponent','Gegner','Opponent','text',true],['competition','Wettbewerb','Competition','text',true],['date','Datum','Date','date',true],['time','Anstoßzeit','Kick-off time','time'],['venue','Heim/Auswärts','Home/away','select',['H','A','N']],['stadium','Stadion','Stadium','text'],['for','Tore IFK','IFK goals','number'],['against','Gegentore','Opponent goals','number'],['attendance','Zuschauer','Attendance','number'],['scorers','Torschützen & Ereignisse','Scorers & events','textarea'],['lineup','Aufstellung','Lineup','textarea'],['matchStats','Spielstatistiken','Match statistics','textarea'],['notes','Spielbericht','Match report','textarea']],
table:[['rank','Platz','Rank','number',true],['team','Verein','Club','text',true],...['played','won','drawn','lost','gf','ga','diff','points'].map((k,i)=>[k,['Spiele','Siege','Remis','Niederlagen','Tore','Gegentore','Differenz','Punkte'][i],['Played','Won','Drawn','Lost','Goals for','Goals against','Goal difference','Points'][i],'number'])],
transfers:[['name','Spieler','Player','text',true],['direction','Richtung','Direction','select',['Zugang','Abgang']],['club','Verein','Club','text'],['date','Datum','Date','date'],['fee','Ablöse (€)','Fee (€)','number'],['type','Transferart','Transfer type','select',['Fest','Leihe','Ablösefrei','Leihende','Jugend']],['notes','Notizen','Notes','textarea']],
finance:[['date','Stichtag','Snapshot date','date',true],['balance','Kontostand (€)','Balance (€)','number'],['transferBudget','Transferbudget (€)','Transfer budget (€)','number'],['wageBudget','Gehaltsbudget/Woche (€)','Wage budget/week (€)','number'],['wages','Gehaltskosten/Woche (€)','Wages/week (€)','number'],['income','Einnahmen (€)','Income (€)','number'],['expense','Ausgaben (€)','Expenses (€)','number'],['notes','Notizen','Notes','textarea']],
news:[['title','Überschrift','Headline','text',true],['date','Datum','Date','date'],['category','Kategorie','Category','text'],['body','Meldung','Article','textarea']],
goals:[['title','Ziel','Goal','text',true],['status','Status','Status','select',['Offen','In Arbeit','Erreicht','Verfehlt']],['body','Details','Details','textarea']],
awards:[['title','Auszeichnung','Award','text',true],['category','Kategorie','Category','select',awardKinds],['recipient','Empfänger','Recipient','text'],['date','Datum','Date','date'],['body','Details','Details','textarea']],
notes:[['title','Meilenstein','Milestone','text',true],['date','Datum','Date','date'],['body','Eintrag','Entry','textarea']],
staff:[['name','Name','Name','text',true],['role','Funktion','Role','text',true],['age','Alter','Age','number'],['nationality','Nationalität','Nationality','text'],['contract','Vertrag bis','Contract end','date'],['notes','Notizen','Notes','textarea']],
competitions:[['name','Wettbewerb','Competition','text',true],['status','Stand','Status','text'],['body','Notizen','Notes','textarea']]
};
const typeNames={players:['Spieler','Player'],matches:['Spiel','Match'],table:['Tabelleneintrag','Table row'],transfers:['Transfer','Transfer'],finance:['Finanzstand','Financial snapshot'],news:['Nachricht','News'],goals:['Saisonziel','Season goal'],awards:['Auszeichnung','Award'],notes:['Meilenstein','Milestone'],staff:['Mitarbeiter','Staff member'],competitions:['Wettbewerb','Competition']};
function inputField(f,o){let [k,d,e,type,extra]=f;let v=o[k]??'';let required=extra===true?' required':'';let input=type==='textarea'?'<textarea name="'+k+'"'+required+'>'+E(v)+'</textarea>':type==='select'?'<select name="'+k+'">'+extra.map(x=>'<option value="'+E(x)+'" '+(x===v?'selected':'')+'>'+E(x==='First'?tr('1. Mannschaft','First team'):x==='Zugang'?tr('Zugang','Arrival'):x==='Abgang'?tr('Abgang','Departure'):extra===awardKinds?awardLabel(x):extra===infraStatus?infraProjectLabel(x):x)+'</option>').join('')+'</select>':'<input name="'+k+'" type="'+type+'" '+(type==='number'?'step="any" ':'')+'value="'+E(v)+'"'+required+'>';return '<label class="'+(type==='textarea'?'wide':'')+'">'+tr(d,e)+input+'</label>'}
function formDialog(t,fs,obj,onsubmit,extra=''){showDialog(t,'<form id="editForm"><div class="fieldgrid">'+fs.map(f=>inputField(f,obj)).join('')+'</div>'+extra+'<div class="formfoot">'+btn(tr('Abbrechen','Cancel'),'close')+'<button type="submit" class="blue">'+tr('Speichern','Save')+'</button></div></form>');$('#editForm').onsubmit=e=>{e.preventDefault();let data={};new FormData(e.target).forEach((v,k)=>data[k]=v);onsubmit(data)}}
function edit(type,id){if(!lists.includes(type))return;let existing=S()[type].find(x=>x.id===id);let obj=existing||{date:S().date,...(type==='players'?{team:id==='U19'?'U19':id==='Reserve'?'Reserve':'First'}:{})};formDialog((existing?tr('Bearbeiten','Edit'):tr('Hinzufügen','Add'))+' · '+tr(...typeNames[type]),fields[type],type==='players'?{...obj,position:posLabel(obj.position)}:obj,data=>{if(type==='players'&&typeof data.position==='string')data.position=data.position===posLabel(obj.position)?obj.position:data.position.replace(/[a-z]+/gi,x=>positionEN[x.toUpperCase()]||x);let next={...obj,...data,id:String(data.id||existing?.id||uid())};if(type==='matches'){if((next.for==='')!==(next.against==='')||[next.for,next.against].some(x=>x!==''&&(!Number.isInteger(+x)||+x<0))){toast(tr('Beide Tore als nichtnegative ganze Zahl eintragen oder beide leer lassen.','Enter both scores as non-negative integers, or leave both blank.'));return}}
if(type==='players'&&S().players.some(p=>p!==existing&&p.id===next.id)){toast(tr('FM-ID ist bereits vorhanden.','FM ID already exists.'));return}if(type==='awards')awardFilter='';if(existing)S()[type][S()[type].indexOf(existing)]=next;else S()[type].push(next);save();$('#dialog').close();render();if(type==='players')showPlayer(next.id);if(type==='matches')matchDetail(next.id)},existing?'<div style="margin-top:12px">'+btn(tr('Eintrag löschen','Delete entry'),'delete:'+type+':'+E(existing.id),'danger')+'</div>':'')}
function seasonEdit(){formDialog(tr('Saisondaten','Season details'),[['date','FM-Datum','FM date','date'],['league','Liga','League','text'],['coach','Trainer','Coach','text']],S(),v=>{Object.assign(S(),v);save();$('#dialog').close();render()})}
function newSeason(){formDialog(tr('Neue Saison anlegen','Create season'),[['name','Saisonbezeichnung','Season label','text',true],['date','FM-Datum','FM date','date'],['league','Liga','League','text'],['coach','Trainer','Coach','text']],{name:String((Number(active)||2027)+1),league:S().league,coach:S().coach},v=>{if(db.seasons[v.name]){toast(tr('Diese Saison existiert bereits.','This season already exists.'));return}if(!/^[a-zA-Z0-9 /_-]{1,30}$/.test(v.name)){toast(tr('Ungültiger Saisonname.','Invalid season name.'));return}let carry=$('#carry')?.checked,prev=S();db.seasons[v.name]={...emptySeason(v.name),...v,players:carry?clone(prev.players).map(p=>{let q={...p};statFields.forEach(([k])=>delete q[k]);return q}):[],staff:carry?clone(prev.staff):[]};active=v.name;save();$('#dialog').close();go('home')},'<label class="check" style="margin-top:12px"><input id="carry" type="checkbox" checked>'+tr('Spielerprofile und Mitarbeiter übernehmen, Saisonstatistiken zurücksetzen','Carry player profiles and staff forward, reset season stats')+'</label>')}
function clubEdit(){formDialog(tr('Vereinsdaten','Club information'),[['stadium','Stadion','Stadium','text',true],['capacity','Kapazität','Capacity','number'],['built','Baujahr','Built','number'],['city','Stadt','City','text'],['pitch','Spielfeld','Pitch','text'],['heating','Rasenheizung','Undersoil heating','text'],['training','Training','Training','text'],['youth','Jugendeinrichtungen','Youth facilities','text'],['facilities','Stadionzustand','Stadium condition','text'],['offices','Geschäftsräume','Corporate facilities','text'],['avgAttendance','Ø Zuschauer','Average attendance','number'],['seasonTickets','Dauerkarten','Season tickets','number'],['recordAttendance','Zuschauerrekord','Record attendance','number']],db.club,v=>{Object.assign(db.club,v);save();$('#dialog').close();render()})}
function attributes(id){let p=S().players.find(x=>x.id===id);if(!p)return;showDialog(tr('Attribute aktualisieren','Update attributes')+' · '+E(p.name),'<form id="af"><div class="fieldgrid"><label>'+tr('Stichtag','Snapshot date')+'<input name="date" type="date" required value="'+E(S().date||new Date().toISOString().slice(0,10))+'"></label></div><p class="meta">'+tr('Werte 1–20. Leere Felder bleiben unbekannt.','Values 1–20. Blank fields remain unknown.')+'</p>'+Object.entries(attrs).map(([g,fs])=>'<h3>'+tr(...attrTitle[g])+'</h3><div class="fieldgrid">'+fs.map(([k,d,e])=>'<label>'+tr(d,e)+'<input type="number" min="1" max="20" step="1" name="'+k+'" value="'+E(p.attributes?.[k]??'')+'"></label>').join('')+'</div>').join('')+'<div class="formfoot"><button class="blue" type="submit">'+tr('Snapshot speichern','Save snapshot')+'</button></div></form>');$('#af').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),a={};allAttrs.forEach(([k])=>{if(f.get(k)!=='')a[k]=Number(f.get(k))});saveSnapshot(p,String(f.get('date')),a);save();render();showPlayer(id)}}
function saveSnapshot(p,date,a){p.history=Array.isArray(p.history)?p.history:[];if(p.attributes&&Object.keys(p.attributes).length&&p.attrDate&&!p.history.some(h=>h.date===p.attrDate))p.history.push({date:p.attrDate,attributes:clone(p.attributes)});p.history=p.history.filter(h=>h.date!==date);p.history.push({date,attributes:clone(a)});p.history.sort((x,y)=>x.date.localeCompare(y.date));let latest=p.history.at(-1);p.attributes=clone(latest.attributes);p.attrDate=latest.date}
function portrait(id){let p=S().players.find(x=>x.id===id);if(!p)return;showDialog(tr('Porträt hinterlegen','Add portrait'),'<p>'+tr('PNG, JPEG oder WebP – das Originalbild wird ohne Verkleinerung im lokalen Archiv gespeichert. Für freigestellte Porträts PNG oder WebP mit transparentem Hintergrund verwenden.','PNG, JPEG or WebP – the original image is stored locally without resizing. Use transparent PNG or WebP for cut-out portraits.')+'</p><input class="fileinput" id="photoFile" type="file" accept="image/png,image/jpeg,image/webp"><div class="formfoot">'+btn(tr('Porträt entfernen','Remove portrait'),'removePhoto:'+E(id),'danger')+'</div>');$('#photoFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('type');let bitmap=await createImageBitmap(f);bitmap.close();let data=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});let old=p.photo;p.photo=data;if(!save()){p.photo=old;return}render();showPlayer(id)}catch{toast(tr('Bild konnte nicht geöffnet werden.','Unable to open image.'))}}}
function readRecord(type,id){let r=S()[type]?.find(x=>x.id===id);if(!r)return;showDialog(E(type==='awards'?awardTitle(r):r.title||r.name),'<div class="meta">'+formatDate(r.date)+' · '+val(type==='awards'?awardLabel(r.category||''):r.category||r.status)+'</div>'+(r.recipient?'<p><b>'+E(r.recipient)+'</b></p>':'')+'<p style="white-space:pre-wrap">'+val(r.body||r.notes)+'</p><div class="formfoot">'+btn(tr('Bearbeiten','Edit'),'edit:'+type+':'+E(id),'blue')+'</div>')}
function download(name,obj){let b=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function dataDialog(){showDialog(tr('Datenverwaltung','Data management'),'<div class="notice">'+tr('Dieses Archiv speichert deine Daten in diesem Browser. Für einen Langzeitsave bitte regelmäßig ein vollständiges JSON-Backup sichern. Kein direkter Zugriff auf die FM-Savedatei.','This archive stores records in this browser. Export a full JSON backup regularly. It does not read FM save files directly.')+'</div><section class="data-box"><h3>'+tr('FM-Daten importieren','Import FM data')+'</h3><p>'+tr('JSON oder CSV/TSV importieren. Einträge werden anhand der FM-ID oder eines eindeutigen Schlüssels aktualisiert, vorhandene Einträge bleiben erhalten.','Import JSON or CSV/TSV. Entries are updated by FM ID or a unique key; existing entries remain.')+'</p><div class="fieldgrid"><label>'+tr('Zielsaison','Target season')+'<select id="importSeason">'+Object.keys(db.seasons).map(y=>'<option '+(y===active?'selected':'')+'>'+E(y)+'</option>').join('')+'</select></label><label>'+tr('Datentyp (für einzelne Listen)','Data type (for single lists)')+'<select id="importType">'+lists.map(k=>'<option value="'+k+'">'+tr(...typeNames[k])+'</option>').join('')+'</select></label></div><div class="toolbar" style="margin-top:12px">'+btn(tr('Datei auswählen','Choose file'),'import','blue')+btn(tr('Importvorlage herunterladen','Download import template'),'template')+'</div><p class="meta">'+tr('JSON-Gesamtimport: { season, date, players, matches, table, transfers, finance, news, goals, awards, notes, staff, competitions }. Attributwerte: players[].attributes; Snapshots nach date. CSV: Spaltennamen wie in der Vorlage, deutsche und englische Namen werden teilweise erkannt.','Full JSON import: { season, date, players, matches, table, transfers, finance, news, goals, awards, notes, staff, competitions }. Attributes: players[].attributes; snapshots by date. CSV: use template column names; some German/English aliases are supported.')+'</p></section><section class="data-box"><h3>'+tr('Sicherung & Gerätewechsel','Backup & device transfer')+'</h3><p>'+tr('Export enthält alle Saisons, Spielerbilder, Attributverläufe und Vereinsdaten. Ein Backup kann bei Bedarf vollständig wiederhergestellt werden.','Export contains all seasons, portraits, attribute history and club information. A backup can be fully restored.')+'</p><div class="toolbar">'+btn(tr('Archiv als Backup exportieren','Export full archive'),'backup','blue')+btn(tr('Aktive Saison exportieren','Export active season'),'exportSeason')+'</div></section><section class="data-box"><h3>AutoSync</h3>'+syncSettings()+'</section>');$('#syncForm').onsubmit=saveSyncSettings;refreshSyncStatus()}
function syncSettings(){
 const local=db.sync?.mode==='local';
 const support=typeof window.showDirectoryPicker==='function';
 return '<p>'+tr('Das Windows-Tool aktualisiert eine lokale JSON-Datei. Verbinde den AutoSync-Ordner einmalig; deine Daten werden nicht hochgeladen.','The Windows tool updates a local JSON file. Connect the AutoSync folder once; no data is uploaded.')+'</p>'+
 '<div class="notice sync-notice" id="localSyncStatus">'+E(localSyncMessage())+'</div>'+
 '<div class="toolbar" style="margin:12px 0">'+(support?btn(tr('AutoSync-Ordner verbinden','Connect AutoSync folder'),'connectLocal','blue'):'')+(support&&localSyncHandle?btn(tr('Ordnerzugriff erlauben','Allow folder access'),'permitLocal'):'')+(local?btn(tr('Verbindung trennen','Disconnect'),'disconnectLocal'):'')+btn(tr('Jetzt synchronisieren','Sync now'),'sync')+'</div>'+
 (!support?'<p class="meta">'+tr('Lokaler Ordnerzugriff wird von diesem Browser nicht angeboten. Bitte Chrome oder Edge testen oder den manuellen JSON-Import verwenden.','This browser does not expose local folder access. Try Chrome or Edge, or use manual JSON import.')+'</p>':'')+
 '<form id="syncForm"><div class="fieldgrid"><label>'+tr('Intervall (Minuten)','Interval (minutes)')+'<input name="minutes" type="number" min="1" max="120" value="'+E(db.sync?.minutes||1)+'"></label><label class="check" style="flex-direction:row;align-self:end"><input name="enabled" type="checkbox" '+(db.sync?.enabled?'checked':'')+'>'+tr('AutoSync aktiv','AutoSync enabled')+'</label></div>'+
 '<details class="sync-url-settings" '+(!local&&db.sync?.url?'open':'')+'><summary>'+tr('Alternative: JSON-URL','Alternative: JSON URL')+'</summary><label class="check"><input name="useUrl" type="checkbox" '+(!local&&db.sync?.url?'checked':'')+'>'+tr('URL statt lokalem Ordner verwenden','Use URL instead of local folder')+'</label><label>JSON URL<input name="url" type="url" placeholder="https://…" value="'+E(db.sync?.url||'')+'"></label></details>'+
 '<div class="toolbar" style="margin-top:10px"><button type="submit" class="blue">'+tr('Einstellungen speichern','Save settings')+'</button></div><div class="meta" id="syncLast">'+E(syncLastText())+'</div></form>'
}
function saveSyncSettings(e){e.preventDefault();const fd=new FormData(e.target),url=String(fd.get('url')||'').trim(),useUrl=fd.get('useUrl')==='on';if(useUrl&&(!url||!/^https?:\/\//i.test(url))){toast(tr('Gültige HTTP(S)-URL eintragen.','Enter a valid HTTP(S) URL.'));return}db.sync={...db.sync,url,mode:useUrl?'url':'local',minutes:Math.max(1,Math.min(120,Number(fd.get('minutes'))||1)),enabled:fd.get('enabled')==='on'};save();scheduleSync();dataDialog()}

function template(){let sample={season:active,date:S().date,players:[],matches:[],table:[],transfers:[],finance:[],news:[],goals:[],awards:[],notes:[],staff:[],competitions:[]};let type=$('#importType')?.value||'players';sample[type]=[Object.fromEntries(fields[type].map(([k,d,e,t])=>[k,t==='number'?null:'']))];if(type==='players'){sample.players[0].attributes=Object.fromEntries(allAttrs.map(([k])=>[k,null]));sample.players[0].team='First'}download('IFK-Importvorlage-'+type+'.json',sample)}
function parseCSV(input){let first=input.replace(/^\uFEFF/,'').split(/\r?\n/)[0],sep=first.includes('\t')?'\t':first.split(';').length>first.split(',').length?';':',';let rows=[],r=[],f='',q=false;for(let i=0;i<input.length;i++){let c=input[i];if(c==='"'){if(q&&input[i+1]==='"'){f+='"';i++}else q=!q}else if(!q&&c===sep){r.push(f);f=''}else if(!q&&(c==='\n'||c==='\r')){if(c==='\r'&&input[i+1]==='\n')i++;r.push(f);if(r.some(x=>x.trim()))rows.push(r);r=[];f=''}else f+=c}if(f||r.length){r.push(f);rows.push(r)}if(q)throw Error('CSV: unclosed quote');let heads=rows.shift()?.map(x=>x.trim().replace(/^\uFEFF/,''))||[];return rows.map(row=>Object.fromEntries(heads.map((h,i)=>[h,row[i]?.trim()??''])))}
const normKey=k=>String(k).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const aliases={id:['uid','uniqueid','fmuid','fmID','spielerid','playerid'],name:['spieler','player','fullName','spielername','name'],team:['squad','mannschaft','kader'],number:['nummer','rückennummer','shirt','squadnumber'],position:['pos','positionen','positions'],age:['alter'],birth:['birthdate','geburtsdatum','dob'],nationality:['nationalität','nation','nat'],height:['größe','heightcm'],value:['marktwert','marketvalue','transferValue'],wage:['gehalt','salary','weeklywage'],contract:['vertrag','contractend','contractexpiry'],joined:['imvereinseit','datejoined'],photo:['image','portrait','face'],apps:['spiele','appearances','apps'],goals:['tore','gls'],assists:['vorlagen','ast'],rating:['durchschnittsnote','avgRating','avgr','note'],date:['datum','stichtag','matchdate'],competition:['wettbewerb','league'],opponent:['gegner','opposition'],venue:['ha','homeaway','heimauswärts'],for:['toreifk','goalsfor','gf','scorefor','homegoalsifk'],against:['gegentore','goalsagainst','ga','scoreagainst'],stadium:['stadion','ground'],attendance:['zuschauer'],scorers:['torschützen','events'],lineup:['aufstellung'],notes:['notizen','spielbericht','report'],rank:['platz','position','pos'],teamTable:['verein','club','team','name'],played:['sp','spiele','p'],won:['siege','s','w'],drawn:['remis','u','d'],lost:['niederlagen','n','l'],gf:['tore','goalsfor','gf'],ga:['gegentore','goalsagainst','ga'],diff:['differenz','gd','dif'],points:['punkte','pkt','pts'],minutes:['minuten','mins'],starts:['startelf'],yellow:['gelb'],red:['rot'],cleanSheets:['zunull']};
function findVal(o,k,more=[]){if(o[k]!==undefined&&o[k]!==null)return o[k];let a=[k,...(aliases[k]||[]),...more].map(normKey),m=Object.keys(o).find(x=>a.includes(normKey(x)));return m===undefined?undefined:o[m]}
function numberValue(v){if(v===null||v===undefined||v==='')return '';if(typeof v==='number')return Number.isFinite(v)?v:'';let s=String(v).trim().replace(/\s/g,'').replace(/€/g,'');if(/^-?\d+(?:[.,]\d+)?$/.test(s))return Number(s.replace(',','.'));let m=s.match(/^(-?[\d.,]+)(k|mio\.|m|tsd\.)$/i);if(m){let n=Number(m[1].replace(',','.'));return Number.isFinite(n)?n*(m[2].toLowerCase().startsWith('m')?1000000:1000):''}if(/^-?\d{1,3}(?:\.\d{3})+$/.test(s))return Number(s.replace(/\./g,''));return ''}
function dateValue(v){if(v==null||v==='')return '';let s=String(v);let m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);if(m)return (m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return /^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10):''}
function normalizeRecord(type,row){if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Invalid '+type+' record');let out={};let o={...row,...(row.stats&&typeof row.stats==='object'?row.stats:{})};let id=findVal(o,'id');if(id!==undefined&&id!==null&&String(id).trim())out.id=String(id);for(let [k,d,e,t] of fields[type]){let v=type==='table'&&k==='team'?findVal(o,'teamTable'):findVal(o,k,[d,e]);if(v===undefined||v===null||v==='')continue;if(t==='number')v=numberValue(v);else if(t==='date')v=dateValue(v);else if(typeof v==='object')v=Array.isArray(v)?v.join(', '):JSON.stringify(v);else v=String(v);out[k]=v}
if(type==='players'){if(out.team){let tm=normKey(out.team);out.team=/u19|under19|jugend|youth|academy/.test(tm)?'U19':/reserve|u21|u23|ii$/.test(tm)?'Reserve':'First'}let at={};let nested=row.attributes&&typeof row.attributes==='object'?row.attributes:{};for(let [k,d,e] of allAttrs){let v=findVal(nested,k,[d,e]);if(v===undefined)v=findVal(row,k,[d,e]);let n=Number(v);if(v!==''&&v!=null&&Number.isInteger(n)&&n>=1&&n<=20)at[k]=n}if(Object.keys(at).length)out.attributes=at;if(Array.isArray(row.history))out.history=clone(row.history.filter(h=>h&&typeof h.date==='string'&&h.attributes&&typeof h.attributes==='object'));if(row.attrDate)out.attrDate=dateValue(row.attrDate)}
if(type==='matches'){if(out.venue){let v=normKey(out.venue);out.venue=/^(a|away|auswarts)$/.test(v)?'A':/^(n|neutral)$/.test(v)?'N':'H'}if(out.for!==undefined&&out.against===undefined||out.against!==undefined&&out.for===undefined)throw Error('Incomplete score: '+(out.opponent||''))}
let compulsory=fields[type].filter(f=>f[4]===true&&f[0]!=='id').map(f=>f[0]);if(compulsory.some(k=>out[k]===undefined||out[k]===''))throw Error(type+': missing '+compulsory.filter(k=>out[k]===undefined||out[k]==='').join(', '));return out}
const natural=(type,r)=>({players:()=>normKey(r.name)+'|'+(r.team||'First'),matches:()=>[r.date,normKey(r.opponent),r.competition||''].join('|'),table:()=>normKey(r.team),finance:()=>r.date,transfers:()=>[normKey(r.name),r.date,r.direction].join('|'),staff:()=>normKey(r.name),competitions:()=>normKey(r.name)}[type]?.()||[normKey(r.title),r.date||''].join('|'));
function mergeImport(payload,season,type,current=db){let out=clone(current);if(Array.isArray(payload))payload={[type]:payload};if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid JSON');if(payload.seasons){throw Error(tr('Vollständiges Backup bitte über Wiederherstellung öffnen.','Use restore for full archive backups.'))}let y=String(payload.season||payload.name||season);if(!/^[a-zA-Z0-9 /_-]{1,30}$/.test(y)||['__proto__','constructor','prototype'].includes(y))throw Error('Invalid season');if(!Object.hasOwn(out.seasons,y))out.seasons[y]=emptySeason(y);let s=out.seasons[y],counts={};if(payload.date)s.date=dateValue(payload.date)||s.date;if(payload.league)s.league=String(payload.league);if(payload.coach)s.coach=String(payload.coach);let any=false;
for(let k of lists){let raw=payload[k];if(raw===undefined)continue;if(!Array.isArray(raw))throw Error(k+' must be an array');any=true;counts[k]=0;for(let r of raw){let row=normalizeRecord(k,r);let old=s[k].find(o=>row.id&&String(o.id)===String(row.id))||s[k].find(o=>natural(k,o)===natural(k,row)&&(k!=='players'||!row.id||!o.id||String(o.id).includes('-')));let next={...old,...row,id:String(row.id||old?.id||uid())};if(k==='players'){if(!next.team)next.team='First';if(row.attributes){next.history=clone([...(old?.history||[]),...(row.history||[])].filter((h,i,a)=>a.findLastIndex(x=>x.date===h.date)===i));next.attributes=old?.attributes||{};next.attrDate=old?.attrDate||'';saveSnapshot(next,row.attrDate||s.date||new Date().toISOString().slice(0,10),{...(old?.attributes||{}),...row.attributes})}if(payload.date&&row.team&&r.team)academyTrackTeam(next,row,old,current,y,dateValue(payload.date))}
if(old)s[k][s[k].indexOf(old)]=next;else s[k].push(next);counts[k]++}}
if(!any)throw Error(tr('Keine unterstützten Datenlisten gefunden.','No supported data lists found.'));return {out,y,counts}}
function validateBackup(p){if(!p||p.version!==1||!p.club||!Array.isArray(p.club.trophies)||!p.seasons||typeof p.seasons!=='object')throw Error('Invalid backup format');let names=Object.keys(p.seasons);if(!names.length||!names.includes(p.active))throw Error('Invalid seasons');for(let y of names){if(!/^[a-zA-Z0-9 /_-]{1,30}$/.test(y)||['__proto__','constructor','prototype'].includes(y))throw Error('Invalid season name');for(let k of lists){if(!Array.isArray(p.seasons[y][k])||p.seasons[y][k].some(r=>!r||typeof r!=='object'||!r.id))throw Error('Invalid '+k)}}return clone(p)}
async function importFile(file,season,type){try{if(file.size>15*1024*1024)throw Error(tr('Datei ist größer als 15 MB.','File exceeds 15 MB.'));let txt=await file.text();let p=/\.(csv|tsv)$/i.test(file.name)?parseCSV(txt):JSON.parse(txt.replace(/^\uFEFF/,''));if(p.seasons){let backup=validateBackup(p);showDialog(tr('Backup wiederherstellen','Restore backup'),'<div class="notice">'+tr('Achtung: Das vollständige Archiv dieses Browsers wird ersetzt. Exportiere vorher zur Sicherheit ein Backup.','Warning: the complete archive in this browser will be replaced. Export a backup first.')+'</div><p>'+Object.keys(backup.seasons).length+' '+(Object.keys(backup.seasons).length===1?tr('Saison gefunden','season found'):tr('Saisons gefunden','seasons found'))+'</p><div class="formfoot">'+btn(tr('Altes Archiv exportieren','Export existing archive'),'backup')+'<button class="blue" id="confirmImport">'+tr('Backup wiederherstellen','Restore backup')+'</button></div>');$('#confirmImport').onclick=()=>{db=backup;active=db.active;lang=db.lang||'de';save();scheduleSync();$('#dialog').close();go('home')};return}let {out,y,counts}=mergeImport(p,season,type);showDialog(tr('Import prüfen','Review import'),'<p><b>'+E(file.name)+'</b> · '+tr('Zielsaison','Target season')+' '+E(y)+'</p><div class="metricgrid">'+Object.entries(counts).map(([k,n])=>metric(tr(...typeNames[k]),n)).join('')+'</div><div class="notice">'+tr('Vorhandene Datensätze werden anhand ID oder Schlüssel aktualisiert. Nicht genannte Datensätze bleiben erhalten.','Existing records are updated by ID or key. Records not mentioned are retained.')+'</div><div class="formfoot">'+btn(tr('Abbrechen','Cancel'),'close')+'<button class="blue" id="confirmImport">'+tr('Import übernehmen','Apply import')+'</button></div>');$('#confirmImport').onclick=()=>{db=out;active=y;save();$('#dialog').close();render()}}catch(e){toast(tr('Import fehlgeschlagen: ','Import failed: ')+e.message)}}
let syncBusy=false,localSyncHandle=null,localSyncError='',localSyncReady=false;
const syncFilename='DetVitaArvet-AutoSync.json', syncHandleKey='autosync-local-directory-v1';
function syncLastText(){return db.sync?.last?tr('Letzter erfolgreicher Import: ','Last successful import: ')+new Date(db.sync.last).toLocaleString():tr('Noch nicht synchronisiert.','Not synced yet.')}
function localSyncMessage(){
 if(localSyncError)return localSyncError;
 if(db.sync?.mode==='local'){
  if(!localSyncHandle)return tr('Kein AutoSync-Ordner verbunden. Wähle den Unterordner Exporte/AutoSync des Windows-Tools.','No AutoSync folder connected. Select the Windows tool’s Exporte/AutoSync subfolder.');
  if(!localSyncReady)return tr('Ordner ausgewählt. Bitte Lesezugriff erlauben.','Folder selected. Please allow read access.');
  if(db.sync?.reviewRequired)return tr('Verbunden · letzter Import mit Prüfhinweisen (siehe Validierung beim Tool).','Connected · last import has review warnings (see the tool validation report).');
  return tr('Verbunden: ','Connected: ')+localSyncHandle.name+' · '+(db.sync.enabled?tr('AutoSync aktiv','AutoSync enabled'):tr('AutoSync pausiert','AutoSync paused'));
 }
 return db.sync?.url?tr('JSON-URL-Modus.','JSON URL mode.'):tr('Verbinde den lokalen AutoSync-Ordner.','Connect the local AutoSync folder.');
}
function refreshSyncStatus(){const a=$('#localSyncStatus'),b=$('#syncLast');if(a)a.textContent=localSyncMessage();if(b)b.textContent=syncLastText()}
function handleGet(){return new Promise((resolve,reject)=>{if(!archiveStore)return resolve(null);const req=archiveStore.transaction('records','readonly').objectStore('records').get(syncHandleKey);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)})}
function handlePut(handle){return new Promise((resolve,reject)=>{if(!archiveStore)return resolve();const tx=archiveStore.transaction('records','readwrite'),st=tx.objectStore('records');if(handle)st.put(handle,syncHandleKey);else st.delete(syncHandleKey);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
async function loadLocalSync(){try{localSyncHandle=await handleGet();localSyncReady=!!localSyncHandle&&await localSyncHandle.queryPermission({mode:'read'})==='granted'}catch(e){localSyncHandle=null;localSyncReady=false}}
async function connectLocal(){
 if(syncBusy)return;
 if(typeof window.showDirectoryPicker!=='function'){toast(tr('Ordnerzugriff nicht verfügbar.','Folder access unavailable.'));return}
 try{
  const handle=await window.showDirectoryPicker({id:'dva-autosync',mode:'read'});
  // Validate selected directory by reading the fixed export filename before storing access.
  const file=await (await handle.getFileHandle(syncFilename)).getFile();
  if(file.size>15*1024*1024)throw Error('Datei zu groß / File too large');
  const payload=JSON.parse(await file.text());validateLocalPayload(payload,db);
  localSyncHandle=handle;localSyncReady=true;localSyncError='';
  try{await handlePut(handle)}catch(e){localSyncError=tr('Ordner verbunden (nur bis zum Schließen des Hefts).','Folder connected for this session only.')}
  db.sync={...db.sync,mode:'local',enabled:true,minutes:1,lastHash:'',last:''};save(true);scheduleSync();dataDialog();await syncNow(true)
 }catch(e){if(e.name!=='AbortError'){localSyncError=tr('Ordner nicht verbunden: ','Folder not connected: ')+e.message;refreshSyncStatus();toast(localSyncError)}}
}
async function permitLocal(){
 if(syncBusy||!localSyncHandle)return;
 try{localSyncReady=await localSyncHandle.requestPermission({mode:'read'})==='granted';localSyncError=localSyncReady?'':tr('Kein Lesezugriff.','Read access denied.');refreshSyncStatus();if(localSyncReady)await syncNow(true)}catch(e){localSyncError=e.message;refreshSyncStatus()}
}
async function disconnectLocal(){if(syncBusy)return;localSyncHandle=null;localSyncReady=false;localSyncError='';db.sync={...db.sync,mode:'local',enabled:false,last:'',lastHash:''};try{await handlePut(null)}catch(e){}save(true);scheduleSync();dataDialog()}
function validateLocalPayload(p,current){
 if(!p||p.seasons||p._sync?.schema!==1||p._sync?.club_uid!=='1806'||p._sync?.build!=='27.2.1+2536568'||!['review_required','structural_checks_passed'].includes(p._sync?.status))throw Error(tr('Keine gültige DVA-AutoSync-Datei (Verein/Build prüfen).','Invalid DVA AutoSync file (check club/build).'));
 const d=String(p.date||'');if(!/^20\d{2}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d||String(p.season)!==d.slice(0,4))throw Error(tr('Ungültiges FM-Datum.','Invalid FM date.'));
 const newest=Object.values(current.seasons).map(x=>x.date||'').sort().at(-1)||'';
 if(d<newest)throw Error(tr('Älterer Spielstand: Import gestoppt.','Older save: import stopped.'));
 if(p._sync.reader_status?.players!=='ok'||!Array.isArray(p.players)||!p.players.length||new Set(p.players.map(x=>String(x.id))).size!==p.players.length||p.players.some(x=>!x.id))throw Error(tr('Spielerliste nicht validiert.','Player list not validated.'));
 // Only validated areas are accepted. Missing optional areas never erase archive data.
 const q={season:p.season,date:d,players:p.players};
 if(typeof p.coach==='string')q.coach=p.coach;
 for(const [k,r] of [['matches','fixtures'],['table','league_tables'],['staff','staff']]){
  if(p._sync.reader_status?.[r]==='ok'&&Array.isArray(p[k]))q[k]=p[k];
 }
 if(q.table&&typeof p.league==='string')q.league=p.league;
 return q;
}
function reconcileLeagueFixtures(p,current){
 // Unique home/away league fixtures can be rescheduled without creating duplicates.
 const previous=current.seasons[p.season];if(!previous?.league||!Array.isArray(p.matches))return;
 const same=(a,b)=>a.venue===b.venue&&normKey(a.opponent)===normKey(b.opponent)&&normKey(a.competition)===normKey(b.competition);
 p.matches=p.matches.map(m=>{
  if(normKey(m.competition)!==normKey(previous.league)||!['H','A'].includes(m.venue))return m;
  const old=previous.matches.filter(x=>same(x,m)), incoming=p.matches.filter(x=>same(x,m));
  return old.length===1&&incoming.length===1&&(!done(old[0])||old[0].date===m.date)?{...m,id:old[0].id}:m;
 });
}
async function syncDigest(p){const bytes=new TextEncoder().encode(JSON.stringify(p));const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')}
function modalBlocksSync(){return $('#dialog').open&&!$('#syncForm')}
async function syncNow(manual=false){
 if(syncBusy||(!manual&&(!db.sync?.enabled||modalBlocksSync())))return;
 const local=db.sync?.mode==='local';
 if(!local&&!db.sync?.url){if(manual)toast(tr('Bitte zuerst AutoSync-Ordner verbinden.','Connect the AutoSync folder first.'));return}
 syncBusy=true;try{
  let p,raw,hash='',warning=false;
  if(local){
   if(!localSyncHandle)throw Error(tr('AutoSync-Ordner verbinden.','Connect AutoSync folder.'));
   localSyncReady=await localSyncHandle.queryPermission({mode:'read'})==='granted';
   if(!localSyncReady)throw Error(tr('Bitte Ordnerzugriff erlauben.','Please allow folder access.'));
   const file=await (await localSyncHandle.getFileHandle(syncFilename)).getFile();
   if(file.size>15*1024*1024)throw Error('Datei zu groß / File too large');
   raw=JSON.parse(await file.text());
   p=validateLocalPayload(raw,db);warning=raw._sync.status==='review_required';
   hash=await syncDigest(p);
   if(db.sync.lastHash===hash){localSyncError='';refreshSyncStatus();if(manual)toast(tr('Bereits aktuell.','Already up to date.'));return}
  }else{
   const url=db.sync.url;if(!/^https?:\/\//i.test(url))throw Error('Invalid URL');
   const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);p=await r.json()
  }
  if(modalBlocksSync()||(!manual&&!db.sync?.enabled)||(db.sync?.mode==='local')!==local)return; // avoid racing manual edits or mode changes
  if(local){
   p=validateLocalPayload(raw,db);
   reconcileLeagueFixtures(p,db);
  }
  const {out}=mergeImport(p,active,'players');
  out.sync={...out.sync,last:new Date().toISOString(),lastHash:hash,reviewRequired:warning};out.active=active;out.lang=lang;out.updated=new Date().toISOString();
  // Only announce success after storage confirms the write.
  if(archiveStore)await writeArchive(archiveStore,clone(out));else localStorage.setItem(key,JSON.stringify(out));
  db=out;localSyncError=warning?tr('Synchronisiert. fmsave meldet Prüfhinweise; nicht bestätigte Bereiche bleiben unverändert.','Synced. fmsave reports review warnings; unverified areas remain unchanged.'):'';
  render();refreshSyncStatus();if(manual)toast(tr('Synchronisiert.','Synchronized.'));
 }catch(e){localSyncError=tr('AutoSync: ','AutoSync: ')+e.message;refreshSyncStatus();if(manual)toast(localSyncError)}finally{syncBusy=false}
}
function scheduleSync(){clearInterval(dataTimer);if(db.sync?.enabled&&(db.sync.mode==='local'||db.sync.url))dataTimer=setInterval(()=>syncNow(),Math.max(1,Number(db.sync.minutes)||1)*60000)}
function deleteRecord(type,id){let row=S()[type]?.find(x=>x.id===id);if(!row)return;showDialog(tr('Eintrag löschen?','Delete record?'),'<p>'+E(row.name||row.title||row.opponent||row.team||row.date||'')+'</p><div class="formfoot">'+btn(tr('Abbrechen','Cancel'),'close')+'<button class="danger" id="confirmDelete">'+tr('Endgültig löschen','Delete permanently')+'</button></div>');$('#confirmDelete').onclick=()=>{S()[type]=S()[type].filter(x=>x.id!==id);save();$('#dialog').close();render()}}
function act(a){let [cmd,x,...rest]=a.split(':'),y=rest.join(':');switch(cmd){
case'awardFilter':awardFilter=awardKinds[Number(x)-1]||'';render();break;case'nymanImport':case'awardImport':{const fresh=cmd==='nymanImport'?missingNyman():missingHonours();if(fresh.length){S().awards.push(...fresh.map(a=>({...a,id:uid()})));awardFilter='';save();render()}break}case'growth':case'growthClose':academyPlayer=cmd==='growth'?[x,...rest].join(':'):'';render();$('#growthTop')?.focus();$('#growthTop')?.scrollIntoView({block:'start'});break;case'academyTab':academyPlayer='';if(['U19','Reserve','development'].includes(x)){academyTab=x;academyFilter='';render()}break;case'academySort':if(academySort===x)academyDir*=-1;else{academySort=x;academyDir=['name','position','age'].includes(x)?1:-1}render();break;case'academyDev':academyTab='development';academyPlayer=[x,...rest].join(':');$('#dialog').close();go('youth');break;case'go':go(x);break;case'close':$('#dialog').close();break;case'data':dataDialog();break;case'edit':edit(x,y);break;case'delete':deleteRecord(x,y);break;case'player':showPlayer([x,...rest].join(':'));break;case'attributes':attributes([x,...rest].join(':'));break;case'history':playerHistory([x,...rest].join(':'));break;case'portrait':portrait([x,...rest].join(':'));break;case'removePhoto':{let p=S().players.find(o=>o.id===[x,...rest].join(':'));if(p){p.photo='';save();render();showPlayer(p.id)}break}case'match':matchDetail([x,...rest].join(':'));break;case'read':readRecord(x,y);break;case'award':active=x;save(true);render();readRecord('awards',y);break;case'season':active=x;save(true);render();break;case'seasonEdit':seasonEdit();break;case'newSeason':newSeason();break;case'infraEdit':infraEdit();break;case'infraSnapshot':infraSnapshot(x,y);break;case'infraProject':infraProject(x);break;case'infraDelete':infraDelete(x);break;case'club':clubEdit();break;case'removeWin':if(x!=='2027-0'&&confirm(tr('Titel entfernen?','Remove title?'))){db.club.saveWins=winningYears().filter(k=>k!==x);save();$('#dialog').close();render()}break;case'trophyEdit':trophyEdit();break;case'roster':rosterMode=x;render();break;case'sort':playerSort=x;render();break;case'backup':download('Arvet-1897-Backup-'+new Date().toISOString().slice(0,10)+'.json',db);break;case'exportSeason':download('IFK-'+active+'-Saison.json',{...S(),season:active});break;case'template':template();break;case'import':{let input=$('#importFile'),season=$('#importSeason').value,type=$('#importType').value;input.value='';input.onchange=()=>{if(input.files[0])importFile(input.files[0],season,type)};input.click();break}case'sync':syncNow(true);break;case'connectLocal':connectLocal();break;case'permitLocal':permitLocal();break;case'disconnectLocal':disconnectLocal();break}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b)return;e.preventDefault();act(b.dataset.action)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-action]')){e.preventDefault();act(e.target.dataset.action)}});
$('#seasonSelect').onchange=e=>{active=e.target.value;playerFilter=playerPositionFilter=awardFilter=academyFilter=academyPlayer='';fixtureFilter='all';save(true);render()};$('#lang').onclick=()=>{lang=lang==='de'?'en':'de';save(true);render()};$('#dataBtn').onclick=dataDialog;window.addEventListener('hashchange',()=>{let p=location.hash.slice(1)||'home';if(p!==view){view=p;render()}});(async()=>{try{archiveStore=await openArchive();let persisted=await readArchive(archiveStore);if(persisted){db=validateBackup(persisted);active=db.active;lang=db.lang||'de'}else if(db.updated){await writeArchive(archiveStore,clone(db))}}catch(e){archiveStore=null}await loadLocalSync();render();scheduleSync();if(db.sync?.enabled)syncNow()})();
