/* ================================================================
   KOPI JERAMI ☠️  —  app.js
   Layout baru: 2-kolom desktop · Wizard 3-step mobile
   ================================================================ */

/* ── FIREBASE CONFIG — isi di sini ── */
const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyBRarVmpcvhF1MsxE-Sx2t6g5Lsv38E5-c",
  authDomain:        "cafe-app-b45eb.firebaseapp.com",
  projectId:         "cafe-app-b45eb",
  storageBucket:     "cafe-app-b45eb.firebasestorage.app",
  messagingSenderId: "320573964148",
  appId:             "1:320573964148:web:ca445986eec5851ecb7621",
  measurementId:     "G-FYER159FYH",
};
const USE_FIREBASE = true;

/* ── CONSTANTS ── */
const LS_MENU = 'kj_menu_v4';
const LS_HIST = 'kj_hist_v4';
const LS_CTR  = 'kj_ctr_v4';
const EMOJIS  = ['☕','🥛','🍵','🧊','🍂','🌾','🍫','🍶','🍋','🍊','🥐','🍞','🍌','🍰','🍩','🧋','🥤','🫖','🍹','🍸'];

const DEFAULT_MENU = [
  { id:'m1',  name:'Espresso',         cat:'Kopi',     price:15000, emoji:'☕', stock:50, bestseller:true,  isnew:false },
  { id:'m2',  name:'Americano',        cat:'Kopi',     price:18000, emoji:'☕', stock:50, bestseller:false, isnew:false },
  { id:'m3',  name:'Cappuccino',       cat:'Kopi',     price:22000, emoji:'🍵', stock:50, bestseller:true,  isnew:false },
  { id:'m4',  name:'Latte',            cat:'Kopi',     price:25000, emoji:'🥛', stock:50, bestseller:true,  isnew:false },
  { id:'m5',  name:'Cold Brew',        cat:'Kopi',     price:28000, emoji:'🧊', stock:30, bestseller:true,  isnew:false },
  { id:'m6',  name:'Kopi Susu Jerami', cat:'Kopi',     price:22000, emoji:'🌾', stock:40, bestseller:true,  isnew:false },
  { id:'m7',  name:'Es Gula Aren',     cat:'Kopi',     price:24000, emoji:'🍂', stock:35, bestseller:true,  isnew:false },
  { id:'m8',  name:'Matcha Latte',     cat:'Non-Kopi', price:26000, emoji:'🍵', stock:25, bestseller:false, isnew:true  },
  { id:'m9',  name:'Cokelat Panas',    cat:'Non-Kopi', price:20000, emoji:'🍫', stock:30, bestseller:false, isnew:false },
  { id:'m10', name:'Teh Tarik',        cat:'Non-Kopi', price:15000, emoji:'🍶', stock:40, bestseller:false, isnew:false },
  { id:'m11', name:'Lemon Tea',        cat:'Non-Kopi', price:16000, emoji:'🍋', stock:30, bestseller:false, isnew:true  },
  { id:'m12', name:'Croissant',        cat:'Makanan',  price:18000, emoji:'🥐', stock:20, bestseller:false, isnew:false },
  { id:'m13', name:'Roti Bakar',       cat:'Makanan',  price:15000, emoji:'🍞', stock:25, bestseller:true,  isnew:false },
  { id:'m14', name:'Cheesecake',       cat:'Makanan',  price:25000, emoji:'🍰', stock:12, bestseller:false, isnew:true  },
  { id:'m15', name:'Donat',            cat:'Makanan',  price:10000, emoji:'🍩', stock:30, bestseller:false, isnew:false },
];

/* ── STATE ── */
let menuData   = [];
let cart       = [];
let txHistory  = [];
let payMethod  = 'cash';
let activeCat  = 'Semua';
let editingId  = null;
let selEmoji   = '☕';
let trxCounter = 1;
let chartSales = null;
let chartTop   = null;
let currentStep = 0;  // 0=menu 1=cart 2=pay

/* Firebase */
let fbDB  = null;
let fbLib = null;

/* ── UTILS ── */
const fmt     = n => 'Rp ' + n.toLocaleString('id-ID');
const fmtN    = n => n.toLocaleString('id-ID');
const uid     = () => Date.now().toString(36) + Math.random().toString(36).slice(2,5);
const roundUp = (n,t) => Math.ceil(n/t)*t;
const isMobile = () => window.innerWidth <= 700;

function toast(msg) {
  const w = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  w.appendChild(el); setTimeout(() => el.remove(), 2400);
}

function setFbStatus(ok) {
  document.getElementById('fbDot').className    = 'fb-dot ' + (ok ? 'online' : 'offline');
  document.getElementById('fbLabel').textContent = ok ? 'Firebase Online' : 'Mode Offline';
}

function tickClock() {
  const el = document.getElementById('liveClock');
  if (el) el.textContent = new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
}
setInterval(tickClock, 1000); tickClock();

/* ════════════════════════════════════
   MOBILE WIZARD — STEP NAVIGATION
════════════════════════════════════ */
function goToStep(step) {
  if (!isMobile()) return;  // hanya aktif di mobile
  currentStep = step;
  const main = document.getElementById('posMain');
  main.className = 'pos-main step-' + step;

  // Update step dots
  document.querySelectorAll('.step-dot').forEach((dot, i) => {
    dot.classList.remove('active','done');
    if (i === step) dot.classList.add('active');
    else if (i < step) dot.classList.add('done');
  });

  // Scroll col-right ke posisi yang benar
  if (step === 1) {
    const colRight = document.getElementById('colRight');
    setTimeout(() => colRight.scrollTo({ top: 0, behavior: 'smooth' }), 350);
  }
  if (step === 2) {
    const colRight = document.getElementById('colRight');
    setTimeout(() => {
      const payPanel = document.getElementById('payPanel');
      colRight.scrollTo({ top: payPanel.offsetTop, behavior: 'smooth' });
    }, 350);
  }
}

// Reset ke step 0 di desktop (resize)
window.addEventListener('resize', () => {
  if (!isMobile()) {
    document.getElementById('posMain').className = 'pos-main';
    document.querySelectorAll('.step-dot').forEach((d,i) => {
      d.classList.remove('active','done');
      if (i===0) d.classList.add('active');
    });
  }
});

/* ════════════════════════════════════
   FIREBASE
════════════════════════════════════ */
async function initFirebase() {
  if (!USE_FIREBASE) { setFbStatus(false); return; }
  if (FIREBASE_CONFIG.apiKey.startsWith('ISI')) { setFbStatus(false); return; }

  // Lebih suka pakai firebase.js kalau preload sudah jalan
  if (window._fbOk && window._db && window._fb) {
    fbDB  = window._db;
    fbLib = window._fb;
    setFbStatus(true);
    await syncFromFirebase();
    return;
  }

  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const { getFirestore, collection, doc, addDoc, getDocs, setDoc, deleteDoc, query, orderBy } =
      await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
    fbDB  = getFirestore(initializeApp(FIREBASE_CONFIG));
    fbLib = { collection, doc, addDoc, getDocs, setDoc, deleteDoc, query, orderBy };
    setFbStatus(true);
    await syncFromFirebase();
  } catch(e) { console.warn('Firebase:', e.message); setFbStatus(false); }
}

async function syncFromFirebase() {
  if (!fbDB||!fbLib) return;
  try {
    const ms = await fbLib.getDocs(fbLib.collection(fbDB,'menu'));
    if (!ms.empty) { menuData = ms.docs.map(d=>({id:d.id,...d.data()})); localStorage.setItem(LS_MENU,JSON.stringify(menuData)); buildCategories(); renderMenu(); }
    const hs = await fbLib.getDocs(fbLib.query(fbLib.collection(fbDB,'transactions'),fbLib.orderBy('timestamp','desc')));
    if (!hs.empty) { txHistory = hs.docs.map(d=>({id:d.id,...d.data()})); localStorage.setItem(LS_HIST,JSON.stringify(txHistory)); }
  } catch(e) { console.warn('syncFromFirebase:',e.message); }
}

async function fbSaveMenu(item) {
  if (!fbDB||!fbLib) return;
  try {
    const {collection,doc,setDoc,addDoc}=fbLib;
    if (item.id&&item.id.length>5) await setDoc(doc(fbDB,'menu',item.id),item);
    else { const r=await addDoc(collection(fbDB,'menu'),item); item.id=r.id; }
  } catch(e){}
}

async function fbDelMenu(id) {
  if (!fbDB||!fbLib) return;
  try { await fbLib.deleteDoc(fbLib.doc(fbDB,'menu',id)); } catch(e){}
}

async function fbSaveTrx(trx) {
  if (!fbDB||!fbLib) return;
  try { await fbLib.addDoc(fbLib.collection(fbDB,'transactions'),trx); } catch(e){}
}

/* ════════════════════════════════════
   INIT
════════════════════════════════════ */
async function initApp() {
  menuData   = JSON.parse(localStorage.getItem(LS_MENU)||'null') || DEFAULT_MENU;
  txHistory  = JSON.parse(localStorage.getItem(LS_HIST)||'[]');
  trxCounter = parseInt(localStorage.getItem(LS_CTR)||'1');

  buildCategories();
  renderMenu();
  buildEmojiPicker();
  updateTotal();

  // Sembunyikan loading
  const ls = document.getElementById('loadScreen');
  ls.style.opacity = '0';
  setTimeout(() => ls.style.display = 'none', 500);

  // Firebase background
  await initFirebase();
}

document.addEventListener('DOMContentLoaded', initApp);

/* ════════════════════════════════════
   CATEGORIES
════════════════════════════════════ */
function buildCategories() {
  const cats = ['Semua',...new Set(menuData.map(m=>m.cat))];
  document.getElementById('catTabs').innerHTML = cats.map(c=>
    `<button class="cat-btn${c===activeCat?' active':''}" onclick="selectCat('${c}',this)">${c}</button>`
  ).join('');
}
function selectCat(cat,btn) {
  activeCat=cat;
  document.querySelectorAll('.cat-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderMenu();
}
function filterMenu() { renderMenu(); }

/* ════════════════════════════════════
   RENDER MENU
════════════════════════════════════ */
function renderMenu() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const items = menuData.filter(m =>
    (activeCat==='Semua'||m.cat===activeCat) &&
    (!q||m.name.toLowerCase().includes(q)||m.cat.toLowerCase().includes(q))
  );
  document.getElementById('menuCount').textContent = items.length + ' item';

  if (!items.length) {
    document.getElementById('menuGrid').innerHTML =
      '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--parchment);font-style:italic">Tidak ada menu ditemukan</div>';
    return;
  }

  document.getElementById('menuGrid').innerHTML = items.map(m => {
    const isOut=m.stock<=0, isLow=m.stock>0&&m.stock<=5;
    let badge='';
    if (isOut)           badge='<div class="badge b-out">Habis</div>';
    else if (m.bestseller) badge='<div class="badge b-best">★ Best</div>';
    else if (m.isnew)    badge='<div class="badge b-new">New</div>';
    if (!isOut&&isLow)   badge+='<div class="badge b-low" style="top:32px">Low</div>';
    const stockLbl = isOut?'Habis':isLow?'Sisa '+m.stock:'Stok '+m.stock;
    const stockCls = isOut?' out':isLow?' low':'';
    return `
    <div class="menu-card${isLow?' low-stock':''}${isOut?' out-stock':''}" id="mc${m.id}" onclick="addToCart('${m.id}')">
      <div class="menu-emoji-wrap">
        ${m.emoji||'☕'}${badge}
        <button class="menu-edit-btn" onclick="event.stopPropagation();openMenuForm('${m.id}')">✏</button>
      </div>
      <div class="menu-info">
        <div class="menu-name">${m.name}</div>
        <div class="menu-cat">${m.cat}</div>
        <div class="menu-footer">
          <span class="menu-price">${fmt(m.price)}</span>
          <span class="menu-stock${stockCls}">${stockLbl}</span>
        </div>
      </div>
      <div class="menu-add-icon">+</div>
    </div>`;
  }).join('');
}

/* ════════════════════════════════════
   CART
════════════════════════════════════ */
function addToCart(id) {
  const item = menuData.find(m=>m.id===id);
  if (!item||item.stock<=0) return;
  const ex = cart.find(c=>c.id===id);
  if (ex&&ex.qty>=item.stock) { toast('Stok tidak cukup!'); return; }
  if (ex) ex.qty++; else cart.push({...item,qty:1,note:''});
  const card = document.getElementById('mc'+id);
  if (card) { card.classList.add('pop'); setTimeout(()=>card.classList.remove('pop'),400); }
  renderCart(); updateTotal();
  toast(item.emoji+' '+item.name+' ditambahkan!');
}

function renderCart() {
  const totalQty = cart.reduce((s,c)=>s+c.qty,0);
  document.getElementById('cartCount').textContent = cart.length ? totalQty+' item' : 'Belum ada item';

  // Update mobile next bar
  const nextBar = document.getElementById('mobileNextMenu');
  if (nextBar) {
    if (cart.length && isMobile()) {
      nextBar.classList.remove('hidden');
      document.getElementById('nextBarCount').textContent = totalQty+' item dipilih';
    } else {
      nextBar.classList.add('hidden');
    }
  }

  if (!cart.length) {
    document.getElementById('cartList').innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">⚓</div>
        <p>Pilih menu untuk<br/>memulai pesanan</p>
      </div>`;
    return;
  }

  document.getElementById('cartList').innerHTML = cart.map((item,i)=>`
    <div class="cart-item">
      <div class="ci-emoji">${item.emoji}</div>
      <div class="ci-body">
        <div class="ci-name">${item.name}</div>
        <div class="ci-price">${fmt(item.price)} × ${item.qty} = ${fmt(item.price*item.qty)}</div>
        <div class="ci-ctrl">
          <button class="qty-btn" onclick="changeQty(${i},-1)">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${i},1)">+</button>
        </div>
        <textarea class="ci-note" rows="1" placeholder="Catatan (less sugar, no ice…)"
          onchange="cart[${i}].note=this.value">${item.note||''}</textarea>
      </div>
      <button class="ci-del" onclick="removeItem(${i})">✕</button>
    </div>`).join('');
}

function changeQty(i,d) {
  const stock=(menuData.find(x=>x.id===cart[i].id)||{}).stock??Infinity;
  if (d>0&&cart[i].qty>=stock) { toast('Stok tidak cukup!'); return; }
  cart[i].qty+=d;
  if (cart[i].qty<=0) cart.splice(i,1);
  renderCart(); updateTotal();
}
function removeItem(i) { cart.splice(i,1); renderCart(); updateTotal(); }
function clearCart() {
  if (!cart.length) return;
  cart=[]; renderCart(); updateTotal();
  if (isMobile()) goToStep(0);
  toast('Keranjang dikosongkan');
}

/* ════════════════════════════════════
   PAYMENT
════════════════════════════════════ */
function updateTotal() {
  const total = cart.reduce((s,c)=>s+c.price*c.qty,0);
  document.getElementById('totalAmount').textContent  = fmt(total);
  document.getElementById('cartSubtotal').textContent = fmt(total);
  const nb = document.getElementById('nextBarTotal');
  if (nb) nb.textContent = fmt(total);
  buildShortcuts(total); calcChange(); updatePayBtn();
}

function setMethod(m) {
  payMethod=m;
  document.getElementById('mCash').classList.toggle('active',m==='cash');
  document.getElementById('mQris').classList.toggle('active',m==='qris');
  document.getElementById('cashSection').style.display=m==='cash'?'':'none';
  document.getElementById('qrisSection').style.display=m==='qris'?'block':'none';
  updatePayBtn();
}

function buildShortcuts(total) {
  const vals=[...new Set([total,roundUp(total,10000),roundUp(total,20000),roundUp(total,50000),roundUp(total,100000)])].filter(Boolean).slice(0,5);
  document.getElementById('cashShortcuts').innerHTML=vals.map(v=>
    `<button class="cash-short" onclick="setCash(${v})">${fmt(v)}</button>`).join('');
}
function setCash(v) { document.getElementById('cashInput').value=v; calcChange(); }

function calcChange() {
  const total=cart.reduce((s,c)=>s+c.price*c.qty,0);
  const cash=parseFloat(document.getElementById('cashInput').value)||0;
  const diff=cash-total;
  const box=document.getElementById('changeBox');
  const val=document.getElementById('changeVal');
  if (cash<=0) {
    val.innerHTML='<span class="change-val">Rp 0</span>';
    box.style.cssText='background:rgba(45,110,78,.1);border-color:rgba(45,110,78,.2)';
  } else if (diff<0) {
    val.innerHTML=`<span class="change-insuff">Kurang ${fmt(Math.abs(diff))}</span>`;
    box.style.cssText='background:rgba(139,48,32,.08);border-color:rgba(139,48,32,.2)';
  } else {
    val.innerHTML=`<span class="change-val">${fmt(diff)}</span>`;
    box.style.cssText='background:rgba(45,110,78,.1);border-color:rgba(45,110,78,.2)';
  }
  updatePayBtn();
}

function updatePayBtn() {
  const total=cart.reduce((s,c)=>s+c.price*c.qty,0);
  const cash=parseFloat(document.getElementById('cashInput').value)||0;
  document.getElementById('btnPay').disabled=total<=0||(payMethod==='cash'&&cash<total);
}

/* ════════════════════════════════════
   PROCESS PAYMENT
════════════════════════════════════ */
async function processPayment() {
  const total=cart.reduce((s,c)=>s+c.price*c.qty,0);
  if (!total) return;
  const cash=parseFloat(document.getElementById('cashInput').value)||0;
  const change=payMethod==='cash'?cash-total:0;
  const now=new Date();
  const trxId='KJ'+String(trxCounter).padStart(4,'0');

  for (const ci of cart) {
    const m=menuData.find(x=>x.id===ci.id);
    if (m) { m.stock=Math.max(0,m.stock-ci.qty); await fbSaveMenu({...m}); }
  }
  localStorage.setItem(LS_MENU,JSON.stringify(menuData));
  renderMenu();

  const trx={
    id:trxId,timestamp:now.getTime(),time:now.toLocaleString('id-ID'),
    items:cart.map(c=>({name:c.name,qty:c.qty,price:c.price,note:c.note||''})),
    total,cash,change,method:payMethod.toUpperCase()
  };
  txHistory.unshift(trx);
  localStorage.setItem(LS_HIST,JSON.stringify(txHistory.slice(0,200)));
  await fbSaveTrx(trx);
  trxCounter++; localStorage.setItem(LS_CTR,trxCounter);

  showReceipt(trx);
  cart=[]; renderCart(); updateTotal();
  document.getElementById('cashInput').value=''; calcChange();
  if (isMobile()) goToStep(0);
}

/* ════════════════════════════════════
   RECEIPT
════════════════════════════════════ */
function showReceipt(t) {
  const L='================================';
  const c=(s,w=32)=>' '.repeat(Math.max(0,Math.floor((w-s.length)/2)))+s;
  const r=(a,b,w=32)=>a+' '.repeat(Math.max(1,w-a.length-b.length))+b;
  let body=`${L}\n${c('☠  KOPI JERAMI  ☠')}\n${c('Jl. Grand Line No. 1')}\n${c('Kota Bajak Laut')}\n${L}\nNo : ${t.id}\nTgl: ${t.time}\nKsr: Admin\n${L}\n`;
  t.items.forEach(it=>{
    const nm=it.name.length>14?it.name.slice(0,13)+'..':it.name;
    body+=r(`${nm} x${it.qty}`,fmtN(it.price*it.qty))+'\n';
    if (it.note) body+=`  └ ${it.note}\n`;
  });
  body+=`${L}\n${r('TOTAL',fmtN(t.total))}\n`;
  if (t.method==='CASH') body+=`${r('BAYAR',fmtN(t.cash))}\n${r('KEMBALI',fmtN(t.change))}\n`;
  else body+=`${r('BAYAR','QRIS ✓')}\n`;
  body+=`${L}\n${c('WiFi: KopiJerami')}\n${c('Pass: bajaklaut99')}\n${L}\n${c('Terima kasih! ☕')}\n${c('IG: @kopijerami')}\n${L}`;
  document.getElementById('receiptContent').textContent=body;
  openModal('receiptOv');
  toast('✓ Transaksi berhasil!');
}

function printReceipt() {
  const content=document.getElementById('receiptContent').textContent;
  const w=window.open('','_blank','width=320,height=600');
  w.document.write(`<html><head><title>Struk</title><style>body{font-family:'Courier New',monospace;font-size:12px;margin:0;padding:10px;width:280px}pre{white-space:pre-wrap}@media print{body{margin:0}}</style></head><body><pre>${content}</pre><script>window.onload=()=>{window.print();window.close()}<\/script></body></html>`);
  w.document.close();
}

/* ════════════════════════════════════
   DASHBOARD
════════════════════════════════════ */
function updateDash() {
  const total=txHistory.reduce((s,t)=>s+t.total,0);
  const items=txHistory.reduce((s,t)=>s+t.items.reduce((a,i)=>a+i.qty,0),0);
  const avg=txHistory.length?Math.round(total/txHistory.length):0;
  document.getElementById('dTotal').textContent=fmt(total);
  document.getElementById('dTrx').textContent=txHistory.length;
  document.getElementById('dAvg').textContent=fmt(avg);
  document.getElementById('dItems').textContent=items;

  const hl=document.getElementById('historyList');
  hl.innerHTML=!txHistory.length
    ?'<div style="text-align:center;padding:20px;color:var(--parchment);font-style:italic">Belum ada transaksi</div>'
    :txHistory.slice(0,30).map(t=>`
      <div class="history-item">
        <div><div class="hi-time">${t.time} · ${t.id}</div>
          <div class="hi-items">${t.items.map(i=>i.name+'×'+i.qty).join(', ').slice(0,55)}</div>
          <span class="hi-method">${t.method}</span></div>
        <div class="hi-total">${fmt(t.total)}</div>
      </div>`).join('');

  // Charts
  const days=[];
  for (let i=6;i>=0;i--) {
    const d=new Date(); d.setDate(d.getDate()-i);
    const label=d.toLocaleDateString('id-ID',{day:'2-digit',month:'short'});
    const key=d.toLocaleDateString('id-ID');
    const tot=txHistory.filter(t=>t.time&&t.time.startsWith(key)).reduce((s,t)=>s+t.total,0);
    days.push({label,tot});
  }
  const ctxS=document.getElementById('chartSales').getContext('2d');
  if (chartSales) chartSales.destroy();
  chartSales=new Chart(ctxS,{type:'bar',
    data:{labels:days.map(d=>d.label),datasets:[{data:days.map(d=>d.tot),backgroundColor:'rgba(74,44,26,.55)',borderColor:'#6b3f25',borderWidth:2,borderRadius:4}]},
    options:{responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#a87050'},grid:{color:'rgba(74,44,26,.1)'}},y:{ticks:{color:'#a87050',callback:v=>'Rp '+v.toLocaleString('id-ID')},grid:{color:'rgba(74,44,26,.1)'}}}}
  });

  const itemMap={};
  txHistory.forEach(t=>t.items.forEach(i=>{itemMap[i.name]=(itemMap[i.name]||0)+i.qty;}));
  const sorted=Object.entries(itemMap).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const ctxT=document.getElementById('chartTop').getContext('2d');
  if (chartTop) chartTop.destroy();
  chartTop=new Chart(ctxT,{type:'bar',
    data:{labels:sorted.map(([k])=>k),datasets:[{data:sorted.map(([,v])=>v),backgroundColor:['rgba(74,44,26,.75)','rgba(184,134,42,.6)','rgba(74,44,26,.55)','rgba(184,134,42,.45)','rgba(74,44,26,.4)','rgba(184,134,42,.35)'],borderWidth:0,borderRadius:4}]},
    options:{indexAxis:'y',responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#a87050'},grid:{color:'rgba(74,44,26,.1)'}},y:{ticks:{color:'#3d2e20'},grid:{display:false}}}}
  });
}

async function clearHistory() {
  if (!confirm('Hapus semua riwayat transaksi?')) return;
  txHistory=[]; localStorage.removeItem(LS_HIST);
  trxCounter=1; localStorage.setItem(LS_CTR,1);
  updateDash(); toast('Riwayat dihapus');
}

/* ════════════════════════════════════
   STOCK
════════════════════════════════════ */
function renderStock() {
  document.getElementById('stockList').innerHTML=menuData.map(m=>{
    const isLow=m.stock>0&&m.stock<=5,isOut=m.stock<=0;
    return `<div class="stock-row">
      <div class="stock-emoji">${m.emoji}</div>
      <div><div class="stock-name">${m.name}</div><div class="stock-cat">${m.cat}</div></div>
      <input class="stock-input${isLow?' low':''}${isOut?' out':''}" type="number" min="0" value="${m.stock}" id="sq_${m.id}">
      <button class="btn-save-s" onclick="saveStock('${m.id}')">Simpan</button>
    </div>`;
  }).join('');
}

async function saveStock(id) {
  const input=document.getElementById('sq_'+id);
  const qty=parseInt(input.value)||0;
  const m=menuData.find(x=>x.id===id); if (!m) return;
  m.stock=qty; localStorage.setItem(LS_MENU,JSON.stringify(menuData));
  await fbSaveMenu({...m});
  input.className='stock-input'+(qty<=0?' out':qty<=5?' low':'');
  renderMenu(); toast('📦 '+m.name+' → '+qty);
}

/* ════════════════════════════════════
   MENU FORM
════════════════════════════════════ */
function buildEmojiPicker() {
  document.getElementById('emojiPicker').innerHTML=EMOJIS.map(e=>
    `<button class="ep-btn${e===selEmoji?' sel':''}" onclick="pickEmoji('${e}',this)">${e}</button>`).join('');
}
function pickEmoji(e,btn) {
  selEmoji=e;
  document.querySelectorAll('.ep-btn').forEach(b=>b.classList.remove('sel'));
  btn.classList.add('sel');
}
function openMenuForm(id) {
  editingId=id;
  const m=id?menuData.find(x=>x.id===id):null;
  document.getElementById('formTitle').textContent=m?'✏ Edit Menu':'+ Tambah Menu';
  document.getElementById('fName').value=m?m.name:'';
  document.getElementById('fCat').value=m?m.cat:'Kopi';
  document.getElementById('fPrice').value=m?m.price:'';
  document.getElementById('fStock').value=m?m.stock:99;
  document.getElementById('fBest').checked=m?!!m.bestseller:false;
  document.getElementById('fNew').checked=m?!!m.isnew:false;
  document.getElementById('btnDelMenu').style.display=m?'':'none';
  selEmoji=m?(m.emoji||'☕'):'☕';
  buildEmojiPicker();
  openModal('menuFormOv');
}
async function submitMenuForm() {
  const name=document.getElementById('fName').value.trim();
  const price=parseInt(document.getElementById('fPrice').value)||0;
  if (!name||!price) { toast('Nama dan harga wajib diisi!'); return; }
  const item={
    id:editingId||uid(), name, cat:document.getElementById('fCat').value,
    price, stock:parseInt(document.getElementById('fStock').value)||0,
    emoji:selEmoji, bestseller:document.getElementById('fBest').checked,
    isnew:document.getElementById('fNew').checked,
  };
  if (editingId) { const idx=menuData.findIndex(x=>x.id===editingId); if (idx>=0) menuData[idx]=item; else menuData.push(item); }
  else menuData.push(item);
  localStorage.setItem(LS_MENU,JSON.stringify(menuData));
  await fbSaveMenu({...item});
  buildCategories(); renderMenu();
  closeModal('menuFormOv');
  toast(item.emoji+' '+item.name+' '+(editingId?'diperbarui':'ditambahkan')+'!');
}
async function deleteMenuItem() {
  if (!editingId||!confirm('Hapus menu ini?')) return;
  menuData=menuData.filter(x=>x.id!==editingId);
  localStorage.setItem(LS_MENU,JSON.stringify(menuData));
  await fbDelMenu(editingId);
  buildCategories(); renderMenu();
  closeModal('menuFormOv'); toast('Menu dihapus');
}

/* ════════════════════════════════════
   MODALS
════════════════════════════════════ */
function openModal(id) {
  document.getElementById(id).classList.add('show');
  if (id==='dashOv')  updateDash();
  if (id==='stockOv') renderStock();
}
function closeModal(id)       { document.getElementById(id).classList.remove('show'); }
function closeOvClick(e,id)   { if (e.target===document.getElementById(id)) closeModal(id); }
