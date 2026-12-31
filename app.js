// Configuração do Firebase do Studio (com null o app roda em modo teste)
const FIREBASE = {apiKey:"AIzaSyBh2eMWGeyFR7vcvQapg0nYaQTNz55I0I8",authDomain:"studio-iasmin-barros.firebaseapp.com",projectId:"studio-iasmin-barros",storageBucket:"studio-iasmin-barros.firebasestorage.app",messagingSenderId:"658845076064",appId:"1:658845076064:web:9b6381f42e372c9e071105"};

const BASE={zap:'',abre:9,fecha:19,promos:[],servicos:[
['Manicure',40,35,0],['Pedicure',50,40,0],['Pé e mão',90,70,0],['Esmaltação em gel',60,50,21],['Alongamento em gel',150,100,21],
['Manutenção do alongamento',90,85,21],['Spa dos pés',60,120,0],['Remoção de gel',30,30,0],['Banho de gel',60,65,0]].map(([n,d,p,r])=>({n,d,p,r}))};
let cfg=BASE,ags=[],slots=[],dono=location.hash==='#studio',aba='Agenda',dia,logado=!FIREBASE,db,pix='',senha='',livre=false;
const $=s=>document.querySelector(s),m=$('#m');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hoje=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
dia=hoje();
const br=d=>d.split('-').reverse().join('/'),hm=x=>String(x/60|0).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
const rs=v=>'R$ '+Number(v).toFixed(2).replace('.',',');
const zap=(tel,t)=>{let n=String(tel||'').replace(/\D/g,'');if(n&&n.length<=11)n='55'+n;return 'https://wa.me/'+n+'?text='+encodeURIComponent(t)};
const ls=(k,v)=>v===undefined?JSON.parse(localStorage.getItem(k)||'null'):localStorage.setItem(k,JSON.stringify(v));

async function load(){
 if(!FIREBASE){pix=ls('pix')||'';senha=ls('senha')||'';cfg=ls('cfg')||BASE;ags=ls('ags')||[];slots=ags.flatMap(a=>a.blocos);return}
 const c=await db.doc('public/config').get();cfg=c.exists?c.data():BASE;
 if(dono&&logado){const v=(await db.doc('private/config').get()).data()||{};pix=v.pix||'';senha=v.senha||''}
 slots=(await db.collection('slots').get()).docs.map(d=>d.id);
 ags=dono&&logado?(await db.collection('appointments').get()).docs.map(d=>({...d.data(),id:d.id})):[];
}
async function salvaCfg(){FIREBASE?await db.doc('public/config').set(cfg):ls('cfg',cfg)}
function blocos(data,ini,dur){const b=[];for(let t=ini;t<ini+dur;t+=30)b.push(data+'_'+t);return b}
function livres(data,dur){const r=[],ag=new Date(),min=ag.getHours()*60+ag.getMinutes();
 if(!data||data<hoje()||new Date(data+'T12:00').getDay()===0)return r;
 for(let t=cfg.abre*60;t+dur<=cfg.fecha*60;t+=30)if(!(data===hoje()&&t<=min)&&!blocos(data,t,dur).some(b=>slots.includes(b)))r.push(t);return r}
async function marcar(a){
 if(!FIREBASE){ags.push({...a,id:'a'+Date.now()});ls('ags',ags);return}
 const lote=db.batch();lote.set(db.collection('appointments').doc(),a);
 a.blocos.forEach(b=>lote.set(db.doc('slots/'+b),{ok:true}));await lote.commit()}
async function status(id,s,pag){
 const dados=pag?{status:s,pag}:{status:s};
 const a=ags.find(x=>x.id===id);
 if(s==='cancelado'&&!confirm('Cancelar este horário?'))return;
 if(!FIREBASE){Object.assign(a,dados);if(s==='cancelado')ags=ags.filter(x=>x!==a);ls('ags',ags)}
 else{const l=db.batch(),ref=db.doc('appointments/'+id);
  if(s==='cancelado'){l.delete(ref);a.blocos.forEach(b=>l.delete(db.doc('slots/'+b)))}else l.update(ref,dados);await l.commit()}
 tela()}

function form(){
 return `<form id="f"><select name="s">${cfg.servicos.map((s,i)=>`<option value="${i}">${esc(s.n)} - ${rs(s.p)}</option>`).join('')}</select>
 <input type="date" name="data" min="${hoje()}" value="${dia<hoje()?hoje():dia}" required><select name="h" required></select>
 <input name="nome" placeholder="Nome" maxlength="60" required><input name="tel" type="tel" placeholder="WhatsApp com DDD" maxlength="20" required>
 <button class="b">${dono?'Salvar horário':'Pedir horário'}</button></form>`}
function ligaForm(){const f=$('#f');
 const hs=()=>{const l=livres(f.data.value,cfg.servicos[f.s.value].d);f.h.innerHTML=l.length?l.map(t=>`<option value="${t}">${hm(t)}</option>`).join(''):'<option value="">Sem horário neste dia</option>'};
 f.s.onchange=f.data.onchange=hs;hs();
 f.onsubmit=async e=>{e.preventDefault();if(!f.h.value)return;const s=cfg.servicos[f.s.value],t=+f.h.value,btn=f.querySelector('button');btn.disabled=true;
  const a={nome:f.nome.value,tel:f.tel.value,servico:s.n,preco:s.p,retorno:s.r,data:f.data.value,ini:t,status:dono?'confirmado':'pendente',blocos:blocos(f.data.value,t,s.d)};
  try{await load();if(a.blocos.some(b=>slots.includes(b)))throw 0;await marcar(a);await load();
   if(dono){dia=a.data;tela()}else m.innerHTML=`<h2>Pedido enviado</h2><p>${esc(s.n)}, ${br(a.data)} às ${hm(t)}. Aguarde a confirmação.</p>${cfg.zap?`<a class="b" href="${zap(cfg.zap,`Oi! Pedi ${s.n} em ${br(a.data)} às ${hm(t)}. Sou ${a.nome}.`)}">Avisar no WhatsApp</a>`:''}`}
  catch{alert('Não foi possível marcar. Escolha outro horário ou tente de novo.');btn.disabled=false;hs()}}}

const card=(t,s,x='')=>`<div class="row"><span class="tip"></span><div><b>${t}</b><small>${s}</small></div>${x}</div>`;
const bt=(txt,acao,g='')=>`<button class="b ${g}" onclick="${acao}">${txt}</button>`;
const link=(u,t)=>`<a class="b g" href="${esc(u)}" target="_blank">${t}</a>`;
const item=a=>card(`${br(a.data)} ${hm(a.ini)} - ${esc(a.nome)}`,`${esc(a.servico)}, ${rs(a.preco)} (${a.status}${a.pag?', '+a.pag:''})`,
 (a.status==='pendente'?bt('Confirmar',`status('${a.id}','confirmado')`):a.status==='confirmado'?['Pix','Dinheiro','Cartão'].map(f=>bt('Pago: '+f,`status('${a.id}','feito','${f}')`)).join(''):'')+
 (pix&&a.status!=='pendente'?link(zap(a.tel,`Oi ${a.nome}! ${a.servico}: ${rs(a.preco)}. Chave Pix: ${pix}`),'Enviar Pix'):'')+
 link(zap(a.tel,`Oi ${a.nome}! Seu horário de ${a.servico} é ${br(a.data)} às ${hm(a.ini)}. Studio Iasmin Barros`),'WhatsApp')+
 (a.status!=='feito'?bt('Cancelar',`status('${a.id}','cancelado')`,'g'):''));

function tela(){
 livre=false;
 if(!dono){m.innerHTML=(cfg.promos.length?'<h2>Promoções</h2>'+cfg.promos.map(p=>card(esc(p),'')).join(''):'')+'<h2>Agende seu horário</h2>'+form();return ligaForm()}
 if(!logado){$('#n').style.display='none';m.innerHTML='<h2>Entrar</h2><form id="l"><input name="e" type="email" placeholder="E-mail" required><input name="p" type="password" placeholder="Senha" required><button class="b">Entrar</button></form>';
  $('#l').onsubmit=e=>{e.preventDefault();firebase.auth().signInWithEmailAndPassword(e.target.e.value,e.target.p.value).catch(()=>alert('E-mail ou senha incorretos.'))};return}
 $('#n').hidden=false;$('#n').style.display='';$('#n').innerHTML=['Agenda','Novo','Clientes','Financeiro','Promoções','Ajustes'].map(x=>`<button class="${x===aba?'on':''}" onclick="aba='${x}';tela()">${x}</button>`).join('');
 const ord=[...ags].sort((a,b)=>(a.data+hm(a.ini)).localeCompare(b.data+hm(b.ini)));
 if(aba==='Agenda'){const pend=ord.filter(a=>a.status==='pendente'),d=ord.filter(a=>a.data===dia&&a.status!=='pendente'),mes=ord.filter(a=>a.status==='feito'&&a.data.startsWith(hoje().slice(0,7)));
  m.innerHTML=(pend.length?'<h2>Pedidos novos</h2>'+pend.map(item).join(''):'')+`<h2>Agenda</h2><input type="date" value="${dia}" onchange="dia=this.value;tela()">${d.map(item).join('')||'<p>Nenhum horário neste dia.</p>'}<p><b>Recebido no mês: ${rs(mes.reduce((s,a)=>s+a.preco,0))}</b></p>`}
 if(aba==='Novo'){m.innerHTML='<h2>Novo horário</h2>'+form();ligaForm()}
 if(aba==='Clientes'){const c={};ord.forEach(a=>(c[a.tel.replace(/\D/g,'')]??=[]).push(a));
  m.innerHTML='<h2>Clientes e retornos</h2>'+(Object.values(c).map(l=>{const u=l.filter(a=>a.status==='feito').pop(),n=l[l.length-1];
   const venceu=u&&u.retorno&&(Date.parse(hoje())-Date.parse(u.data))/864e5>=u.retorno&&!l.some(a=>a.data>u.data);
   return card(esc(n.nome),esc(n.tel)+(venceu?' - hora do retorno':''),link(zap(n.tel,venceu?`Oi ${n.nome}! Já está na hora do retorno (${u.servico}). Quer agendar?`:`Oi ${n.nome}!`),venceu?'Chamar':'WhatsApp'))}).join('')||'<p>As clientes aparecem aqui após o primeiro horário.</p>')}
 if(aba==='Financeiro')m.innerHTML=financeiro();
 if(aba==='Promoções'){const url=location.href.split('#')[0];
  m.innerHTML='<h2>Promoções</h2><textarea id="p" maxlength="200" placeholder="Ex.: Pé e mão por R$ 60 nas terças"></textarea>'+bt('Publicar','addPromo()')+
  cfg.promos.map((p,i)=>card(esc(p),'',link(zap('',p+'\nAgende: '+url),'Enviar')+bt('Apagar',`cfg.promos.splice(${i},1);salvaCfg().then(tela)`,'g'))).join('')}
 if(aba==='Ajustes'){const url=location.href.split('#')[0];
  m.innerHTML=`<h2>Link das clientes</h2><p>${esc(url)}</p>${link(zap('','Agende seu horário: '+url),'Enviar link')}
  <h2>Meu WhatsApp e horário</h2><input id="z" value="${esc(cfg.zap)}" placeholder="WhatsApp com DDD">Abre (hora)<input id="ab" type="number" value="${cfg.abre}">Fecha (hora)<input id="fe" type="number" value="${cfg.fecha}">
  <h2>Chave Pix</h2><input id="px" value="${esc(pix)}" maxlength="100"><h2>Serviços (preço e minutos)</h2>${cfg.servicos.map((s,i)=>`<b>${esc(s.n)}</b><div class="row"><div><input type="number" id="v${i}" value="${s.p}"></div><div><input type="number" id="t${i}" value="${s.d}"></div></div>`).join('')}${bt('Salvar ajustes','ajustes()')}<h2>Senha do Pix e WhatsApp</h2><p>${senha?'Senha ativa. Ela é pedida para trocar o Pix ou o WhatsApp.':'Crie 4 números para proteger o Pix e o WhatsApp.'}</p>${bt(senha?'Trocar senha':'Criar senha','trocaSenha()','g')}${FIREBASE?'<h2>Conta</h2>'+bt('Sair','sair()','g'):''}`;if(senha)['#z','#px'].forEach(c=>{const i=$(c);i.readOnly=true;i.onclick=destrava})}
}
function addPromo(){const v=$('#p').value.trim();if(v){cfg.promos.push(v);salvaCfg().then(tela)}}
function barras(titulo,dados,fmt){const max=Math.max(1,...dados.map(d=>d[1]));
 return `<h2>${titulo}</h2>`+(dados.map(([n,v])=>`<div style="margin:10px 0"><small>${esc(n)}: <b>${fmt(v)}</b></small><div style="height:16px;border-radius:8px;background:#d4af5a;width:${v/max*100}%"></div></div>`).join('')||'<p>Sem atendimentos concluídos.</p>')}
function financeiro(){const f=ags.filter(a=>a.status==='feito'),mes=hoje().slice(0,7),doMes=f.filter(a=>a.data.startsWith(mes));
 const soma=l=>l.reduce((t,a)=>t+a.preco,0),[y,mm]=mes.split('-').map(Number);
 const meses=[5,4,3,2,1,0].map(i=>{const d=new Date(Date.UTC(y,mm-1-i,1)).toISOString().slice(0,7);return [d.slice(5)+'/'+d.slice(0,4),soma(f.filter(a=>a.data.startsWith(d)))]});
 const serv={};doMes.forEach(a=>serv[a.servico]=(serv[a.servico]||0)+1);
 return barras('Faturamento por mês',meses,rs)+barras('Pagamentos deste mês',['Pix','Dinheiro','Cartão'].map(p=>[p,soma(doMes.filter(a=>a.pag===p))]),rs)+barras('Serviços mais feitos no mês',Object.entries(serv).sort((a,b)=>b[1]-a[1]),v=>v)}
function sair(){if(confirm('Sair da conta neste aparelho?')){aba='Agenda';firebase.auth().signOut()}}
const gravaPriv=async(p,k)=>{if(FIREBASE)await db.doc('private/config').set({pix:p,senha:k});else{ls('pix',p);ls('senha',k)}pix=p;senha=k};
function confere(){if(!senha)return true;const t=prompt('Digite a senha de 4 números:');if(t===senha)return true;if(t!==null)alert('Senha incorreta.');return false}
function destrava(){if(livre||!confere())return;livre=true;$('#z').readOnly=$('#px').readOnly=false}
async function trocaSenha(){if(!confere())return;const n=prompt('Nova senha (4 números):');if(n===null)return;
 if(!/^\d{4}$/.test(n))return alert('Use exatamente 4 números.');
 if(prompt('Repita a nova senha:')!==n)return alert('As senhas não são iguais.');
 try{await gravaPriv(pix,n);alert('Senha salva.');tela()}catch{alert('Senha não salva. Verifique a internet.')}}
async function ajustes(){const p=$('#px').value.trim(),z=$('#z').value;
 if((p!==pix||z!==cfg.zap)&&!livre&&!confere()){tela();return}
 try{await gravaPriv(p,senha);cfg.zap=z;cfg.abre=+$('#ab').value;cfg.fecha=+$('#fe').value;cfg.servicos.forEach((s,i)=>{s.p=+$('#v'+i).value;s.d=+$('#t'+i).value});await salvaCfg();alert('Ajustes salvos.');tela()}
 catch{alert('Não foi possível salvar. Verifique a internet e as regras.')}}
const inicia=()=>load().then(tela).catch(()=>m.innerHTML='<p>Não foi possível carregar. Verifique a internet e as regras do Firebase.</p>');
window.onhashchange=()=>location.reload();
if(FIREBASE){firebase.initializeApp(FIREBASE);db=firebase.firestore();firebase.auth().onAuthStateChanged(u=>{logado=!!u;inicia()})}else inicia();
