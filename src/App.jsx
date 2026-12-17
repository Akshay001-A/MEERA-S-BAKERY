import React, { useMemo, useState } from 'react';

const SAMPLE = `09:02 Anjali: Hi Meera, 1 kg chocolate truffle for tomorrow evening, pickup. Thanks!
09:15 Rohit: need half kg red velvet eggless + 6 cupcakes, deliver to HSR on fri
09:40 Farhan: Same as last time pls
10:05 Kavya: 2 kg choco truffle for my son's bday tmrw, delivery to Jayanagar 4th block. also 12 brownies
10:30 Sneha: Do you do gluten free?
11:10 Rohit: sorry make the cupcakes 12 not 6
11:45 Imran: one and a half kg red velvet, tomorrow, pickup
12:20 Divya: 3 cookie jars and 10 cupcakes. Deliver Sat to Koramangala
13:05 Anjali: Meera cancel my order please, plans changed
14:30 Kiran: 1 kg chocolate cake today 7pm deliver possible?
15:00 Divya: 3 cookie jars and 10 cupcakes. Deliver Sat to Koramangala
16:10 Kavya: Paid 1000 advance on GPay
17:00 Imran: Can you make it 2 kg instead?
17:20 Neha: 1 kg choco truffle tomorrow pls, delivery JP Nagar
17:45 Rohit: Paid full amount`;

const REPEAT = new Set(['anjali', 'farhan', 'kavya']);
const fmt = n => '₹' + Math.round(n).toLocaleString('en-IN');
const clean = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function parseMessages(text) {
  const orders = new Map();
  const replies = [];
  const get = name => {
    const key = name.toLowerCase();
    if (!orders.has(key)) orders.set(key, { key, name, items: [], date:'Unclear', fulfil:'Unclear', location:'', status:'Confirmed', paid:0, cakeKg:0, cakeType:'', eggless:false });
    return orders.get(key);
  };
  const reply = (name, draft) => replies.push({ name, draft });
  const messages = text.split(/\n+/).map(line => {
    const m = line.trim().match(/(?:\d{1,2}:\d{2}\s*)?([^:]{2,40}):\s*(.*)/);
    return m ? { name:m[1].trim(), msg:m[2].trim() } : null;
  }).filter(Boolean);

  for (const [messageIndex, { name, msg }] of messages.entries()) {
    const l = msg.toLowerCase();
    let o;
    if (/same as last time/.test(l)) { o=get(name);o.status='Needs clarification';reply(name, 'Could you remind me what you ordered last time, and confirm the date and pickup or delivery? I want to make sure I get it right.'); continue; }
    if (/gluten.?free/.test(l)) { reply(name, 'Thanks for asking! I’m checking whether I can offer a gluten-free option and will confirm what I can safely prepare.'); continue; }
    if (/cancel/.test(l)) { o = orders.get(name.toLowerCase()) || get(name); o.items=[]; o.cakeKg=0; o.status='Cancelled'; continue; }
    if (/paid|advance|gpay|payment/.test(l)) {
      if (/paid\s+(?:the\s+)?full\s+amount|paid\s+in\s+full/.test(l)) { get(name).paidFull=true; continue; }
      let m = l.match(/(?:paid|advance(?:\s+of)?|gpay\s*)\s*(?:rs\.?|₹)?\s*(\d[\d,]*)/) || l.match(/(\d[\d,]*)\s*(?:advance|paid)/);
      if (m) get(name).paid += Number(m[1].replace(/,/g,''));
      continue;
    }
    if (/today/.test(l) && /deliver|delivery/.test(l)) { o=get(name); o.date='Wed 16 Dec'; o.fulfil='Delivery'; o.status='Declined: same-day'; reply(name, 'Sorry, I can’t accept a same-day order. Please message at least 24 hours ahead; I can check availability for a later date.'); continue; }

    const previous=orders.get(name.toLowerCase());
    const cake = /red velvet/.test(l) ? 'red velvet' : /chocolate|choco/.test(l) ? 'chocolate truffle' : (/make it|instead/.test(l)&&previous?.cakeKg ? previous.cakeType : '');
    const q = cake && l.match(/(\d+(?:\.\d+)?|half|one and a half|one|two)\s*(?:kg|kilo)/);
    const qty = !q ? 0 : ({ half:.5, 'one and a half':1.5, one:1, two:2 }[q[1]] ?? Number(q[1]));
    const brownie=/brownie/.test(l), cupcake=/cupcake/.test(l), cookie=/cookie jar/.test(l);
    if (!qty && !brownie && !cupcake && !cookie) continue;
    o=get(name);o.lastMessageIndex=messageIndex;
    if (qty && cake) { const eggless=/eggless/.test(l)||(previous?.eggless&&/make it|instead/.test(l));const item=`${qty} kg ${cake}${eggless?' eggless':''} cake`; const i=o.items.findIndex(x=>x.endsWith('cake')); if(i>=0)o.items[i]=item;else o.items.push(item); o.cakeKg=qty;o.cakeType=cake;o.eggless=eggless; }
    if (brownie) { const m=l.match(/(\d+)\s*brownies?/);if(m){const item=`${m[1]} brownies`;const i=o.items.findIndex(x=>x.includes('brownies'));if(i>=0)o.items[i]=item;else o.items.push(item);} }
    if (cupcake) { const m=l.match(/(\d+)\s*cupcakes?/)||l.match(/cupcakes?\s*(?:to\s*)?(\d+)/);if(m){const item=`${m[1]} cupcakes`;const i=o.items.findIndex(x=>x.includes('cupcakes'));if(i>=0)o.items[i]=item;else o.items.push(item);} }
    if (cookie) { const m=l.match(/(\d+)\s*cookie jars?/);if(m){const item=`${m[1]} cookie jars`;const i=o.items.findIndex(x=>x.includes('cookie jars'));if(i>=0)o.items[i]=item;else o.items.push(item);} }
    if (/\b(fri|friday)\b/.test(l)) o.date='Fri 18 Dec'; else if (/\b(sat|saturday)\b/.test(l)) o.date='Sat 19 Dec'; else if (/tomorrow|\btmrw\b/.test(l)) o.date='Thu 17 Dec';
    if (/pickup/.test(l)) o.fulfil='Pickup'; else if (/deliver|delivery/.test(l)) { o.fulfil='Delivery'; const m=l.match(/(?:to|deliver(?:y)?(?:\s+to)?)\s+(.+?)(?:\s+on\s+(?:fri|sat)|[,.]|$)/);if(m)o.location=m[1].trim(); }
  }
  const result=[...orders.values()];
  for(const day of new Set(result.filter(o=>o.date!=='Unclear').map(o=>o.date))){
    const active=result.filter(o=>o.date===day&&o.status==='Confirmed'&&o.cakeKg>0);
    let total=active.reduce((s,o)=>s+o.cakeKg,0);
    if(total>4){for(const o of [...active].sort((a,b)=>b.lastMessageIndex-a.lastMessageIndex)){if(total<=4)break;o.status='Pending: capacity';total-=o.cakeKg;const nextDate={'Thu 17 Dec':'Fri 18 Dec','Fri 18 Dec':'Sat 19 Dec'}[day];replies.push({name:o.name,draft:`Thanks, ${o.name}! ${day} has reached the 4 kg cake limit. Could I move your cake order to ${nextDate||'another day'} instead? That gives me room to stay within capacity and provide at least 24 hours’ notice. Please confirm and I’ll reserve it.`});}}
  }
  return { orders:result, replies };
}

function calculate(orders) {
  return orders.filter(o=>o.status==='Confirmed'&&o.items.length).map(o=>{
    let subtotal=0;
    for(const item of o.items){let m=item.match(/([\d.]+) kg/);if(m){const kg=Number(m[1]);subtotal+=kg*(o.cakeType==='red velvet'?950:800)+(o.eggless?kg*100:0);continue;}m=item.match(/(\d+) brownies/);if(m){subtotal+=Number(m[1])*60;continue;}m=item.match(/(\d+) cupcakes/);if(m){const n=Number(m[1]);subtotal+=Math.floor(n/6)*270+(n%6)*50;continue;}m=item.match(/(\d+) cookie jars/);if(m)subtotal+=Number(m[1])*350;}
    const discount=REPEAT.has(o.key)?Math.round(subtotal*.1):0;
    const after=subtotal-discount;
    const delivery=o.fulfil==='Delivery'?(after>=1500?0:80):0;
    const total=after+delivery;
    const paid=o.paidFull?total:o.paid;
    return {o,subtotal,discount,delivery,total,paid,due:Math.max(0,total-paid)};
  });
}

function Icon({name}) { const p={grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,receipt:<><path d="M4 3h16v18l-3-2-3 2-3-2-3 2-4-2z"/><path d="M8 8h8M8 12h8M8 16h4"/></>,oven:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18M7 6h.01M11 6h.01M8 12h8v5H8z"/></>,chat:<><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8 8 0 0 1-3.5-.8L4 20l1.3-3.2A7.1 7.1 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 2.9 8 7z"/><path d="M8 11h8M8 14h5"/></>,spark:<><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></>};return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[name]}</svg>; }

export default function App(){
  const [input,setInput]=useState(SAMPLE);const [data,setData]=useState(()=>parseMessages(SAMPLE));const [active,setActive]=useState('Overview');const [query,setQuery]=useState('');const [toast,setToast]=useState('');const [copied,setCopied]=useState('');
  const bills=useMemo(()=>calculate(data.orders),[data]);
  const revenue=bills.reduce((s,b)=>s+b.total,0),paid=bills.reduce((s,b)=>s+b.paid,0),due=bills.reduce((s,b)=>s+b.due,0);
  const tomorrowBills=bills.filter(b=>b.o.date==='Thu 17 Dec');
  const tomorrowCakeKg=tomorrowBills.reduce((s,b)=>s+b.o.cakeKg,0);
  const tomorrowPending=data.orders.filter(o=>o.date==='Thu 17 Dec'&&o.status!=='Confirmed'&&o.cakeKg>0);
  const tomorrowPendingKg=tomorrowPending.reduce((s,o)=>s+o.cakeKg,0);
  const tomorrowBrownies=tomorrowBills.reduce((s,b)=>s+b.o.items.reduce((n,item)=>n+Number(item.match(/(\d+) brownies/)?.[1]||0),0),0);
  const tomorrowCakeSummary=tomorrowBills.filter(b=>b.o.cakeKg).map(b=>`${b.o.cakeKg} kg ${b.o.cakeType}`).join(' · ')||'No cakes scheduled';
  const nav=[['Overview','grid'],['Orders','receipt'],['Baking plan','oven'],['Replies','chat']];
  function process(){setData(parseMessages(input));setActive('Overview');setToast('Messages processed');setTimeout(()=>setToast(''),2200)}
  function copy(text,name){navigator.clipboard?.writeText(text).then(()=>{setCopied(name);setTimeout(()=>setCopied(''),1600)}).catch(()=>{});}
  const filtered=bills.filter(b=>b.o.name.toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">m</div><div><strong>crumb & co.</strong><small>MEERA’S BAKERY</small></div></div>
      <div className="side-label">WORKSPACE</div><nav>{nav.map(([label,icon])=><button key={label} onClick={()=>setActive(label)} className={active===label?'nav-item active':'nav-item'}><Icon name={icon}/><span>{label}</span>{label==='Replies'&&data.replies.length>0&&<b className="nav-count">{data.replies.length}</b>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="mini-avatar">M</div><div><b>Meera</b><small>Home baker · Bengaluru</small></div><span className="dots">···</span></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><span className="today-dot"></span><span>Wed, 16 Dec</span><button className="avatar">M</button></div></header>
      <div className="content"><div className="page-heading"><div><div className="eyebrow">YOUR BAKERY, AT A GLANCE</div><h1>{active==='Overview'?'Good evening, Meera':active}</h1><p>{active==='Overview'?'Your orders are organized. Here’s what’s on the menu for tomorrow.':active==='Orders'?'Every customer, item, and order status in one place.':active==='Baking plan'?'Prep with confidence and keep the daily cake load in range.':'A few messages need your personal touch.'}</p></div><button className="primary" onClick={()=>document.getElementById('message-panel').scrollIntoView({behavior:'smooth'})}><Icon name="spark"/> Update messages</button></div>
      <div className="metric-grid"><Metric label="Confirmed orders" value={bills.length} meta="Across the next 3 days" icon="receipt" tint="green"/><Metric label="Total revenue" value={fmt(revenue)} meta="After discounts & delivery" icon="receipt" tint="peach"/><Metric label="Still to collect" value={fmt(due)} meta={`${fmt(paid)} already received`} icon="chat" tint="lilac"/><Metric label="Needs a reply" value={data.replies.length} meta="Messages awaiting Meera" icon="chat" tint="yellow"/></div>
      {active==='Overview'&&<><section className="panel"><div className="panel-head"><div><h2>Tomorrow’s kitchen plan</h2><p>Thursday, 17 December <span className="tag">{tomorrowCakeKg} / 4 kg confirmed</span></p></div><button className="text-button" onClick={()=>setActive('Baking plan')}>Full plan <span>→</span></button></div>{tomorrowPendingKg>0&&<div className="capacity-alert">{tomorrowPendingKg} kg requested by {tomorrowPending.map(o=>o.name).join(', ')} is pending. Adding it would exceed Thursday’s cake limit.</div>}<div className="tomorrow-grid"><div className="plan-highlight"><div className="cake-emoji">🎂</div><div><b>{tomorrowCakeKg} kg cakes</b><small>{tomorrowCakeKg>4?`${(tomorrowCakeKg-4).toFixed(1)} kg over daily limit`:tomorrowCakeKg===4?'Daily cake capacity is full':`${(4-tomorrowCakeKg).toFixed(1)} kg capacity left`}</small></div><div className="meter"><i style={{width:`${Math.min(100,tomorrowCakeKg/4*100)}%`}}/></div></div><div className="plan-items"><b>Also prep</b><p>{tomorrowBrownies?`${tomorrowBrownies} brownies`: 'No brownies'} {tomorrowBrownies>0&&<><span>·</span> customer orders</>}</p><div className="prep-list">{tomorrowCakeSummary.split(' · ').map((item,i)=><span key={i}>{item}</span>)}</div></div></div></section>
      <div className="two-col"><section className="panel"><div className="panel-head"><div><h2>Next up</h2><p>Orders to prepare soon</p></div><button className="text-button" onClick={()=>setActive('Orders')}>All orders →</button></div><OrderList bills={bills.slice(0,3)}/></section><section className="panel"><div className="panel-head"><div><h2>Needs your reply</h2><p>Close the loop with these customers</p></div><button className="round-icon" onClick={()=>setActive('Replies')}><Icon name="chat"/></button></div><ReplyPreview replies={data.replies.slice(0,2)} copy={copy} copied={copied}/></section></div></>}
      {active==='Orders'&&<section className="panel"><div className="panel-head"><div><h2>All orders</h2><p>{bills.length} confirmed · cancelled and declined requests shown below</p></div><input className="search" placeholder="Search customers" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="table-wrap"><table><thead><tr><th>CUSTOMER</th><th>ORDER</th><th>DATE</th><th>FULFILMENT</th><th>BILL</th><th>STATUS</th></tr></thead><tbody>{[...data.orders].filter(o=>o.name.toLowerCase().includes(query.toLowerCase())).map(o=>{const b=bills.find(x=>x.o===o);return <tr key={o.key}><td><b>{o.name}</b><small className="cell-sub">{REPEAT.has(o.key)?'Repeat customer':''}</small></td><td>{o.items.join(', ')||'—'}</td><td>{o.date}</td><td>{o.fulfil}{o.location&&<small className="cell-sub">{o.location}</small>}</td><td>{b?fmt(b.total):'—'}</td><td><Status status={o.status}/></td></tr>})}</tbody></table></div><div className="table-foot">Bills include item discounts and delivery fees where applicable.</div></section>}
      {active==='Baking plan'&&<section className="panel"><div className="panel-head"><div><h2>Production by day</h2><p>Cake limit is 4 kg each day. Cupcakes, brownies, and jars are listed separately.</p></div></div>{['Thu 17 Dec','Fri 18 Dec','Sat 19 Dec'].map(day=><DayPlan key={day} day={day} bills={bills} orders={data.orders}/>)}</section>}
      {active==='Replies'&&<section className="panel"><div className="panel-head"><div><h2>Reply queue</h2><p>Drafts are ready to copy and send from WhatsApp.</p></div></div><ReplyPreview replies={data.replies} copy={copy} copied={copied} expanded/></section>}
      <section className="panel message-panel" id="message-panel"><div className="panel-head"><div><div className="eyebrow">EVENING ROUTINE</div><h2>Bring in new messages</h2><p>Paste one WhatsApp message per line, then process to refresh the plan.</p></div><span className="private-label">◉ &nbsp;Stays on this device</span></div><textarea value={input} onChange={e=>setInput(e.target.value)} aria-label="WhatsApp message input"/><div className="message-actions"><button className="text-button" onClick={()=>{setInput('');setData({orders:[],replies:[]})}}>Clear all</button><button className="primary" onClick={process}><Icon name="spark"/> Process messages</button></div><p className="fineprint">Rule-based demo · Review unclear orders before confirming them. Dates follow the capstone scenario.</p></section>
      <footer>Made for a little more breathing room <span>✳</span></footer></div>
      {toast&&<div className="toast">✓ &nbsp;{toast}</div>}
    </main>
  </div>;
}

function Metric({label,value,meta,icon,tint}){return <div className="metric"><div className="metric-top"><span>{label}</span><i className={`metric-icon ${tint}`}><Icon name={icon}/></i></div><strong>{value}</strong><small>{meta}</small></div>}
function Status({status}){const cls=status==='Confirmed'?'confirmed':status==='Cancelled'?'cancelled':'review';return <span className={`status ${cls}`}><i/>{status}</span>}
function OrderList({bills}){return <div className="order-list">{bills.map(({o,total})=><div className="order-row" key={o.key}><div className="order-icon">{o.cakeKg?'🎂':'🧁'}</div><div className="order-name"><b>{o.name}</b><small>{o.items.join(' · ')}</small></div><div className="order-date">{o.date}<small>{o.fulfil}</small></div><b className="order-price">{fmt(total)}</b></div>)}</div>}
function ReplyPreview({replies,copy,copied,expanded=false}){return replies.length?<div className="reply-list">{replies.map((r,i)=><div className="reply-card" key={i}><div className="reply-avatar">{r.name[0]}</div><div className="reply-content"><div className="reply-name">{r.name}<span>Needs reply</span></div><p>{r.draft}</p>{expanded&&<button className="copy-button" onClick={()=>copy(r.draft,r.name)}>{copied===r.name?'Copied ✓':'Copy reply'}</button>}</div><button className="copy-mini" title="Copy draft" onClick={()=>copy(r.draft,r.name)}>{copied===r.name?'✓':'↗'}</button></div>)}</div>:<div className="empty"><span>✓</span><b>All caught up</b><p>No customer replies are waiting.</p></div>}
function DayPlan({day,bills,orders}){const dayBills=bills.filter(b=>b.o.date===day),cakes=dayBills.filter(b=>b.o.cakeKg),kg=cakes.reduce((s,b)=>s+b.o.cakeKg,0);const pending=orders.filter(o=>o.date===day&&o.status==='Pending: capacity'&&o.cakeKg>0);const pendingKg=pending.reduce((s,o)=>s+o.cakeKg,0);const prep={brownies:0,cupcakes:0,'cookie jars':0};dayBills.forEach(({o})=>o.items.forEach(item=>{let m=item.match(/(\d+) brownies/);if(m)prep.brownies+=Number(m[1]);m=item.match(/(\d+) cupcakes/);if(m)prep.cupcakes+=Number(m[1]);m=item.match(/(\d+) cookie jars/);if(m)prep['cookie jars']+=Number(m[1]);}));return <article className="day-card"><div className="day-title"><div><span className="day-dot"/><b>{day}</b></div><span className={`capacity-badge ${kg>4?'over':kg>=4?'full':''}`}>{kg} / 4 kg cake{kg>4?' · OVER':''}</span></div><div className={`day-meter ${kg>4?'over':''}`}><i style={{width:`${Math.min(100,kg/4*100)}%`}}/></div><div className="day-content"><div><label>CONFIRMED CAKES</label>{cakes.length?cakes.map(({o})=><p key={o.key}><b>{o.cakeKg} kg</b> {o.cakeType}{o.eggless?' · eggless':''} <small>for {o.name}</small></p>):<p className="muted">No cakes scheduled</p>}{pending.map(o=><p className="pending-line" key={o.key}><b>Pending · {o.cakeKg} kg</b> {o.cakeType} <small>for {o.name}; over capacity</small></p>)}</div><div><label>OTHER ITEMS</label>{Object.entries(prep).filter(([,n])=>n).length?Object.entries(prep).filter(([,n])=>n).map(([item,n])=><p key={item}><b>{n}</b> {item}</p>):<p className="muted">None scheduled</p>}</div></div>{pendingKg>0&&<div className="pending-note">If pending cake orders are accepted: {kg+pendingKg} / 4 kg, over by {(kg+pendingKg-4).toFixed(1)} kg.</div>}</article>}
