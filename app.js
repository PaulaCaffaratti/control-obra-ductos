'use strict';
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(), num=v=>typeof v==='number'?v:Number(String(v??'').replace(',','.'))||0, fmt=v=>new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}).format(v), today=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}, date=v=>{if(!v)return '';if(typeof v==='number'&&v>20000&&v<90000)return new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10);let s=String(v).trim(),m=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);return m?(m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'): /^\d{4}-\d\d-\d\d/.test(s)?s.slice(0,10):s}, displayDate=v=>/^\d{4}-\d\d-\d\d$/.test(date(v))?date(v).split('-').reverse().join('/'):String(v??'—'), days=v=>/^\d{4}-\d\d-\d\d$/.test(date(v))?Math.round((Date.parse(date(v))-Date.parse(today()))/86400000):null;
const MH=['PO','Tipo','Especialidad','RI/ET/LM','Rev RI','Fecha creación SP','Fecha liberación SP','SOLPED','Pos. SP','Estado SP','Fecha AC','AC','Pos. AC','Código SAP','Descripción','Diámetro','Unidad','Pedido','Recibido','Pendiente','Fecha entrega AC','Estado AC','Estatus AC','Proveedor','Comentarios / TAG','Ubicación original Excel','Se cobró','Correo Activación','Remito','Foto 1','Foto 2','Foto 3'];
const TH=['PO / Proyecto','Responsable','Tema','Importancia','Tipo tarea','SOLPED','Estatus','Consultar','Columna2','Columna10','Gestión original','Columna12'];
const newId=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const tabs=[['general','General','▦'],['suministros','Suministros','▤'],['po','Pedidos de obra','▱']];
const state={tab:'general',po:'',page:1,sort:null,filters:{suministros:{q:'',po:'',scope_po:'',destination:'',ac:'',status:'',provider:'',speciality:'',billing:''},seguimiento:{q:'',po:'',status:'',owner:'',importance:''}},view:'table',data:null,mode:'demo',session:null,version:0,busy:false}; 
function demo(){let specs=[['18','Tubo conexión 6 pulgadas','Proveedor A',20,20,1],['18','Brida de acero 6 pulgadas','Proveedor A',16,12,3],['18','Válvula de retención 4 pulgadas','Proveedor B',4,0,-3],['21','Codo 90° 8 pulgadas','Proveedor C',12,0,12],['21','Junta espiralada','Proveedor B',10,10,5],['21','Válvula esférica 3 pulgadas','',6,0,0],['23','Caño de acero 10 pulgadas','Proveedor C',24,8,8],['23','Reducción concéntrica','',3,0,0],['23','Brida WN 4 pulgadas','Proveedor A',8,8,4],['24','Espárragos','Proveedor D',25,25,4],['24','Válvula esférica','Proveedor B',2,0,25],['24','Codo 45°','',5,0,0]];let materials=specs.map((x,i)=>{let a=Array(32).fill('');Object.assign(a,{0:x[0],1:'Material',2:'Mecánica',7:i===11?'':100001+i,8:10,9:'L',11:x[2]?500001+Math.floor(i/2):i===5?'Gestión compras':'',12:10,13:'DEMO-'+(i+1),14:x[1],16:'un',17:x[3],18:x[4],20:x[2]?new Date(Date.now()+x[5]*86400000).toISOString().slice(0,10):'',23:x[2],24:i===2?'Coordinar confirmación de entrega':'',25:i%2?'Almacén':'Obrador',26:i%3===0?'Sí':''});if(i<6){a[0]='11';return {id:'m'+i,row:i+2,a,receipts:[],destinationOverride:['Gas Lift','Trampa lanzadora 16"','Trampa receptora 16"','Trampa receptora 14"','Punto de control (PC)','Punto de interconexión (PI)'][i]}}return {id:'m'+i,row:i+2,a,receipts:[]}});let tasks=[];return {materials,tasks,updated:'',filename:''}}
state.data=demo();
const active=m=>!norm(m.a[9]).includes('anul'), stock=m=>[m.a[7],m.a[11]].some(v=>/^(?:pia|pias|obrador)(?:\b|$)/.test(norm(v))), stockReceived=m=>stock(m)&&norm(m.a[22])==='en obra', validAC=m=>/^\d+$/.test(String(m.a[11]??'').trim())&&Number(m.a[11])>0, validSP=m=>/^\d+$/.test(String(m.a[7]??'').trim())&&Number(m.a[7])>0, pending=m=>Math.max(0,num(m.a[17])-num(m.a[18])), complete=m=>stock(m)?stockReceived(m):num(m.a[17])>0&&pending(m)===0, poLabel=v=>String(v??'').trim().replace(/^(?:PO\s*#?\s*)+(?=\d)/i,'')||'Sin PO', poKey=v=>norm(poLabel(v));
const issuedAC=m=>active(m)&&!stock(m)&&validAC(m);
function status(m){if(!active(m))return 'Anulada';if(complete(m))return 'Recibido';if(stock(m))return 'Pendiente de envío stock';if(!validAC(m))return validSP(m)?'Pendiente de AC':'Pendiente de SOLPED';const d=days(m.a[20]);if(d!==null&&d<0)return 'Vencido';if(d!==null&&d<=9)return 'Crítico';if(d!==null&&d<=15)return 'Prioridad alta';if(d!==null&&d<=30)return 'Preventivo';return num(m.a[18])>0?'Parcial':'En proceso'}
function chartStatus(m){let s=status(m);if(s==='Vencido'&&overdueKind(m)==='service')return 'Servicios vencidos';return ['En proceso','Parcial','Preventivo','Prioridad alta','Crítico'].includes(s)?'Pendiente de entrega':s}
const MAIN_STATES=['Recibido','Vencido','Servicios vencidos','Pendiente de SOLPED','Pendiente de AC','Pendiente de entrega'];
const ALL_MATERIAL_STATES=[...MAIN_STATES,'Pendiente de envío stock','Anulada'];
function matchesMaterialStatus(m,value){return !value|| (value==='Con AC'?issuedAC(m):value==='Prioritarias'?['Vencido','Crítico','Prioridad alta'].includes(status(m)):chartStatus(m)===value)}
const BILLING_STATES=['Cobrado total','Cobrado parcial','Pendiente de cobro','No aplica','Revisar cobro','Anulada'];
function billingInfo(m){let raw=String(m.a[26]??'').trim(),text=norm(raw),desc=norm(m.a[14]),requested=num(m.a[17]);
 if(!active(m))return {state:'Anulada',requested,charged:null,pending:null,pct:null,applicable:false,raw};
 if(/^(?:n\s*\/?\s*a|no aplica|no corresponde)$/.test(text)||/\b(?:esparrag\w*|jtas?\b|juntas?\b)/.test(desc))return {state:'No aplica',requested,charged:null,pending:null,pct:null,applicable:false,raw};
 if(!(requested>0))return {state:'Revisar cobro',requested,charged:null,pending:null,pct:null,applicable:false,raw};
 let charged=null;
 if(!text)charged=0;
 else if(/^(?:total\s+en\s+)?mat\s+po\s*#?\s*\d+$/.test(text)||/^total\s+en\s+cor(?=[\s_\-\d]|$)/.test(text))charged=requested;
 else {let match=text.match(/^(\d+(?:[.,]\d+)?)\s+en\s+(?:cor[\s_\-]*\d+(?:\s+[a-z][a-z\s]*)?|mat\s+po\s*#?\s*\d+)$/);if(match)charged=Number(match[1].replace(',','.'))}
 if(charged===null||!Number.isFinite(charged)||charged<0||charged>requested+1e-8)return {state:'Revisar cobro',requested,charged:null,pending:null,pct:null,applicable:true,raw};
 let pending=Math.max(0,Math.round((requested-charged)*1e8)/1e8);return {state:pending===0?'Cobrado total':charged>0?'Cobrado parcial':'Pendiente de cobro',requested,charged,pending,pct:Math.round(charged/requested*100),applicable:true,raw}
}
function billingSummary(ms){let list=ms.filter(active).map(billingInfo),applicable=list.filter(b=>b.applicable).length,total=list.filter(b=>b.state==='Cobrado total').length,partial=list.filter(b=>b.state==='Cobrado parcial').length,pending=list.filter(b=>b.state==='Pendiente de cobro').length,na=list.filter(b=>b.state==='No aplica').length,review=list.filter(b=>b.state==='Revisar cobro').length;return {applicable,total,partial,pending,na,review,pct:applicable?Math.round(total/applicable*100):null}}
function billingCell(m){let b=billingInfo(m);return badge(b.state)+(b.charged!==null?'<br><small class="muted">'+fmt(b.charged)+' / '+fmt(b.requested)+' '+esc(m.a[16]||'')+' · '+b.pct+'%</small>':'')+(b.raw?'<br><small class="muted">'+esc(b.raw)+'</small>':'')}
function billingPreview(m){let b=billingInfo(m);return '<div class="panel"><div class="flexline"><h3>Estado de cobro</h3>'+badge(b.state)+'</div>'+(b.charged!==null?'<div class="step"><span><strong>'+fmt(b.requested)+'</strong>Pedido</span><span><strong>'+fmt(b.charged)+'</strong>Cobrado</span><span><strong>'+fmt(b.pending)+'</strong>Pendiente de cobro</span><span><strong>'+b.pct+'%</strong>Avance del ítem</span></div>'+prog(b.pct,'green')+(m.a[16]?'<p class="muted">Unidad: '+esc(m.a[16])+'</p>':''):'')+(b.raw?'<p class="muted">Referencia: '+esc(b.raw)+'</p>':'')+'</div>'}
function billingPO(ms){let b=billingSummary(ms);return '<div class="panel"><div class="flexline"><h2>Avance de cobro</h2><strong class="green">'+(b.pct===null?'—':b.pct+'%')+'</strong></div><div class="subtitle">'+b.total+' de '+b.applicable+' posiciones aplicables cobradas en su totalidad</div>'+prog(b.pct??0,'green')+'<div class="step"><span><strong>'+b.total+'</strong>Total</span><span><strong>'+b.partial+'</strong>Parcial</span><span><strong>'+b.pending+'</strong>Pendiente</span><span><strong>'+b.na+'</strong>No aplica</span>'+(b.review?'<span><strong>'+b.review+'</strong>Revisar</span>':'')+'</div></div>'}

const color=s=>({Recibido:'green','Cobrado total':'green','Cobrado parcial':'amber','Pendiente de cobro':'red','Revisar cobro':'amber',Vencido:'red','Servicios vencidos':'purple','Crítico':'red','Prioridad alta':'amber','Preventivo':'amber','Pendiente de AC':'amber','Pendiente de SOLPED':'amber','Pendiente de envío stock':'blue','Pendiente de entrega':'blue',Parcial:'blue','En proceso':'blue',Finalizado:'green','En gestión':'blue',Pendiente:'amber',ALTA:'red',MEDIA:'amber',BAJA:'blue'})[s]||'muted';
const badge=s=>'<span class="badge '+color(s)+'">'+esc(s)+'</span>', prog=(v,c='')=>'<div class="track"><div class="fill" style="width:'+Math.max(0,Math.min(100,v))+'%;'+(c?'background:var(--'+c+')':'')+'"></div></div>', pct=ms=>ms.length?Math.round(ms.filter(complete).length/ms.length*100):0, taskStatus=t=>/^cancelad/.test(norm(t.a[6]))?'Cancelado':/^(listo|finalizado|cerrado|completo|hecho)/.test(norm(t.a[6]))?'Finalizado':norm(t.a[6])?'En gestión':'Pendiente';
function nav(){for(const id of ['nav','bottom'])$('#'+id).innerHTML=(state.mode==='cloud'?tabs:[]).map(([k,n,i])=>'<button class="navbutton '+(state.tab===k?'active':'')+'" data-tab="'+k+'"><span class="navicon">'+i+'</span><span>'+n+'</span></button>').join('');$('#crumb').textContent=state.mode==='cloud'?tabs.find(t=>t[0]===state.tab)[1]:'Acceso';$('#connection').textContent=state.mode==='cloud'?((!navigator.onLine||!state.session?.token?'Sin conexión':'Supabase')+' · '+(operationQueue.length?operationQueue.length+' pendientes':state.session.role==='admin'?'Admin':'Lector')):state.mode==='local'?'Vista local temporal':state.mode==='restoring'?'Reconectando…':state.mode==='locked'?'Sesión requerida':'Demostración';}
function heading(t,sub,buttons=''){return '<div class="heading"><div><h1>'+t+'</h1><p>'+sub+'</p></div><div class="actions">'+buttons+'</div></div>'}
const btn=(action,label,cls='secondary')=>'<button class="'+cls+'" data-action="'+action+'">'+label+'</button>';
function notice(){return state.mode==='demo'?'<div class="notice"><span>ⓘ</span><span><b>Modo demostración.</b> Datos ficticios. Importá tu Excel para trabajar con tus datos o conectá Supabase.</span></div>':state.mode==='local'?'<div class="notice"><span>ⓘ</span><span><b>Vista local temporal.</b> Los datos quedan en memoria; no se guardan al recargar. Conectá Supabase para compartirlos.</span></div>':''}
function readerView(){return state.mode==='cloud'&&state.session?.role==='lector'}
function toolbar(allowImport=true){if(readerView())return '';return (allowImport&&canOnlineEdit()?btn('import','↑ Actualizar Excel','primary'):'')+btn('config',state.mode==='cloud'?'⚙ Cuenta':'⚙ Conectar Supabase')+(state.mode==='cloud'?btn('sync','⇄ Sincronizar'+(operationQueue.length?' ('+operationQueue.length+')':''))+(connectionOK()&&!operationQueue.length?btn('reload','↻ Actualizar datos'):''):'')}
function canEdit(){return state.mode==='cloud'&&state.session?.role==='admin'}
function canOnlineEdit(){return canEdit()&&(state.mode!=='cloud'||(!!state.session?.token&&navigator.onLine&&!operationQueue.length&&!syncing))}
function metric(label,value,sub,c,fl,sym){return '<button class="metric" data-filter="'+esc(fl)+'"><label>'+label+'</label><span class="symbol">'+sym+'</span><strong class="'+c+'">'+value+'</strong><small>'+sub+'</small></button>'}
function scopeKey(v){let k=poKey(v).replace(/\s+/g,' ');return /^\d+$/.test(k)?String(Number(k)):k}
function normalizeScope(v){let x=String(v??'').trim();if(!x)return '';if(/^(?:sobra|sobrante|sobrantes)$/i.test(x))return 'SOBRANTE';let p=poLabel(x).replace(/\s+/g,' ');if(!/^\d+(?:[\s_/-][\p{L}\p{N}_/-]+)*$/u.test(p))throw Error('ALCANCE PO inválido: '+x+'. Usá SOBRANTE o un número de PO.');return /^\d+$/.test(p)?String(Number(p)):p}
function scopePO(m){let v=m.excelScope||'';return v==='SOBRANTE'?null:v||poLabel(m.a[0])}
function scopeChanged(m){return scopePO(m)===null||scopeKey(scopePO(m))!==scopeKey(m.a[0])}
function scopeText(m){return scopePO(m)===null?'Sobrante':'PO '+scopePO(m)}
function scopeOut(ms,po){return ms.filter(m=>active(m)&&scopeKey(m.a[0])===scopeKey(po)&&scopeChanged(m))}
function groups(ms){let map=new Map;function add(p){let key=scopeKey(p);if(!map.has(key))map.set(key,[p,[]]);return map.get(key)[1]}for(const m of ms)add(poLabel(m.a[0]));for(const m of ms){let p=scopePO(m);if(p!==null)add(p).push(m)}return [...map.values()].sort((a,b)=>a[0].localeCompare(b[0],'es',{numeric:true}))}
function general(){let ms=state.data.materials.filter(active), cs=ms.filter(complete), ac=new Set(ms.filter(issuedAC).map(m=>String(m.a[11]).trim())), noac=ms.filter(m=>status(m)==='Pendiente de AC'), overdue=ms.filter(m=>chartStatus(m)==='Vencido');let gs=groups(ms);let included=ms.length,seg=supplyStatusSegments(ms);let gradient=included?'conic-gradient('+seg.map(s=>s.c+' '+s.start+'% '+s.end+'%').join(',')+')':'var(--line)';return '<div class="general-board">'+heading('Estado general','Control de suministros y avance por pedido de obra',toolbar())+importSummary()+notice()+'<div class="metrics">'+metric('Avance de recepción',pct(ms)+'%',cs.length+' de '+ms.length+' posiciones completas','green','Recibido','✓').replace('data-filter="Recibido"','data-action="supply-status-report" data-supply-status="Recibido"')+metric('AC emitidas',ac.size,'Órdenes de compra únicas','blue','Con AC','▤')+pendingACMetric(noac.length)+overdueMetric(overdue.length)+'</div><div class="dashboard-grid"><div class="panel"><h2>Avance por pedido de obra</h2><div class="subtitle">Posiciones recibidas / alcance vigente</div>'+ (gs.map(([p,m])=>'<button class="barrow" data-po="'+esc(p)+'"><span>PO '+esc(p)+'</span>'+prog(pct(m),pct(m)===100?'green':'blue')+'<span class="general-po-value"><small>'+m.filter(complete).length+'/'+m.length+'</small><b>'+(m.length?pct(m)+'%':'—')+'</b></span></button>').join('')||'<div class="empty">Sin datos</div>')+'</div><div class="panel"><h2>Estado de suministros</h2><div class="subtitle">Distribución de todas las posiciones activas</div><div class="chart-body"><div class="donut" data-action="supply-donut" aria-label="Gráfico de suministros. Consultá un estado pulsando su sector o el botón de la leyenda." style="background:'+gradient+'"><div class="hole"><strong>'+included+'</strong><small>Posiciones</small></div></div><div class="legend">'+seg.map(s=>'<button data-action="supply-status-report" data-supply-status="'+esc(s.s)+'" title="'+esc(s.s==='Recibido'?'Consultar recepciones completas y parciales':s.s==='Pendiente de entrega'?'Consultar pendientes con AC, incluso vencidos':'Ver detalle de '+s.s)+'"><i style="background:'+s.c+'"></i>'+esc(s.s)+'<b>'+s.n+'</b></button>').join('')+'</div></div></div></div></div>'}
function select(k,label,vals,v){return '<select data-f="'+k+'" aria-label="'+label+'"><option value="">'+label+'</option>'+vals.map(x=>'<option value="'+esc(x)+'" '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>'}
const uniq=a=>[...new Set(a.filter(v=>v!==''&&v!=null).map(String))].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
const DEFAULT_DEST=['Gas Lift','Trampa lanzadora 16"','Trampa receptora 16"','Trampa receptora 14"','Punto de control (PC)','Punto de interconexión (PI)'];
const UNASSIGNED='Sin asignar',SHARED='Compartido / revisar';
function destMatches(value){let n=norm(value),matches=[];if(/\bgas\s*lift\b/.test(n))matches.push(DEFAULT_DEST[0]);if(/\b(?:trampa\s+)?(?:lanzadora|lanz[.]?|tl)\s*(?:de\s*)?16\b/.test(n))matches.push(DEFAULT_DEST[1]);if(/\b(?:trampa\s+)?(?:receptora|rec[.]?|tr)\s*(?:de\s*)?16\b/.test(n))matches.push(DEFAULT_DEST[2]);if(/\b(?:trampa\s+)?(?:receptora|rec[.]?|tr)\s*(?:de\s*)?14\b/.test(n))matches.push(DEFAULT_DEST[3]);if(/\bpunto\s+(?:de\s+)?control\b|\bpc(?:-a\d+)?\b/.test(n))matches.push(DEFAULT_DEST[4]);if(/\bpunto\s+(?:de\s+)?interconexion\b|\bmodulo\s+pi\b|\bskid\s+(?:modulo\s+)?pi\b|^pi$|\bpi\s+skid\b/.test(n))matches.push(DEFAULT_DEST[5]);return matches}
function normalizedDestination(v){let x=String(v??'').trim(),n=norm(x);if(!x||n===norm(UNASSIGNED))return UNASSIGNED;if(n===norm(SHARED))return SHARED;let exact=DEFAULT_DEST.find(d=>norm(d)===n);if(exact)return exact;if(/^gas\s*lift$/.test(n))return DEFAULT_DEST[0];if(/^(?:trampa\s+)?(?:lanzadora|lanz|tl)\s*(?:de\s*)?16["”]?$/.test(n))return DEFAULT_DEST[1];if(/^(?:trampa\s+)?(?:receptora|rec|tr)\s*(?:de\s*)?16["”]?$/.test(n))return DEFAULT_DEST[2];if(/^(?:trampa\s+)?(?:receptora|rec|tr)\s*(?:de\s*)?14["”]?$/.test(n))return DEFAULT_DEST[3];if(/^(?:pc|punto\s+(?:de\s+)?control)$/.test(n))return DEFAULT_DEST[4];if(/^(?:pi|punto\s+(?:de\s+)?interconexion|modulo\s+pi)$/.test(n))return DEFAULT_DEST[5];return x.slice(0,120)}
function destinationInfo(m){if(Object.hasOwn(m,'destinationOverride'))return {name:String(m.destinationOverride||UNASSIGNED),source:'Manual'};if(String(m.excelDestination||'').trim())return {name:normalizedDestination(m.excelDestination),source:'Excel'};if(scopeChanged(m)||poKey(m.a[0])!=='11')return {name:UNASSIGNED,source:scopeChanged(m)?'Revisar alcance':'Sin asignación'};let text=[25,24,3,14].map(i=>String(m.a[i]??''));let hits=[...new Set(text.flatMap(destMatches))];let genericTrap=text.some(t=>/\btrampas?\b/.test(norm(t)));let vagueMulti=text.some(t=>/\btrampas?\s*(?:de\s*)?16\s*(?:y|\/|e)\s*14\b/.test(norm(t)));if(hits.length>1||vagueMulti||genericTrap&&hits.length&&![DEFAULT_DEST[1],DEFAULT_DEST[2],DEFAULT_DEST[3]].includes(hits[0]))return {name:SHARED,source:'Revisar coincidencias'};if(hits.length===1){let loc=norm(m.a[25]);let partial=loc.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:ml|m|un|valv(?:ulas?)?)\b/);if(partial&&num(partial[1])<num(m.a[17]))return {name:SHARED,source:'Cantidad parcial indicada'};return {name:hits[0],source:'Sugerido · revisar'}};if(genericTrap)return {name:SHARED,source:'Trampa no especificada'};return {name:UNASSIGNED,source:'Sin asignación'}}
const destination=m=>destinationInfo(m).name;
function destinationOptions(po,materials){let base=poKey(po)==='11'?DEFAULT_DEST:[];return [...new Set([...base,...materials.map(destination).filter(d=>![UNASSIGNED,SHARED].includes(d)),SHARED,UNASSIGNED])]}
function destinationGroups(ms,po){let all=destinationOptions(po,ms);return all.map(d=>[d,ms.filter(m=>destination(m)===d)]).filter(([d,a])=>a.length||DEFAULT_DEST.includes(d)&&poKey(po)==='11')}
function destField(m){let name=destination(m),p=scopePO(m)||poLabel(m.a[0]),opt=destinationOptions(p,state.data.materials.filter(x=>scopePO(x)!==null&&scopeKey(scopePO(x))===scopeKey(p)));return '<label class="field full">Destino de montaje (dentro de PO)<input name="destination" list="materialDestinations" maxlength="120" value="'+esc(name)+'" required><datalist id="materialDestinations">'+opt.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist><small>Elegí un destino o escribí uno nuevo. Si una posición pertenece a varios destinos, usá Compartido / revisar.</small><span><input type="checkbox" name="confirmDestination" value="yes" style="width:auto;margin-right:5px"> Confirmar clasificación manual</span></label>'}
function destinationsPanel(ms,po){let gs=destinationGroups(ms,po);let sum=ms.filter(m=>[UNASSIGNED,SHARED].includes(destination(m))).length;return '<div class="panel location-panel"><div class="flexline"><div><h2>Ubicaciones de obra / destino de montaje</h2>'+(readerView()?'':'<div class="subtitle">Avance por posiciones completas, sin duplicar materiales</div>')+'</div><span class="badge '+(sum?'amber':'green')+'">'+sum+' por revisar</span></div><div class="location-grid">'+gs.map(([d,a])=>'<button class="location-card" data-action="location-materials" data-destination="'+esc(d)+'"><div class="flexline"><strong>'+esc(d)+'</strong><span class="loc-chevron">›</span></div><div class="flexline"><span class="loc-percent">'+(a.length?pct(a)+'%':'—')+'</span><small>'+a.filter(complete).length+' / '+a.length+' completas</small></div>'+prog(pct(a),pct(a)===100?'green':'blue')+'<div class="loc-stats"><span>'+a.length+' posiciones</span><span class="amber">'+a.filter(m=>!complete(m)).length+' pendientes</span><span class="red">'+a.filter(m=>status(m)==='Vencido').length+' vencidas</span></div></button>').join('')+'</div>'+(readerView()?'':'<p class="private-note">Los destinos sugeridos se calculan con las columnas Ubicación, Comentarios/TAG, RI/ET/LM y descripción. Confirmalos desde la ficha. Los casos compartidos o sin asignar no se cuentan en otro destino.</p>')+'</div>'}
function bulkDestination(){if(!canOnlineEdit())throw Error('Necesitás conexión y permiso de edición.');let f=state.filters.suministros,list=filterMS();if(!f.po||!list.length)throw Error('Filtrá una PO con posiciones antes de asignar destinos.');let opt=destinationOptions(f.po,list);dialog('Asignar destino de montaje','PO '+f.po+' · '+list.length+' posiciones filtradas','<p>Se asignará el mismo destino a las <b>'+list.length+'</b> posiciones que coinciden con los filtros, incluidas las de otras páginas. No se cambiarán cantidades, recepciones ni la ubicación original.</p><form id="bulkDestination"><label class="field">Destino<input name="destination" list="bulkOptions" required maxlength="120"><datalist id="bulkOptions">'+opt.map(d=>'<option value="'+esc(d)+'"></option>').join('')+'</datalist></label><div class="actions"><button class="primary">Asignar a '+list.length+' posiciones</button></div></form>')}
function filterMS(){let f=state.filters.suministros;return state.data.materials.filter(m=>{return (!f.q||norm(m.a.join(' ')+' '+destination(m)+' '+scopeText(m)+' '+(m.materialId||'')).includes(norm(f.q)))&&(!f.po||poLabel(m.a[0])===f.po)&&(!f.scope_po||(active(m)&&scopePO(m)!==null&&scopeKey(scopePO(m))===scopeKey(f.scope_po)))&&(!f.destination||destination(m)===f.destination)&&(!f.ac||String(m.a[11]).trim()===f.ac)&&matchesMaterialStatus(m,f.status)&&(!f.provider||String(m.a[23])===f.provider)&&(!f.speciality||String(m.a[2])===f.speciality)&&(!f.billing||billingInfo(m).state===f.billing)&&poScopeMatch(m,f.po_scope)&&Object.entries(f).every(([k,v])=>!k.startsWith('col_')||!v||columnValue(m,Number(k.slice(4)))===v)})}
const commonCols=[['PO original',0],['Alcance PO',-3],['Destino montaje',-2],['Material',14],['Diám.',15],['SAP',13],['SOLPED',7],['AC',11],['Pos.',12],['Pedido',17],['Recibido',18],['Pendiente',19],['Entrega',20],['Estado',-1],['Cobro',26],['Proveedor',23],['Ubicación original',25],['Comentarios / TAG',24]];
const readerFilterMap={0:'po','-2':'destination',11:'ac','-1':'status',26:'billing',23:'provider',2:'speciality'};
const readerFilterCols=[...commonCols,['Especialidad',2]];
function columnValue(m,k){
 const a=m.a;
 if(k===0)return poLabel(a[0]);if(k===-3)return scopeText(m);if(k===-2)return destination(m);if(k===-1)return chartStatus(m);if(k===26)return billingInfo(m).state;
 if(k===19)return fmt(pending(m));if(k===20)return displayDate(a[k])||'—';
 if([17,18].includes(k))return a[k]===''||a[k]==null?'—':fmt(num(a[k]));
 return String(a[k]??'').trim()||'—';
}
function readerColumnCurrent(k){const f=state.filters.suministros;return f['col_'+k]||f[readerFilterMap[k]]||''}
function readerFilterCount(){return Object.entries(state.filters.suministros).filter(([k,v])=>k!=='q'&&v).length}
function readerFilterHeader(n,k){return '<span class="column-head"><button data-sort="'+k+'">'+esc(n)+(state.sort?.k===k?' '+(state.sort.asc?'↑':'↓'):'')+'</button><button class="column-filter '+(readerColumnCurrent(k)?'selected':'')+'" data-action="reader-col" data-col="'+k+'" title="Filtrar '+esc(n)+'" aria-label="Filtrar '+esc(n)+'">⌄</button></span>'}
function readerFilterControls(){
 const f=state.filters.suministros, count=readerFilterCount();
 return '<div class="filters reader-filters"><input data-f="q" placeholder="Buscar material, ID, SAP, SOLPED, AC…" value="'+esc(f.q)+'">'+btn('reader-filters','Filtros'+(count?' ('+count+')':''))+(count||f.q?btn('clear','Limpiar'):'')+'</div>';
}
function showReaderFilters(){
 dialog('Filtros de suministros','Seleccioná una columna','<div class="reader-filter-menu">'+readerFilterCols.map(([n,k])=>'<button class="secondary" data-action="reader-col" data-col="'+k+'">'+esc(n)+(readerColumnCurrent(k)?' · '+esc(readerColumnCurrent(k)):'')+' ›</button>').join('')+'</div><div class="actions">'+btn('reader-clear','Limpiar todos')+'</div>');
}
function showReaderColumn(k){
 const col=readerFilterCols.find(([n,i])=>i===k);if(!col)return;
 const current=readerColumnCurrent(k);
 let values=uniq(state.data.materials.map(m=>columnValue(m,k)));if(current&&!values.includes(current))values.unshift(current);
 dialog('Filtrar '+col[0],'Seleccioná un valor','<label class="field">Buscar valor<input id="readerValueSearch" type="search" placeholder="Buscar en esta columna…"></label><div class="reader-value-list"><button class="secondary" data-action="reader-col-apply" data-col="'+k+'" data-value="">Todos los valores</button>'+values.map(v=>'<button class="secondary reader-value '+(current===v?'selected':'')+'" data-action="reader-col-apply" data-col="'+k+'" data-value="'+esc(v)+'">'+esc(v)+'</button>').join('')+'</div><div class="actions">'+btn('reader-filters','Otros filtros')+'</div>');
}
function applyReaderColumn(k,v){
 if(!readerFilterCols.some(([n,i])=>i===k))return;
 const f=state.filters.suministros,key=readerFilterMap[k];if(key)f[key]='';
 if(k===0){f.destination='';f['col_-2']=''}
 if(k===-1&&['Con AC','Prioritarias'].includes(v)){f.status=v;f['col_'+k]=''}else f['col_'+k]=v;
 state.page=1;$('#modal').close();render();
}
document.addEventListener('input',e=>{if(e.target.id==='readerValueSearch'){const q=norm(e.target.value);document.querySelectorAll('.reader-value').forEach(b=>b.hidden=!norm(b.dataset.value).includes(q))}});
function materialTable(ms,short=false){if(!ms.length&&(short||!readerView()))return '<div class="empty">No hay posiciones que coincidan.</div>';let cols=short?[[ 'PO original',0],['Alcance PO',-3],['Destino',-2],['Material',14],['AC',11],['Entrega',20],['Pendiente',19],['Estado',-1]]:commonCols;return '<div class="table-wrap desktop-table"><table><thead><tr>'+cols.map(([n,k])=>'<th>'+(!short&&readerView()?readerFilterHeader(n,k):'<button data-sort="'+k+'">'+n+(state.sort?.k===k?' '+(state.sort.asc?'↑':'↓'):'')+'</button>')+'</th>').join('')+'</tr></thead><tbody>'+(!ms.length?'<tr><td colspan="'+cols.length+'">No hay posiciones que coincidan.</td></tr>':'')+ms.map(m=>'<tr data-id="'+esc(m.id)+'" data-kind="m" tabindex="0">'+cols.map(([n,k])=>'<td class="'+([14,24,25,-2].includes(k)?'wrap':'')+'">'+(k===-3?esc(scopeText(m)):k===-2?esc(destination(m))+'<br><small class="muted">'+esc(destinationInfo(m).source)+'</small>':k===-1?badge(chartStatus(m)):k===26?billingCell(m):k===19?fmt(pending(m)):k===20?esc(displayDate(m.a[k])):k===11&&issuedAC(m)?acLink(m.a[11]):[17,18].includes(k)?esc(m.a[k]===''?'—':fmt(num(m.a[k]))):esc(m.a[k]||'—'))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function mobileMaterials(ms){return '<div class="mobilelist">'+ms.map(m=>'<article class="mobilecard" data-id="'+esc(m.id)+'" data-kind="m" tabindex="0"><div class="flexline"><small class="muted">PO original '+esc(poLabel(m.a[0]))+' · '+esc(scopeText(m))+' · '+esc(m.a[13]||'Sin SAP')+'</small>'+badge(chartStatus(m))+'</div><h3>'+esc(m.a[14]||'Sin descripción')+' '+esc(m.a[15]||'')+'</h3><p class="dest-label">'+esc(destination(m))+' · '+esc(destinationInfo(m).source)+'</p><p>AC '+(issuedAC(m)?acLink(m.a[11]):esc(m.a[11]||'—'))+' · Pos. '+esc(m.a[12]||'—')+' · '+esc(m.a[23]||'Sin proveedor')+'</p><div class="flexline"><small>Recibido</small><b>'+fmt(num(m.a[18]))+' / '+fmt(num(m.a[17]))+' '+esc(m.a[16])+'</b></div>'+prog(num(m.a[17])?num(m.a[18])/num(m.a[17])*100:0,'green')+'<p>Entrega: '+esc(displayDate(m.a[20]))+' · '+esc(m.a[25]||'Sin ubicación')+'</p>'+(m.a[24]?'<p>'+esc(m.a[24])+'</p>':'')+'<p>Cobro: '+billingCell(m)+'</p></article>').join('')+'</div>'}
function sorted(ms,kind){if(!state.sort)return ms;let {k,asc}=state.sort;return [...ms].sort((a,b)=>{let x=k===-3?scopeText(a):k===-2?destination(a):k===-1?(kind==='m'?chartStatus(a):taskStatus(a)):k===19&&kind==='m'?pending(a):k===26&&kind==='m'?billingInfo(a).state:a.a[k],y=k===-3?scopeText(b):k===-2?destination(b):k===-1?(kind==='m'?chartStatus(b):taskStatus(b)):k===19&&kind==='m'?pending(b):k===26&&kind==='m'?billingInfo(b).state:b.a[k];return (typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'es',{numeric:true}))*(asc?1:-1)})}
const PAGE=50;
function pagination(n){let pages=Math.max(1,Math.ceil(n/PAGE));state.page=Math.min(state.page,pages);return '<div class="pagination"><button class="secondary" data-action="prev" '+(state.page===1?'disabled':'')+'>‹</button><span style="align-self:center">Página '+state.page+' de '+pages+'</span><button class="secondary" data-action="next" '+(state.page>=pages?'disabled':'')+'>›</button></div>'}
function supplies(){let f=state.filters.suministros,all=state.data.materials,ms=sorted(filterMS(),'m'),p= pagination(ms.length),chunk=ms.slice((state.page-1)*PAGE,state.page*PAGE);return heading('Suministros','Materiales, compras, recepción y trazabilidad',toolbar()+(docAdmin()?btn('bulk-photos','↑ Importar fotos'):'')+btn('ac-list','▤ Órdenes de compra')+(readerView()?'':btn('export','↓ Exportar CSV'))+btn('view',state.view==='table'?'▦ Indicadores':'▤ Tabla'))+notice()+(readerView()?readerFilterControls():'<div class="filters"><input data-f="q" placeholder="Buscar material, ID, SAP, SOLPED, AC…" value="'+esc(f.q)+'">'+select('po','PO original',uniq(all.map(m=>poLabel(m.a[0]))),f.po)+select('ac','Todas las AC',uniq(all.filter(issuedAC).map(m=>String(m.a[11]).trim())),f.ac)+select('destination','Todos los destinos',destinationOptions(f.scope_po||f.po,all.filter(m=>(!f.po||poLabel(m.a[0])===f.po)&&(!f.scope_po||scopePO(m)!==null&&scopeKey(scopePO(m))===scopeKey(f.scope_po)))),f.destination)+select('status','Todos los estados',[...ALL_MATERIAL_STATES,...(f.status==='Prioritarias'?['Prioritarias']:[])],f.status)+select('provider','Proveedores',uniq(all.map(m=>m.a[23])),f.provider)+select('speciality','Especialidad',uniq(all.map(m=>m.a[2])),f.speciality)+select('billing','Cobro',BILLING_STATES,f.billing)+btn('clear','Limpiar')+(canOnlineEdit()&&f.po&&ms.length?btn('bulk-destination','Asignar destino ('+ms.length+')'):'')+'</div>')+poScopeChip()+'<div class="results"><span>'+ms.length+' de '+all.length+' posiciones</span>'+(readerView()?'':'<span>'+ms.filter(m=>active(m)&&complete(m)).length+' completas</span>')+'</div>'+ (state.view==='table'?materialTable(chunk)+mobileMaterials(chunk)+p:'<div class="metrics">'+metric('Posiciones filtradas',ms.length,'','blue','','▤')+metric('Recibidas',ms.filter(m=>chartStatus(m)==='Recibido').length,'','green','Recibido','✓')+metric('Vencidas',ms.filter(m=>status(m)==='Vencido').length,'','red','Vencido','!')+metric('Pendiente de AC',ms.filter(m=>chartStatus(m)==='Pendiente de AC').length,'','amber','Pendiente de AC','◷')+'</div><div class="panel"><h2>Avance por PO</h2>'+groups(ms.filter(active)).map(([p,m])=>'<button class="barrow" data-po="'+esc(p)+'"><span>PO '+esc(p)+'</span>'+prog(pct(m))+'<b>'+pct(m)+'%</b></button>').join('')+'</div>')}
const PO_SCOPES={
 solped:['SOLPED / stock',m=>stock(m)||validSP(m)],
 ac:['AC / stock',m=>stock(m)||issuedAC(m)],
 received:['Recibidas',complete],
 receptionPending:['Pendientes de recepción',m=>!complete(m)],
 billingTotal:['Cobrado total',m=>billingInfo(m).state==='Cobrado total'],
 billingPartial:['Cobrado parcial',m=>billingInfo(m).state==='Cobrado parcial'],
 billingPending:['Pendiente de cobro',m=>billingInfo(m).state==='Pendiente de cobro'],
 billingNA:['No aplica al cobro',m=>billingInfo(m).state==='No aplica'],
 billingReview:['Revisar cobro',m=>billingInfo(m).state==='Revisar cobro']
};
function poScopeMatch(m,key){
 if(!key)return true;
 return !!PO_SCOPES[key]&&active(m)&&PO_SCOPES[key][1](m);
}
function poScopeChip(){
 const f=state.filters.suministros,key=f.po_scope;if(!f.scope_po&&(!key||!PO_SCOPES[key]))return '';
 return '<div class="po-scope-chip"><span>'+(f.scope_po?'Alcance PO '+esc(f.scope_po):'')+(key&&PO_SCOPES[key]?' · '+esc(PO_SCOPES[key][0]):'')+'</span>'+btn('po-clear-scope','Quitar filtro')+'</div>';
}
// V4.37: the primary semicircle opens the corresponding received/paid list.
function poGauge(value,total,key,caption){
 const ratio=total>0?Math.max(0,Math.min(100,value/total*100)):0;
 const percentage=total>0?Math.round(ratio)+'%':'—';
 return '<button class="po-gauge-link" data-action="po-scope" data-scope="'+key+'" aria-label="Ver '+esc(PO_SCOPES[key][0])+': '+esc(caption)+' ('+percentage+')"><svg class="po-gauge" viewBox="0 0 260 149" aria-hidden="true" focusable="false"><path class="po-gauge-track" d="M 20 130 A 110 110 0 0 1 240 130" pathLength="100"/>'+(ratio>0?'<path class="po-gauge-fill" d="M 20 130 A 110 110 0 0 1 240 130" pathLength="100" stroke-dasharray="'+ratio+' 100"/>':'')+'<text class="po-gauge-number" x="130" y="119" text-anchor="middle">'+percentage+'</text></svg><span class="po-kpi-caption">'+esc(caption)+'</span></button>';
}
function poMetricLink(label,count,key,title=''){
 return '<button class="po-secondary-link" data-action="po-scope" data-scope="'+key+'" aria-label="Ver '+esc(label)+' ('+count+')"'+(title?' title="'+esc(title)+'"':'')+'><span class="po-secondary-count">'+count+'</span><span class="po-secondary-label">'+esc(label)+' <span class="po-arrow" aria-hidden="true">›</span></span></button>';
}
function poPendingBadge(count,key){
 const label=count===1?'Pendiente':'Pendientes';
 return '<button class="po-pending-badge'+(count?'':' is-clear')+'" data-action="po-scope" data-scope="'+key+'" aria-label="Ver '+esc(PO_SCOPES[key][0])+': '+count+'"><span>'+label+'</span><span class="po-pending-value">'+count+' <span class="po-arrow" aria-hidden="true">›</span></span></button>';
}
function poExecutiveCards(ms){
 const n=ms.length,rec=ms.filter(complete).length,b=billingSummary(ms),step=poProgressSteps(ms);
 return '<div class="po-executive-grid"><section class="panel po-executive"><h2>Avance de recepción</h2>'+poGauge(rec,n,'received',rec+' de '+n+' posiciones recibidas')+poPendingBadge(n-rec,'receptionPending')+'<div class="po-secondary-grid">'+poMetricLink('SOLPED',step[0][1]+' / '+n,'solped','Incluye stock PIA / PIAS / Obrador')+poMetricLink('AC',step[1][1]+' / '+n,'ac','Incluye stock PIA / PIAS / Obrador')+'</div></section><section class="panel po-executive"><h2>Avance de cobro</h2>'+poGauge(b.total,b.applicable,'billingTotal',b.total+' de '+b.applicable+' posiciones cobradas en su totalidad')+poPendingBadge(b.pending,'billingPending')+'<div class="po-secondary-grid">'+poMetricLink('Cobro parcial',b.partial,'billingPartial')+poMetricLink('No aplica',b.na,'billingNA')+'</div>'+(b.review?'<div class="po-review-row">'+poMetricLink('Revisar cobro',b.review,'billingReview')+'</div>':'')+'</section></div>';
}
function poProgressSteps(ms){return [['SOLPED',ms.filter(m=>stock(m)||validSP(m)).length],['AC',ms.filter(m=>stock(m)||issuedAC(m)).length],['Recibidas',ms.filter(complete).length]]}
function scopeOutPanel(po){let ms=scopeOut(state.data.materials,po);if(!ms.length)return '';return '<details class="panel scope-out"><summary>Materiales fuera del alcance <span class="badge muted">'+ms.length+'</span></summary><p class="muted">Sobrantes o reasignados. Se mantiene el seguimiento de compra original.</p>'+materialTable(ms,true)+mobileMaterials(ms)+'</details>'}
function pos(){let gs=groups(state.data.materials.filter(active));if(state.po){let ms=gs.find(([p])=>scopeKey(p)===scopeKey(state.po))?.[1]||[];return heading('PO '+esc(state.po),ms.length+' posiciones del alcance vigente'+(scopeOut(state.data.materials,state.po).length?' · '+scopeOut(state.data.materials,state.po).length+' fuera del alcance':''),btn('backpo','‹ Todos los pedidos')+pidButton(state.po)+btn('po-materials','Ver tabla de materiales','primary'))+poExecutiveCards(ms)+destinationsPanel(ms,state.po)+'<br><div class="panel"><h2>Posiciones pendientes</h2>'+(readerView()?(ms.filter(m=>!complete(m)).length>50?'<div class="actions">'+btn('po-materials','Ver todos los materiales')+'</div>':''):'<div class="subtitle">Primeras 50; abrir la tabla para ver todas</div>')+materialTable(ms.filter(m=>!complete(m)).slice(0,50),true)+mobileMaterials(ms.filter(m=>!complete(m)).slice(0,50))+'</div>'+scopeOutPanel(state.po)}return heading('Pedidos de obra','Avance, pendientes y circuito de suministros por PO',toolbar())+notice()+'<div class="pogrid">'+gs.map(([p,ms])=>'<article class="pocard" data-po="'+esc(p)+'" tabindex="0"><div class="flexline"><h2>PO '+esc(p)+'</h2>'+badge(!ms.length?'Sin alcance vigente':pct(ms)===100?'Recibido':'En proceso')+'</div><p>'+destinationGroups(ms,p).filter(([d,a])=>a.length&&![UNASSIGNED,SHARED].includes(d)).length+' destinos con materiales · Avance de posiciones</p><div class="flexline"><strong style="font-size:25px">'+(ms.length?pct(ms)+'%':'—')+'</strong><small class="muted">'+ms.filter(complete).length+' / '+ms.length+'</small></div>'+prog(pct(ms),pct(ms)===100?'green':'blue')+'<div class="flexline"><small>Cobro total</small><b>'+(billingSummary(ms).pct===null?'—':billingSummary(ms).pct+'%')+'</b></div>'+'<div class="po-stats"><div><b>'+ms.length+'</b><small>Posiciones</small></div><div><b class="amber">'+ms.filter(m=>!complete(m)).length+'</b><small>Pendientes</small></div><div><b class="red">'+ms.filter(m=>status(m)==='Vencido').length+'</b><small>Vencidas</small></div></div>'+(p==='Sin PO'?'':'<div class="pid-card-action">'+pidButton(p)+'</div>')+'</article>').join('')+'</div>'}
function taskTable(ts){if(!ts.length)return '<div class="empty">Sin gestiones que coincidan.</div>';let cols=[['PO / Proyecto',0],['Responsable',1],['Tema',2],['Importancia',3],['Tipo',4],['SOLPED',5],['Estado',-1],['Consultar',7]];return '<div class="table-wrap desktop-table"><table><thead><tr>'+cols.map(([n,k])=>'<th><button data-sort="'+k+'">'+n+'</button></th>').join('')+'</tr></thead><tbody>'+ts.map(t=>'<tr data-kind="t" data-id="'+esc(t.id)+'" tabindex="0">'+cols.map(([n,k])=>'<td class="'+(k===2?'wrap':'')+'">'+(k===-1?badge(taskStatus(t)):k===3?badge(String(t.a[k]||'—').toUpperCase()):k===7?esc(displayDate(t.a[k])):esc(t.a[k]||'—'))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function mobileTasks(ts){return '<div class="mobilelist">'+ts.map(t=>'<article class="mobilecard" data-kind="t" data-id="'+esc(t.id)+'" tabindex="0"><div class="flexline"><small class="muted">'+esc(t.a[0])+'</small>'+badge(taskStatus(t))+'</div><h3>'+esc(t.a[2])+'</h3><p>'+esc(t.a[1]||'Sin responsable')+' · '+esc(t.a[3]||'Sin prioridad')+'</p><p>Consultar: '+esc(displayDate(t.a[7]))+'</p></article>').join('')+'</div>'}
function follow(){let f=state.filters.seguimiento,all=state.data.tasks,ts=sorted(all.filter(t=>(!f.q||norm(t.a.join(' ')).includes(norm(f.q)))&&(!f.po||String(t.a[0])===f.po)&&(!f.status||taskStatus(t)===f.status)&&(!f.owner||String(t.a[1])===f.owner)&&(!f.importance||String(t.a[3]).trim()===f.importance)),'t'),p=pagination(ts.length),chunk=ts.slice((state.page-1)*PAGE,state.page*PAGE);return heading('Seguimiento','Gestiones registradas directamente en la web',toolbar(false)+(canOnlineEdit()?btn('newtask','+ Nueva gestión','primary'):'')+btn('export','↓ Exportar CSV'))+notice()+'<div class="metrics">'+['Pendiente','En gestión','Finalizado','Cancelado'].map(s=>'<button class="metric" data-taskfilter="'+s+'"><label>'+s+'</label><strong class="'+color(s)+'">'+all.filter(t=>taskStatus(t)===s).length+'</strong><small>Gestiones</small></button>').join('')+'</div><div class="filters"><input data-f="q" placeholder="Buscar tema, proyecto, SOLPED…" value="'+esc(f.q)+'">'+select('po','Todos los proyectos',uniq(all.map(t=>t.a[0])),f.po)+select('owner','Responsables',uniq(all.map(t=>t.a[1])),f.owner)+select('importance','Prioridad',uniq(all.map(t=>String(t.a[3]||'').trim())),f.importance)+select('status','Estados',['Pendiente','En gestión','Finalizado','Cancelado'],f.status)+btn('clear','Limpiar')+'</div><div class="results">'+ts.length+' gestiones</div>'+taskTable(chunk)+mobileTasks(chunk)+p}
function render(){nav();if(['locked','restoring'].includes(state.mode)){$('#content').innerHTML='<div class="panel login-gate"><div class="login-icon">◇</div><h1>'+(state.mode==='restoring'?'Conectando con Supabase…':'Acceso a Control de Obra')+'</h1><p>'+(state.mode==='restoring'?'Recuperando la sesión y los datos guardados.':vaultMeta&&!vaultKey?'Desbloqueá la copia local o iniciá sesión para consultar tus datos.':'Ingresá con tu cuenta autorizada para consultar el estado actualizado de la obra.')+'</p>'+(state.mode==='locked'?(vaultMeta&&!vaultKey?btn('config','Desbloquear copia local','primary'):loginForm()):'')+'</div>';return}let banner=state.mode==='cloud'&&!readerView()?syncBanner():'';$('#content').innerHTML=banner+({general,suministros:supplies,po:pos})[state.tab]()}
function switchTab(t){state.tab=t;state.page=1;state.sort=null;state.po='';render();window.scrollTo(0,0)}
function toast(s){let el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),4500)}
function dialog(title,sub,html){clearPhotoThumbs();$('#modalBody').innerHTML='<div class="dialog-head"><div><h2>'+esc(title)+'</h2><small>'+esc(sub)+'</small></div><button class="icon-button" data-action="close" aria-label="Cerrar">×</button></div><div class="dialog-content">'+html+'</div>';if(!$('#modal').open)$('#modal').showModal();loadPhotoThumbs()}
const field=(label,name,val,type='text',extra='')=>'<label class="field">'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(val)+'" '+extra+'></label>';
const area=(label,name,val)=>'<label class="field full">'+esc(label)+'<textarea name="'+name+'">'+esc(val)+'</textarea></label>';
function materialDetailFields(m){
 const a=m.a, value=i=>esc(a[i]===null||a[i]===undefined||a[i]===''?'—':a[i]);
 const cell=(label,html,wide=false)=>'<div class="detail-item"'+(wide?' style="grid-column:1/-1"':'')+'><small>'+esc(label)+'</small><b>'+html+'</b></div>';
 const position=(a[12]!==''&&a[12]!=null)?' · Pos. '+esc(a[12]):'';
 const diameter=(a[15]!==''&&a[15]!=null)?' · Ø '+esc(a[15]):'';
 const ac=issuedAC(m)?acLink(a[11]):value(11);
 return cell('PO original',value(0))+cell('Alcance PO',esc(scopeText(m)))+cell('Especialidad',value(2))+cell('SOLPED',value(7))+cell('AC / posición',ac+position)+cell('Descripción / diámetro',value(14)+diameter,true)+cell('Pedido',value(17))+cell('Recibido / pendiente',esc(fmt(num(a[18])))+' recibido · '+esc(fmt(pending(m)))+' pendiente')+cell('Fecha entrega AC',esc(displayDate(a[20])||'—'))+cell('Estatus AC',value(22))+cell('Proveedor',value(23))+cell('Comentarios / TAG',value(24))+cell('Ubicación original Excel',value(25))+cell('Se cobró',value(26))+cell('Remito',value(28));
}
function detailMaterial(id){let m=state.data.materials.find(m=>m.id===id);if(!m)return;let a=m.a;dialog(a[14]||'Material','PO '+poLabel(a[0]),'<div class="flexline">'+badge(chartStatus(m))+'<b>'+fmt(num(a[18]))+' / '+fmt(num(a[17]))+' '+esc(a[16])+'</b></div>'+prog(num(a[17])?num(a[18])/num(a[17])*100:0,'green')+(stock(m)?'<div class="notice"><b>Material de stock · '+esc(chartStatus(m))+'</b> La recepción se confirma mediante Estatus AC = En obra. Las cantidades originales se conservan.</div>':'')+(stock(m)?'<div class="notice"><b>Material de stock · '+esc(chartStatus(m))+'</b> El estatus AC «En obra» confirma la recepción; las cantidades registradas se mantienen.</div>':'')+'<div class="dest-detail"><small>Destino de montaje</small><strong>'+esc(destination(m))+'</strong><span>'+esc(destinationInfo(m).source)+'</span></div>'+billingPreview(m)+'<h3>Ficha del material</h3><div class="detail-grid">'+materialDetailFields(m)+'</div><h3>Historial de recepciones registradas en la web</h3>'+(m.receipts.length?'<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Remito</th><th>Cantidad</th><th>Comentario</th></tr></thead><tbody>'+m.receipts.map(r=>'<tr><td>'+esc(displayDate(r.date))+'</td><td>'+esc(r.remito)+'</td><td>'+fmt(r.qty)+(r.queued?' · Pendiente de sincronizar':'')+'</td><td class="wrap">'+esc(r.note)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Sin nuevas recepciones web. El recibido inicial proviene del Excel.</p>')+(canOnlineEdit()?'<h3>Editar información</h3><form id="matEdit" data-id="'+esc(id)+'"><div class="formgrid">'+destField(m)+field('Ubicación original Excel / detalle','location',a[25])+field('Estatus AC (para stock: En obra confirma entrega)','acstatus',a[22])+field('Se cobró','billing',a[26],'text','placeholder="TOTAL en COR-009 / MAT PO 14 / 3 en MAT PO 14 / N/A"')+field('Fecha entrega AC','delivery',/^\d{4}-\d\d-\d\d$/.test(date(a[20]))?date(a[20]):'','date')+field('Remito','remito',a[28])+area('Comentarios / TAG','comments',a[24])+'</div><div class="actions"><button class="primary">Guardar cambios</button></div></form>':'')+ (canEdit()&&active(m)&&pending(m)>0?'<h3>Registrar entrega parcial</h3><form id="receiptForm" data-id="'+esc(id)+'"><div class="formgrid">'+field('Fecha','date',today(),'date','required')+field('Cantidad','qty','','number','required min="0.0001" step="any" max="'+pending(m)+'"')+field('Remito','remito','','text','required')+area('Observación','note','')+photoInputs()+'</div><div class="actions"><button class="primary">Registrar recepción</button></div></form>':'')+attachmentSection(m))}
function detailTask(id){let t=state.data.tasks.find(t=>t.id===id)||{id:'',a:Array(12).fill(''),parent:null};let a=t.a;let parent=state.data.tasks.find(x=>x.id===t.parent);dialog(id?'Detalle de gestión':'Nueva gestión',id?String(a[0]||'Seguimiento'):'Seguimiento','<div class="flexline">'+badge(taskStatus(t))+'</div>'+(parent?'<p><b>Desencadenada por:</b> '+esc(parent.a[2])+'</p>':'')+(canOnlineEdit()?'<form id="taskEdit" data-id="'+esc(id)+'"><div class="formgrid">'+field('PO / Proyecto','0',a[0],'text','required')+field('Responsable','1',a[1])+area('Tema','2',a[2])+field('Importancia','3',a[3])+field('Tipo tarea','4',a[4])+field('SOLPED','5',a[5])+field('Estatus (LISTO / EN GESTIÓN / CANCELADO / vacío)','6',a[6])+field('Consultar (fecha o texto)','7',a[7])+field('Gestión original','10',a[10])+'<label class="field full">Desencadenada por<select name="parent"><option value="">No vinculada</option>'+state.data.tasks.filter(x=>x.id!==id).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===t.parent?'selected':'')+'>'+esc(String(x.a[2]).slice(0,105))+'</option>').join('')+'</select></label>'+area('Información adicional (Columna2)','8',a[8])+area('Información adicional (Columna10)','9',a[9])+area('Información adicional (Columna12)','11',a[11])+'</div><div class="actions"><button class="primary">Guardar gestión</button></div></form>':'<div class="detail-grid">'+TH.map((n,i)=>'<div class="detail-item"><small>'+n+'</small><b>'+esc(a[i]||'—')+'</b></div>').join('')+'</div>'))}
/* XLSX OOXML reader: no third-party scripts or uploads. */
async function unzip(buffer){let bytes=new Uint8Array(buffer),v=new DataView(buffer),end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(v.getUint32(i,true)===0x06054b50){end=i;break}}if(end<0)throw Error('No es un archivo XLSX válido.');let count=v.getUint16(end+10,true),off=v.getUint32(end+16,true),entries=new Map();for(let i=0;i<count;i++){if(v.getUint32(off,true)!==0x02014b50)throw Error('ZIP no compatible');let method=v.getUint16(off+10,true),size=v.getUint32(off+20,true),plain=v.getUint32(off+24,true),n=v.getUint16(off+28,true),extra=v.getUint16(off+30,true),comment=v.getUint16(off+32,true),local=v.getUint32(off+42,true),name=new TextDecoder().decode(bytes.slice(off+46,off+46+n));entries.set(name,{method,size,plain,local});off+=46+n+extra+comment}return async (name,raw=false)=>{let e=entries.get(name);if(!e)return null;if(e.plain>60e6)throw Error('Hoja demasiado grande');let start=e.local+30+v.getUint16(e.local+26,true)+v.getUint16(e.local+28,true);let b=bytes.slice(start,start+e.size);if(e.method===8)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());else if(e.method!==0)throw Error('Compresión no compatible');return raw?b:new TextDecoder().decode(b)}}
function xml(s){if(!s)return null;let d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('XML inválido');return d}
const elems=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
async function readXlsx(file){let get=await unzip(await file.arrayBuffer()),wb=xml(await get('xl/workbook.xml')),rels=xml(await get('xl/_rels/workbook.xml.rels')),strings=xml(await get('xl/sharedStrings.xml')),ss=strings?elems(strings,'si').map(n=>elems(n,'t').map(x=>x.textContent).join('')):[], sheets=new Map(elems(wb,'sheet').map(s=>[norm(s.getAttribute('name')),s.getAttribute('r:id')])),relations=new Map(elems(rels,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));async function sheet(name,width){let target=relations.get(sheets.get(norm(name)));if(!target)throw Error('Falta la hoja '+name);let path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');let d=xml(await get(path));return elems(d,'row').map(r=>{let a=Array(width).fill('');for(let c of elems(r,'c')){let col=(c.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];if(!col)continue;let idx=[...col].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1;if(idx>=width)continue;let t=c.getAttribute('t'),val=elems(c,'v')[0]?.textContent??'';a[idx]=t==='s'?ss[Number(val)]??'':t==='inlineStr'?elems(c,'t').map(x=>x.textContent).join(''):t==='b'?val==='1':t==='e'?'':t==='str'||t==='d'?val:val!==''&&Number.isFinite(Number(val))?Number(val):val}return {row:Number(r.getAttribute('r')),a}})}
let ms=await sheet('Suministros',64);let mh=ms.find(x=>norm(x.a[14])==='texto breve'&&norm(x.a[11])==='ac');if(!mh)throw Error('Los encabezados no coinciden con tu plantilla.');let idCols=mh.a.map((v,i)=>norm(v).replace(/\s+/g,' ')==='id material'?i:-1).filter(i=>i>=0);if(idCols.length!==1||idCols[0]<32)throw Error('La hoja Suministros requiere una única columna ID MATERIAL al final, después de Foto 3.');let idCol=idCols[0];let scopeCols=mh.a.map((v,i)=>norm(v).replace(/\s+/g,' ')==='alcance po'?i:-1).filter(i=>i>=0);if(scopeCols.length>1||scopeCols.some(i=>i<32))throw Error('ALCANCE PO debe aparecer una sola vez al final de Suministros.');let scopeCol=scopeCols[0]??-1;let destCol=mh.a.findIndex((v,i)=>i>=32&&['destino montaje','destino de montaje','ubicacion de obra','destino'].includes(norm(v)));let materials=ms.filter(x=>x.row>mh.row&&x.a.slice(0,32).some((v,i)=>i!==19&&v!==''&&v!=null)).map(x=>{let materialId=materialKey(x.a[idCol]);let excelDestination=destCol>=0?String(x.a[destCol]||'').trim():'';let excelScope;try{excelScope=scopeCol>=0?normalizeScope(x.a[scopeCol]):undefined}catch(e){throw Error('Fila '+x.row+': '+e.message)}x.a=x.a.slice(0,32);for(let i of [5,6,10,20])x.a[i]=date(x.a[i]);x.a[19]=Math.max(0,num(x.a[17])-num(x.a[18]));return {...x,id:'m-'+newId(),materialId,receipts:[],excelDestination,...(excelScope===undefined?{}:{excelScope})}});validateMaterialIDs(materials);return {materials,updated:new Date().toISOString(),filename:file.name}}
function identity(m){let a=m.a;if(validSP(m)&&String(a[8]).trim())return 'sp|'+a[7]+'|'+a[8];if(validAC(m)&&String(a[12]).trim())return 'ac|'+a[11]+'|'+a[12];return 'desc|'+[poLabel(a[0]),a[13],a[14],a[15],a[16]].map(norm).join('|')}
function sameMaterialRow(a,b){return a.row===b.row&&norm(a.a[14])!==''&&[14,15,16].every(i=>norm(a.a[i])===norm(b.a[i]))}
function mergeHistory(target,source){for(let prop of ['receipts','attachments']){let list=target[prop]||[], keys=new Set(list.map(x=>prop==='receipts'?(x.opId||JSON.stringify(x)):(x.id||x.path||JSON.stringify(x))));for(let x of source[prop]||[]){let key=prop==='receipts'?(x.opId||JSON.stringify(x)):(x.id||x.path||JSON.stringify(x));if(!keys.has(key)){list.push(x);keys.add(key)}}target[prop]=list}target.a[18]=Math.max(num(target.a[18]),num(source.a[18]));for(let i of source.edited||[]){if(!(target.edited||[]).includes(i))target.a[i]=source.a[i]}target.edited=[...new Set([...(target.edited||[]),...(source.edited||[])])];if(!Object.hasOwn(target,'destinationOverride')&&Object.hasOwn(source,'destinationOverride'))target.destinationOverride=source.destinationOverride}
function materialKey(v){return String(v??'').trim().toUpperCase()}
function validateMaterialIDs(materials){if(!materials.length)throw Error('No se encontraron posiciones de Suministros. No se modificaron los datos.');let keys=new Map;for(let m of materials){let k=materialKey(m.materialId);if(!/^MAT-\d+$/.test(k))throw Error('Fila '+m.row+': ID MATERIAL vacío o inválido. Usá MAT-001, MAT-002, etc.');if(keys.has(k))throw Error('ID MATERIAL repetido: '+k+' en filas '+keys.get(k)+' y '+m.row+'. Corregí el Excel antes de importar.');keys.set(k,m.row);m.materialId=k}}
function mergeData(old,fresh){validateMaterialIDs(fresh.materials);let out=structuredClone(old),previous=out.materials,used=new Set(),added=0,changed=0,duplicates=0,migrated=0,restored=0,archive=out.materialArchive||[];out.materials=[];
let byId=new Map,archivedById=new Map,legacy=!out.materialIdSchema&&!previous.some(o=>o.materialId)&&!archive.some(o=>o.materialId);
for(let o of previous){if(!o.materialId)continue;let k=materialKey(o.materialId);if(byId.has(k))throw Error('Hay IDs repetidos en los datos guardados. No se modificó la base.');byId.set(k,o)}
for(let o of archive){if(!o.materialId||o.mergedInto)continue;let k=materialKey(o.materialId);if(archivedById.has(k)||byId.has(k))throw Error('ID repetido en el historial: '+k+'. No se modificó la base.');archivedById.set(k,o)}
for(let m of fresh.materials){
 let o=byId.get(m.materialId),rowMatches=[];
 if(!o&&archivedById.has(m.materialId)){let found=archivedById.get(m.materialId);archive=archive.filter(a=>a!==found);o=found;delete o.archivedAt;delete o.archiveReason;delete o.mergedInto;restored++}
 if(!o&&legacy){
  rowMatches=previous.filter(o=>!o.materialId&&!used.has(o.id)&&sameMaterialRow(o,m));
  let exact=previous.filter(o=>!o.materialId&&!used.has(o.id)&&identity(o)===identity(m)&&[14,15,16].every(i=>norm(o.a[i])===norm(m.a[i])));
  o=rowMatches.find(o=>identity(o)===identity(m))||rowMatches[0]||(exact.length===1?exact[0]:null);
  if(o)migrated++;
 }
 if(o){used.add(o.id);for(let duplicate of rowMatches){if(duplicate.id===o.id||!sameMaterialRow(o,duplicate))continue;used.add(duplicate.id);archive.push({...structuredClone(duplicate),archivedAt:fresh.updated,archiveReason:'Duplicado de la misma fila al asignar ID',mergedInto:o.id});mergeHistory(o,duplicate);duplicates++}
 let prev=o.a,next=m.a.slice();for(let i of [20,22,24,25,26,27,28,29,30,31])if(prev[i]!==''&&prev[i]!=null&&((i!==22&&next[i]==='')||o.edited?.includes(i)))next[i]=prev[i];next[18]=Math.max(num(prev[18]),num(next[18]));next[19]=Math.max(0,num(next[17])-num(next[18]));o.a=next;o.row=m.row;o.materialId=m.materialId;o.excelDestination=m.excelDestination||'';if(Object.hasOwn(m,'excelScope'))o.excelScope=m.excelScope;out.materials.push(o);changed++
 }else{out.materials.push(m);added++}
}
let archived=0;for(let o of previous){if(!used.has(o.id)){archive.push({...o,archivedAt:fresh.updated,archiveReason:'Ausente o sin coincidencia segura en el Excel vigente'});archived++}}
out.materialArchive=archive;out.materialIdSchema=1;let removedTasks=out.tasks.length;out.tasks=[];
out.updated=fresh.updated;out.filename=fresh.filename;return {data:out,added,changed,duplicates,archived,migrated,restored,removedTasks}}
const PROJECT_CONFIG=Object.freeze({url:'https://tnnioleawbhuqjuykrsf.supabase.co',key:'sb_publishable__gz2j09IN5vbQcPwdGnjKw_4NBMi1_O'});let config={...PROJECT_CONFIG};let cachedTheme;try{cachedTheme=localStorage.getItem('controlObraTheme')}catch{}if(cachedTheme)document.documentElement.dataset.theme=cachedTheme;
async function request(path,opts={},token=state.session?.token){let base=config.url;if(!base)throw Error('Configurá la conexión primero.');let headers={apikey:config.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(opts.headers||{})};let r=await fetch(base+path,{...opts,headers,signal:opts.signal||AbortSignal.timeout(20000)});let j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.message||j?.msg||j?.error_description||'Error HTTP '+r.status);return j}
function cleanConfig(url,key){let u=new URL(url.trim());if(u.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname))||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.port)throw Error('Usá la URL HTTPS del proyecto *.supabase.co.');key=key.trim();if(key.startsWith('sb_secret_'))throw Error('No uses una clave secreta. Solo publishable o anon.');if(key.startsWith('sb_publishable_'))return {url:u.origin,key};try{let p=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p.role==='anon')return {url:u.origin,key}}catch{}throw Error('La clave debe ser publishable o anon, nunca service_role.')}
async function originalLoadCloud(){let rows=await request('/rest/v1/obra_estado?id=eq.1&select=version,data');if(!rows?.length)throw Error('No tenés acceso al proyecto o falta ejecutar el SQL.');let d=rows[0].data;if(!Array.isArray(d.materials)||!Array.isArray(d.tasks))throw Error('Formato de datos incompatible');state.version=rows[0].version;state.data=d;state.mode='cloud';render()}
async function originalCommit(data){if(state.busy)throw Error('Hay una operación en curso');if(!canEdit())throw Error('No tenés permiso de edición');state.busy=true;try{if(state.mode==='cloud'){let r=await request('/rest/v1/obra_estado?id=eq.1&version=eq.'+state.version,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data,version:state.version+1})});if(!r?.length)throw Error('Los datos cambiaron en otro dispositivo. Actualizá y repetí la gestión.');state.version=r[0].version}else if(state.mode==='demo')state.mode='local';state.data=data;render()}finally{state.busy=false}}
function originalConfigDialog(){dialog('Cuenta y conexión','Configuración segura',state.mode==='cloud'?'<p>Sesión activa: <b>'+esc(state.session.email)+'</b> · '+esc(state.session.role)+'</p><p class="private-note">Los datos se guardan en Supabase. Actualizá para traer cambios de otros dispositivos.</p>'+btn('logout','Cerrar sesión','dangerbtn'):'<p>Conectá tu proyecto Supabase después de ejecutar el archivo SQL incluido. Los datos de la demo no se envían al servidor.</p><form id="login"><div class="formgrid">'+field('URL del proyecto','url',config.url||'','url','required placeholder="https://…supabase.co"')+field('Clave publishable / anon','key',config.key||'','text','required')+field('Correo','email','','email','required autocomplete="username"')+field('Contraseña','password','','password','required autocomplete="current-password"')+'</div><p class="private-note">No uses service_role ni claves secretas. La sesión queda en memoria; se requiere volver a iniciar sesión al recargar.</p><div class="actions"><button class="primary">Iniciar sesión</button></div></form>')}
function exportCsv(){let k=state.tab==='seguimiento',data=k?state.data.tasks.filter(t=>{let f=state.filters.seguimiento;return (!f.q||norm(t.a.join(' ')).includes(norm(f.q)))&&(!f.po||String(t.a[0])===f.po)&&(!f.status||taskStatus(t)===f.status)&&(!f.owner||String(t.a[1])===f.owner)&&(!f.importance||String(t.a[3]).trim()===f.importance)}):filterMS();let escapeCsv=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';let lines=[k?TH:[...MH,'ID MATERIAL','ALCANCE PO','Destino de montaje','Origen del destino','Estado de cobro','Cantidad cobrada','Cantidad pendiente de cobro','% cobrado'],...data.map(m=>k?m.a:[...m.a,m.materialId||'',m.excelScope||'',destination(m),destinationInfo(m).source,billingInfo(m).state,billingInfo(m).charged,billingInfo(m).pending,billingInfo(m).pct])].map(r=>r.map(escapeCsv).join(';')).join('\r\n');let url=URL.createObjectURL(new Blob(['\ufeff'+lines],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=k?'seguimiento.csv':'suministros.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
let pendingImport=null;
$('#file').addEventListener('change',async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;try{if(!canOnlineEdit())throw Error('Sincronizá las recepciones pendientes y conectate antes de actualizar el Excel.');toast('Leyendo Excel localmente…');let data=await readXlsx(file),base=state.mode==='demo'?{materials:[],tasks:[]}:state.data,merged=mergeData(base,data);pendingImport=merged.data;pendingImport.imports=[...(base.imports||[]),{file:file.name,at:new Date().toISOString(),rows:data.materials.length,source:'Suministros',added:merged.added,updated:merged.changed}].slice(-30);dialog('Confirmar importación',file.name,'<p><b>'+data.materials.length+'</b> posiciones de Suministros detectadas.</p><p>'+merged.added+' posiciones nuevas · '+merged.changed+' existentes actualizadas.</p><p>'+merged.data.materials.filter(m=>active(m)&&scopePO(m)===null).length+' sobrantes · '+merged.data.materials.filter(m=>active(m)&&scopePO(m)!==null&&scopeChanged(m)).length+' reasignados a otro PO.</p><p>'+merged.migrated+' IDs asignados a posiciones históricas · '+merged.restored+' posiciones restauradas del historial.</p><p>'+merged.duplicates+' duplicados de la misma fila conciliados · '+merged.archived+' filas antiguas sin coincidencia archivadas.</p><p>El último Excel define el listado vigente y cada ID MATERIAL identifica una posición. Después de la primera vinculación, no se recurre al número de fila ni a la descripción para identificar materiales. Se conservan las recepciones, fotos y cambios web de las coincidencias; las filas antiguas sin coincidencia quedan en un historial privado y no cuentan en los indicadores. Revisá las cifras antes de confirmar.</p><p class="private-note">Solo se importa la hoja Suministros. Las demás hojas se ignoran. No se importan imágenes incrustadas. '+(merged.removedTasks?'Al confirmar se eliminarán '+merged.removedTasks+' gestiones antiguas de Seguimiento. ':'')+' '+(state.mode==='cloud'?'Se guardará en Supabase.':'Los datos quedarán temporalmente en este navegador; no se publican.')+'</p><div class="actions">'+btn('confirmimport','Confirmar importación','primary')+btn('close','Cancelar')+'</div>')}catch(err){toast(err.message)}});
document.addEventListener('click',async e=>{let el=e.target.closest('[data-tab],[data-action],[data-filter],[data-taskfilter],[data-po],[data-id],[data-sort]');if(!el||el.disabled||bulkPhotoBusy||pidBusy)return;try{if(el.dataset.tab)return switchTab(el.dataset.tab);if(el.dataset.filter!==undefined){if(el.dataset.filter==='Con AC')return showACList();Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.filters.suministros.status=el.dataset.filter;state.view='table';return switchTab('suministros')}if(el.dataset.taskfilter){state.filters.seguimiento.status=el.dataset.taskfilter;state.page=1;return render()}if(el.dataset.po!==undefined){state.tab='po';state.po=el.dataset.po;state.sort=null;render();return window.scrollTo(0,0)}if(el.dataset.sort!==undefined){let k=Number(el.dataset.sort);state.sort={k,asc:state.sort?.k===k?!state.sort.asc:true};return render()}if(el.dataset.kind){return el.dataset.kind==='m'?detailMaterial(el.dataset.id):detailTask(el.dataset.id)}let act=el.dataset.action;switch(act){case 'reader-filters':showReaderFilters();break;case 'reader-col':showReaderColumn(Number(el.dataset.col));break;case 'reader-col-apply':applyReaderColumn(Number(el.dataset.col),el.dataset.value);break;case 'reader-clear':Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.page=1;$('#modal').close();render();break;case 'bulk-photos':showBulkPhotos();break;case 'bulk-photos-confirm':await uploadBulkPhotos();break;case 'pending-ac-report':showPendingACReport();break;case 'supply-status-report':showSupplyStatusReport(el.dataset.supplyStatus);break;case 'supply-donut':openDonutStatus(e,el);break;case 'overdue-report':showOverdueReport();break;case 'overdue-download-all':downloadOverdue();break;case 'overdue-download-services':downloadOverdue(undefined,'service');break;case 'overdue-download':downloadOverdue(el.dataset.providerKey,el.dataset.overdueKind);break;case 'overdue-copy':await copyOverdue(el.dataset.providerKey,el.dataset.overdueKind);break;case 'pickup-report':showPickupReport();break;case 'pickup-generate':generatePickupReport();break;case 'pickup-copy':await copyPickupReport(el.dataset.providerKey,el.dataset.cutoff);break;case 'upcoming-deliveries':showUpcomingDeliveries();break;case 'upcoming-copy':await copyUpcomingDelivery(el.dataset.providerKey,el.dataset.upcomingKind);break;case 'upcoming-register':await registerUpcomingDelivery(el.dataset.providerKey,el.dataset.upcomingKind,el.dataset.upcomingSignature,el);break;case 'pickup-uncovered-report':showPickupUncovered(el.dataset.providerKey);break;case 'pickup-uncovered-copy':await copyPickupUncovered(el.dataset.providerKey);break;case 'pickup-request-toggle':await setPickupRequest(el.dataset.providerKey,el.dataset.cutoff||'',el.dataset.markAction,el);break;case 'pickup-bulk':showBulkPickupReport();break;case 'pickup-bulk-preview':previewBulkPickup();break;case 'pickup-bulk-save':await saveBulkPickup(el);break;case 'pid-list':await showPIDList(el.dataset.pidPo);break;case 'pid-upload':await uploadPID(el.dataset.pidPo);break;case 'pid-open':await openPID(el.dataset.pidPo,el.dataset.pidKey);break;case 'pid-delete':await deletePID(el.dataset.pidPo,el.dataset.pidKey);break;case 'ac-list':await showACList();break;case 'ac-pdf':await openAC(el.dataset.ac);break;case 'ac-upload':showACUpload(el.dataset.ac||'');break;case 'ac-files':await selectACFiles();break;case 'ac-upload-confirm':await uploadACFiles();break;case 'ac-positions':openACPositions(el.dataset.ac);break;case 'theme':{let t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('controlObraTheme',t)}catch{}break}case 'config':configDialog();break;case 'close':$('#modal').close();pendingImport=null;break;case 'import':if(canOnlineEdit())$('#file').click();break;case 'confirmimport':if(pendingImport){await commit(pendingImport);pendingImport=null;$('#modal').close();toast('Importación finalizada');}break;case 'archive-export':exportMaterialArchive();break;case 'reload':await loadCloud();toast('Datos actualizados');break;case 'sync':showSync();break;case 'syncnow':await synchronize();showSync();break;case 'vaultlock':await lockVault();break;case 'vaultremove':await removeVault();break;case 'viewphoto':await viewPhoto(el.dataset.path,el.dataset.op);break;case 'returnmat':detailMaterial(el.dataset.mid);break;case 'dropop':await removeOperation(el.dataset.op);showSync();break;case 'rebaseop':await reviewOperation(el.dataset.op,false);showSync();break;case 'photosonly':await reviewOperation(el.dataset.op,true);showSync();break;case 'logout':await lockVault();break;case 'alerts':Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.filters.suministros.status='Prioritarias';switchTab('suministros');break;case 'backpo':state.po='';render();break;case 'po-scope':{let p=state.po,key=el.dataset.scope;if(!p||!PO_SCOPES[key])break;Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.filters.suministros.scope_po=p;state.filters.suministros.po_scope=key;state.view='table';switchTab('suministros');break}case 'po-clear-scope':state.filters.suministros.po_scope='';state.filters.suministros.scope_po='';state.page=1;render();break;case 'po-materials':case 'location-materials':{let p=state.po;Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.filters.suministros.scope_po=p;state.filters.suministros.destination=el.dataset.destination||'';state.view='table';switchTab('suministros');break}case 'bulk-destination':bulkDestination();break;case 'clear':Object.keys(state.filters[state.tab]).forEach(k=>state.filters[state.tab][k]='');state.page=1;render();break;case 'prev':state.page=Math.max(1,state.page-1);render();break;case 'next':state.page++;render();break;case 'view':state.view=state.view==='table'?'indicators':'table';render();break;case 'export':if(!readerView())exportCsv();break;case 'newtask':break}}catch(err){toast(err.message)}});
document.addEventListener('change',e=>{let k=e.target.dataset.f;if(k){state.filters[state.tab][k]=e.target.value;if(state.tab==='suministros'&&k==='po')state.filters.suministros.destination='';state.page=1;render()}});
document.addEventListener('input',e=>{if(e.target.dataset.f==='q'){state.filters[state.tab].q=e.target.value;state.page=1;let pos=e.target.selectionStart;render();let x=$('[data-f=q]');x.focus();x.setSelectionRange(pos,pos)}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-kind],[data-po][tabindex]')){e.preventDefault();e.target.click()}});
document.addEventListener('submit',async e=>{e.preventDefault();let form=e.target,f=Object.fromEntries(new FormData(form));let submit=form.querySelector('button');submit.disabled=true;try{if(form.id==='vaultSetup'){await setupVault(f.pass,f.repeat);$('#modal').close();toast('Modo sin conexión habilitado');return}if(form.id==='vaultUnlock'){await unlockVault(f.pass);$('#modal').close();toast('Copia local desbloqueada');if(navigator.onLine)restoreTabSession();return}if(form.id==='photoForm'){await submitEvidence(form,f);return}if(form.id==='login'){if(!vaultReady)throw Error('Esperá a que se verifique el almacenamiento local.');if(restoringSession)throw Error('Esperá a que termine la reconexión.');if(vaultMeta&&!vaultKey)throw Error('Primero desbloqueá la copia local o borrala desde Configuración.');if(state.mode==='local'&&!confirm('La vista local se reemplazará por los datos del servidor. ¿Continuar?'))return;let candidate={...PROJECT_CONFIG};if(vault&&candidate.url!==vault.identity.url)throw Error('La copia offline pertenece a otro proyecto.');config=candidate;let result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.email,password:f.password})},null);let token=result.access_token;let members=await request('/rest/v1/obra_usuarios?select=role',{method:'GET'},token);if(!members?.length||!['admin','lector'].includes(members[0].role))throw Error('Tu cuenta no está autorizada para este proyecto.');if(vault&&(vault.identity.url!==config.url||vault.identity.userId!==result.user.id))throw Error('Esta copia local pertenece a otra cuenta o proyecto.');state.session={token,email:result.user.email||f.email,userId:result.user.id,role:members[0].role,refresh:result.refresh_token,expires:Date.now()+Number(result.expires_in||3600)*1000};try{await loadCloud()}catch(err){state.session=vault?{...vault.identity,token:null}:null;if(!vault){state.mode=config.url?'locked':'demo';state.data={materials:[],tasks:[]};render()}clearTabSession();throw err}try{localStorage.setItem('controlObraConfig',JSON.stringify(config))}catch{}rememberTabSession=!!f.remember;saveTabSession();$('#modal').close();toast('Sesión iniciada');if(operationQueue.length)synchronize().catch(e=>toast(e.message));return}let data=structuredClone(state.data),id=form.dataset.id;if(form.id==='bulkDestination'){if(!canOnlineEdit())throw Error('No autorizado');let ids=new Set(filterMS().map(m=>m.id));if(!ids.size)throw Error('Sin posiciones');if(!confirm('¿Asignar '+normalizedDestination(f.destination)+' a '+ids.size+' posiciones filtradas?'))return;for(let m of data.materials)if(ids.has(m.id))m.destinationOverride=normalizedDestination(f.destination);await commit(data);$('#modal').close();toast('Destinos asignados');return}if(form.id==='matEdit'){let m=data.materials.find(m=>m.id===id);if(f.confirmDestination||normalizedDestination(f.destination)!==destination(m))m.destinationOverride=normalizedDestination(f.destination);for(let [i,k] of [[25,'location'],[22,'acstatus'],[26,'billing'],[20,'delivery'],[28,'remito'],[24,'comments']]){if(i===22&&String(m.a[i]??'')===f[k])continue;m.a[i]=f[k];m.edited=[...new Set([...(m.edited||[]),i])]}await commit(data);detailMaterial(id);toast('Cambios guardados')}else if(form.id==='receiptForm'){await submitEvidence(form,f)}else if(form.id==='taskEdit'){let t=data.tasks.find(t=>t.id===id);if(!f[2].trim())throw Error('Indicá el tema');if(!t){t={id:'t-'+newId(),row:Math.max(1,...data.tasks.map(t=>t.row))+1,a:Array(12).fill('')};data.tasks.push(t)}let p=f.parent;let seen=new Set([t.id]);while(p){if(seen.has(p))throw Error('La relación generaría un ciclo');seen.add(p);p=data.tasks.find(x=>x.id===p)?.parent}for(let i=0;i<12;i++)t.a[i]=f[i]??'';t.parent=f.parent||null;t.edited=true;await commit(data);detailTask(t.id);toast('Gestión guardada')}}catch(err){toast(err.message)}finally{submit.disabled=false}});

/* Offline receiver 2.0. Only the app shell is cached by the service worker.
   Project data and pending evidence are opt-in and encrypted at rest. */
let vaultMeta=null,vaultKey=null,vault=null,cloudBase=null,operationQueue=[],syncing=false,queueBusy=false,syncError='',vaultReady=false,previewUrl=null;
const BUCKET='obra-evidencias',MAXPHOTO=15*1024*1024,VDB='control-obra-v2';
const connectionOK=()=>!!state.session?.token&&navigator.onLine;
const webCrypto=()=>!!globalThis.crypto?.subtle&&!!globalThis.indexedDB;
function idb(){return new Promise((res,rej)=>{let r=indexedDB.open(VDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('private');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function vaultStore(mode,record){let db=await idb();return new Promise((res,rej)=>{let tx=db.transaction('private',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('private'),r=mode==='get'?store.get('vault'):mode==='delete'?store.delete('vault'):store.put(record,'vault');let result; r.onsuccess=()=>result=r.result;tx.oncomplete=()=>{db.close();res(result)};tx.onabort=tx.onerror=()=>{db.close();rej(tx.error||r.error||Error('No se pudo acceder al almacenamiento local'))}})}
async function deriveKey(pass,salt){let key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(salt),iterations:300000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
let saveSerial=Promise.resolve();
async function persistVault(){if(!vaultKey||!vault)return false;let key=vaultKey,salt=vaultMeta.salt,identity=structuredClone(vault.identity),base=structuredClone(cloudBase||vault.base),queue=structuredClone(operationQueue),version=state.version;let save=async()=>{let iv=crypto.getRandomValues(new Uint8Array(12));let payload={identity,base,queue,version};let cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(payload)));let record={salt,iv:Array.from(iv),cipher,format:1};await vaultStore('put',record);vaultMeta=record;vault=payload;return true};let p=saveSerial.catch(()=>{}).then(save);saveSerial=p;return p}
async function setupVault(pass,repeat){if(!vaultReady)throw Error('Esperá a que se verifique el almacenamiento local.');if(!webCrypto())throw Error('Necesitás un navegador moderno y HTTPS para guardar localmente.');if(!connectionOK()||state.mode!=='cloud')throw Error('Iniciá sesión con conexión antes de activar el modo offline.');if(vaultMeta)throw Error('Ya existe una copia local: desbloqueala o eliminála.');if(pass.length<10||pass!==repeat)throw Error('Usá una frase de al menos 10 caracteres y repetila exactamente.');if(!cloudBase)cloudBase=structuredClone(state.data);let salt=crypto.getRandomValues(new Uint8Array(16));let key=await deriveKey(pass,salt);vaultKey=key;vaultMeta={salt:Array.from(salt)};vault={identity:{url:config.url,userId:state.session.userId,email:state.session.email,role:state.session.role},base:cloudBase,queue:operationQueue};try{await persistVault()}catch(e){vaultKey=null;vaultMeta=null;vault=null;throw e}try{await navigator.storage?.persist?.()}catch{}render()}
async function unlockVault(pass){if(!vaultMeta)throw Error('No hay una copia local guardada.');let key=await deriveKey(pass,vaultMeta.salt),payload;try{let plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(vaultMeta.iv)},key,vaultMeta.cipher);payload=JSON.parse(new TextDecoder().decode(plain))}catch{throw Error('No se pudo desbloquear: revisá la frase de acceso.')}if(!payload.identity||!Array.isArray(payload.queue)||!Array.isArray(payload.base?.materials)||!Array.isArray(payload.base?.tasks))throw Error('Copia local incompatible.');if(config.url!==payload.identity.url)throw Error('El proyecto de la copia local no coincide con la configuración.');vaultKey=key;vault=payload;cloudBase=payload.base;operationQueue=payload.queue;state.version=payload.version;state.mode='cloud';state.session={...payload.identity,token:null};rebuildView();render()}
async function lockVault(){if(syncing||queueBusy||state.busy||pidBusy)throw Error('Esperá a que termine la operación.');if(operationQueue.length&&!vaultKey){if(!confirm('Hay operaciones no guardadas de forma duradera. Si cerrás se perderán. ¿Cerrar igualmente?'))return}else if(vaultKey&&vault){await persistVault()}acDocs.clear();acDocsLoaded=false;acFiles=[];vaultKey=null;vault=null;cloudBase=null;operationQueue=[];syncError='';if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}clearTabSession();state.session=null;state.mode=config.url?'locked':'demo';state.data=config.url?{materials:[],tasks:[]}:demo();state.po='';Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.page=1;state.sort=null;$('#modal').close();render();toast('Sesión cerrada. Copia local bloqueada.')}
async function removeVault(){if(syncing||queueBusy||state.busy)throw Error('Esperá a que termine la operación.');if(!confirm('Se eliminará la copia local de este dispositivo, incluidas recepciones y fotos aún no sincronizadas. Los datos del servidor no se borran. ¿Continuar?'))return;await saveSerial.catch(()=>{});await vaultStore('delete');vaultMeta=null;vaultKey=null;vault=null;operationQueue=[];syncError='';if(state.mode==='cloud'&&!state.session?.token){clearTabSession();state.session=null;state.mode=config.url?'locked':'demo';state.data=config.url?{materials:[],tasks:[]}:demo();cloudBase=null}else if(cloudBase)state.data=structuredClone(cloudBase);$('#modal').close();render();toast('Copia local eliminada')}
function exportMaterialArchive(){if(!canOnlineEdit())return;let url=URL.createObjectURL(new Blob([JSON.stringify(state.data.materialArchive||[],null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='historial_privado_suministros.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function importSummary(){let last=state.data.imports?.at(-1);return last?'<div class="importline"><span>Última actualización del Excel</span><b>'+esc(last.file)+'</b><span>'+esc(new Date(last.at).toLocaleString('es-AR'))+' · '+last.rows+' posiciones</span></div>'+(state.data.materialArchive?.length&&canOnlineEdit()?'<div class="importline"><span>'+state.data.materialArchive.length+' registros históricos fuera del listado vigente</span>'+btn('archive-export','Descargar historial privado')+'</div>':''):''}
function syncBanner(){let pending=operationQueue.length,offline=!connectionOK();return '<div class="sync-banner '+(offline||pending?'sync-warn':'')+'"><div class="sync-disc"></div><div><b>'+(offline?'Modo sin conexión':pending?'Cambios pendientes de sincronizar':'Conectado a Supabase')+'</b><small>'+(pending?pending+' operación(es) · '+(vaultKey?'guardadas en este equipo':'solo en memoria; activá modo offline')+(syncError?' · Revisar cola':''):vaultKey?'Copia local cifrada habilitada':offline?'Iniciá sesión para sincronizar':'Activá el modo offline para trabajar sin señal')+'</small></div><button class="secondary" data-action="sync">Ver sincronización</button></div>'}
function loginForm(){return '<form id="login"><div class="login-fields">'+field('Correo','email',vault?.identity.email||readTabSession()?.email||'','email','required autocomplete="username"')+field('Contraseña','password','','password','required autocomplete="current-password"')+'</div><label class="session-check"><input type="checkbox" name="remember" value="yes" checked> Mantener sesión al recargar esta pestaña</label><p class="private-note">Acceso exclusivo para usuarios autorizados. No se guarda tu contraseña; al terminar, cerrá sesión si compartís el equipo.</p><div class="actions"><button class="primary">Iniciar sesión</button></div></form>'}
function configDialog(){let logged=state.mode==='cloud'&&state.session?.token,unlocked=!!vaultKey;let login=loginForm();
let local=vaultMeta?(unlocked?'<p>Modo offline habilitado. '+operationQueue.length+' operaciones pendientes en este dispositivo.</p>'+btn('vaultlock','Bloquear copia local')+btn('vaultremove','Eliminar copia local','dangerbtn'):'<p>Existe una copia local cifrada. Desbloqueala con tu frase de acceso antes de usarla o reconectar.</p><form id="vaultUnlock">'+field('Frase de acceso local','pass','','password','required autocomplete="off"')+'<div class="actions"><button class="primary">Desbloquear sin conexión</button>'+btn('vaultremove','Eliminar copia local','dangerbtn')+'</div></form>'):(logged?'<p>Habilitá una copia local cifrada solo en un dispositivo propio y autorizado por la empresa. Usá una frase distinta de la contraseña de Supabase.</p><form id="vaultSetup"><div class="formgrid">'+field('Frase local (mín. 10 caracteres)','pass','','password','required minlength="10" autocomplete="new-password"')+field('Repetir frase','repeat','','password','required minlength="10" autocomplete="new-password"')+'</div><p class="private-note">Si la olvidás no se puede recuperar la cola local. El navegador puede eliminar almacenamiento si se borra su historial o faltan recursos.</p><div class="actions"><button class="primary">Habilitar modo offline</button></div></form>':'<p>Conectá Supabase primero para habilitar el modo offline.</p>');
dialog('Cuenta y conexión','Configuración de acceso y trabajo en campo',(logged?'<p>Sesión de <b>'+esc(state.session.email)+'</b> · '+esc(state.session.role)+'</p>'+btn('logout','Cerrar sesión','dangerbtn'):vaultMeta&&!unlocked?'':login)+'<h3>Trabajo sin señal</h3>'+local+'<p class="private-note">Para abrir sin señal, usá la URL HTTPS publicada después de haberla abierto con conexión. La vista previa HTML no tiene service worker.</p>')}
function showSync(){let body='<p><b>'+operationQueue.length+'</b> operaciones pendientes. '+(connectionOK()?'Con sesión disponible.':'Sin sesión en línea o sin señal.')+'</p><p class="private-note">'+(vaultKey?'Copia local cifrada activa.':'La cola no está guardada de forma duradera. Activá modo offline en Configuración antes de salir a campo.')+'</p>';
if(syncError)body+='<div class="notice"><b>Último intento:</b> '+esc(syncError)+'</div>';body+='<div class="actions">'+(connectionOK()&&!syncing?btn('syncnow','⇄ Sincronizar ahora','primary'):'')+btn('config','⚙ Configuración')+'</div>';
body+=operationQueue.map((o,i)=>'<div class="queued-item"><div><b>'+esc(o.label)+'</b><small>'+esc(o.receipt?'Recepción · '+fmt(o.receipt.qty)+' · Remito '+o.receipt.remito:'Solo evidencia')+' · '+o.photos.length+' foto(s)</small><small>'+esc(o.error||'Pendiente de envío')+'</small>'+(i===0&&o.receipt&&o.error&&connectionOK()?'<div class="actions"><button class="secondary" data-action="rebaseop" data-op="'+esc(o.id)+'">Confirmar cantidad adicional</button>'+(o.photos.length?'<button class="secondary" data-action="photosonly" data-op="'+esc(o.id)+'">Guardar solo fotos</button>':'')+'</div>':'')+'</div><button class="dangerbtn" data-action="dropop" data-op="'+esc(o.id)+'">Quitar</button></div>').join('');dialog('Sincronización','Recepciones y fotos en espera',body)}
function photoInputs(){return '<div class="photo-inputs full"><label class="field">Foto del material (cámara o archivo)<input type="file" name="materialPhoto" accept="image/*" capture="environment"></label><label class="field">O seleccionar de galería<input type="file" name="materialGallery" accept="image/*"></label><label class="field">Foto del remito (cámara o archivo)<input type="file" name="remitoPhoto" accept="image/*" capture="environment"></label><label class="field">O seleccionar de galería<input type="file" name="remitoGallery" accept="image/*"></label><small>Hasta 15 MB por foto. Podés seleccionar fotos de cámara o galería; si querés más fotos, agregalas después desde la ficha.</small></div>'}
function attachmentSection(m){let items=m.attachments||[];let h='<h3>Fotos del material y remitos</h3>';if(items.length)h+='<div class="photo-grid">'+items.map(x=>'<button class="evidence-card" data-action="viewphoto" data-path="'+esc(x.path||'')+'" data-op="'+esc(x.id)+'"><span class="photo-icon">'+(x.kind==='remito'?'▤':'▧')+'</span><b>'+esc(x.kind==='remito'?'Remito':'Material')+'</b><small>'+esc(x.name)+'</small><small>'+esc(displayDate(x.date))+' · '+(x.queued?'Pendiente de sincronizar':'Disponible')+'</small></button>').join('')+'</div>';else h+='<p class="muted">Todavía no se registraron fotos desde la página.</p>';
if(canEdit()&&active(m))h+='<form id="photoForm" data-id="'+esc(m.id)+'"><div class="formgrid">'+photoInputs()+field('Remito (opcional)','remito',m.a[28]||'')+field('Fecha','date',today(),'date','required')+area('Observaciones','note','')+'</div><div class="actions"><button class="primary">Adjuntar fotos sin modificar cantidad</button></div></form>';return h}
const photoTypes={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif','image/avif':'avif'};
function dataURL(file){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(r.error);r.readAsDataURL(file)})}
async function photosFrom(f,mid,oid){let list=[];for(let [key,kind] of [['materialPhoto','material'],['materialGallery','material'],['remitoPhoto','remito'],['remitoGallery','remito']]){let file=f[key];if(!file||!file.size)continue;let mime=file.type.toLowerCase();if(!mime&&/\.hei[cf]$/i.test(file.name))mime=file.name.toLowerCase().endsWith('.heic')?'image/heic':'image/heif';if(!photoTypes[mime])throw Error('Formato de foto no compatible. Usá JPG, PNG, WEBP, HEIC o AVIF.');if(file.size>MAXPHOTO)throw Error('La foto supera 15 MB. Reducí su tamaño antes de cargar.');let id=newId();list.push({id,kind,name:file.name||kind+'.'+photoTypes[mime],type:mime,path:mid+'/'+oid+'/'+id+'.'+photoTypes[mime],encoded:await dataURL(file)})}return list}
function operationPresent(data,op){let m=data.materials.find(x=>x.id===op.mid);return !!m&&(op.receipt?m.receipts?.some(r=>r.opId===op.id):(m.attachments||[]).some(a=>a.opId===op.id))}
function applyOperation(data,op,{queued=false,local=false}={}){if(operationPresent(data,op))return false;let m=data.materials.find(m=>m.id===op.mid);if(!m||!active(m))throw Error('El material no existe o fue anulado.');if(op.receipt){if(op.baseReceived!==undefined&&Math.abs(num(m.a[18])-op.baseReceived)>1e-8)throw Error('El recibido acumulado cambió desde la carga. Revisá si esta entrega ya está incluida en el Excel u otro dispositivo.');let q=Number(op.receipt.qty);if(!(q>0)||q>pending(m)+1e-9)throw Error('La cantidad pendiente cambió: quedan '+fmt(pending(m))+' y la recepción es de '+fmt(q)+'. Revisá antes de sincronizar.');m.receipts??=[];m.receipts.push({...op.receipt,opId:op.id,queued});m.a[18]=Math.round((num(m.a[18])+q)*1e8)/1e8;m.a[19]=pending(m);if(stock(m)&&m.a[19]===0){m.a[22]='En obra';m.edited=[...new Set([...(m.edited||[]),22])]}m.a[28]=op.receipt.remito;m.edited=[...new Set([...(m.edited||[]),28])]}
m.attachments??=[];for(let p of op.photos){let {encoded,...meta}=p;m.attachments.push({...meta,opId:op.id,date:op.date,remito:op.remito,note:op.note,queued,...(local?{encoded}: {})})}return true}
function rebuildView(){if(!cloudBase)return;state.data=structuredClone(cloudBase);for(let op of operationQueue){try{applyOperation(state.data,op,{queued:true})}catch(e){op.error=e.message}}}
async function submitEvidence(form,f){if(!canEdit())throw Error('No tenés permiso de edición.');if(queueBusy||syncing||state.busy)throw Error('Hay una operación en curso. Esperá un momento.');queueBusy=true;let mid=form.dataset.id,m=state.data.materials.find(m=>m.id===mid),isReceipt=form.id==='receiptForm';try{if(!m||!active(m))throw Error('Material inexistente o anulado');let id=newId(),q=Number(f.qty),remito=String(f.remito||'').trim(),d=f.date;if(isReceipt){if(!(q>0)||q>pending(m)+1e-9)throw Error('Cantidad inválida o superior al pendiente');if(!remito)throw Error('Indicá el remito');if(m.receipts?.some(r=>r.remito===remito&&r.date===d&&r.qty===q)&&!confirm('Ya existe una recepción idéntica. ¿Registrar otra?'))return}let photos=await photosFrom(f,mid,id);if(!isReceipt&&!photos.length)throw Error('Seleccioná al menos una foto.');let op={id,mid,baseReceived:num(m.a[18]),label:String(m.a[14]||'Material'),date:d,remito,note:String(f.note||''),photos,receipt:isReceipt?{date:d,qty:q,remito,note:String(f.note||'')}:null};if(state.mode!=='cloud'){let data=structuredClone(state.data);applyOperation(data,op,{local:true});await originalCommit(data);detailMaterial(mid);toast('Guardado en vista temporal; no se envía al servidor');return}if(!connectionOK()&&!vaultKey)throw Error('Sin conexión: habilitá previamente el modo offline para no perder los datos.');if(!cloudBase)cloudBase=structuredClone(state.data);operationQueue.push(op);try{if(vaultKey)await persistVault()}catch(e){operationQueue.pop();throw Error('No se pudo guardar en este dispositivo. Liberá espacio e intentá de nuevo.')}rebuildView();render();detailMaterial(mid);toast(vaultKey?'Recepción/fotos guardadas en este equipo':'Operación preparada para subir');}finally{queueBusy=false}if(connectionOK()){await synchronize();if($('#modal').open&&state.session)detailMaterial(mid)}}
async function reviewOperation(id,photosOnly){if(!connectionOK()||syncing||queueBusy)throw Error('Necesitás conexión y una sesión activa.');let op=operationQueue[0];if(!op||op.id!==id||!op.receipt)throw Error('Revisá primero la operación inicial de la cola.');await fetchCloudBase();if(operationPresent(cloudBase,op)){await synchronize();return}let m=cloudBase.materials.find(m=>m.id===op.mid);if(!m||!active(m))throw Error('Material no disponible.');let message=photosOnly?'Se registrarán solo las fotos: no se sumará la cantidad. Confirmá que esta entrega ya se contabilizó.':'Actualmente hay '+fmt(num(m.a[18]))+' recibido(s) y quedan '+fmt(pending(m))+' pendientes. Confirmá que estas '+fmt(op.receipt.qty)+' unidades son adicionales y NO están incluidas en el recibido actual.';if(!confirm(message))return;if(photosOnly&&!op.photos.length)throw Error('No hay fotos para conservar.');if(!photosOnly&&op.receipt.qty>pending(m)+1e-9)throw Error('La cantidad es superior al pendiente actual.');let old=structuredClone(op);if(photosOnly)op.receipt=null;op.baseReceived=num(m.a[18]);op.error='';syncError='';try{if(vaultKey)await persistVault()}catch(e){operationQueue[0]=old;throw e}rebuildView();render();await synchronize()}
async function removeOperation(id){if(syncing||queueBusy)throw Error('Esperá a que termine la sincronización.');if(!confirm('¿Quitar esta operación pendiente? Se perderán sus fotos locales y no se sumará su cantidad.'))return;let old=operationQueue;operationQueue=old.filter(o=>o.id!==id);syncError='';try{if(vaultKey)await persistVault()}catch(e){operationQueue=old;throw e}rebuildView();render()}
let refreshInFlight=null;
async function ensureSession(){let s=state.session;if(!s?.token||!navigator.onLine)throw Error('Sin sesión en línea. Reconectá desde Configuración.');if(s.expires&&Date.now()>s.expires-60000){if(!refreshInFlight)refreshInFlight=(async()=>{try{let j=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:s.refresh})},null);if(state.session!==s)throw Error('La sesión cambió');s.token=j.access_token;s.refresh=j.refresh_token;s.expires=Date.now()+Number(j.expires_in||3600)*1000;saveTabSession()}catch(e){if(state.session===s){s.token=null;clearTabSession()}throw Error('No se pudo renovar la sesión. Volvé a iniciar sesión sin borrar la copia local.')}finally{refreshInFlight=null}})();await refreshInFlight}return s}
async function fetchCloudBase(){await ensureSession();let rows=await request('/rest/v1/obra_estado?id=eq.1&select=version,data');if(!rows?.length)throw Error('No tenés acceso al proyecto o falta ejecutar SQL.');if(!Array.isArray(rows[0].data.materials)||!Array.isArray(rows[0].data.tasks))throw Error('Formato incompatible');cloudBase=rows[0].data;state.version=rows[0].version;state.mode='cloud';if(vault) vault.identity.role=state.session.role}
async function loadCloud(){await fetchCloudBase();rebuildView();if(vaultKey)await persistVault().catch(()=>toast('No se pudo actualizar la copia offline.'));render()}
async function commit(data){if(state.mode==='cloud'){if(!canOnlineEdit())throw Error('Sincronizá las recepciones y recuperá conexión antes de editar o importar.');await ensureSession()}await originalCommit(data);if(state.mode==='cloud'){cloudBase=structuredClone(state.data);if(vaultKey)await persistVault().catch(()=>toast('Guardado en Supabase; no se pudo actualizar la copia offline.'))}}
function objectPath(path){return path.split('/').map(encodeURIComponent).join('/')}
async function uploadPhoto(p){await ensureSession();let blob=await (await fetch(p.encoded)).blob();let r=await fetch(config.url+'/storage/v1/object/'+BUCKET+'/'+objectPath(p.path),{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+state.session.token,'Content-Type':p.type,'x-upsert':'true'},body:blob,signal:AbortSignal.timeout(60000)});if(!r.ok){let j=await r.json().catch(()=>({}));throw Error(j.message||j.error||'Falló la carga de foto ('+r.status+')') }}
async function synchronize(){if(syncing||queueBusy||state.busy||!connectionOK()||!operationQueue.length)return;syncing=true;syncError='';try{while(operationQueue.length){let op=operationQueue[0],done=false;try{for(let attempt=0;attempt<3&&!done;attempt++){await fetchCloudBase();if(operationPresent(cloudBase,op)){done=true;break}let next=structuredClone(cloudBase);applyOperation(next,op);for(let p of op.photos)await uploadPhoto(p);let r=await request('/rest/v1/obra_estado?id=eq.1&version=eq.'+state.version,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data:next,version:state.version+1})});if(r?.length){state.version=r[0].version;cloudBase=r[0].data;done=true}}if(!done)throw Error('Conflicto de actualización. Volvé a intentar.');operationQueue.shift();if(vaultKey){try{await persistVault()}catch(e){operationQueue.unshift(op);throw Error('Datos enviados, pero no se pudo actualizar la cola local. Se reintentará sin duplicar.')}}}catch(e){op.error=e.message;syncError=e.message;if(vaultKey)await persistVault().catch(()=>{});break}}rebuildView();render();if(syncError)toast('Pendiente: '+syncError);else toast('Todo sincronizado correctamente')}finally{syncing=false;render()}}
async function viewPhoto(path,id){let photo=null,owner=null;for(let m of state.data.materials){let a=(m.attachments||[]).find(x=>x.id===id&&x.path===path);if(a){photo=a;owner=m;break}}if(!photo)throw Error('Foto no encontrada');let local=photo.encoded||operationQueue.flatMap(o=>o.photos).find(p=>p.id===id)?.encoded,blob;if(local)blob=await(await fetch(local)).blob();else{await ensureSession();let r=await fetch(config.url+'/storage/v1/object/authenticated/'+BUCKET+'/'+objectPath(path),{headers:{apikey:config.key,Authorization:'Bearer '+state.session.token},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('No se pudo descargar la foto privada.');blob=await r.blob()}if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(blob);let name=photo.name||'foto';dialog(photo.kind==='remito'?'Foto del remito':'Foto del material',owner.a[14],'<img class="evidence-preview" src="'+esc(previewUrl)+'" alt="'+esc(name)+'"><p>'+esc(photo.note||'')+'</p><p>Remito: '+esc(photo.remito||'—')+' · '+esc(displayDate(photo.date))+'</p><div class="actions"><a class="secondary" download="'+esc(name)+'" href="'+esc(previewUrl)+'">Descargar foto</a><button class="secondary" data-action="returnmat" data-mid="'+esc(owner.id)+'">Volver al material</button></div>')}
$('#modal').addEventListener('close',()=>{if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}});
window.addEventListener('online',()=>{if(state.mode==='locked'&&readTabSession())restoreTabSession();render();if(operationQueue.length)synchronize();else if(state.mode==='cloud'&&connectionOK()&&!state.busy)loadCloud().catch(e=>toast(e.message))});
window.addEventListener('offline',()=>render());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&operationQueue.length&&connectionOK())synchronize()});
window.addEventListener('beforeunload',e=>{if(operationQueue.length&&!vaultKey){e.preventDefault();e.returnValue=''}});
setInterval(()=>{if(document.visibilityState==='visible'&&operationQueue.length&&connectionOK()&&!/cantidad pendiente cambió|recibido acumulado cambió|anulado|no tenés acceso|permiso/i.test(syncError))synchronize()},20000);

if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
/* AC document center — private bucket, one current PDF per unique commercial AC. */
const AC_BUCKET='obra-ac-pdf',MAXACPDF=15*1024*1024;
let acDocs=new Set(),acDocsLoaded=false,acDocError='',acFiles=[],acDocsBusy=false,acUploadTarget='';
function acGroups(){let map=new Map;for(let m of state.data.materials.filter(issuedAC)){let n=String(m.a[11]).trim();if(!map.has(n))map.set(n,[]);map.get(n).push(m)}return [...map].sort((a,b)=>a[0].localeCompare(b[0],'es',{numeric:true}))}
function acLink(n){n=String(n).trim();return '<button type="button" class="ac-link" data-action="ac-pdf" data-ac="'+esc(n)+'">'+esc(n)+' <span aria-hidden="true">↗</span></button>'}
function docAdmin(){return state.mode==='cloud'&&connectionOK()&&state.session.role==='admin'}
function acKnown(n){return acGroups().some(([a])=>a===n)}
async function listACDocs(){if(!connectionOK()||state.mode!=='cloud'){acDocsLoaded=false;return}await ensureSession();let docs=new Set;for(let offset=0;;offset+=100){let r=await request('/storage/v1/object/list/'+AC_BUCKET,{method:'POST',body:JSON.stringify({prefix:'',limit:100,offset,sortBy:{column:'name',order:'asc'}})});if(!Array.isArray(r))throw Error('No se pudo consultar la documentación de AC');for(let f of r){let m=String(f.name||'').match(/^(\d+)\.pdf$/i);if(m)docs.add(m[1])}if(r.length<100)break}acDocs=docs;acDocsLoaded=true;acDocError=''}
function acListRows(search=''){let q=norm(search);let gs=acGroups().filter(([n,a])=>!q||norm(n+' '+a.map(m=>[m.a[23],m.a[0],m.a[14]].join(' ')).join(' ')).includes(q));return gs.length?'<div class="ac-list">'+gs.map(([n,a])=>'<div class="ac-row"><div class="ac-main">'+acLink(n)+'<small>'+esc(uniq(a.map(m=>m.a[23])).join(' · ')||'Sin proveedor')+'</small><small>PO '+esc(uniq(a.map(m=>poLabel(m.a[0]))).join(', '))+'</small></div><div class="ac-count"><b>'+a.length+'</b><small>posiciones</small></div><div class="ac-count"><b class="green">'+a.filter(complete).length+'</b><small>recibidas</small></div><div class="ac-count"><b class="amber">'+a.filter(m=>!complete(m)).length+'</b><small>pendientes</small></div><div class="ac-row-actions"><span class="badge '+(acDocsLoaded&&acDocs.has(n)?'green':'muted')+'">'+(acDocsLoaded?(acDocs.has(n)?'PDF disponible':'Sin PDF'):'PDF sin verificar')+'</span><button class="secondary" data-action="ac-positions" data-ac="'+esc(n)+'">Ver ítems</button></div></div>').join('')+'</div>':'<div class="empty">No hay AC que coincidan.</div>'}
function renderACList(){dialog('AC emitidas',acGroups().length+' órdenes de compra únicas','<div class="actions">'+(docAdmin()?btn('ac-upload','↑ Cargar PDFs de AC','primary'):'')+'</div><p class="private-note">Tocá el número de AC para ver su PDF. Usá Ver ítems para consultar sus posiciones.</p>'+(acDocError?'<div class="notice">'+esc(acDocError)+'</div>':'')+'<input id="acSearch" type="search" placeholder="Buscar AC, proveedor, PO o material…"><div id="acRows">'+acListRows()+'</div>')}
async function showACList(){acDocs=new Set();acDocsLoaded=false;acDocError='';renderACList();if(state.mode!=='cloud'||!connectionOK())return;try{await listACDocs()}catch(e){acDocError='No se pudieron consultar los PDFs. Comprobá que se haya ejecutado la actualización SQL V4 y que tengas conexión.'}if($('#modal').open&&$('#acSearch')){let q=$('#acSearch').value;renderACList();$('#acSearch').value=q;$('#acRows').innerHTML=acListRows(q)}}
function openACPositions(n){if(!acKnown(n))throw Error('La AC no está en la planilla.');Object.keys(state.filters.suministros).forEach(k=>state.filters.suministros[k]='');state.filters.suministros.ac=n;state.filters.suministros.status='Con AC';state.view='table';$('#modal').close();switchTab('suministros')}
function showACUpload(n=''){if(!docAdmin())throw Error('Solo un administrador conectado puede cargar los PDFs.');if(n&&!acKnown(n))throw Error('AC no encontrada.');acFiles=[];acUploadTarget=n;dialog('Cargar PDFs de órdenes de compra',n?'AC '+n:'Documentación privada','<p>Seleccioná uno o varios PDF. Si el nombre contiene un número de una AC existente se vincula automáticamente; si no, elegí la AC manualmente.</p><label class="field">Archivos PDF (máx. 15 MB cada uno)<input id="acFileInput" type="file" accept="application/pdf,.pdf" '+(n?'':'multiple')+'></label><div id="acFileMapping"></div><div class="actions">'+btn('ac-upload-confirm','Guardar PDFs','primary')+btn('ac-list','Volver al listado')+'</div><p class="private-note">Solo se admite una versión vigente del PDF por AC. Al reemplazarla se pide confirmación. No se publican archivos en GitHub.</p>')}
function inferAC(filename){let parts=String(filename).match(/\d+/g)||[];let known=new Set(acGroups().map(([n])=>n)),c=[...new Set(parts.filter(n=>known.has(n)))];return c.length===1?c[0]:''}
async function selectACFiles(){let input=$('#acFileInput');let chosen=Array.from(input.files||[]);if(!chosen.length)return;if(chosen.length>30){input.value='';throw Error('Cargá como máximo 30 PDFs a la vez.')}let seen=[];for(let f of chosen){let header=new TextDecoder().decode(await f.slice(0,1024).arrayBuffer());if(!f.size||f.size>MAXACPDF||!f.name.toLowerCase().endsWith('.pdf')||!header.includes('%PDF-'))throw Error('PDF inválido o superior a 15 MB: '+f.name);seen.push({file:f,ac:acUploadTarget||inferAC(f.name)})}acFiles=seen;let opts=acGroups().map(([n])=>n);$('#acFileMapping').innerHTML=acFiles.map((x,i)=>'<div class="ac-upload-row"><div><b>'+esc(x.file.name)+'</b><small>'+Math.ceil(x.file.size/1024)+' KB</small></div><select data-ac-map="'+i+'" aria-label="AC asociada"><option value="">Seleccioná AC</option>'+opts.map(n=>'<option value="'+esc(n)+'" '+(n===x.ac?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></div>').join('')}
async function uploadACFiles(){if(acDocsBusy||!docAdmin())throw Error('Necesitás una sesión de administrador activa.');if(!acFiles.length)throw Error('Seleccioná los archivos PDF.');let list=[...acFiles];if(list.some(x=>!acKnown(x.ac)))throw Error('Asociá cada PDF con una AC válida.');if(new Set(list.map(x=>x.ac)).size!==list.length)throw Error('Hay más de un PDF asociado a la misma AC. Elegí uno.');acDocsBusy=true;try{await listACDocs();let replacements=list.filter(x=>acDocs.has(x.ac));if(replacements.length&&!confirm('Se reemplazará el PDF vigente de '+replacements.length+' AC. ¿Continuar?'))return;let failures=[],ok=0;for(let x of list){try{await ensureSession();let r=await fetch(config.url+'/storage/v1/object/'+AC_BUCKET+'/'+encodeURIComponent(x.ac+'.pdf'),{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+state.session.token,'Content-Type':'application/pdf','x-upsert':'true'},body:x.file,signal:AbortSignal.timeout(60000)});if(!r.ok){let j=await r.json().catch(()=>({}));throw Error(j.message||j.error||'HTTP '+r.status)}ok++;acDocs.add(x.ac)}catch(e){failures.push(x.ac+': '+e.message)}}if(failures.length){dialog('Resultado de carga',ok+' PDF guardados · '+failures.length+' fallidos','<p>'+failures.map(esc).join('</p><p>')+'</p>'+btn('ac-upload','Volver a cargar','primary')+btn('ac-list','Ver AC'));return}toast(ok+' PDF guardado(s)');await showACList()}finally{acFiles=[];acDocsBusy=false}}
async function openAC(n){n=String(n??'').trim();if(!acKnown(n))throw Error('AC no encontrada.');if(state.mode!=='cloud'||!connectionOK()){dialog('AC '+n,'Documento de compra','<p>El PDF privado se consulta con sesión iniciada y conexión. Podés consultar las posiciones aun sin señal.</p><button class="secondary" data-action="ac-positions" data-ac="'+esc(n)+'">Ver ítems</button>'+btn('ac-list','Volver al listado'));return}await ensureSession();let r=await fetch(config.url+'/storage/v1/object/authenticated/'+AC_BUCKET+'/'+encodeURIComponent(n+'.pdf'),{headers:{apikey:config.key,Authorization:'Bearer '+state.session.token},signal:AbortSignal.timeout(30000)});if(!r.ok){dialog('AC '+n,'Documento de compra','<p>No hay PDF disponible o no se pudo acceder. '+(docAdmin()?'Podés adjuntarlo a continuación.':'Consultá al administrador.')+'</p><div class="actions">'+(docAdmin()?'<button class="primary" data-action="ac-upload" data-ac="'+esc(n)+'">Adjuntar PDF</button>':'')+'<button class="secondary" data-action="ac-positions" data-ac="'+esc(n)+'">Ver ítems</button>'+btn('ac-list','Volver al listado')+'</div>');return}let blob=await r.blob();if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));dialog('AC '+n,'PDF privado','<div class="actions"><a class="primary pdf-open" href="'+esc(previewUrl)+'" target="_blank" rel="noopener noreferrer">Abrir PDF</a><a class="secondary" download="'+esc(n+'.pdf')+'" href="'+esc(previewUrl)+'">Descargar</a><button class="secondary" data-action="ac-positions" data-ac="'+esc(n)+'">Ver ítems</button>'+(docAdmin()?'<button class="secondary" data-action="ac-upload" data-ac="'+esc(n)+'">Reemplazar PDF</button>':'')+btn('ac-list','Volver al listado')+'</div><iframe class="ac-pdf-frame" title="Vista previa PDF de AC" src="'+esc(previewUrl)+'"></iframe><p class="private-note">Si tu celular no muestra la vista previa, usá Abrir PDF o Descargar.</p>')}
document.addEventListener('input',e=>{if(e.target.id==='acSearch')$('#acRows').innerHTML=acListRows(e.target.value)});
document.addEventListener('change',e=>{if(e.target.id==='acFileInput')selectACFiles().catch(err=>{acFiles=[];$('#acFileMapping').innerHTML='';toast(err.message)});if(e.target.dataset.acMap!==undefined&&acFiles[Number(e.target.dataset.acMap)])acFiles[Number(e.target.dataset.acMap)].ac=e.target.value});

/* V4.2: keep a session within the tab, never the password, and revalidate before loading data. */
const TAB_SESSION_KEY='controlObraTabSessionV1';
let rememberTabSession=false,restoringSession=false;
function readTabSession(){try{let j=JSON.parse(sessionStorage.getItem(TAB_SESSION_KEY)||'null');return j&&j.url===config.url&&typeof j.token==='string'&&typeof j.refresh==='string'&&typeof j.userId==='string'?j:null}catch{return null}}
function clearTabSession(){try{sessionStorage.removeItem(TAB_SESSION_KEY)}catch{}rememberTabSession=false}
function saveTabSession(){if(!rememberTabSession||!state.session?.token){clearTabSession();return}try{let {token,refresh,email,userId,expires}=state.session;sessionStorage.setItem(TAB_SESSION_KEY,JSON.stringify({url:config.url,token,refresh,email,userId,expires}))}catch{}}
async function restoreTabSession(){if(restoringSession||!vaultReady||!navigator.onLine||vaultMeta&&!vaultKey)return false;let saved=readTabSession();if(!saved)return false;if(vault&&vault.identity.userId!==saved.userId){clearTabSession();return false}restoringSession=true;rememberTabSession=true;if(!vaultKey){state.mode='restoring';render()}try{state.session={token:saved.token,refresh:saved.refresh,email:saved.email,userId:saved.userId,expires:saved.expires,role:'lector'};await ensureSession();let user=await request('/auth/v1/user');if(user.id!==saved.userId)throw Error('Cuenta no válida');let members=await request('/rest/v1/obra_usuarios?select=role');if(!members?.length||!['admin','lector'].includes(members[0].role))throw Error('Usuario sin permiso para esta obra');state.session.role=members[0].role;state.session.email=user.email||saved.email;await loadCloud();saveTabSession();if(operationQueue.length)synchronize().catch(e=>toast(e.message));return true}catch(e){clearTabSession();if(vaultKey&&vault){state.session={...vault.identity,token:null};state.mode='cloud';rebuildView()}else{state.session=null;cloudBase=null;state.data={materials:[],tasks:[]};state.mode='locked'}render();return false}finally{restoringSession=false}}
async function boot(){state.mode=config.url?'restoring':'demo';if(config.url)state.data={materials:[],tasks:[]};render();if(webCrypto()){try{vaultMeta=await vaultStore('get')||null}catch{vaultMeta=null}}vaultReady=true;if(!config.url){render();return}if(vaultMeta&&!vaultKey){state.mode='locked';render();return}if(!navigator.onLine||!readTabSession()){state.mode='locked';render();return}await restoreTabSession()}
/* V4.10: private photo package import. No project records or photo bytes in the public repository. */
let bulkPhotos=[],bulkPhotoBusy=false,thumbEpoch=0,thumbUrls=[];
function clearPhotoThumbs(){thumbEpoch++;for(let u of thumbUrls)URL.revokeObjectURL(u);thumbUrls=[]}
async function loadPhotoThumbs(){
 const epoch=thumbEpoch;
 for(let el of Array.from($('#modalBody').querySelectorAll('.evidence-card[data-action="viewphoto"]'))){
  if(epoch!==thumbEpoch||!el.isConnected||!$('#modal').open)return;
  const id=el.dataset.op,path=el.dataset.path,session=state.session;
  const photo=state.data.materials.flatMap(m=>m.attachments||[]).find(p=>p.id===id&&p.path===path);
  if(!photo)continue;
  try{
   const local=photo.encoded||operationQueue.flatMap(o=>o.photos).find(p=>p.id===id)?.encoded;
   let blob;
   if(local)blob=await(await fetch(local)).blob();
   else{if(!connectionOK())continue;await ensureSession();const r=await fetch(config.url+'/storage/v1/object/authenticated/'+BUCKET+'/'+objectPath(path),{headers:{apikey:config.key,Authorization:'Bearer '+state.session.token},signal:AbortSignal.timeout(20000)});if(!r.ok)continue;blob=await r.blob()}
   if(epoch!==thumbEpoch||!el.isConnected||!$('#modal').open||state.session!==session)return;
   const url=URL.createObjectURL(blob);thumbUrls.push(url);const img=document.createElement('img');img.className='evidence-thumb';img.alt='Foto adjunta';img.src=url;img.onerror=()=>img.remove();el.prepend(img);
  }catch{}
 }
}
function bulkPhotoMaterial(data,x){
 const matches=data.materials.filter(m=>materialKey(m.materialId)===x.materialId);
 if(matches.length!==1||!active(matches[0]))return null;
 const m=matches[0];if(norm(m.a[14])!==norm(x.description))return null;
 if(String(x.sap||'').trim()&&String(m.a[13]||'').trim()&&String(x.sap).trim()!==String(m.a[13]).trim())return null;
 return m;
}
function bulkPhotoId(x){return 'excel-'+x.sha256}
function bulkPhotoExists(m,x){return (m.attachments||[]).some(p=>p.id===bulkPhotoId(x)||p.sha256===x.sha256)}
function showBulkPhotos(){
 if(!docAdmin()||!canOnlineEdit()||state.busy||queueBusy)throw Error('Necesitás una sesión de administrador conectada y sin operaciones pendientes.');
 bulkPhotos=[];dialog('Importar fotos existentes','Vinculación por ID MATERIAL','<p>Seleccioná el ZIP privado preparado con las fotos del Excel. No modifica cantidades, remitos ni recepciones.</p><label class="field">Paquete de fotos <input type="file" id="bulkPhotoFile" accept=".zip"></label><div id="bulkPhotoReview"></div><div class="actions"><button class="primary" data-action="bulk-photos-confirm" id="bulkPhotoConfirm" disabled>Guardar fotos en Supabase</button></div><p class="private-note">Los archivos se guardan en el espacio privado de evidencias. No se publican en GitHub.</p>');
}
async function readBulkPhotoFile(){
 const input=$('#bulkPhotoFile'),file=input.files[0],review=$('#bulkPhotoReview'),button=$('#bulkPhotoConfirm');
 bulkPhotos=[];button.disabled=true;review.textContent='Verificando archivos y materiales…';
 if(!file){review.textContent='';return}
 if(!file.size||file.size>100*1024*1024)throw Error('ZIP vacío o mayor de 100 MB.');
 const get=await unzip(await file.arrayBuffer()),raw=await get('manifest.json');if(!raw)throw Error('Seleccioná el ZIP de fotos vinculadas, no el ZIP original.');
 const man=JSON.parse(raw);if(man.format!=='control-obra-fotos-v1'||!Array.isArray(man.items)||!man.items.length||man.items.length>300)throw Error('Paquete de fotos inválido.');
 let list=[],seen=new Set(),cached=new Map(),total=0;
 for(const x of man.items){
  if(!/^MAT-\d+$/.test(x.materialId)||!/^([0-9a-f]{64})$/.test(x.sha256)||x.file!=='fotos/'+x.sha256+'.jpg'||typeof x.name!=='string'||typeof x.description!=='string'||x.name.length>255)throw Error('Entrada de foto inválida.');
  const key=x.materialId+'/'+x.sha256;if(seen.has(key))continue;seen.add(key);
  let bytes=cached.get(x.file);
  if(!bytes){bytes=await get(x.file,true);if(!bytes||bytes.length<3||bytes.length>MAXPHOTO||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)throw Error('Foto JPG inválida o mayor a 15 MB.');total+=bytes.length;if(total>120*1024*1024)throw Error('Paquete descomprimido demasiado grande.');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==x.sha256)throw Error('Una foto no coincide con el paquete.');cached.set(x.file,bytes)}
  list.push({...x,blob:new Blob([bytes],{type:'image/jpeg'})});
 }
 if(!input.isConnected)return;
 bulkPhotos=list;
 const matched=list.filter(x=>{let m=bulkPhotoMaterial(state.data,x);return m&&!bulkPhotoExists(m,x)}),already=list.filter(x=>{let m=bulkPhotoMaterial(state.data,x);return m&&bulkPhotoExists(m,x)}),skipped=list.filter(x=>!bulkPhotoMaterial(state.data,x));
 review.innerHTML='<div class="notice"><b>'+matched.length+' fotos por vincular · '+new Set(matched.map(x=>x.materialId)).size+' materiales</b></div><p>'+already.length+' ya registradas · '+skipped.length+' sin coincidencia segura (no se importarán).</p><div class="bulk-list">'+[...matched,...skipped].map(x=>'<div><b>'+esc(x.materialId)+' · '+esc(x.field)+'</b><small>'+esc(x.description)+' · '+esc(x.name)+'</small>'+(!bulkPhotoMaterial(state.data,x)?'<small class="muted">No coincide con el material vigente</small>':'')+'</div>').join('')+'</div>';button.disabled=!matched.length;
}
async function uploadBulkPhotos(){
 if(!docAdmin()||!canOnlineEdit()||state.busy||queueBusy||bulkPhotoBusy||!bulkPhotos.length)throw Error('No se puede iniciar la carga en este momento.');
 if(!confirm('¿Guardar las fotos coincidentes en Supabase? No se modificarán las cantidades ni se eliminarán adjuntos.'))return;
 const list=[...bulkPhotos];state.busy=true;bulkPhotoBusy=true;const session=state.session;let ok=0,already=0,skipped=0,failures=[];
 dialog('Guardando fotos','No cierres esta pestaña','<p id="bulkProgress">Verificando datos vigentes…</p>');$('#modalBody [data-action="close"]').disabled=true;
 try{
  await fetchCloudBase();const next=structuredClone(cloudBase);
  for(const x of list){
   if(state.session!==session)throw Error('La sesión cambió.');
   const m=bulkPhotoMaterial(next,x);if(!m){skipped++;continue}if(bulkPhotoExists(m,x)){already++;continue}
   $('#bulkProgress').textContent='Procesando '+(ok+already+skipped+failures.length+1)+' de '+list.length+'…';
   const id=bulkPhotoId(x),path=m.id+'/excel/'+x.sha256+'.jpg';
   try{
    await ensureSession();const r=await fetch(config.url+'/storage/v1/object/'+BUCKET+'/'+objectPath(path),{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+state.session.token,'Content-Type':'image/jpeg','x-upsert':'true'},body:x.blob,signal:AbortSignal.timeout(60000)});if(!r.ok){let j=await r.json().catch(()=>({}));throw Error(j.message||j.error||'HTTP '+r.status)}
    m.attachments??=[];m.attachments.push({id,kind:'material',name:x.name,type:'image/jpeg',path,sha256:x.sha256,opId:id,date:today(),remito:'',note:'Foto importada del Excel ('+x.field+'). Fecha de incorporación al sistema, no de recepción.',queued:false});ok++;
   }catch(e){failures.push(x.materialId+': '+e.message)}
  }
  if(ok){
   $('#bulkProgress').textContent='Guardando los vínculos en la base…';
   const r=await request('/rest/v1/obra_estado?id=eq.1&version=eq.'+state.version,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({data:next,version:state.version+1})});
   if(!r?.length)throw Error('Los datos cambiaron durante la carga. Volvé a cargar el mismo ZIP para vincular las fotos sin duplicar.');
   state.version=r[0].version;cloudBase=r[0].data;rebuildView();if(vaultKey)await persistVault().catch(()=>toast('Fotos guardadas; no se actualizó la copia offline.'));
  }
  render();bulkPhotos=[];dialog('Resultado de importación',ok+' fotos vinculadas','<p>'+already+' ya existentes · '+skipped+' sin coincidencia · '+failures.length+' con error.</p>'+(failures.length?'<p>'+failures.map(esc).join('<br>')+'</p><p>Podés volver a cargar el mismo paquete sin duplicar las fotos registradas.</p>':'')+btn('close','Finalizar','primary'));
 }catch(e){dialog('Carga no finalizada','No se confirmaron nuevos vínculos','<p>'+esc(e.message)+'</p><p>Volvé a seleccionar el mismo paquete; no se duplicarán las fotos ya registradas.</p>'+btn('close','Cerrar'));}finally{bulkPhotoBusy=false;state.busy=false;render()}
}
document.addEventListener('change',e=>{if(e.target.id==='bulkPhotoFile')readBulkPhotoFile().catch(err=>{bulkPhotos=[];if($('#bulkPhotoReview'))$('#bulkPhotoReview').textContent=err.message;if($('#bulkPhotoConfirm'))$('#bulkPhotoConfirm').disabled=true})});
$('#modal').addEventListener('cancel',e=>{if(bulkPhotoBusy)e.preventDefault()});
$('#modal').addEventListener('close',()=>{clearPhotoThumbs();if(!bulkPhotoBusy)bulkPhotos=[]});
window.addEventListener('beforeunload',e=>{if(bulkPhotoBusy){e.preventDefault();e.returnValue=''}});

let readerRefreshing=false;
async function refreshReader(){
 if(readerRefreshing||!readerView()||!connectionOK()||state.busy||document.visibilityState!=='visible'||$('#modal').open)return;
 readerRefreshing=true;const session=state.session;
 try{await ensureSession();const rows=await request('/rest/v1/obra_estado?id=eq.1&select=version');if(state.session===session&&readerView()&&rows?.length&&rows[0].version!==state.version&&!$('#modal').open)await loadCloud()}catch{}finally{readerRefreshing=false}
}
window.addEventListener('focus',refreshReader);document.addEventListener('visibilitychange',refreshReader);setInterval(refreshReader,60000);
// Documentación privada de alcance por pedido de obra.
const PID_BUCKET='obra-pid-pdf',MAX_PID=25*1024*1024;
let pidBusy=false;
function pidEncode(value){return btoa(String.fromCharCode(...new TextEncoder().encode(value))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function pidDecode(value){return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))}
function pidPrefix(po){return 'po-'+pidEncode(poKey(po))}
function pidFilename(name){return 'f-'+pidEncode(name)+'.pdf'}
function pidKnown(po){return groups(state.data.materials.filter(active)).some(([p])=>p===po)&&po!=='Sin PO'}
function pidButton(po){return po==='Sin PO'?'':'<button type="button" class="secondary" data-action="pid-list" data-pid-po="'+esc(po)+'">▤ Ver P&amp;ID</button>'}
function pidAction(action,po,label,cls='secondary',extra=''){return '<button type="button" class="'+cls+'" data-action="'+action+'" data-pid-po="'+esc(po)+'" '+extra+'>'+label+'</button>'}
async function pidList(po){
 if(!pidKnown(po))throw Error('Pedido de obra no encontrado.');
 const session=state.session;await ensureSession();
 if(state.session!==session)throw Error('La sesión cambió.');
 let docs=[];
 for(let offset=0;;offset+=100){
  const list=await request('/storage/v1/object/list/'+PID_BUCKET,{method:'POST',body:JSON.stringify({prefix:pidPrefix(po),limit:100,offset,sortBy:{column:'name',order:'asc'}})});
  if(!Array.isArray(list))throw Error('No se pudo consultar la documentación.');
  for(const item of list){const match=String(item.name||'').match(/^f-([A-Za-z0-9_-]+)\.pdf$/);if(!match||!item.id)continue;try{const name=pidDecode(match[1]);if(pidFilename(name)===item.name)docs.push({name,key:item.name,bytes:Number(item.metadata?.size)||0})}catch{}}
  if(list.length<100)break;
 }
 if(state.session!==session)throw Error('La sesión cambió.');
 return docs.sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}));
}
async function showPIDList(po){
 if(!pidKnown(po))throw Error('Pedido de obra no encontrado.');
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null}
 const online=state.mode==='cloud'&&connectionOK(),session=state.session;
 dialog('P&ID · PO '+po,'Planos y alcance del pedido',online?'<div id="pidResults">Consultando planos…</div>':'<p>Los planos privados se consultan con sesión iniciada y conexión.</p>');
 const mount=$('#pidResults');if(!mount)return;
 try{const docs=await pidList(po);if(state.session!==session||!$('#modal').open||$('#pidResults')!==mount)return;
 mount.innerHTML=(docAdmin()?'<div class="pid-upload"><label class="field">Adjuntar planos PDF (hasta 25 MB por archivo)<input id="pidFileInput" type="file" accept="application/pdf,.pdf" multiple></label>'+pidAction('pid-upload',po,'↑ Guardar P&amp;ID','primary')+'<small id="pidProgress" role="status"></small></div>':'')+
 (docs.length?'<div class="pid-docs">'+docs.map(d=>'<div class="pid-doc"><div><b>'+esc(d.name)+'</b>'+(d.bytes?'<small>'+fmt(d.bytes/1024/1024)+' MB</small>':'')+'</div><div class="pid-doc-actions">'+pidAction('pid-open',po,'Ver PDF ↗','secondary','data-pid-key="'+esc(d.key)+'"')+(docAdmin()?pidAction('pid-delete',po,'Eliminar','dangerbtn','data-pid-key="'+esc(d.key)+'" aria-label="Eliminar '+esc(d.name)+'"'):'')+'</div></div>').join('')+'</div>':'<div class="empty">Todavía no hay P&amp;ID cargados para este pedido.</div>');
 }catch(e){if(state.session===session&&$('#modal').open&&$('#pidResults')===mount)mount.textContent='No se pudieron consultar los planos. '+(docAdmin()?'Verificá la configuración de almacenamiento P&ID y la conexión.':'Consultá al administrador.')}
}
async function uploadPID(po){
 if(pidBusy||!docAdmin()||!pidKnown(po))throw Error('Necesitás una sesión de administrador activa.');
 const input=$('#pidFileInput'),progress=$('#pidProgress'),files=Array.from(input?.files||[]),session=state.session;
 if(!files.length)throw Error('Seleccioná uno o varios PDF.');
 if(files.length>20)throw Error('Seleccioná hasta 20 archivos por carga.');
 const keys=files.map(f=>pidFilename(f.name));
 if(new Set(keys).size!==keys.length)throw Error('Hay archivos con el mismo nombre.');
 pidBusy=true;input.disabled=true;
 try{
  for(const f of files){const header=new TextDecoder().decode(await f.slice(0,1024).arrayBuffer());if(!f.size||f.size>MAX_PID||!f.name.toLowerCase().endsWith('.pdf')||!header.includes('%PDF-')||new TextEncoder().encode(f.name).length>350)throw Error('PDF inválido, nombre demasiado largo o superior a 25 MB: '+f.name)}
  const existing=new Set((await pidList(po)).map(d=>d.key)),duplicates=files.filter((f,i)=>existing.has(keys[i]));
  if(duplicates.length&&!confirm('Se reemplazarán '+duplicates.length+' PDF con el mismo nombre en PO '+po+'. ¿Continuar?'))return;
  let ok=0,failures=[];
  for(let i=0;i<files.length;i++){
   const f=files[i];progress.textContent='Guardando '+(i+1)+' de '+files.length+'…';
   try{await ensureSession();if(state.session!==session||!docAdmin())throw Error('La sesión cambió.');
    const r=await fetch(config.url+'/storage/v1/object/'+PID_BUCKET+'/'+objectPath(pidPrefix(po)+'/'+keys[i]),{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+state.session.token,'Content-Type':'application/pdf','x-upsert':String(existing.has(keys[i])),'cache-control':'no-store'},body:f,signal:AbortSignal.timeout(120000)});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw Error(j.message||j.error||'HTTP '+r.status)}ok++;
   }catch(e){failures.push(f.name+': '+e.message)}
  }
  if(state.session!==session)return;
  if(failures.length){dialog('Resultado de carga','PO '+po+' · '+ok+' guardados · '+failures.length+' fallidos',failures.map(f=>'<p>'+esc(f)+'</p>').join('')+pidAction('pid-list',po,'Volver a P&amp;ID','primary'));return}
  toast(ok+' P&ID guardado(s)');await showPIDList(po);
 }finally{pidBusy=false;if(input.isConnected)input.disabled=false;if(progress.isConnected)progress.textContent=''}
}
async function deletePID(po,key){
 if(pidBusy||!docAdmin()||!pidKnown(po))throw Error('Solo un administrador conectado puede eliminar planos.');
 if(!/^f-[A-Za-z0-9_-]+\.pdf$/.test(key))throw Error('PDF no válido.');
 const name=pidDecode(key.slice(2,-4));if(pidFilename(name)!==key)throw Error('PDF no válido.');
 const session=state.session;
 if(!confirm('¿Eliminar definitivamente este P&ID del PO '+po+'?\n\n'+name+'\n\nNo se puede deshacer desde la página.'))return;
 pidBusy=true;
 try{
  const docs=await pidList(po);
  if(state.session!==session||!docAdmin())throw Error('La sesión cambió.');
  if(!docs.some(d=>d.key===key))throw Error('El PDF ya no está en este pedido. Actualizá el listado.');
  await ensureSession();
  if(state.session!==session||!docAdmin())throw Error('La sesión cambió.');
  await request('/storage/v1/object/'+PID_BUCKET,{method:'DELETE',body:JSON.stringify({prefixes:[pidPrefix(po)+'/'+key]}),signal:AbortSignal.timeout(60000)});
  if(state.session!==session)return;
  const remaining=await pidList(po);
  if(remaining.some(d=>d.key===key))throw Error('El plano sigue en el listado. Verificá los permisos de eliminación en Supabase.');
  await showPIDList(po);
  toast('P&ID eliminado: '+name);
 }finally{pidBusy=false}
}
async function openPID(po,key){
 if(!pidKnown(po)||!/^f-[A-Za-z0-9_-]+\.pdf$/.test(key)||state.mode!=='cloud'||!connectionOK())throw Error('El PDF requiere una sesión activa.');
 const name=pidDecode(key.slice(2,-4));if(pidFilename(name)!==key)throw Error('PDF no válido.');
 const session=state.session;dialog(name,'P&ID · PO '+po,'<div id="pidOpening">Abriendo plano…</div>'+pidAction('pid-list',po,'‹ Volver a P&amp;ID'));
 const mount=$('#pidOpening');
 try{await ensureSession();if(state.session!==session)throw Error('La sesión cambió.');
 const r=await fetch(config.url+'/storage/v1/object/authenticated/'+PID_BUCKET+'/'+objectPath(pidPrefix(po)+'/'+key),{headers:{apikey:config.key,Authorization:'Bearer '+state.session.token},cache:'no-store',signal:AbortSignal.timeout(60000)});
 if(!r.ok)throw Error('No se pudo abrir el PDF.');
 const blob=await r.blob();if(state.session!==session||!$('#modal').open||$('#pidOpening')!==mount)return;
 if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));
 dialog(name,'P&ID · PO '+po,'<div class="actions"><a class="primary pdf-open" href="'+esc(previewUrl)+'" target="_blank" rel="noopener noreferrer">Abrir plano en pantalla completa ↗</a><a class="secondary" download="'+esc(name)+'" href="'+esc(previewUrl)+'">Descargar PDF</a>'+pidAction('pid-list',po,'‹ Volver a P&amp;ID')+'</div><iframe class="ac-pdf-frame pid-frame" title="Vista previa del P&amp;ID" src="'+esc(previewUrl)+'"></iframe>');
 }catch(e){if(state.session===session&&$('#modal').open&&$('#pidOpening')===mount)mount.textContent=e.message}
}
$('#modal').addEventListener('cancel',e=>{if(pidBusy)e.preventDefault()});
window.addEventListener('beforeunload',e=>{if(pidBusy){e.preventDefault();e.returnValue=''}});

// V4.22 · Entregas por proveedor: lectores consultan, administradores exportan.
const OVERDUE_HEADERS=['AC','Posición','Descripción','Diámetro','Unidad','Cantidad pendiente'];
function overdueRows(services=false){
 return state.data.materials.filter(m=>active(m)&&chartStatus(m)===(services?'Servicios vencidos':'Vencido'));
}
function overdueProvider(m){return String(m.a[23]??'').trim().replace(/\s+/g,' ')}
function overdueGroups(rows=overdueRows()){
 const groups=new Map;
 for(const m of rows){const name=overdueProvider(m),key=name.toLocaleLowerCase('es-AR');if(!groups.has(key))groups.set(key,{key,name:name||'Sin proveedor informado',rows:[]});groups.get(key).rows.push(m)}
 const ordered=[...groups.values()].sort((a,b)=>!a.key?1:!b.key?-1:a.name.localeCompare(b.name,'es',{numeric:true}));
 for(const g of ordered)g.rows.sort((a,b)=>String(a.a[11]).localeCompare(String(b.a[11]),'es',{numeric:true})||String(a.a[12]).localeCompare(String(b.a[12]),'es',{numeric:true})||String(a.a[14]).localeCompare(String(b.a[14]),'es'));
 return ordered;
}
function overdueQty(m){if(!(num(m.a[17])>0))return 'Revisar cantidad';return new Intl.NumberFormat('es-AR',{useGrouping:false,maximumFractionDigits:10}).format(pending(m))}
function overdueCells(m){const a=m.a;return [a[11],a[12],a[14],a[15],a[16],overdueQty(m)].map(v=>String(v??'').trim())}
function overdueTable(rows,mail=false,headers=OVERDUE_HEADERS,cells=overdueCells){
 const tdstyle=mail?' style="border:1px solid #aebcc9;padding:6px;text-align:left;font-family:Arial,sans-serif;font-size:12px"':'';
 const thstyle=mail?' style="border:1px solid #aebcc9;padding:6px;text-align:left;background:#e8eef4;color:#172b3b;font-family:Arial,sans-serif;font-size:12px"':'';
 return '<table'+(mail?' style="border-collapse:collapse"':' class="overdue-table"')+'><thead><tr>'+headers.map((h,i)=>'<th'+(h==='Cantidad pendiente'?(mail?thstyle.replace('text-align:left','text-align:center'):' class="overdue-qty"'):thstyle)+'>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(m=>'<tr>'+cells(m).map((v,i)=>'<td'+(headers[i]==='Cantidad pendiente'?(mail?tdstyle.replace('text-align:left','text-align:center'):' class="overdue-qty"'):tdstyle)+'>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function overdueMetric(n){
 if(readerView())return metric('Entregas vencidas',n,'Sin servicios · Ver por proveedor','red','Vencido','!').replace('data-filter="Vencido"','data-action="overdue-report"');
 if(!canEdit())return metric('Entregas vencidas',n,'Posiciones pendientes · sin servicios','red','Vencido','!');
 return '<div class="metric overdue-metric"><button class="overdue-metric-main" data-filter="Vencido"><label>Entregas vencidas</label><span class="symbol">!</span><strong class="red">'+n+'</strong><small>Posiciones pendientes · sin servicios</small></button><button class="overdue-report-btn" data-action="overdue-report">↓ Reclamos por proveedor</button><button class="overdue-report-btn" data-action="pickup-report">Planificar retiro por fecha</button>'+upcomingDeliveryButton()+'</div>';
}
// V4.40 · Private preventive delivery alerts (today through 14 calendar days).
const UPCOMING_DAYS=14;
function upcomingCutoff(){
 const end=new Date(today()+'T00:00:00Z');
 end.setUTCDate(end.getUTCDate()+UPCOMING_DAYS);
 return end.toISOString().slice(0,10);
}
function upcomingDeliveryRows(){
 // Same material scope as overdue: exclude services, cancelled rows, receipts and stock transfers.
 const from=today(),until=upcomingCutoff();
 return state.data.materials.filter(m=>{
  if(!issuedAC(m)||complete(m)||overdueKind(m)==='service')return false;
  const d=pickupDate(m.a[20]);return d&&d>=from&&d<=until;
 });
}
function upcomingDeliveryButton(){
 if(!canEdit())return '';
 const n=upcomingDeliveryRows().length;
 return '<button class="overdue-report-btn upcoming-delivery-btn" data-action="upcoming-deliveries" aria-label="Ver '+n+' entregas próximas en 14 días"><span>◷ Próximos 14 días</span><strong>'+n+'</strong></button>';
}
function upcomingDeliveryGroups(){
 return overdueSections(overdueGroups(upcomingDeliveryRows())).map(g=>{
  const record=g.kind==='material'?pickupRequestRecord(g.key):null,coverage=pickupRequestCoverage(record);
  const rows=g.rows.slice().sort((a,b)=>pickupDate(a.a[20]).localeCompare(pickupDate(b.a[20]))||String(a.a[11]).localeCompare(String(b.a[11]),'es',{numeric:true})||String(a.a[12]).localeCompare(String(b.a[12]),'es',{numeric:true}));
  const uncovered=rows.filter(m=>pickupRequestPositionState(m,record,coverage)!=='requested');
  return {...g,rows,record,uncovered};
 }).sort((a,b)=>pickupDate(a.rows[0].a[20]).localeCompare(pickupDate(b.rows[0].a[20]))||a.name.localeCompare(b.name,'es'));
}
function upcomingDeliveryGroup(key,kind){
 overdueAuthorized();
 const group=upcomingDeliveryGroups().find(g=>g.key===key&&g.kind===kind);
 if(!group)throw Error('Ya no hay entregas próximas para este proveedor. Actualizá el listado.');
 return group;
}
function upcomingSignature(group){
 return JSON.stringify([today(),upcomingCutoff(),group.uncovered.map(m=>[pickupRequestMaterial(m),pending(m),pickupDate(m.a[20])])]);
}
function showUpcomingDeliveries(){
 overdueAuthorized();
 const groups=upcomingDeliveryGroups(),total=groups.reduce((n,g)=>n+g.rows.length,0),uncovered=groups.reduce((n,g)=>n+g.uncovered.length,0);
 dialog('Próximas entregas · 14 días',displayDate(today())+' al '+displayDate(upcomingCutoff())+' inclusive · Solo administración',
 '<div class="pickup-counts upcoming-summary"><div><strong class="amber">'+total+'</strong><small>Próximas entregas</small></div><div><strong class="green">'+(total-uncovered)+'</strong><small>Ya solicitadas</small></div><div><strong class="'+(uncovered?'amber':'muted')+'">'+uncovered+'</strong><small>Por gestionar</small></div></div><p class="muted">Incluye entregas del día y de los próximos 14 días. No incluye vencidas, servicios ni materiales recibidos. Revisá el saldo antes de ampliar una solicitud.</p>'+
 (groups.length?groups.map(g=>{
  const attrs=' data-provider-key="'+esc(g.key)+'" data-upcoming-kind="'+g.kind+'"';
  const buttons=g.uncovered.length?'<button type="button" class="primary" data-action="upcoming-copy"'+attrs+'>Copiar por gestionar ('+g.uncovered.length+')</button>'+(g.kind==='material'&&g.key?'<button type="button" class="secondary" data-action="upcoming-register"'+attrs+' data-upcoming-signature="'+esc(upcomingSignature(g))+'">Marcar enviadas ('+g.uncovered.length+')</button>':''):'';
  const note=g.kind==='unknown'?'<small class="pickup-request-warning">Tipo sin clasificar: verificá el Excel antes de registrar retiro.</small>':'';
  return '<section class="overdue-group"><div class="overdue-group-head"><div><h3>'+esc(g.name)+'</h3><small class="muted">'+g.rows.length+' próximas · '+(g.rows.length-g.uncovered.length)+' solicitadas · '+g.uncovered.length+' por gestionar</small>'+ (g.record?'<small class="muted upcoming-mail-note">Última solicitud: '+esc(displayDate(g.record.requestedOn))+(g.record.cutoff?' · Hasta '+esc(displayDate(g.record.cutoff)):'')+'</small>':'')+note+'</div><div class="overdue-actions">'+buttons+'</div></div><details class="overdue-detail"'+(g.uncovered.length?' open':'')+'><summary>Ver '+g.rows.length+' posiciones</summary><div class="overdue-table-wrap">'+pickupManagedTable(g.rows,g.record)+'</div></details></section>';
 }).join(''):'<div class="empty">No hay entregas pendientes previstas para este período.</div>'));
}
async function copyUpcomingDelivery(key,kind){
 const g=upcomingDeliveryGroup(key,kind);
 if(!g.uncovered.length)throw Error('No hay posiciones próximas por gestionar.');
 return copySupplierTable(g.uncovered,g.name,PICKUP_HEADERS,pickupCells);
}
async function registerUpcomingDelivery(key,kind,signature,button){
 overdueAuthorized();
 if(!canOnlineEdit())throw Error('Conectate y sincronizá antes de registrar la solicitud.');
 if(!key||kind!=='material')throw Error('Seleccioná un proveedor de materiales válido.');
 const g=upcomingDeliveryGroup(key,kind);
 if(!g.uncovered.length||upcomingSignature(g)!==signature)throw Error('El listado cambió. Abrilo nuevamente antes de registrar.');
 button.disabled=true;
 try{
  await commit(pickupRequestData(state.data,key,g.uncovered,upcomingCutoff(),'mark'));
  if($('#modal')?.open&&button.isConnected)showUpcomingDeliveries();
  toast('Solicitud registrada · '+g.name);
 }finally{button.disabled=false}
}
// Refresh the visible count when the day or data changes, without reopening the report.
function refreshUpcomingDeliveryButton(){
 if(!canEdit()||state.tab!=='general'||!state.data?.materials)return;
 const el=$('.upcoming-delivery-btn');
 if(!el)return;
 const n=upcomingDeliveryRows().length;
 const count=el.querySelector('strong');
 if(count&&count.textContent!==String(n)){
  count.textContent=String(n);
  el.setAttribute('aria-label','Ver '+n+' entregas próximas en 14 días');
 }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshUpcomingDeliveryButton()});
window.addEventListener('focus',refreshUpcomingDeliveryButton);
setInterval(refreshUpcomingDeliveryButton,60000);
function overdueAuthorized(){if(!canEdit())throw Error('Este reporte solo está disponible para administradores.')}
// V4.33 · Los servicios se reclaman, pero no se programan para retiro.
function overdueKind(m){
 const t=norm(m.a[1]).replace(/\s+/g,' ');
 if(/^servicios?$/.test(t))return 'service';
 if(/^(material(?:es)?|prefabricad[oa]s?)$/.test(t))return 'material';
 return 'unknown';
}
const OVERDUE_KIND_LABELS={material:'Materiales / prefabricados',service:'Servicios',unknown:'Tipo sin clasificar'};
function overdueSections(groups){
 return groups.flatMap(g=>['material','service','unknown'].map(kind=>({...g,kind,rows:g.rows.filter(m=>overdueKind(m)===kind)})).filter(g=>g.rows.length));
}
function showOverdueReport(services=false){
 if(!canEdit()&&!readerView())throw Error('Iniciá sesión para consultar las entregas vencidas.');
 const admin=canEdit(),groups=overdueGroups(overdueRows(services)),total=groups.reduce((n,g)=>n+g.rows.length,0);
 const sections=overdueSections(groups);
 // Also display providers with a registered request and pending positions not yet overdue.
 // These do not affect the overdue total or the overdue exports.
 if(!services){
  const materialKeys=new Set(sections.filter(g=>g.kind==='material').map(g=>g.key));
  for(const g of pickupGroups()){
   if(materialKeys.has(g.key)||!pickupRequestRecord(g.key))continue;
   if(g.rows.some(m=>pickupRequestPositionState(m,pickupRequestRecord(g.key))!=='unrequested'))sections.push({...g,kind:'material',rows:[]});
  }
 }
 dialog(services?'Servicios vencidos por proveedor':'Entregas vencidas por proveedor',total+' posiciones vencidas · '+groups.length+' proveedores con vencimientos',
 (admin?'<div class="overdue-toolbar">'+(total?btn(services?'overdue-download-services':'overdue-download-all','↓ Descargar todas (CSV)','primary'):'')+(services?'':btn('pickup-bulk','Registrar solicitudes por fecha','secondary'))+'</div>':'')+
 (total?'<p class="muted">'+(services?'Reclamá el cumplimiento de los servicios. No requieren retiro.':'Las vencidas incluyen materiales ya solicitados. La coordinación de retiro no cambia el vencimiento.')+'</p>':'<div class="empty">No hay entregas vencidas.</div>')+
 sections.map(g=>{
 const attrs=' data-provider-key="'+esc(g.key)+'" data-overdue-kind="'+g.kind+'"';
 const note=g.kind==='material'?pickupRequestControl(g.key,g.rows):'<small class="overdue-kind-note">'+(g.kind==='service'?'Servicio · No requiere retiro':'Revisá el campo Tipo del Excel antes de planificar un retiro')+'</small>';
 const extra=g.kind==='material'?pickupExtraDetails(g):'';
 const mainRows=g.kind==='material'?pickupManagedTable(g.rows,pickupRequestRecord(g.key)):overdueTable(g.rows);
 return '<section class="overdue-group"><div class="overdue-group-head"><div><h3>'+esc(g.name)+'</h3><small class="muted">'+esc(OVERDUE_KIND_LABELS[g.kind])+(g.kind==='material'?'':' · '+g.rows.length+' posiciones vencidas')+'</small>'+note+'</div>'+(admin&&g.rows.length?'<div class="overdue-actions"><button class="primary" data-action="overdue-copy"'+attrs+'>Copiar tabla</button><button class="secondary" data-action="overdue-download"'+attrs+'>↓ CSV</button></div>':'')+'</div>'+
 (g.kind==='material'?pickupRequestSummary(g):'')+
 '<details class="overdue-detail" data-section-key="'+esc(g.key+'|'+g.kind)+'"><summary>'+ (g.kind==='material'?'Ver detalle de materiales':'Ver '+(g.kind==='service'?'servicios':'materiales')+' ('+g.rows.length+')')+'</summary>'+
 (g.rows.length?(g.kind==='material'?'<h3 class="pickup-detail-heading">Vencidas ('+g.rows.length+')</h3>':'')+'<div class="overdue-table-wrap">'+mainRows+'</div>':'')+extra+'</details></section>';
 }).join(''));
}
function overdueGroup(key,kind){
 overdueAuthorized();if(!Object.hasOwn(OVERDUE_KIND_LABELS,kind))throw Error('Seleccioná el tipo de posición.');
 const group=overdueSections(overdueGroups(overdueRows(kind==='service'))).find(g=>g.key===key&&g.kind===kind);
 if(!group)throw Error('Ya no hay posiciones vencidas de ese tipo para este proveedor. Actualizá el listado.');
 return group;
}
function overdueCsv(rows){
 const cell=v=>{let x=String(v??'');if(/^\s*[=+\-@]|^[\t\r\n]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 return '\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n');
}
function downloadOverdue(key,kind){
 overdueAuthorized();let rows,filename;
 if(key===undefined){rows=[['Proveedor','Tipo',...OVERDUE_HEADERS],...overdueGroups(overdueRows(kind==='service')).flatMap(g=>g.rows.map(m=>[g.name,m.a[1],...overdueCells(m)]))];filename=(kind==='service'?'Servicios_vencidos_por_proveedor_':'Entregas_vencidas_por_proveedor_')+today()+'.csv'}
 else{let g=overdueGroup(key,kind);rows=[OVERDUE_HEADERS,...g.rows.map(overdueCells)];filename='Entregas_vencidas_'+(g.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100)||'Proveedor')+'_'+kind+'_'+today()+'.csv'}
 if(rows.length===1)throw Error('No hay entregas vencidas.');
 const url=URL.createObjectURL(new Blob([overdueCsv(rows)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function copyOverdue(key,kind){
 const g=overdueGroup(key,kind);
 return copySupplierTable(g.rows,g.name);
}
async function copySupplierTable(rows,name,headers=OVERDUE_HEADERS,cells=overdueCells){
 overdueAuthorized();
 const plain=[headers,...rows.map(cells)].map(r=>r.map(v=>String(v).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n');
 const html=overdueTable(rows,true,headers,cells);
 if(navigator.clipboard?.write&&typeof ClipboardItem==='function'){
  try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})]);toast('Tabla copiada · '+name);return}catch(e){}
 }
 if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(plain);toast('Datos copiados como texto · '+name);return}catch(e){}}
 const t=document.createElement('textarea');t.value=plain;t.setAttribute('readonly','');t.style.cssText='position:fixed;left:-9999px;top:0';$('#modalBody').append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}finally{t.remove()}
 if(!ok)throw Error('No se pudo copiar la tabla. Seleccioná el listado y copialo manualmente.');toast('Datos copiados como texto · '+name);
}

// V4.31 · Preparación de retiros según fecha de compromiso.
const PICKUP_HEADERS=[...OVERDUE_HEADERS,'Fecha comprometida'];
function pickupDate(v){
 const d=date(v);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return '';
 const time=Date.parse(d+'T00:00:00Z');
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===d?d:'';
}
function pickupCandidates(){
 return state.data.materials.filter(m=>issuedAC(m)&&!complete(m)&&overdueProvider(m)&&overdueKind(m)==='material');
}
function pickupGroups(){return overdueGroups(pickupCandidates())}
function pickupSelection(key,cutoff){
 overdueAuthorized();
 if(!pickupDate(cutoff)||pickupDate(cutoff)!==cutoff)throw Error('Seleccioná una fecha límite válida.');
 const group=pickupGroups().find(g=>g.key===key);
 if(!group)throw Error('Seleccioná un proveedor.');
 const rows=group.rows.filter(m=>{const d=pickupDate(m.a[20]);return d&&d<=cutoff});
 return {name:group.name,rows,undated:group.rows.filter(m=>!pickupDate(m.a[20])).length};
}
function pickupCells(m){return [...overdueCells(m),displayDate(m.a[20])]}
function showPickupReport(){
 overdueAuthorized();
 const groups=pickupGroups();
 dialog('Planificar retiro por proveedor','Materiales y prefabricados pendientes con fecha comprometida hasta el día que elijas (inclusive). No incluye servicios.',
 '<div class="pickup-controls"><label>Proveedor<select id="pickupProvider"><option value="">Seleccioná un proveedor</option>'+groups.map(g=>'<option value="'+esc(g.key)+'">'+esc(g.name)+'</option>').join('')+'</select></label><label>Fecha límite de retiro<input type="date" id="pickupCutoff" value="'+today()+'"></label><button type="button" class="primary" data-action="pickup-generate">Generar listado</button></div><div id="pickupResult" aria-live="polite"></div>');
}
function generatePickupReport(){
 overdueAuthorized();
 const key=$('#pickupProvider')?.value||'',cutoff=$('#pickupCutoff')?.value||'';
 const g=pickupSelection(key,cutoff),late=g.rows.filter(m=>pickupDate(m.a[20])<today()).length;
 $('#pickupResult').innerHTML='<div class="pickup-summary"><div><h3>'+esc(g.name)+' · hasta '+esc(displayDate(cutoff))+'</h3><small class="muted">'+g.rows.length+' posiciones · '+late+' ya vencidas · '+(g.rows.length-late)+' con entrega prevista hasta esa fecha</small>'+pickupRequestControl(key,g.rows,cutoff)+'</div>'+(g.rows.length?'<button type="button" class="primary" data-action="pickup-copy" data-provider-key="'+esc(key)+'" data-cutoff="'+esc(cutoff)+'">Copiar tabla para mail</button>':'')+'</div>'+(g.undated?'<p class="muted">'+g.undated+' posiciones sin fecha válida no incluidas; consultalas aparte con el proveedor.</p>':'')+(g.rows.length?'<div class="overdue-table-wrap">'+overdueTable(g.rows,false,PICKUP_HEADERS,pickupCells)+'</div>':'<div class="empty">No hay entregas pendientes con fecha hasta el día seleccionado.</div>');
}
async function copyPickupReport(key,cutoff){
 const g=pickupSelection(key,cutoff);
 if(!g.rows.length)throw Error('No hay posiciones pendientes para copiar.');
 return copySupplierTable(g.rows,g.name,PICKUP_HEADERS,pickupCells);
}
document.addEventListener('change',e=>{
 if(['pickupProvider','pickupCutoff'].includes(e.target.id)&&$('#pickupResult'))$('#pickupResult').innerHTML='';
});

// V4.32 · Coordinación de retiros por proveedor (dato compartido en obra_estado).
function pickupRequestRecords(data=state.data){return Array.isArray(data.pickupRequests)?data.pickupRequests:[]}
function pickupRequestRecord(key,data=state.data){return pickupRequestRecords(data).find(r=>r.providerKey===key)||null}
function pickupRequestMaterial(m){return String(m.materialId||m.id||'')}
// V4.38 · Match the actual recorded IDs and quantities, never infer coverage solely from the date.
function pickupRequestTimeline(record){
 return record?[...(Array.isArray(record.previousRequests)?record.previousRequests:[]),record]:[];
}
function pickupRequestCoverage(record){
 const covered=new Map();
 for(const r of pickupRequestTimeline(record)){
  for(const p of Array.isArray(r.positions)?r.positions:[]){
   if(p.id&&Number.isFinite(Number(p.pending)))covered.set(String(p.id),{pending:Number(p.pending),requestedOn:r.requestedOn,cutoff:r.cutoff});
  }
 }
 return covered;
}
function pickupRequestPositionState(m,record,coverage=pickupRequestCoverage(record)){
 const match=coverage.get(pickupRequestMaterial(m));
 if(!match)return 'unrequested';
 return pending(m)>match.pending+1e-8?'increased':'requested';
}
function pickupRequestUncovered(rows,record){
 const coverage=pickupRequestCoverage(record);
 return rows.filter(m=>pickupRequestPositionState(m,record,coverage)!=='requested').length;
}
function pickupProviderSummary(group,record=pickupRequestRecord(group.key)){
 const coverage=pickupRequestCoverage(record);
 const candidates=pickupCandidates().filter(m=>overdueProvider(m).toLocaleLowerCase('es-AR')===group.key);
 const requested=candidates.filter(m=>pickupRequestPositionState(m,record,coverage)==='requested');
 const overdueRequested=group.rows.filter(m=>pickupRequestPositionState(m,record,coverage)==='requested');
 const overdueIDs=new Set(group.rows.map(pickupRequestMaterial));
 const future=requested.filter(m=>!overdueIDs.has(pickupRequestMaterial(m)));
 const increased=candidates.filter(m=>pickupRequestPositionState(m,record,coverage)==='increased');
 return {total:group.rows.length,requested:requested.length,overdueRequested:overdueRequested.length,uncovered:group.rows.length-overdueRequested.length,future:future.length,increased:increased.length};
}
function pickupRequestSummary(group){
 const x=pickupProviderSummary(group);
 return '<div class="pickup-counts" aria-label="Resumen de coordinación de retiro"><div><strong class="'+(x.total?'red':'muted')+'">'+x.total+'</strong><small>Vencidas</small></div><div><strong class="green">'+x.requested+'</strong><small>Solicitadas pendientes</small><span>'+x.overdueRequested+' vencidas · '+x.future+' no vencidas</span></div><button type="button" class="pickup-count-action" data-action="pickup-uncovered-report" data-provider-key="'+esc(group.key)+'" aria-label="Ver '+x.uncovered+' vencidas por gestionar de '+esc(group.name)+'"><strong class="'+(x.uncovered?'amber':'muted')+'">'+x.uncovered+'</strong><small>Vencidas por gestionar <span aria-hidden="true">›</span></small></button></div>'+
 (x.increased?'<small class="pickup-request-warning pickup-increased">'+x.increased+' posiciones con saldo aumentado desde su solicitud; requieren revisar la cantidad.</small>':'');
}
// V4.39 · Open only overdue materials not fully covered by recorded requests.
function pickupUncoveredGroup(key){
 if(!canEdit()&&!readerView())throw Error('Iniciá sesión para consultar las entregas vencidas.');
 const group=overdueSections(overdueGroups(overdueRows())).find(g=>g.key===key&&g.kind==='material');
 const record=pickupRequestRecord(key),coverage=pickupRequestCoverage(record);
 const name=group?.name||pickupGroups().find(g=>g.key===key)?.name||key;
 const rows=(group?.rows||[]).filter(m=>pickupRequestPositionState(m,record,coverage)!=='requested');
 return {key,name,rows,record,increased:rows.filter(m=>pickupRequestPositionState(m,record,coverage)==='increased').length};
}
function showPickupUncovered(key){
 const g=pickupUncoveredGroup(key);
 dialog('Vencidas por gestionar · '+g.name,g.rows.length+' posiciones pendientes de gestión',
 '<div class="overdue-toolbar">'+btn('overdue-report','‹ Volver a proveedores','secondary')+(canEdit()&&g.rows.length?'<button class="primary" data-action="pickup-uncovered-copy" data-provider-key="'+esc(key)+'">Copiar tabla para mail</button>':'')+'</div>'+
 (g.rows.length?'<p class="muted">Solo posiciones vencidas sin solicitud registrada o con saldo aumentado desde el reclamo anterior.</p>'+
 (g.increased?'<p class="pickup-request-warning">Las posiciones con «Revisar saldo» muestran la cantidad pendiente actual. Confirmá el saldo con el proveedor antes de ampliar el pedido.</p>':'')+
 '<div class="overdue-table-wrap">'+pickupManagedTable(g.rows,g.record)+'</div>':'<div class="empty">No hay posiciones vencidas por gestionar para este proveedor.</div>'));
}
async function copyPickupUncovered(key){
 overdueAuthorized();
 const g=pickupUncoveredGroup(key);
 if(!g.rows.length)throw Error('No hay posiciones vencidas por gestionar.');
 return copySupplierTable(g.rows,g.name,PICKUP_HEADERS,pickupCells);
}
function pickupManagedTable(rows,record){
 const coverage=pickupRequestCoverage(record),labels={requested:'Solicitada',increased:'Revisar saldo',unrequested:'Sin solicitar'};
 return '<table class="overdue-table pickup-managed-table"><thead><tr>'+PICKUP_HEADERS.map(h=>'<th'+(h==='Cantidad pendiente'?' class="overdue-qty"':'')+'>'+esc(h)+'</th>').join('')+'<th>Gestión</th></tr></thead><tbody>'+rows.map(m=>{
  const st=pickupRequestPositionState(m,record,coverage),match=coverage.get(pickupRequestMaterial(m));
  return '<tr>'+pickupCells(m).map((v,i)=>'<td'+(PICKUP_HEADERS[i]==='Cantidad pendiente'?' class="overdue-qty"':'')+'>'+esc(v)+'</td>').join('')+'<td><span class="pickup-row-status '+st+'">'+labels[st]+'</span>'+(match?.requestedOn?'<small class="pickup-row-date">'+esc(displayDate(match.requestedOn))+'</small>':'')+'</td></tr>';
 }).join('')+'</tbody></table>';
}
function pickupRequestControl(key,rows,cutoff=''){
 if(!key)return '';
 const record=pickupRequestRecord(key),uncovered=record?pickupRequestUncovered(rows,record):0,admin=canEdit();
 const attrs=' data-action="pickup-request-toggle" data-provider-key="'+esc(key)+'" data-cutoff="'+esc(cutoff)+'"';
 const label=record?'<span class="pickup-request-badge"><span aria-hidden="true">✓</span> Coordinación de retiro solicitada vía mail</span><small class="muted">Solicitado el '+esc(displayDate(record.requestedOn))+(record.cutoff?' · Compromiso hasta el '+esc(displayDate(record.cutoff))+' inclusive':'')+'</small>':'<span class="pickup-request-unmarked">Sin solicitud registrada</span>';
 const warn=record&&uncovered&&cutoff?'<small class="pickup-request-warning">'+uncovered+' '+(uncovered===1?'posición actual no incluida o con saldo aumentado':'posiciones actuales no incluidas o con saldo aumentado')+' en las solicitudes registradas</small>':'';
 const edit=admin&&(rows.length||record)?'<div class="pickup-request-actions"><button type="button" class="pickup-request-check'+(record?' checked':'')+'" aria-pressed="'+!!record+'"'+attrs+' data-mark-action="'+(record?'clear':'mark')+'" title="'+(record?'Quitar marca de solicitud':'Marcar solicitud enviada por mail')+'"><span aria-hidden="true">'+(record?'✓':'□')+'</span> '+(record?'Quitar tilde':'Marcar solicitada por mail')+'</button>'+(record&&rows.length&&(uncovered||cutoff&&cutoff!==record.cutoff)?'<button type="button" class="pickup-request-check"'+attrs+' data-mark-action="mark">Actualizar solicitud</button>':'')+'</div>':'';
 return '<div class="pickup-request-state">'+label+warn+edit+'</div>';
}
function pickupRequestData(data,key,rows,cutoff,action,requestedOn=today()){
 const out=structuredClone(data),previous=pickupRequestRecord(key,out);
 out.pickupRequests=pickupRequestRecords(out).filter(r=>r.providerKey!==key);
 if(action==='mark'){
  const previousRequests=pickupRequestTimeline(previous).map(({previousRequests,...r})=>r);
  out.pickupRequests.push({providerKey:key,requestedOn,requestedAt:new Date().toISOString(),cutoff:cutoff||'',positions:rows.map(m=>({id:pickupRequestMaterial(m),pending:pending(m)})),previousRequests});
 }else if(action==='clear'&&previous){
  // Clearing deactivates coverage but retains the previous registration for traceability.
  out.pickupRequestArchive=[...(Array.isArray(out.pickupRequestArchive)?out.pickupRequestArchive:[]),{...previous,clearedAt:new Date().toISOString()}];
 }
 return out;
}
async function setPickupRequest(key,cutoff,action,button){
 overdueAuthorized();
 if(!canOnlineEdit())throw Error('Conectate y sincronizá las recepciones antes de registrar la solicitud.');
 if(!key||!['mark','clear'].includes(action))throw Error('Solicitud no válida.');
 if(action==='clear'&&!pickupRequestRecord(key))return;
 const group=action==='clear'?{name:pickupGroups().find(g=>g.key===key)?.name||key,rows:[]}:cutoff?pickupSelection(key,cutoff):overdueGroup(key,'material');
 if(action==='mark'&&!group.rows.length)throw Error('No hay posiciones para registrar.');
 const scroll=$('#modal')?.scrollTop||0;
 button.disabled=true;
 try{
  await commit(pickupRequestData(state.data,key,group.rows,cutoff,action));
  if($('#modal')?.open&&button.isConnected){
   if(cutoff&&$('#pickupProvider')?.value===key&&$('#pickupCutoff')?.value===cutoff)generatePickupReport();
   else if(!cutoff&&!$('#pickupProvider')){showOverdueReport();$('#modal').scrollTop=scroll}
  }
  toast(action==='mark'?'Solicitud registrada · '+group.name:'Marca de solicitud quitada · '+group.name);
 }finally{button.disabled=false}
}

// V4.35 · Registro conjunto y consulta por proveedor.
const DEC22_MAIL_BATCH={requestedOn:'2026-12-22',cutoff:'2027-01-04',names:['ERB SA','F&C SOLUTIONS SAS','Oil Metal','PAIRON S.A.','PROVEMET SA','STRADA S.A','Weisz']};
function pickupBatchKey(name){return norm(name).replace(/[^a-z0-9]/g,'')}
function pickupBatchDefaults(groups){
 const matched=[],unmatched=[];
 for(const name of DEC22_MAIL_BATCH.names){
  const hits=groups.filter(g=>pickupBatchKey(g.name)===pickupBatchKey(name));
  if(hits.length===1)matched.push(hits[0].key);else unmatched.push(name);
 }
 const pending=matched.filter(key=>{const r=pickupRequestRecord(key);return !pickupRequestTimeline(r).some(x=>x.requestedOn===DEC22_MAIL_BATCH.requestedOn&&x.cutoff===DEC22_MAIL_BATCH.cutoff)});
 return {matched,pending,unmatched,initial:pending.length>0||unmatched.length>0};
}
function showBulkPickupReport(){
 overdueAuthorized();
 const groups=pickupGroups(),preset=pickupBatchDefaults(groups);
 const selected=new Set(preset.initial?preset.pending:[]),requestedOn=preset.initial?DEC22_MAIL_BATCH.requestedOn:today(),cutoff=preset.initial?DEC22_MAIL_BATCH.cutoff:today();
 dialog('Registrar solicitudes enviadas por mail','Seleccioná los proveedores y el período que ya solicitaste.',
 '<div class="pickup-bulk" id="pickupBulk"><div class="pickup-controls"><label>Fecha de envío del mail<input type="date" id="bulkRequestedOn" value="'+esc(requestedOn)+'" max="'+today()+'"></label><label>Fecha compromiso hasta (inclusive)<input type="date" id="bulkPickupCutoff" value="'+esc(cutoff)+'"></label></div>'+
 (preset.initial?'<p class="muted">Preparé la selección de los correos indicados del 22/12/2026. Revisá los proveedores y el listado antes de guardar.</p>':'')+
 (preset.initial&&preset.unmatched.length?'<p class="pickup-request-warning">Sin coincidencia única entre proveedores pendientes: '+esc(preset.unmatched.join(', '))+'. Verificá el nombre o el saldo actual.</p>':'')+
 '<div class="bulk-pickup-options">'+groups.map(g=>'<label><input type="checkbox" data-bulk-provider="'+esc(g.key)+'"'+(selected.has(g.key)?' checked':'')+'> <span>'+esc(g.name)+'</span></label>').join('')+'</div><div class="actions"><button type="button" class="primary" data-action="pickup-bulk-preview">Revisar listado</button></div><div id="bulkPickupResult" aria-live="polite"></div></div>');
}
function bulkPickupSelection(keys,requestedOn,cutoff){
 overdueAuthorized();
 if(pickupDate(requestedOn)!==requestedOn||!requestedOn||requestedOn>today())throw Error('Ingresá una fecha de envío válida que no sea futura.');
 if(pickupDate(cutoff)!==cutoff||!cutoff)throw Error('Ingresá una fecha compromiso válida.');
 const selected=[...new Set(keys)];
 if(!selected.length)throw Error('Seleccioná al menos un proveedor.');
 const plans=selected.map(key=>({...pickupSelection(key,cutoff),key}));
 return {requestedOn,cutoff,plans};
}
function bulkPickupRead(){
 const keys=[...document.querySelectorAll('#pickupBulk input[data-bulk-provider]:checked')].map(el=>el.dataset.bulkProvider);
 return bulkPickupSelection(keys,$('#bulkRequestedOn')?.value||'',$('#bulkPickupCutoff')?.value||'');
}
function bulkPickupSignature(batch){
 return JSON.stringify([batch.requestedOn,batch.cutoff,batch.plans.map(g=>[g.key,g.rows.map(m=>[pickupRequestMaterial(m),pending(m)])])]);
}
let bulkPickupReviewed='';
function previewBulkPickup(){
 const batch=bulkPickupRead();
 bulkPickupReviewed=bulkPickupSignature(batch);
 const valid=batch.plans.filter(g=>g.rows.length);
 $('#bulkPickupResult').innerHTML='<div class="pickup-summary"><div><h3>Correos del '+esc(displayDate(batch.requestedOn))+'</h3><small>Compromiso hasta el '+esc(displayDate(batch.cutoff))+' inclusive</small></div></div><div class="overdue-table-wrap"><table class="overdue-table"><thead><tr><th>Proveedor</th><th class="overdue-qty">Posiciones a registrar</th></tr></thead><tbody>'+batch.plans.map(g=>'<tr><td>'+esc(g.name)+'</td><td class="overdue-qty">'+(g.rows.length?g.rows.length:'Sin pendientes; no se registrará')+'</td></tr>').join('')+'</tbody></table></div><p class="muted">El alcance se genera con las posiciones pendientes actuales. No consulta los correos enviados ni modifica cantidades.</p>'+(valid.length?'<button type="button" class="primary" data-action="pickup-bulk-save">Guardar solicitudes de '+valid.length+' proveedor(es)</button>':'');
}
function bulkPickupData(data,batch){
 let out=structuredClone(data);
 for(const g of batch.plans.filter(g=>g.rows.length))out=pickupRequestData(out,g.key,g.rows,batch.cutoff,'mark',batch.requestedOn);
 return out;
}
async function saveBulkPickup(button){
 overdueAuthorized();
 if(!canOnlineEdit())throw Error('Conectate y sincronizá las recepciones antes de registrar las solicitudes.');
 const batch=bulkPickupRead();
 if(bulkPickupSignature(batch)!==bulkPickupReviewed)throw Error('El listado cambió. Revisalo nuevamente antes de guardar.');
 const valid=batch.plans.filter(g=>g.rows.length);
 if(!valid.length)throw Error('No hay posiciones pendientes para registrar.');
 button.disabled=true;
 try{await commit(bulkPickupData(state.data,batch));bulkPickupReviewed='';if($('#modal')?.open&&button.isConnected)showOverdueReport();toast('Solicitudes registradas · '+valid.length+' proveedores')}finally{button.disabled=false}
}
document.addEventListener('change',e=>{
 if(e.target.closest?.('#pickupBulk')&&$('#bulkPickupResult')){bulkPickupReviewed='';$('#bulkPickupResult').innerHTML=''}
});
function pickupExtraDetails(group){
 const r=pickupRequestRecord(group.key);
 if(!r)return '';
 const coverage=pickupRequestCoverage(r),already=new Set(group.rows.map(pickupRequestMaterial));
 const extra=pickupCandidates().filter(m=>overdueProvider(m).toLocaleLowerCase('es-AR')===group.key&&coverage.has(pickupRequestMaterial(m))&&!already.has(pickupRequestMaterial(m)));
 const history=pickupRequestTimeline(r);
 return (extra.length?'<h3 class="pickup-detail-heading">Solicitudes con posiciones aún no vencidas ('+extra.length+')</h3><div class="overdue-table-wrap">'+pickupManagedTable(extra,r)+'</div>':'')+
 (history.length>1?'<details class="pickup-history"><summary>Historial de solicitudes ('+history.length+')</summary><ul>'+history.slice().reverse().map(x=>'<li>'+esc(displayDate(x.requestedOn))+(x.cutoff?' · Compromiso hasta '+esc(displayDate(x.cutoff))+' inclusive':'')+' · '+(Array.isArray(x.positions)?x.positions.length:0)+' posiciones registradas</li>').join('')+'</ul></details>':'');
}

// V4.29 · Pendiente visual de compras y stock.
const SUPPLY_STATUS_QUANTITIES={
 'Recibido':[['Recepción','receipt'],['Cantidad pendiente',19]],
 'Pendiente de SOLPED':[['Cantidad requerida',17]],
 'Pendiente de AC':[['Cantidad requerida',17]],
 'Pendiente de entrega':[['Pendiente / total','pendingRatio']],
 'Pendiente de envío stock':[['Pendiente / total','pendingRatio']]
};
function supplyReceptionView(statusName){return SUPPLY_STATUS_QUANTITIES[statusName].some(([,k])=>k==='receipt'||k==='pendingRatio')}
function supplyStatusHeaders(statusName){
 return ['PO','Descripción del material','Unidad',...SUPPLY_STATUS_QUANTITIES[statusName].map(([label])=>label),...(supplyReceptionView(statusName)?[]:['SP']),'AC'];
}
function pendingACMetric(n){return metric('Pendientes de AC',n,'Posiciones con SOLPED','amber','Pendiente de AC','◷').replace('data-filter="Pendiente de AC"','data-action="pending-ac-report"')}
function receptionConsultMatch(m){return active(m)&&(complete(m)||num(m.a[18])>0)}
function supplyStatusRows(statusName){
 return state.data.materials.filter(m=>active(m)&&(statusName==='Recibido'?receptionConsultMatch(m):statusName==='Pendiente de entrega'?['Pendiente de entrega','Vencido','Servicios vencidos'].includes(chartStatus(m)):chartStatus(m)===statusName)).sort((a,b)=>poLabel(a.a[0]).localeCompare(poLabel(b.a[0]),'es',{numeric:true})||String(a.a[7]??'').localeCompare(String(b.a[7]??''),'es',{numeric:true})||String(a.a[14]??'').localeCompare(String(b.a[14]??''),'es'));
}
function supplyQuantity(value){
 const raw=String(value??'').trim(),q=Number(raw.replace(',','.'));
 return !raw?'—':Number.isFinite(q)?new Intl.NumberFormat('es-AR',{useGrouping:false,maximumFractionDigits:10}).format(q):raw;
}
function supplyReceiptInfo(m){
 const a=m.a,parse=v=>{const raw=String(v??'').trim();return raw?Number(raw.replace(',','.')):NaN},asked=parse(a[17]),received=parse(a[18]);
 const valid=Number.isFinite(asked)&&asked>0&&Number.isFinite(received)&&received>=0;
 return {label:supplyQuantity(a[18])+' / '+supplyQuantity(a[17]),tone:valid?(received>=asked?'green':'red'):'unknown',pct:valid?Math.min(100,Math.max(0,received/asked*100)):0};
}
function supplyPendingInfo(m){
 const a=m.a,asked=Number(String(a[17]??'').trim().replace(',','.')),rawRec=String(a[18]??'').trim(),received=rawRec?Number(rawRec.replace(',','.')):0;
 const valid=Number.isFinite(asked)&&asked>0&&Number.isFinite(received)&&received>=0;
 const left=valid?pending(m):null;
 return {label:supplyQuantity(left)+' / '+supplyQuantity(a[17]),tone:valid?(left>0?'red':'green'):'unknown',pct:valid?Math.min(100,Math.max(0,left/asked*100)):0};
}
function supplyReceiptCell(m,kind='receipt'){
 const isPending=kind==='pendingRatio',r=isPending?supplyPendingInfo(m):supplyReceiptInfo(m);
 const title=r.tone==='unknown'?'Cantidad sin informar o no válida':isPending?(r.tone==='red'?'Cantidad pendiente sobre total pedido':'Sin pendiente'):(r.tone==='green'?'Recepción completa':'Recepción incompleta');
 return '<div class="supply-receipt '+r.tone+'" title="'+title+'" aria-label="'+esc(r.label+' · '+title)+'"><b>'+esc(r.label)+'</b><span class="supply-receipt-track" aria-hidden="true"><span style="width:'+r.pct+'%"></span></span></div>';
}
function supplyStatusCells(m,statusName){
 const a=m.a,p=poLabel(a[0]),qty=SUPPLY_STATUS_QUANTITIES[statusName].map(([,k])=>k==='receipt'?supplyReceiptInfo(m).label:k==='pendingRatio'?supplyPendingInfo(m).label:k===19?(String(a[17]??'').trim()&&Number.isFinite(Number(String(a[17]).replace(',','.')))?supplyQuantity(pending(m)):'—'):supplyQuantity(a[k]));
 return [p==='Sin PO'?p:'PO '+p,a[14],a[16],...qty,...(supplyReceptionView(statusName)?[]:[a[7]]),a[11]].map(v=>String(v??'').trim()||'—');
}
function supplyStatusTableCell(m,statusName,v,i){
 const k=SUPPLY_STATUS_QUANTITIES[statusName][i-3]?.[1],visual=k==='receipt'||k==='pendingRatio';
 return '<td'+(visual?' class="supply-receipt-cell"':k!==undefined?' class="supply-qty"':'')+'>'+(visual?supplyReceiptCell(m,k):esc(v))+'</td>';
}
const SUPPLY_STATUS_COLORS=[['Recibido','#168461'],['Vencido','#c44755'],['Servicios vencidos','#886ab0'],['Pendiente de SOLPED','#9aabb9'],['Pendiente de AC','#ba8f48'],['Pendiente de entrega','#387ea9'],['Pendiente de envío stock','#879f62']];
function supplyStatusSegments(ms){
 let acc=0;
 return SUPPLY_STATUS_COLORS.map(([s,c])=>{const n=ms.filter(m=>chartStatus(m)===s).length,start=acc;acc+=ms.length?n/ms.length*100:0;return {s,c,n,start,end:acc}});
}
function showPendingACReport(){return showSupplyStatusReport('Pendiente de AC')}
function showSupplyStatusReport(statusName){
 if(!canEdit()&&!readerView())throw Error('Iniciá sesión para consultar las posiciones.');
 if(!SUPPLY_STATUS_COLORS.some(([s])=>s===statusName))throw Error('Estado no válido.');
 if(statusName==='Vencido'||statusName==='Servicios vencidos')return showOverdueReport(statusName==='Servicios vencidos');
 const rows=supplyStatusRows(statusName);
 const full=rows.filter(complete).length,late=rows.filter(m=>status(m)==='Vencido').length;
 const title=statusName==='Recibido'?'Recepciones completas y parciales':statusName==='Pendiente de AC'?'Pendientes de AC':statusName;
 const subtitle=rows.length+' posiciones'+(statusName==='Recibido'?' · '+full+' completas · '+(rows.length-full)+' parciales':statusName==='Pendiente de entrega'?' · incluye '+late+' vencidas':statusName==='Pendiente de AC'?' con SOLPED':'');
 dialog(title,subtitle,rows.length?'<div class="overdue-table-wrap"><table class="pending-ac-table' + (supplyReceptionView(statusName)?' reception-table':'') + '"><thead><tr>'+supplyStatusHeaders(statusName).map((h,i)=>'<th'+(i>=3&&i<3+SUPPLY_STATUS_QUANTITIES[statusName].length?' class="supply-qty"':'')+'>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(m=>'<tr>'+supplyStatusCells(m,statusName).map((v,i)=>supplyStatusTableCell(m,statusName,v,i)).join('')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">No hay posiciones en este estado.</div>');
}
function openDonutStatus(e,el){
 if(e.target.closest('.hole'))return;
 const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 if(!r.width||!r.height||Math.hypot(x/(r.width/2),y/(r.height/2))>1)return;
 const angle=(Math.atan2(x,-y)*180/Math.PI+360)%360/3.6;
 const segments=supplyStatusSegments(state.data.materials.filter(active));
 const hit=segments.find(s=>s.n&&angle>=s.start&&angle<s.end);
 if(hit)showSupplyStatusReport(hit.s);
}

boot();
