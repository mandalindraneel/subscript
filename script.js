(function(){
"use strict";

const STORAGE_KEY="subscript.v1";
const BASE="USD";

const CURRENCIES=[
{code:"INR",name:"Indian rupee",locale:"en-IN"},
{code:"USD",name:"US dollar",locale:"en-US"},
{code:"EUR",name:"Euro",locale:"en-IE"},
{code:"GBP",name:"British pound",locale:"en-GB"},
{code:"AUD",name:"Australian dollar",locale:"en-AU"},
{code:"CAD",name:"Canadian dollar",locale:"en-CA"},
{code:"SGD",name:"Singapore dollar",locale:"en-SG"},
{code:"AED",name:"UAE dirham",locale:"en-AE"},
{code:"JPY",name:"Japanese yen",locale:"ja-JP"}
];

const DEFAULT_RATES={USD:1,INR:0.0117,EUR:1.08,GBP:1.27,AUD:0.66,CAD:0.73,SGD:0.74,AED:0.27,JPY:0.0064};

const CATEGORIES=[
{key:"streaming",label:"Streaming",color:"--c-streaming"},
{key:"music",label:"Music",color:"--c-music"},
{key:"ai",label:"AI",color:"--c-ai"},
{key:"productivity",label:"Productivity",color:"--c-productivity"},
{key:"design",label:"Design",color:"--c-design"},
{key:"developer",label:"Developer",color:"--c-developer"},
{key:"cloud",label:"Cloud",color:"--c-cloud"},
{key:"gaming",label:"Gaming",color:"--c-gaming"},
{key:"fitness",label:"Fitness",color:"--c-fitness"},
{key:"news",label:"Reading",color:"--c-news"},
{key:"food",label:"Food",color:"--c-food"},
{key:"shopping",label:"Shopping",color:"--c-shopping"},
{key:"utilities",label:"Utilities",color:"--c-utilities"},
{key:"other",label:"Other",color:"--c-other"}
];
const CAT_MAP=Object.fromEntries(CATEGORIES.map(c=>[c.key,c]));

const SERVICE_LIBRARY=[
{n:"Netflix",a:649,c:"INR",cat:"streaming",cy:"monthly"},
{n:"Amazon Prime",a:1499,c:"INR",cat:"shopping",cy:"yearly"},
{n:"Disney+ Hotstar",a:499,c:"INR",cat:"streaming",cy:"quarterly"},
{n:"JioCinema Premium",a:99,c:"INR",cat:"streaming",cy:"monthly"},
{n:"SonyLIV",a:299,c:"INR",cat:"streaming",cy:"monthly"},
{n:"Spotify Premium",a:119,c:"INR",cat:"music",cy:"monthly"},
{n:"YouTube Premium",a:149,c:"INR",cat:"streaming",cy:"monthly"},
{n:"Apple Music",a:99,c:"INR",cat:"music",cy:"monthly"},
{n:"iCloud+ 200GB",a:75,c:"INR",cat:"cloud",cy:"monthly"},
{n:"Google One 100GB",a:130,c:"INR",cat:"cloud",cy:"monthly"},
{n:"Cult.fit Elite",a:1300,c:"INR",cat:"fitness",cy:"monthly"},
{n:"Swiggy One",a:99,c:"INR",cat:"food",cy:"quarterly"},
{n:"Zomato Gold",a:30,c:"INR",cat:"food",cy:"monthly"},
{n:"Kindle Unlimited",a:169,c:"INR",cat:"news",cy:"monthly"},
{n:"Times Prime",a:1199,c:"INR",cat:"shopping",cy:"yearly"},
{n:"ChatGPT Plus",a:20,c:"USD",cat:"ai",cy:"monthly"},
{n:"Perplexity Pro",a:20,c:"USD",cat:"ai",cy:"monthly"},
{n:"Gemini Advanced",a:19.99,c:"USD",cat:"ai",cy:"monthly"},
{n:"GitHub Copilot",a:10,c:"USD",cat:"developer",cy:"monthly"},
{n:"GitHub Pro",a:4,c:"USD",cat:"developer",cy:"monthly"},
{n:"Vercel Pro",a:20,c:"USD",cat:"developer",cy:"monthly"},
{n:"Notion Plus",a:10,c:"USD",cat:"productivity",cy:"monthly"},
{n:"Linear",a:8,c:"USD",cat:"productivity",cy:"monthly"},
{n:"Microsoft 365",a:6.99,c:"USD",cat:"productivity",cy:"monthly"},
{n:"Figma Professional",a:15,c:"USD",cat:"design",cy:"monthly"},
{n:"Adobe Creative Cloud",a:59.99,c:"USD",cat:"design",cy:"monthly"},
{n:"Canva Pro",a:12.99,c:"USD",cat:"design",cy:"monthly"},
{n:"Dropbox Plus",a:11.99,c:"USD",cat:"cloud",cy:"monthly"},
{n:"1Password",a:2.99,c:"USD",cat:"utilities",cy:"monthly"},
{n:"Apple Fitness+",a:9.99,c:"USD",cat:"fitness",cy:"monthly"},
{n:"Strava",a:11.99,c:"USD",cat:"fitness",cy:"monthly"},
{n:"Xbox Game Pass",a:16.99,c:"USD",cat:"gaming",cy:"monthly"},
{n:"PlayStation Plus",a:9.99,c:"USD",cat:"gaming",cy:"monthly"},
{n:"Medium",a:5,c:"USD",cat:"news",cy:"monthly"},
{n:"The New York Times",a:17,c:"USD",cat:"news",cy:"monthly"}
];

const ONE_DAY=86400000;
const prefersReduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function uid(){return"s"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function pad(n){return n<10?"0"+n:""+n;}
function toISO(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function parseDate(s){if(!s)return null;const p=s.split("-").map(Number);if(p.length<3||p.some(isNaN))return null;return new Date(p[0],p[1]-1,p[2]);}
function startOfDay(d){const x=new Date(d);x.setHours(0,0,0,0);return x;}
function today(){return startOfDay(new Date());}
function dayShift(n){const d=today();d.setDate(d.getDate()+n);return toISO(d);}
function addMonths(d,m){const x=new Date(d);const day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+m);const dim=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,dim));return x;}

function ratesFor(){return state.settings.rates||DEFAULT_RATES;}
function convert(amount,from,to){const r=ratesFor();const rf=r[from]!=null?r[from]:1;const rt=r[to]!=null?r[to]:1;if(!rt)return amount*rf;return amount*rf/rt;}

function money(amount,code,whole){
const cur=CURRENCIES.find(c=>c.code===code);
const locale=cur?cur.locale:"en-US";
const maxFrac=whole?0:(code==="JPY"?0:2);
try{return new Intl.NumberFormat(locale,{style:"currency",currency:code,minimumFractionDigits:0,maximumFractionDigits:maxFrac}).format(amount);}
catch(e){return code+" "+amount.toFixed(maxFrac);}
}
function disp(){return state.settings.displayCurrency;}
function moneyD(amount,whole){return money(amount,disp(),whole);}

function cycleMonthlyFactor(sub){
switch(sub.cycle){
case"weekly":return 52/12;
case"monthly":return 1;
case"quarterly":return 1/3;
case"yearly":return 1/12;
case"custom":{const days=Number(sub.customDays)||30;return(365.25/days)/12;}
default:return 1;
}
}
function monthlyIn(sub){return(Number(sub.amount)||0)*cycleMonthlyFactor(sub);}
function monthlyDisp(sub){return convert(monthlyIn(sub),sub.currency,disp());}
function annualDisp(sub){return monthlyDisp(sub)*12;}
function monthlyUSD(sub){return convert(monthlyIn(sub),sub.currency,BASE);}

function cycleLabel(sub){
switch(sub.cycle){
case"weekly":return"Weekly";
case"monthly":return"Monthly";
case"quarterly":return"Quarterly";
case"yearly":return"Yearly";
case"custom":return"Every "+(Number(sub.customDays)||30)+" days";
default:return sub.cycle;
}
}

function advance(d,sub){
switch(sub.cycle){
case"weekly":{const x=new Date(d);x.setDate(x.getDate()+7);return x;}
case"monthly":return addMonths(d,1);
case"quarterly":return addMonths(d,3);
case"yearly":return addMonths(d,12);
case"custom":{const x=new Date(d);x.setDate(x.getDate()+(Number(sub.customDays)||30));return x;}
default:return addMonths(d,1);
}
}
function firstOnOrAfter(sub,ref){
let d=parseDate(sub.nextRenewal);
if(!d)return null;
if(sub.isTrial)return d;
let guard=0;
while(d<ref&&guard<800){d=advance(d,sub);guard++;}
return d;
}
function occurrencesInRange(sub,start,end){
const out=[];
if(sub.isTrial){const d=parseDate(sub.nextRenewal);if(d&&d>=start&&d<=end)out.push(d);return out;}
let d=firstOnOrAfter(sub,start);
let guard=0;
while(d&&d<=end&&guard<800){out.push(new Date(d));d=advance(d,sub);guard++;}
return out;
}
function displayNext(sub){return firstOnOrAfter(sub,today());}
function daysUntil(d){return Math.round((startOfDay(d)-today())/ONE_DAY);}
function isOverdue(sub){const d=parseDate(sub.nextRenewal);return d&&!sub.isTrial&&d<today();}

function valueFlag(sub){
const u=sub.usesPerMonth;
if(u==null||u==="")return null;
const uses=Number(u);
if(isNaN(uses))return null;
if(uses===0)return"zombie";
const cpu=monthlyUSD(sub)/uses;
if(cpu>=4)return"low";
if(uses<=1&&monthlyUSD(sub)>=2)return"low";
return null;
}
function costPerUseDisp(sub){const uses=Number(sub.usesPerMonth);if(!uses)return null;return monthlyDisp(sub)/uses;}

let state={subs:[],settings:{displayCurrency:"INR",rates:Object.assign({},DEFAULT_RATES)}};
let cal={ref:new Date()};
const simSelected=new Set();
let donutData=[];
let editingId=null;
let activePopoverTrigger=null;
let lastFocused=null;
let firstPaint=true;

function makeSeed(){
const raw=[
{n:"Netflix Premium",a:649,c:"INR",cat:"streaming",cy:"monthly",u:14,nx:6,st:-200},
{n:"Spotify Premium",a:119,c:"INR",cat:"music",cy:"monthly",u:28,nx:12,st:-410},
{n:"ChatGPT Plus",a:20,c:"USD",cat:"ai",cy:"monthly",u:46,nx:3,st:-150},
{n:"Adobe Creative Cloud",a:59.99,c:"USD",cat:"design",cy:"monthly",u:9,nx:20,st:-95},
{n:"iCloud+ 200GB",a:75,c:"INR",cat:"cloud",cy:"monthly",u:30,nx:9,st:-300},
{n:"Amazon Prime",a:1499,c:"INR",cat:"shopping",cy:"yearly",u:6,nx:41,st:-120},
{n:"Cult.fit Elite",a:1300,c:"INR",cat:"fitness",cy:"monthly",u:0,nx:15,st:-210,note:"Haven't been since January"},
{n:"YouTube Premium",a:149,c:"INR",cat:"streaming",cy:"monthly",u:20,nx:2,st:-260},
{n:"Notion Plus",a:10,c:"USD",cat:"productivity",cy:"monthly",u:4,nx:5,st:-9,trial:true},
{n:"example.dev domain",a:14,c:"USD",cat:"utilities",cy:"yearly",u:1,nx:70,st:-295},
{n:"Disney+ Hotstar",a:499,c:"INR",cat:"streaming",cy:"quarterly",u:3,nx:25,st:-100},
{n:"Weekly meal box",a:250,c:"INR",cat:"food",cy:"weekly",u:6,nx:4,st:-60},
{n:"GitHub Copilot",a:10,c:"USD",cat:"developer",cy:"monthly",u:22,nx:18,st:-140},
{n:"The New York Times",a:17,c:"USD",cat:"news",cy:"monthly",u:2,nx:28,st:-70},
{n:"Car wash club",a:199,c:"INR",cat:"utilities",cy:"custom",cd:21,u:2,nx:8,st:-50}
];
return raw.map(r=>({
id:uid(),name:r.n,amount:r.a,currency:r.c,category:r.cat,cycle:r.cy,
customDays:r.cd||null,startDate:dayShift(r.st),nextRenewal:dayShift(r.nx),
usesPerMonth:r.u,isTrial:!!r.trial,note:r.note||"",active:true,createdAt:Date.now()
}));
}

function normalizeSub(s){
return{
id:s.id||uid(),
name:String(s.name||"Untitled"),
amount:Number(s.amount)||0,
currency:CURRENCIES.some(c=>c.code===s.currency)?s.currency:"USD",
category:CAT_MAP[s.category]?s.category:"other",
cycle:["weekly","monthly","quarterly","yearly","custom"].includes(s.cycle)?s.cycle:"monthly",
customDays:s.customDays?Number(s.customDays):null,
startDate:parseDate(s.startDate)?s.startDate:null,
nextRenewal:parseDate(s.nextRenewal)?s.nextRenewal:dayShift(30),
usesPerMonth:(s.usesPerMonth===0||s.usesPerMonth)?Number(s.usesPerMonth):null,
isTrial:!!s.isTrial,
note:String(s.note||""),
active:s.active!==false,
createdAt:s.createdAt||Date.now()
};
}

function load(){
try{
const raw=localStorage.getItem(STORAGE_KEY);
if(!raw){state.subs=makeSeed();save();return;}
const data=JSON.parse(raw);
state.subs=Array.isArray(data.subs)?data.subs.map(normalizeSub):makeSeed();
if(data.settings){
state.settings.displayCurrency=CURRENCIES.some(c=>c.code===data.settings.displayCurrency)?data.settings.displayCurrency:"INR";
state.settings.rates=Object.assign({},DEFAULT_RATES,data.settings.rates||{});
}
}catch(e){state.subs=makeSeed();}
}
function save(){
try{localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,subs:state.subs,settings:state.settings}));}catch(e){}
}

function $(s,r){return(r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function el(tag,cls,html){const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n;}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));}
function catColor(key){const c=CAT_MAP[key];return c?getComputedStyle(document.documentElement).getPropertyValue(c.color).trim():"#7d8794";}

function animateMoney(node,to,whole){
const from=node._v||0;
node._v=to;
if(prefersReduced||from===to){node.textContent=moneyD(to,whole);return;}
const dur=700,start=performance.now();
cancelAnimationFrame(node._raf);
const tick=now=>{const p=Math.min(1,(now-start)/dur);const e=1-Math.pow(1-p,3);node.textContent=moneyD(from+(to-from)*e,whole);if(p<1)node._raf=requestAnimationFrame(tick);};
node._raf=requestAnimationFrame(tick);
}

function activeSubs(){return state.subs.filter(s=>s.active!==false);}
function totalMonthly(){return activeSubs().reduce((t,s)=>t+monthlyDisp(s),0);}

function renderAll(){
renderCurrencyUI();
renderDashboard();
renderSubList();
renderCalendar();
renderSimulator();
renderSettings();
const ac=$("#aboutCount");if(ac)ac.textContent=state.subs.length;
}

function renderCurrencyUI(){
["#currencySelectDesktop","#currencySelectMobile","#currencySelectSettings"].forEach(sel=>{
const node=$(sel);if(!node)return;
if(!node.dataset.built){
node.innerHTML="";
CURRENCIES.forEach(c=>{const o=el("option");o.value=c.code;o.textContent=sel==="#currencySelectSettings"?c.code+" — "+c.name:c.code;node.appendChild(o);});
node.dataset.built="1";
node.addEventListener("change",()=>{state.settings.displayCurrency=node.value;save();renderAll();});
}
node.value=disp();
});
}

function renderDashboard(){
const subs=activeSubs();
const monthly=totalMonthly();
const annual=monthly*12;
const n=subs.length;

const flagged=subs.filter(s=>valueFlag(s));
const zombies=subs.filter(s=>valueFlag(s)==="zombie");
const savings=zombies.reduce((t,s)=>t+annualDisp(s),0);

const next30=subs.reduce((t,s)=>{
const occ=occurrencesInRange(s,today(),new Date(today().getTime()+30*ONE_DAY));
return t+occ.length*convert(Number(s.amount)||0,s.currency,disp());
},0);

animateMoney($("#heroAnnual"),annual,true);
$("#heroCount").textContent=n+" active";
$("#heroMonthly").textContent=moneyD(monthly,true)+" / month";
animateMoney($("#heroNext30"),next30,true);
animateMoney($("#heroSavings"),savings,true);

animateMoney($("#statMonthly"),monthly,true);

const upcomingSorted=subs.map(s=>({s,d:displayNext(s)})).filter(x=>x.d).sort((a,b)=>a.d-b.d);
const nextItem=upcomingSorted[0];
if(nextItem){
const du=daysUntil(nextItem.d);
$("#statNextDays").textContent=du<=0?"Today":du+(du===1?" day":" days");
$("#statNextName").textContent=nextItem.s.name;
}else{$("#statNextDays").textContent="—";$("#statNextName").textContent="nothing scheduled";}

const zc=$("#statZombieCount");
zc.textContent=flagged.length;
zc.classList.toggle("has-flag",flagged.length>0);
$("#statZombieCap").textContent=flagged.length?"flagged to review":"all look used";

renderDonut(subs,monthly);
renderExpensive(subs);
renderValueList(flagged);
renderUpcoming($("#upcomingMini"),5,30);

if(firstPaint&&!prefersReduced){firstPaint=false;}
}

function renderDonut(subs,monthly){
const holder=$("#donutHolder");const legend=$("#catLegend");
holder.innerHTML="";legend.innerHTML="";
const totals={};
subs.forEach(s=>{totals[s.category]=(totals[s.category]||0)+monthlyDisp(s);});
donutData=Object.keys(totals).map(k=>({key:k,label:CAT_MAP[k].label,color:catColor(k),value:totals[k]})).filter(d=>d.value>0).sort((a,b)=>b.value-a.value);

const r=42,cx=50,cy=50,C=2*Math.PI*r;
const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
svg.setAttribute("viewBox","0 0 100 100");

if(!donutData.length||monthly<=0){
const ring=document.createElementNS("http://www.w3.org/2000/svg","circle");
ring.setAttribute("cx",cx);ring.setAttribute("cy",cy);ring.setAttribute("r",r);
ring.setAttribute("fill","none");ring.setAttribute("stroke","var(--surface-2)");ring.setAttribute("stroke-width","10");
svg.appendChild(ring);holder.appendChild(svg);
const center=el("div","donut-center","<span class='dc-v'>"+moneyD(0,true)+"</span><span class='dc-k'>no spend yet</span>");
holder.appendChild(center);
legend.appendChild(el("li","value-sub","Add a subscription to see the breakdown."));
return;
}

let cum=0;
const segs=[];
donutData.forEach((d,i)=>{
const frac=d.value/monthly;
const len=frac*C;
const seg=document.createElementNS("http://www.w3.org/2000/svg","circle");
seg.setAttribute("class","donut-seg");
seg.setAttribute("cx",cx);seg.setAttribute("cy",cy);seg.setAttribute("r",r);
seg.setAttribute("stroke",d.color);
seg.setAttribute("stroke-width","10");
seg.setAttribute("stroke-dasharray","0 "+C);
seg.setAttribute("stroke-dashoffset",(-cum).toFixed(2));
seg.dataset.real=Math.max(0,len-1.2).toFixed(2)+" "+(C-Math.max(0,len-1.2)).toFixed(2);
seg.dataset.idx=i;
svg.appendChild(seg);
segs.push(seg);
cum+=len;
});
holder.appendChild(svg);

const center=el("div","donut-center");
const cv=el("span","dc-v",moneyD(monthly,true));
const ck=el("span","dc-k","per month");
center.appendChild(cv);center.appendChild(ck);
holder.appendChild(center);

requestAnimationFrame(()=>{requestAnimationFrame(()=>{segs.forEach(s=>s.setAttribute("stroke-dasharray",s.dataset.real));});});

const setHover=(idx)=>{
segs.forEach(s=>{const on=Number(s.dataset.idx)===idx;s.style.opacity=idx==null?"1":(on?"1":"0.25");s.style.strokeWidth=on?"12":"10";});
$$(".legend-item",legend).forEach(li=>li.style.opacity=idx==null?"1":(Number(li.dataset.idx)===idx?"1":"0.5"));
if(idx==null){cv.textContent=moneyD(monthly,true);ck.textContent="per month";}
else{const d=donutData[idx];cv.textContent=moneyD(d.value,true);ck.textContent=d.label+" · "+Math.round(d.value/monthly*100)+"%";}
};

donutData.forEach((d,i)=>{
const li=el("li","legend-item");li.dataset.idx=i;
li.innerHTML="<span class='legend-dot' style='--cat:"+d.color+"'></span><span class='legend-name'>"+esc(d.label)+"</span><span class='legend-val'>"+moneyD(d.value,true)+"</span><span class='legend-pct'>"+Math.round(d.value/monthly*100)+"%</span>";
li.addEventListener("mouseenter",()=>setHover(i));
li.addEventListener("mouseleave",()=>setHover(null));
legend.appendChild(li);
segs[i].addEventListener("mouseenter",()=>setHover(i));
segs[i].addEventListener("mouseleave",()=>setHover(null));
});
}

function renderExpensive(subs){
const wrap=$("#expensiveBars");wrap.innerHTML="";
const sorted=subs.slice().sort((a,b)=>monthlyDisp(b)-monthlyDisp(a)).slice(0,5);
if(!sorted.length){wrap.appendChild(el("li","value-sub","No subscriptions yet."));return;}
const max=monthlyDisp(sorted[0])||1;
const fills=[];
sorted.forEach(s=>{
const v=monthlyDisp(s);const color=catColor(s.category);
const li=el("li","bar");
li.innerHTML="<div class='bar-top'><span class='bar-name'><i class='dotcat' style='background:"+color+"'></i><b>"+esc(s.name)+"</b></span><span class='bar-val'>"+moneyD(v,true)+"</span></div><div class='bar-track'><span class='bar-fill' style='--cat:"+color+"'></span></div>";
wrap.appendChild(li);
const fill=$(".bar-fill",li);fill._w=(v/max*100).toFixed(1);fills.push(fill);
});
requestAnimationFrame(()=>{requestAnimationFrame(()=>{fills.forEach(f=>f.style.width=f._w+"%");});});
}

function renderValueList(flagged){
const wrap=$("#valueList");wrap.innerHTML="";
if(!flagged.length){
wrap.appendChild(el("li","value-sub","Nice — everything you're paying for is getting used. Nothing to review right now."));
return;
}
const order={zombie:0,low:1};
flagged.slice().sort((a,b)=>{const fa=valueFlag(a),fb=valueFlag(b);if(order[fa]!==order[fb])return order[fa]-order[fb];return(costPerUseDisp(b)||0)-(costPerUseDisp(a)||0);}).slice(0,5).forEach(s=>{
const flag=valueFlag(s);
const cpu=costPerUseDisp(s);
const li=el("li","value-row");
const sub=flag==="zombie"?"Marked as never used · "+moneyD(annualDisp(s),true)+"/yr":(Number(s.usesPerMonth)+" uses / month · "+cycleLabel(s).toLowerCase());
const right=flag==="zombie"
?"<div class='value-cpu'><div class='value-cpu-v' style='color:var(--warn)'>Zombie</div><div class='value-cpu-k'>not used</div></div>"
:"<div class='value-cpu'><div class='value-cpu-v'>"+moneyD(cpu,true)+"</div><div class='value-cpu-k'>per use</div></div>";
li.innerHTML="<div class='value-main'><div class='value-name'><b>"+esc(s.name)+"</b></div><div class='value-sub'>"+sub+"</div></div>"+right;
wrap.appendChild(li);
});
}

function dateBox(d){
const du=daysUntil(d);
const soon=du<=3;
const mon=d.toLocaleString("en-US",{month:"short"}).toUpperCase();
return"<div class='up-date"+(soon?" is-soon":"")+"'><span class='ud-d'>"+d.getDate()+"</span><span class='ud-m'>"+mon+"</span></div>";
}
function whenLabel(du){return du<0?Math.abs(du)+"d overdue":du===0?"today":du===1?"tomorrow":"in "+du+" days";}

function renderUpcoming(wrap,limit,windowDays){
wrap.innerHTML="";
const end=new Date(today().getTime()+windowDays*ONE_DAY);
const items=activeSubs().map(s=>({s,d:displayNext(s)})).filter(x=>x.d&&x.d<=end).sort((a,b)=>a.d-b.d);
const shown=limit?items.slice(0,limit):items;
if(!shown.length){
wrap.appendChild(el("li","value-sub","Nothing renews in the next "+windowDays+" days. You're clear."));
return shown.length;
}
shown.forEach(({s,d})=>{
const du=daysUntil(d);
const li=el("li","up-row");
const trial=s.isTrial?"<span class='pill pill-trial'>Trial ends</span>":"";
const over=isOverdue(s)?"<span class='pill pill-danger'>Overdue</span>":"";
li.innerHTML=dateBox(d)+"<div class='up-main'><div class='up-name'><span>"+esc(s.name)+"</span>"+trial+over+"</div><div class='up-meta'>"+cycleLabel(s)+" · "+CAT_MAP[s.category].label+"</div></div><div><div class='up-amt'>"+money(Number(s.amount)||0,s.currency)+"</div><div class='up-when'>"+whenLabel(du)+"</div></div>";
wrap.appendChild(li);
});
return shown.length;
}

function renderSubList(){
const wrap=$("#subList");wrap.innerHTML="";
const q=($("#searchInput").value||"").trim().toLowerCase();
const fcat=$("#filterCategory").value;
const sort=$("#sortBy").value;
let list=state.subs.filter(s=>s.active!==false);
if(q)list=list.filter(s=>s.name.toLowerCase().includes(q)||CAT_MAP[s.category].label.toLowerCase().includes(q));
if(fcat&&fcat!=="all")list=list.filter(s=>s.category===fcat);
list.sort((a,b)=>{
if(sort==="name")return a.name.localeCompare(b.name);
if(sort==="renewal"){const da=displayNext(a),db=displayNext(b);return(da?da.getTime():Infinity)-(db?db.getTime():Infinity);}
if(sort==="value"){const fa=valueFlag(a)?1:0,fb=valueFlag(b)?1:0;if(fa!==fb)return fb-fa;return(costPerUseDisp(b)||0)-(costPerUseDisp(a)||0);}
return monthlyDisp(b)-monthlyDisp(a);
});

if(!list.length){
const empty=el("div","empty");
const blank=!state.subs.length;
empty.innerHTML="<div class='empty-mark'><svg viewBox='0 0 24 24'><rect x='3.5' y='5' width='17' height='14' rx='2.4'/><path d='M3.5 9.5h17'/></svg></div><h2 class='empty-title'>"+(blank?"No subscriptions yet":"Nothing matches")+"</h2><p class='empty-text'>"+(blank?"Add your first subscription or quick-add a known service to see your true annual cost.":"Try a different search or category filter.")+"</p>";
if(blank){const b=el("button","btn btn-primary");b.type="button";b.textContent="Add a subscription";b.addEventListener("click",()=>openModal(null));empty.appendChild(b);}
wrap.appendChild(empty);return;
}

list.forEach((s,i)=>{
const v=monthlyDisp(s);
const color=catColor(s.category);
const d=displayNext(s);const du=d?daysUntil(d):null;
const flag=valueFlag(s);
const card=el("div","sub-card");card.style.setProperty("--i",i);
const pills=["<span class='pill pill-cat' style='--cat:"+color+"'>"+CAT_MAP[s.category].label+"</span>"];
if(s.isTrial)pills.push("<span class='pill pill-trial'>Trial</span>");
if(isOverdue(s))pills.push("<span class='pill pill-danger'>Overdue</span>");
else if(du!=null&&du<=3)pills.push("<span class='pill pill-due'>Renews "+(du<=0?"today":"in "+du+"d")+"</span>");
if(flag==="zombie")pills.push("<span class='pill pill-warn'>Zombie</span>");
else if(flag==="low")pills.push("<span class='pill pill-warn'>Low value</span>");

const altCur=s.currency!==disp()?"<div class='sub-cost-alt'>"+money(Number(s.amount)||0,s.currency)+" / "+shortCycle(s)+"</div>":"";
const cpu=costPerUseDisp(s);
const usesMeta=s.usesPerMonth!=null?"<span>Used <b>"+s.usesPerMonth+"</b>/mo</span>":"";
const cpuMeta=cpu!=null?"<span>"+moneyD(cpu,true)+" <b style='font-family:inherit;color:var(--text-3)'>/use</b></span>":"";

card.innerHTML=
"<div class='sub-card-top'><div class='sub-id'><div class='sub-name'>"+esc(s.name)+"</div><div class='sub-pills'>"+pills.join("")+"</div></div>"+
"<div class='sub-cost'><div class='sub-cost-v'>"+moneyD(v,true)+"</div><div class='sub-cost-k'>/ month</div>"+altCur+"</div></div>"+
"<div class='sub-meta'><span>"+cycleLabel(s)+"</span><span>Renews <b>"+(d?d.toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"—")+"</b></span>"+usesMeta+cpuMeta+"</div>"+
"<div class='sub-actions'><button class='btn btn-secondary' data-edit type='button'>Edit</button><button class='btn btn-ghost' data-del type='button'>Delete</button></div>";

$("[data-edit]",card).addEventListener("click",()=>openModal(s));
$("[data-del]",card).addEventListener("click",()=>removeSub(s));
wrap.appendChild(card);
});
}
function shortCycle(s){return{weekly:"wk",monthly:"mo",quarterly:"qtr",yearly:"yr",custom:(Number(s.customDays)||30)+"d"}[s.cycle];}

function removeSub(s){
confirmDialog({title:"Delete subscription?",body:"“"+s.name+"” will be removed from this browser. This can't be undone unless you re-import a backup.",okLabel:"Delete",danger:true}).then(ok=>{
if(!ok)return;
state.subs=state.subs.filter(x=>x.id!==s.id);
simSelected.delete(s.id);
save();renderAll();toast("Deleted “"+s.name+"”","info");
});
}

function renderCalendar(){
const ref=cal.ref;
const y=ref.getFullYear(),m=ref.getMonth();
$("#calTitle").textContent=ref.toLocaleString("en-US",{month:"long",year:"numeric"});
const dow=$("#calDow");
if(!dow.dataset.built){["S","M","T","W","T","F","S"].forEach(d=>dow.appendChild(el("span",null,d)));dow.dataset.built="1";}

const monthStart=new Date(y,m,1);
const monthEnd=new Date(y,m+1,0);
const map={};
activeSubs().forEach(s=>{
occurrencesInRange(s,monthStart,monthEnd).forEach(d=>{
const key=d.getDate();(map[key]=map[key]||[]).push(s);
});
});

const days=$("#calDays");days.innerHTML="";
const lead=monthStart.getDay();
for(let i=0;i<lead;i++)days.appendChild(el("div","cal-day empty"));
const todayKey=(today().getFullYear()===y&&today().getMonth()===m)?today().getDate():-1;
for(let day=1;day<=monthEnd.getDate();day++){
const cell=el("div","cal-day");
if(day===todayKey)cell.classList.add("today");
const subs=map[day]||[];
if(subs.some(s=>s.isTrial))cell.classList.add("has-trial");
let dots="";
subs.slice(0,3).forEach(s=>{dots+="<span class='cal-dot' style='background:"+catColor(s.category)+"'></span>";});
const more=subs.length>3?"<span class='cal-more'>+"+(subs.length-3)+"</span>":"";
cell.innerHTML="<span class='cal-num'>"+day+"</span><div class='cal-dots'>"+dots+more+"</div>";
if(subs.length){
cell.title=subs.map(s=>s.name).join(", ");
cell.style.cursor="pointer";
cell.addEventListener("click",()=>{toast(subs.map(s=>s.name).join(" · "),"info");});
}
days.appendChild(cell);
}

const count=renderUpcoming($("#upcomingFull"),0,30);
$("#calListTotal").textContent=count+(count===1?" renewal":" renewals");
}

function renderSimulator(){
const wrap=$("#simList");wrap.innerHTML="";
const subs=activeSubs().slice().sort((a,b)=>monthlyDisp(b)-monthlyDisp(a));
if(!subs.length){
const empty=el("div","empty");
empty.innerHTML="<div class='empty-mark'><svg viewBox='0 0 24 24'><path d='M5 8h14M5 16h14'/><circle cx='9' cy='8' r='2.6'/><circle cx='15' cy='16' r='2.6'/></svg></div><h2 class='empty-title'>Nothing to simulate</h2><p class='empty-text'>Add a few subscriptions and you'll be able to model exactly how much a round of cancellations saves you.</p>";
wrap.appendChild(empty);
updateSimSummary();return;
}
subs.forEach(s=>{
const row=el("div","sim-row");
if(simSelected.has(s.id))row.classList.add("sel");
row.setAttribute("role","button");row.setAttribute("tabindex","0");row.setAttribute("aria-pressed",simSelected.has(s.id));
const flag=valueFlag(s);
const tag=flag==="zombie"?" · <span style='color:var(--warn)'>zombie</span>":flag==="low"?" · <span style='color:var(--warn)'>low value</span>":"";
row.innerHTML="<span class='check-box' aria-hidden='true'></span><div class='sim-row-main'><div class='sim-row-name'><b>"+esc(s.name)+"</b></div><div class='sim-row-sub'>"+cycleLabel(s)+" · "+CAT_MAP[s.category].label+tag+"</div></div><div class='sim-row-cost'>"+moneyD(monthlyDisp(s),true)+"<span>per month</span></div>";
const toggle=()=>{if(simSelected.has(s.id)){simSelected.delete(s.id);row.classList.remove("sel");}else{simSelected.add(s.id);row.classList.add("sel");}row.setAttribute("aria-pressed",simSelected.has(s.id));updateSimSummary();};
row.addEventListener("click",toggle);
row.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});
wrap.appendChild(row);
});
updateSimSummary();
}
function updateSimSummary(){
const subs=activeSubs();
const total=subs.reduce((t,s)=>t+monthlyDisp(s),0);
const cut=subs.filter(s=>simSelected.has(s.id)).reduce((t,s)=>t+monthlyDisp(s),0);
const keep=total-cut;
$("#simCount").textContent=simSelected.size;
$("#simMonthly").textContent=moneyD(cut,true);
$("#simAnnual").textContent=moneyD(cut*12,true);
const keepPct=total>0?keep/total*100:100;
const cutPct=total>0?cut/total*100:0;
$("#simBarKeep").style.width=keepPct+"%";
$("#simBarCut").style.width=cutPct+"%";
$("#simKeepLabel").textContent=moneyD(keep*12,true)+"/yr";
$("#simCutLabel").textContent=moneyD(cut*12,true)+"/yr";
}

function renderSettings(){
const wrap=$("#ratesEditor");wrap.innerHTML="";
CURRENCIES.forEach(c=>{
const row=el("div","rate-row"+(c.code===BASE?" is-base":""));
const cur=CURRENCIES.find(x=>x.code===c.code);
row.innerHTML="<div class='rate-code'><b>"+c.code+"</b><span>"+cur.name+"</span></div><span class='rate-eq'>=</span>";
const input=el("input");
input.type="number";input.step="0.0001";input.min="0";input.value=Number(ratesFor()[c.code]||0);
input.setAttribute("aria-label","Value of 1 "+c.code+" in USD");
if(c.code===BASE){input.disabled=true;input.value="1";}
input.addEventListener("change",()=>{const v=parseFloat(input.value);if(!isNaN(v)&&v>0){state.settings.rates[c.code]=v;save();renderDashboard();renderSubList();renderSimulator();}else{input.value=ratesFor()[c.code];}});
row.appendChild(input);
const usd=el("span","rate-eq",null);usd.textContent="USD";
row.appendChild(usd);
wrap.appendChild(row);
});
}

function openModal(sub){
editingId=sub?sub.id:null;
lastFocused=document.activeElement;
const form=$("#subForm");
buildFormSelects();
$("#modalTitle").textContent=sub?"Edit subscription":"Add subscription";
$("#modalDelete").hidden=!sub;
clearErrors();
$("#libSearch").value="";renderLibChips("");
$(".quickadd").style.display=sub?"none":"";

if(sub){
document.getElementById("f-name").value=sub.name;
document.getElementById("f-amount").value=sub.amount;
document.getElementById("f-currency").value=sub.currency;
document.getElementById("f-cycle").value=sub.cycle;
document.getElementById("f-customDays").value=sub.customDays||"";
document.getElementById("f-category").value=sub.category;
document.getElementById("f-startDate").value=sub.startDate||"";
document.getElementById("f-nextRenewal").value=sub.nextRenewal||"";
document.getElementById("f-uses").value=sub.usesPerMonth!=null?sub.usesPerMonth:"";
document.getElementById("f-trial").checked=!!sub.isTrial;
document.getElementById("f-note").value=sub.note||"";
document.getElementById("f-id").value=sub.id;
}else{
form.reset();
document.getElementById("f-currency").value=disp();
document.getElementById("f-cycle").value="monthly";
document.getElementById("f-category").value="streaming";
document.getElementById("f-startDate").value=toISO(today());
document.getElementById("f-nextRenewal").value=dayShift(30);
document.getElementById("f-id").value="";
}
syncCycleUI();syncTrialUI();
const root=$("#modalRoot");root.hidden=false;
document.body.style.overflow="hidden";
requestAnimationFrame(()=>{document.getElementById("f-name").focus();});
}
function closeModal(){
$("#modalRoot").hidden=true;
document.body.style.overflow="";
if(lastFocused&&lastFocused.focus)lastFocused.focus();
}
function buildFormSelects(){
const cat=$("#f-category");
if(!cat.dataset.built){CATEGORIES.forEach(c=>{const o=el("option");o.value=c.key;o.textContent=c.label;cat.appendChild(o);});cat.dataset.built="1";}
const cur=$("#f-currency");
if(!cur.dataset.built){CURRENCIES.forEach(c=>{const o=el("option");o.value=c.code;o.textContent=c.code+" — "+c.name;cur.appendChild(o);});cur.dataset.built="1";}
const fc=$("#filterCategory");
if(!fc.dataset.built){const all=el("option");all.value="all";all.textContent="All categories";fc.appendChild(all);CATEGORIES.forEach(c=>{const o=el("option");o.value=c.key;o.textContent=c.label;fc.appendChild(o);});fc.dataset.built="1";}
}
function syncCycleUI(){const custom=$("#f-cycle").value==="custom";$("#customDaysField").hidden=!custom;}
function syncTrialUI(){$("#renewalLabel").textContent=$("#f-trial").checked?"Trial ends":"Next renewal";}

function renderLibChips(q){
const wrap=$("#libChips");wrap.innerHTML="";
const ql=q.trim().toLowerCase();
SERVICE_LIBRARY.filter(x=>!ql||x.n.toLowerCase().includes(ql)).forEach(x=>{
const chip=el("button","lib-chip");chip.type="button";
chip.innerHTML="<i class='ldot' style='background:"+catColor(x.cat)+"'></i>"+esc(x.n);
chip.addEventListener("click",()=>{
const form=$("#subForm");
document.getElementById("f-name").value=x.n;document.getElementById("f-amount").value=x.a;document.getElementById("f-currency").value=x.c;document.getElementById("f-category").value=x.cat;document.getElementById("f-cycle").value=x.cy;
if(x.cy==="custom"&&x.cd)document.getElementById("f-customDays").value=x.cd;
syncCycleUI();clearErrors();
document.getElementById("f-amount").focus();
});
wrap.appendChild(chip);
});
if(!wrap.children.length)wrap.appendChild(el("span","value-sub","No services match."));
}

function clearErrors(){$$(".field.invalid").forEach(f=>f.classList.remove("invalid"));}
function setError(name,msg){const input=$("#subForm [name='"+name+"']");if(!input)return;const field=input.closest(".field");field.classList.add("invalid");const e=$(".field-error[data-err='"+name+"']",field);if(e)e.textContent=msg;}

function submitForm(e){
e.preventDefault();
clearErrors();
const form=$("#subForm");
let ok=true;
const name=document.getElementById("f-name").value.trim();
const amount=parseFloat(document.getElementById("f-amount").value);
const cycle=document.getElementById("f-cycle").value;
const customDays=parseInt(document.getElementById("f-customDays").value,10);
const nextRenewal=document.getElementById("f-nextRenewal").value;
if(!name){setError("name","Give it a name.");ok=false;}
if(isNaN(amount)||amount<0){setError("amount","Enter a valid amount.");ok=false;}
if(cycle==="custom"&&(isNaN(customDays)||customDays<1)){setError("customDays","How many days?");ok=false;}
if(!parseDate(nextRenewal)){setError("nextRenewal","Pick a date.");ok=false;}
if(!ok){const firstBad=$(".field.invalid input");if(firstBad)firstBad.focus();return;}

const uses=document.getElementById("f-uses").value===""?null:Math.max(0,parseInt(document.getElementById("f-uses").value,10)||0);
const data={
id:document.getElementById("f-id").value||uid(),
name:name,
amount:amount,
currency:document.getElementById("f-currency").value,
category:document.getElementById("f-category").value,
cycle:cycle,
customDays:cycle==="custom"?customDays:null,
startDate:document.getElementById("f-startDate").value||null,
nextRenewal:nextRenewal,
usesPerMonth:uses,
isTrial:document.getElementById("f-trial").checked,
note:document.getElementById("f-note").value.trim(),
active:true,
createdAt:editingId?(state.subs.find(s=>s.id===editingId)||{}).createdAt||Date.now():Date.now()
};
if(editingId){state.subs=state.subs.map(s=>s.id===editingId?data:s);}
else{state.subs.push(data);}
save();renderAll();closeModal();
toast(editingId?"Updated “"+name+"”":"Added “"+name+"”","success");
}

let confirmResolver=null;
function confirmDialog(opts){
return new Promise(resolve=>{
confirmResolver=resolve;
$("#confirmTitle").textContent=opts.title||"Are you sure?";
$("#confirmBody").textContent=opts.body||"";
const ok=$("#confirmOk");ok.textContent=opts.okLabel||"Confirm";
ok.className="btn "+(opts.danger?"btn-danger":"btn-primary");
$("#confirmRoot").hidden=false;
document.body.style.overflow="hidden";
requestAnimationFrame(()=>ok.focus());
});
}
function closeConfirm(result){
$("#confirmRoot").hidden=true;
document.body.style.overflow="";
const r=confirmResolver;confirmResolver=null;
if(r)r(result);
}

function exportData(){
const payload={app:"Subscript",version:1,exportedAt:new Date().toISOString(),displayCurrency:disp(),rates:state.settings.rates,subscriptions:state.subs};
const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
const url=URL.createObjectURL(blob);
const a=el("a");a.href=url;a.download="subscript-backup-"+toISO(today())+".json";
document.body.appendChild(a);a.click();a.remove();
setTimeout(()=>URL.revokeObjectURL(url),1000);
toast("Exported "+state.subs.length+" subscriptions","success");
}
function importData(file){
const reader=new FileReader();
reader.onload=()=>{
try{
const data=JSON.parse(reader.result);
const arr=Array.isArray(data)?data:data.subscriptions;
if(!Array.isArray(arr))throw new Error("bad");
confirmDialog({title:"Replace your data?",body:"Importing will replace your current "+state.subs.length+" subscriptions with the "+arr.length+" in this file.",okLabel:"Import & replace",danger:true}).then(ok=>{
if(!ok)return;
state.subs=arr.map(normalizeSub);
if(data.displayCurrency&&CURRENCIES.some(c=>c.code===data.displayCurrency))state.settings.displayCurrency=data.displayCurrency;
if(data.rates)state.settings.rates=Object.assign({},DEFAULT_RATES,data.rates);
simSelected.clear();
save();renderAll();
toast("Imported "+arr.length+" subscriptions","success");
});
}catch(err){toast("That file isn't a valid Subscript backup","error");}
};
reader.onerror=()=>toast("Couldn't read that file","error");
reader.readAsText(file);
}
function resetData(){
confirmDialog({title:"Reset to defaults?",body:"This clears your subscriptions and restores the sample data. Export a backup first if you want to keep your current list.",okLabel:"Reset",danger:true}).then(ok=>{
if(!ok)return;
state.subs=makeSeed();
state.settings={displayCurrency:"INR",rates:Object.assign({},DEFAULT_RATES)};
simSelected.clear();
save();renderAll();
toast("Reset to sample data","info");
});
}

function toast(msg,type){
const wrap=$("#toasts");
const t=el("div","toast toast-"+(type||"info"));
const ico=type==="error"?"<path d='m6 6 12 12M18 6 6 18'/>":type==="success"?"<path d='m5 13 4 4 10-10'/>":"<path d='M12 8v5'/><circle cx='12' cy='16.5' r='.4'/>";
t.innerHTML="<span class='toast-ico'><svg viewBox='0 0 24 24'>"+ico+"</svg></span><span>"+esc(msg)+"</span>";
wrap.appendChild(t);
setTimeout(()=>{t.classList.add("out");setTimeout(()=>t.remove(),300);},3200);
}

function openMenu(trigger){
const menu=$("#dataMenu");
activePopoverTrigger=trigger;
menu.hidden=false;
const r=trigger.getBoundingClientRect();
const mw=menu.offsetWidth,mh=menu.offsetHeight;
let left=r.left,top=r.bottom+8;
if(left+mw>window.innerWidth-12)left=window.innerWidth-mw-12;
if(top+mh>window.innerHeight-12)top=r.top-mh-8;
menu.style.left=Math.max(12,left)+"px";
menu.style.top=Math.max(12,top)+"px";
trigger.setAttribute("aria-expanded","true");
}
function closeMenu(){const menu=$("#dataMenu");menu.hidden=true;if(activePopoverTrigger)activePopoverTrigger.setAttribute("aria-expanded","false");activePopoverTrigger=null;}

const ROUTES=["dashboard","subscriptions","calendar","simulator","settings"];
function setRoute(route){
if(!ROUTES.includes(route))route="dashboard";
$$(".view").forEach(v=>v.hidden=v.dataset.view!==route);
$$(".nav-item,.tab-item").forEach(n=>{const on=n.dataset.route===route;n.classList.toggle("active",on);if(on)n.setAttribute("aria-current","page");else n.removeAttribute("aria-current");});
if(location.hash!=="#"+route)history.replaceState(null,"","#"+route);
window.scrollTo(0,0);
if(route==="dashboard")renderDashboard();
if(route==="subscriptions")renderSubList();
if(route==="calendar")renderCalendar();
if(route==="simulator")renderSimulator();
if(route==="settings")renderSettings();
}

function buildTabbar(){
const bar=$("#tabbar");bar.innerHTML="";
$$(".nav .nav-item").forEach(item=>{
const btn=el("button","tab-item");btn.type="button";btn.dataset.route=item.dataset.route;
const svg=item.querySelector("svg").cloneNode(true);
const label=el("span",null,item.querySelector("span").textContent);
btn.appendChild(svg);btn.appendChild(label);
btn.addEventListener("click",()=>setRoute(btn.dataset.route));
bar.appendChild(btn);
});
}

function wireEvents(){
$$("[data-route]").forEach(node=>{
if(node.classList.contains("nav-item"))node.addEventListener("click",()=>setRoute(node.dataset.route));
else if(node.classList.contains("link-btn"))node.addEventListener("click",()=>setRoute(node.dataset.route));
else if(node.getAttribute("role")==="button"){
node.addEventListener("click",()=>setRoute(node.dataset.route));
node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setRoute(node.dataset.route);}});
}
});

["#addBtnDesktop","#addBtnMobile","#addBtnList"].forEach(s=>$(s).addEventListener("click",()=>openModal(null)));
$("#modalClose").addEventListener("click",closeModal);
$("#modalCancel").addEventListener("click",closeModal);
$("#modalDelete").addEventListener("click",()=>{const s=state.subs.find(x=>x.id===editingId);if(s){closeModal();removeSub(s);}});
$$("[data-close]").forEach(n=>n.addEventListener("click",closeModal));
$("#subForm").addEventListener("submit",submitForm);
$("#f-cycle").addEventListener("change",syncCycleUI);
$("#f-trial").addEventListener("change",syncTrialUI);
$("#libSearch").addEventListener("input",e=>renderLibChips(e.target.value));

$("#searchInput").addEventListener("input",renderSubList);
$("#filterCategory").addEventListener("change",renderSubList);
$("#sortBy").addEventListener("change",renderSubList);

$("#calPrev").addEventListener("click",()=>{cal.ref=new Date(cal.ref.getFullYear(),cal.ref.getMonth()-1,1);renderCalendar();});
$("#calNext").addEventListener("click",()=>{cal.ref=new Date(cal.ref.getFullYear(),cal.ref.getMonth()+1,1);renderCalendar();});

$("#simSelectZombies").addEventListener("click",()=>{activeSubs().forEach(s=>{if(valueFlag(s))simSelected.add(s.id);});renderSimulator();toast("Selected all low-value subscriptions","info");});
$("#simClear").addEventListener("click",()=>{simSelected.clear();renderSimulator();});

$("#exportBtn").addEventListener("click",exportData);
$("#importBtn").addEventListener("click",()=>$("#importFile").click());
$("#resetBtn").addEventListener("click",resetData);
$("#importFile").addEventListener("change",e=>{if(e.target.files[0]){importData(e.target.files[0]);e.target.value="";}});

$("#menuBtnDesktop").addEventListener("click",e=>{e.stopPropagation();$("#dataMenu").hidden?openMenu(e.currentTarget):closeMenu();});
$("#menuBtnMobile").addEventListener("click",e=>{e.stopPropagation();$("#dataMenu").hidden?openMenu(e.currentTarget):closeMenu();});
$$("#dataMenu .popover-item").forEach(item=>item.addEventListener("click",()=>{const a=item.dataset.action;closeMenu();if(a==="export")exportData();if(a==="import")$("#importFile").click();if(a==="reset")resetData();}));

$("#confirmOk").addEventListener("click",()=>closeConfirm(true));
$("#confirmCancel").addEventListener("click",()=>closeConfirm(false));
$("[data-confirm-close]").addEventListener("click",()=>closeConfirm(false));

document.addEventListener("click",e=>{if(!$("#dataMenu").hidden&&!$("#dataMenu").contains(e.target))closeMenu();});

document.addEventListener("keydown",e=>{
if(e.key==="Escape"){
if(!$("#dataMenu").hidden){closeMenu();return;}
if(!$("#confirmRoot").hidden){closeConfirm(false);return;}
if(!$("#modalRoot").hidden){closeModal();return;}
}
if(e.key==="Tab"&&!$("#modalRoot").hidden)trapFocus(e,$("#modalRoot .modal"));
if(e.key==="Tab"&&!$("#confirmRoot").hidden)trapFocus(e,$("#confirmRoot .confirm"));
if((e.key==="n"||e.key==="N")&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
const tag=(document.activeElement&&document.activeElement.tagName||"").toLowerCase();
if(tag!=="input"&&tag!=="select"&&tag!=="textarea"&&$("#modalRoot").hidden&&$("#confirmRoot").hidden){e.preventDefault();openModal(null);}
}
});

window.addEventListener("hashchange",()=>setRoute(location.hash.replace("#","")));
}

function trapFocus(e,container){
if(!container)return;
const f=$$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',container).filter(n=>n.offsetParent!==null||n===document.activeElement);
if(!f.length)return;
const first=f[0],last=f[f.length-1];
if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
}

function init(){
load();
buildFormSelects();
buildTabbar();
wireEvents();
renderAll();
setRoute(location.hash.replace("#","")||"dashboard");
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();

})();
