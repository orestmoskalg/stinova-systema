// Креслення будуються з data.js (та сама модель, що й 3D). Аркуш — A4 впоперек, одиниця SVG = 1 мм паперу.
(()=>{
const M=window.MODEL,P=M.par,D={};M.defs.forEach(d=>D[d.def]=d);
const f=v=>(Math.round(v*100)/100).toLocaleString('uk-UA',{useGrouping:false,maximumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const ID=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const pts=(d,m=ID)=>{const o=[];for(let i=0;i<d.p.length;i+=3)o.push(mul(m,d.p[i],d.p[i+1],d.p[i+2]));return o};
const items=M.inst.map(i=>{const d=D[i.def],p=pts(d,i.m),a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];p.forEach(v=>v.forEach((c,k)=>{a[k]=Math.min(a[k],c);b[k]=Math.max(b[k],c)}));return{i,d,p,a,b,t:d.tag.slice(0,2)}});
const of=(...t)=>items.filter(x=>t.includes(x.t));
const uniq=a=>[...new Set(a.map(v=>Math.round(v*100)/100))].sort((x,y)=>x-y);
// переріз деталі площиною: вісь k = value → відрізки в двох інших координатах
const slice=(p,idx,k,val)=>{const [u,w]=[0,1,2].filter(q=>q!==k),o=[];for(let t=0;t<idx.length;t+=3){const v=[p[idx[t]],p[idx[t+1]],p[idx[t+2]]],c=[];for(let e=0;e<3;e++){const A=v[e],B=v[(e+1)%3],da=A[k]-val,db=B[k]-val;if((da<0)!==(db<0)){const s=da/(da-db);c.push([A[u]+(B[u]-A[u])*s,A[w]+(B[w]-A[w])*s])}}if(c.length===2&&Math.hypot(c[0][0]-c[1][0],c[0][1]-c[1][1])>1e-4)o.push(c)}return o};
// відрізки → замкнені контури
const loops=seg=>{const K=q=>Math.round(q[0]*50)+','+Math.round(q[1]*50),map=new Map();seg.forEach((s,i)=>s.forEach((q,e)=>{const k=K(q);(map.get(k)||map.set(k,[]).get(k)).push([i,e])}));const used=new Set(),out=[];seg.forEach((s,i)=>{if(used.has(i))return;used.add(i);const l=[s[0],s[1]];for(;;){const n=(map.get(K(l[l.length-1]))||[]).find(([j])=>!used.has(j));if(!n)break;used.add(n[0]);l.push(seg[n[0]][1-n[1]])}out.push(l)});return out};

const sheets=[];
class Sheet{constructor(title,scale,note=''){this.o=[];this.title=title;this.scale=scale;this.note=note;sheets.push(this)}
 raw(s){this.o.push(s);return this}
 line(x1,y1,x2,y2,c='l'){return this.raw(`<line class="${c}" x1="${x1.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${x2.toFixed(3)}" y2="${y2.toFixed(3)}"/>`)}
 rect(x,y,w,h,c='b'){return this.raw(`<rect class="${c}" x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${w.toFixed(3)}" height="${h.toFixed(3)}"/>`)}
 circ(x,y,r,c='b'){return this.raw(`<circle class="${c}" cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${r.toFixed(3)}"/>`)}
 text(x,y,s,c='',rot=0){return this.raw(`<text class="${c}" x="${x.toFixed(2)}" y="${y.toFixed(2)}"${rot?` transform="rotate(${rot} ${x.toFixed(2)} ${y.toFixed(2)})"`:''}>${esc(s)}</text>`)}
 tick(x,y){return this.line(x-.9,y+.9,x+.9,y-.9,'k')}
 // горизонтальний розмір між x1 і x2 на висоті y; від yo — виносні лінії
 dh(x1,x2,y,s,yo,side=0){if(yo!==undefined){const e=Math.sign(y-yo)*1.2;this.line(x1,yo+e*.6,x1,y+e,'d').line(x2,yo+e*.6,x2,y+e,'d')}this.line(x1,y,x2,y,'d').tick(x1,y).tick(x2,y);const w=String(s).length*1.75;return Math.abs(x2-x1)<w?(side<0?this.text(Math.min(x1,x2)-1.2,y-.9,s,'e'):this.text(Math.max(x1,x2)+1.2,y-.9,s)):this.text((x1+x2)/2,y-.9,s,'m')}
 dv(y1,y2,x,s,xo){if(xo!==undefined){const e=Math.sign(x-xo)*1.2;this.line(xo+e*.6,y1,x+e,y1,'d').line(xo+e*.6,y2,x+e,y2,'d')}this.line(x,y1,x,y2,'d').tick(x,y1).tick(x,y2);const w=String(s).length*1.75;return Math.abs(y2-y1)<w?this.text(x-.9,Math.min(y1,y2)-1.2,s,'',-90):this.text(x-.9,(y1+y2)/2,s,'m',-90)}
 path(ls,tx,c='b'){return this.raw(`<path class="${c}" fill-rule="evenodd" d="${ls.map(l=>'M'+l.map(q=>tx(q).map(v=>v.toFixed(3)).join(' ')).join('L')+'Z').join('')}"/>`)}
 table(x,y,cols,rows){const W=cols.reduce((s,c)=>s+c[1],0),h=5.2;let cx=x;cols.forEach(([t,w])=>{this.text(cx+1.2,y+3.6,t,'s');cx+=w});this.line(x,y+h,x+W,y+h,'d');rows.forEach((r,i)=>{cx=x;r.forEach((v,j)=>{this.text(cx+1.2,y+h*(i+1)+3.7,v);cx+=cols[j][1]});this.line(x,y+h*(i+2),x+W,y+h*(i+2),'g')});return this}
 svg(n,N){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 297 210" role="img" aria-label="Аркуш ${n}. ${esc(this.title)}"><defs><pattern id="h${n}" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="1.6" class="ha"/></pattern></defs><rect class="paper" width="297" height="210"/><rect class="b" style="fill:none" x="6" y="6" width="285" height="198"/><line class="b" x1="6" y1="192" x2="291" y2="192"/><text class="t" x="10" y="200">${esc(this.title)}</text><text class="e" x="286" y="197.4">Масштаб ${esc(this.scale)}, розміри в мм</text><text class="e s" x="286" y="201.8">Настінна система 1728×2000. Аркуш ${n} з ${N}</text>${this.note?`<text class="s m" x="165" y="200">${esc(this.note)}</text>`:''}${this.o.join('').replace(/class="hat/g,`style="fill:url(#h${n})" class="b hat`)}</svg>`}}

// ---------- 1. Загальний вигляд
{const K=15,s=new Sheet('Загальний вигляд','1:15'),ox=100,oy=181,X=v=>ox+v/K,Z=v=>oy-v/K;
 const boards=of('01','02'),sh=of('03','04'),top=P.zp+P.H;
 s.text(22,12,'Вид спереду','h');
 s.line(X(-1200),oy,X(1150),oy,'b');s.text(X(-1200),oy+3.8,'Підлога');
 [...of('05'),...of('02','01').sort((a,b)=>b.a[1]-a.a[1]),...of('06'),...sh].forEach(x=>s.rect(X(x.a[0]),Z(x.b[2]),(x.b[0]-x.a[0])/K,(x.b[2]-x.a[2])/K,x.t==='05'||x.t==='06'?'bk':'b'));
 const xl=Math.min(...boards.map(b=>b.a[0])),xr=Math.max(...boards.map(b=>b.b[0]));
 s.dh(X(xl),X(xr),Z(top)-5,f(xr-xl),Z(top));
 s.dv(Z(top),Z(P.zp),X(xl)-8,f(P.H),X(xl));s.dv(Z(P.zp),Z(0),X(xl)-8,f(P.zp),X(xl));s.dv(Z(top),Z(0),X(xl)-16,f(top),X(xl)-8);
 const pn=of('01').sort((a,b)=>a.a[0]-b.a[0]);pn.forEach(p=>s.dh(X(p.a[0]),X(p.b[0]),Z(P.zp)+6,f(p.b[0]-p.a[0]),Z(P.zp)));
 const lv=uniq(sh.map(x=>x.b[2]));lv.forEach(v=>{s.line(X(xr)+1,Z(v),X(xr)+15,Z(v),'d');s.text(X(xr)+3,Z(v)-.9,f(v))});
 s.text(X(xr)+1.5,Z(Math.max(...lv))-5.5,'Верх полиць від підлоги','s');
 s.line(X(5),Z(top)-12.2,X(5),Z(top)-9,'b').text(X(5)+1.2,Z(top)-9.4,'A','h');s.line(X(5),Z(P.zp)+9,X(5),Z(P.zp)+12.5,'b').text(X(5)+1.2,Z(P.zp)+12.3,'A','h');
 // розріз
 const bx=262,Y=v=>bx+v/K;s.text(Y(-250),12.5,'Розріз A–A','m h');
 s.rect(Y(0),Z(2560),5,2560/K,'hat');s.line(Y(-620),oy,Y(75),oy,'b');
 const pp=pn[1];s.rect(Y(pp.a[1]),Z(pp.b[2]),(pp.b[1]-pp.a[1])/K,(pp.b[2]-pp.a[2])/K,'b');
 [...of('05'),...of('06')].filter(x=>x.a[0]<5&&x.b[0]>5).forEach(x=>s.path(loops(slice(x.p,x.d.i,0,5.01)),q=>[Y(q[0]),Z(q[1])],'bk'));
 sh.filter(x=>x.a[0]<5.5&&x.b[0]>5.5).forEach(x=>{s.rect(Y(x.a[1]),Z(x.b[2]),(x.b[1]-x.a[1])/K,(x.b[2]-x.a[2])/K,'b dk')});
 const sr=sh.filter(x=>x.a[0]>0).sort((a,b)=>a.a[2]-b.a[2]),desk=sr[0],up=sr[sr.length-1];
 s.dh(Y(desk.a[1]),Y(desk.b[1]),Z(desk.a[2])+12,f(desk.d.W),Z(desk.a[2]));s.dh(Y(desk.a[1]),Y(0),Z(desk.a[2])+19,f(-desk.a[1]),Z(desk.a[2])+12);
 s.dh(Y(up.a[1]),Y(up.b[1]),Z(up.b[2])-5,f(up.d.W),Z(up.b[2]));
 sr.forEach(x=>s.text(Y(x.a[1])-1.2,Z((x.a[2]+x.b[2])/2)+1.1,f(x.d.T),'e'));
 s.text(Y(desk.a[1])-1.2,Z(desk.b[2])-3,'Товщина','e s')}

// ---------- 2. Розмітка стіни
{const K=15,s=new Sheet('Розмітка стіни','1:15'),ox=112,oy=181.5,X=v=>ox+v/K,Z=v=>oy-v/K,top=P.zp+P.H;
 const rails=of('05'),cl=of('07').filter(x=>/Click/.test(x.d.def)),bd=of('01','02');
 s.line(X(-1150),oy,X(1150),oy,'b').text(X(-1150),oy+3.8,'Підлога');
 bd.forEach(x=>s.rect(X(x.a[0]),Z(x.b[2]),(x.b[0]-x.a[0])/K,(x.b[2]-x.a[2])/K,'g no'));
 const rx=uniq(rails.map(r=>(r.a[0]+r.b[0])/2)),rz=uniq(rails.map(r=>r.a[2])),rh=uniq(rz.flatMap(z=>[47,247,447].map(h=>z+h)));
 rails.forEach(r=>s.rect(X(r.a[0]),Z(r.b[2]),(r.b[0]-r.a[0])/K,(r.b[2]-r.a[2])/K,'b'));
 rx.forEach(x=>{s.line(X(x),Z(top)-9,X(x),oy,'ax');rh.forEach(z=>s.circ(X(x),Z(z),.75,'bk'))});
 const cx=uniq(cl.map(c=>(c.a[0]+c.b[0])/2)),cz=uniq(cl.map(c=>(c.a[2]+c.b[2])/2));
 cl.forEach(c=>{const x=X((c.a[0]+c.b[0])/2),z=Z((c.a[2]+c.b[2])/2);s.line(x-1.4,z,x+1.4,z,'r').line(x,z-1.4,x,z+1.4,'r')});
 s.dh(X(rx[0]),X(rx[1]),Z(top)-7,f(rx[1]-rx[0])).dh(X(rx[1]),X(rx[2]),Z(top)-7,f(rx[2]-rx[1]));
 cx.filter(v=>v>0).forEach((v,i)=>s.dh(X(0),X(v),Z(P.zp)+5+i*5.5,f(v),Z(P.zp)));
 const x0=Math.min(...bd.map(b=>b.a[0]));rh.forEach(z=>{s.line(X(x0)-13,Z(z),X(x0)-1,Z(z),'d').text(X(x0)-13,Z(z)-.8,f(z))});
 const x1=-x0;cz.forEach(z=>{s.line(X(x1)+1,Z(z),X(x1)+13,Z(z),'d').text(X(x1)+13,Z(z)-.8,f(z),'e')});
 s.text(X(x0)-22,Z(top)-4,'Отвори рейок','s').text(X(x1)+13,Z(top)-4,'Click 2','e s');
 const tx=196;s.text(tx,26,'Як читати','h');
 ['Усі висоти — від чистої підлоги,','ширини — від осі системи.',
  `Рейки: ${rails.length} шт., ${rx.length} ряди по ${rz.length}.`,`Низ рейок: ${rz.map(f).join(' / ')}.`,`Осі крайніх рейок: ±${f(rx[2])}.`,`Отвори рейок Ø7: ${rx.length*rh.length} шт.`,
  `Click 2: ${cl.length} шт., на відстані від осі`,`±${cx.filter(v=>v>0).map(f).join(' / ±')}.`,`Низ панелей: ${f(P.zp)}, верх: ${f(top)}.`].forEach((t,i)=>s.text(tx,33+i*5.6,t));
 s.circ(tx+1.4,90,.75,'bk').text(tx+5,91.1,'отвір рейки під саморіз 4,5×60');s.line(tx,96,tx+2.8,96,'r').line(tx+1.4,94.6,tx+1.4,97.4,'r').text(tx+5,97.1,'точка кріплення Click 2')}

// ---------- 3. Панель
{const K=10,d=D['Панель 2000x778x18'],s=new Sheet('Панель, 2 шт.','1:10','Вузол 2:1'),ox=40,oy=30,X=v=>ox+v/K,Y=v=>oy+v/K;
 s.text(ox,17,'Вид з тилу. Лівий торець — низ панелі.','h');s.rect(ox,oy,d.L/K,d.W/K);
 [5,d.W-5].forEach(v=>s.line(ox,Y(v),X(d.L),Y(v),'hd'));
 d.drill.forEach(h=>{s.circ(X(h.x),Y(h.yb),.6,'bk')});
 const hx=uniq(d.drill.map(h=>h.x)),hy=uniq(d.drill.map(h=>h.yb)),cx=[0,...hx,d.L],cy=[0,...hy,d.W];
 cx.slice(1).forEach((v,i)=>s.dh(X(cx[i]),X(v),Y(d.W)+6,f(v-cx[i]),Y(d.W)));s.dh(ox,X(d.L),Y(d.W)+13,f(d.L),Y(d.W)+6);
 cy.slice(1).forEach((v,i)=>s.dv(Y(cy[i]),Y(v),ox-5,f(v-cy[i]),ox));s.dv(oy,Y(d.W),ox-13,f(d.W),ox-5);
 const k=2,bx=52,by=141;s.text(bx,130,'Край довгої сторони, вид на торець','h');
 const ls=loops(slice(pts(d),d.i,0,300.5));s.raw(`<clipPath id="cpP"><rect x="${bx-1}" y="${by-1}" width="${40*k}" height="${20*k}"/></clipPath><g clip-path="url(#cpP)">`);s.path(ls,q=>[bx+q[0]*k,by+q[1]*k],'hat');s.raw('</g>');
 s.dv(by,by+d.T*k,bx-7,f(d.T),bx);s.dh(bx,bx+5*k,by-2.2+0,'5');s.dv(by,by+4*k,bx+5*k+6,'4',bx+5*k);
 s.text(bx+26,by-1.4,'тил','s').text(bx+26,by+d.T*k+3.8,'лице','s');
 const tx=150;s.text(tx,130,'Обробка','h');[`Плита: ДСП Egger H3702 ST10, 18 мм.`,'Текстура — вздовж 2000.',`Крайка: ${d.edge}.`,'Чверть на тилі вздовж двох довгих сторін: 5 × 4.',`${d.drill.length} міток Ø2, глибина 10, під саморізи Click 2.`,'Розміри чистові, з крайкою.'].forEach((t,i)=>s.text(tx,137+i*5.8,t))}

// ---------- 4–7. Полиці й стільниці
const CB=[['№',8],['Ø',11],['Глибина',18],['Від лівого торця',30],['Від заднього краю',32]];
function board(s,d,ox,oy,K,qty,tbl){const X=v=>ox+v/K,Y=v=>oy+(d.W-v)/K,right=d.drill[0].x<d.L/2,id='cp'+sheets.length+(right?'r':'l');
 s.text(ox,oy-11.5,`${d.name}, ${qty} шт. Вид знизу`,'h');
 s.rect(ox,oy,d.L/K,d.W/K);s.line(ox,oy+.7,X(d.L),oy+.7,'r');s.line(ox+.7,oy,ox+.7,Y(0),'r');s.line(X(d.L)-.7,oy,X(d.L)-.7,Y(0),'r');
 s.text(X(d.L/2),oy+5,'передній край','m s').text(X(d.L/2),Y(0)-2.2,'задній край, до стіни','m s');
 s.text(right?X(0)+4:X(d.L)-4,Y(d.W/2),'торець до центру','m s',-90);
 s.raw(`<clipPath id="${id}"><rect x="${ox}" y="${oy}" width="${d.L/K}" height="${d.W/K}"/></clipPath>`);
 d.drill.forEach((h,i)=>{const x=X(h.x),y=Y(h.yb),left=h.x<d.L/2;s.raw(`<circle class="${h.d<5?'bk':'b'}" ${h.edge?`clip-path="url(#${id})"`:''} cx="${x}" cy="${y}" r="${Math.max(h.d/2/K,.45)}"/>`);const lx=left?X(34):X(d.L-34),ly=y+(h.d===2&&h.yb>100?1.9:h.d>5?-.6:1);s.line(x,y,lx-(left?.6:-.6),ly-1,'d');s.text(lx,ly,String(i+1),left?'n':'n e')});
 s.dh(ox,X(d.L),oy-4,f(d.L),oy);s.dv(oy,Y(0),ox-5,f(d.W),ox);
 if(tbl)s.table(tbl[0],tbl[1],CB,d.drill.map((h,i)=>[String(i+1),f(h.d),f(h.dep),f(h.x),f(h.yb)]));}
const qty=d=>M.inst.filter(i=>i.def===d.def).length;
{const s=new Sheet('Полиці 18 мм','1:5','Червона лінія — крайка 2 мм');board(s,D['Полиця права 800x300x18'],22,28,5,qty(D['Полиця права 800x300x18']),[188,28]);board(s,D['Полиця ліва 800x300x18'],22,116,5,qty(D['Полиця ліва 800x300x18']),[188,116]);
 s.text(188,74,'Отвір 1 виходить на торець до центру.').text(188,79.6,'Ліва полиця — дзеркальна до правої.').text(188,85.2,'Товщина 18. Задній край без крайки.').text(188,90.8,'Розміри чистові, з крайкою.')}
for(const [t,k] of [['Полиця книжкова 36 мм','Полиця книжкова права 800x300x36'],['Стільниця права 36 мм','Стільниця права 800x500x36'],['Стільниця ліва 36 мм','Стільниця ліва 800x500x36']]){const d=D[k],s=new Sheet(t,'1:5','Червона лінія — крайка 2 мм');board(s,d,22,32,5,qty(d),[188,32]);
 const y=32+d.W/5+14,X=v=>22+v/5;s.text(22,y-2.5,'Вид спереду','h');s.rect(22,y,160,d.T/5);s.line(22,y+d.T/10,182,y+d.T/10,'hd');s.dv(y,y+d.T/5,17,f(d.T),22);
 ['Зшивка 18 + 18 = 36 мм, потім порізка в розмір.','Крайка 43×2: перед і обидва торці.','Задній край без крайки.','Отвір 1 виходить на торець до центру.','Текстура — вздовж 800.','Розміри чистові, з крайкою.'].forEach((q,i)=>s.text(188,78+i*5.6,q))}

// ---------- 8. Вузли в плані
{const z=975,s=new Sheet('Бічна стійка і стик панелей, вид згори','1:1',`Горизонтальний розріз на висоті ${f(z)}`);
 const plan=(ox,oy,x0,x1,t)=>{const X=v=>ox+(v-x0),Y=v=>oy-v,id='pl'+Math.round(ox+oy);s.text(ox,oy-11,t,'h');s.raw(`<clipPath id="${id}"><rect x="${ox}" y="${oy-8}" width="${x1-x0}" height="58"/></clipPath><g clip-path="url(#${id})">`);s.rect(ox-5,oy-8,x1-x0+10,8,'hat');
  items.filter(q=>['01','02','05'].includes(q.t)||/Click/.test(q.d.def)).filter(q=>q.a[2]<z&&q.b[2]>z&&q.b[0]>x0&&q.a[0]<x1).forEach(q=>s.path(loops(slice(q.p,q.d.i,2,z+.01)),c=>[X(c[0]),Y(c[1])],q.t==='05'?'bk':/Click/.test(q.d.def)?'b cl':'hat'));
  s.raw('</g>');return{X,Y}};
 const pn=of('01').sort((a,b)=>a.a[0]-b.a[0])[1],pf=items.find(q=>/Стійка права, лице/.test(q.i.name)),pb=items.find(q=>/Стійка права, тил/.test(q.i.name)),rl=of('05').sort((a,b)=>b.a[0]-a.a[0])[0];
 const A=plan(40,34,745,872,'Правий край');
 s.dh(A.X(pf.a[0]),A.X(pf.b[0]),A.Y(pf.a[1])+7,f(pf.d.W),A.Y(pf.a[1]));s.dh(A.X(pb.a[0]),A.X(pb.b[0]),A.Y(pf.a[1])+14,f(pb.d.W),A.Y(pf.a[1])+7);s.dh(A.X(pn.b[0]),A.X(pf.a[0]),A.Y(pf.a[1])+7,f(pf.a[0]-pn.b[0]),A.Y(pf.a[1]),-1);
 s.dv(A.Y(pb.b[1]),A.Y(pb.a[1]),A.X(pf.b[0])+6,f(pb.d.T),A.X(pf.b[0]));s.dv(A.Y(pf.b[1]),A.Y(pf.a[1]),A.X(pf.b[0])+14,f(pf.d.T),A.X(pf.b[0]));
 s.text(A.X(pn.b[0])-18,A.Y(-21),'панель','m bg');
 const B=plan(40,112,-62,62,'Стик панелей по центру');const p0=of('01').sort((a,b)=>a.a[0]-b.a[0])[0];
 s.dh(B.X(p0.b[0]),B.X(pn.a[0]),B.Y(pn.a[1])+7,f(pn.a[0]-p0.b[0]),B.Y(pn.a[1]));s.dv(B.Y(0),B.Y(pn.b[1]),B.X(62)+6,f(-pn.b[1]),B.X(62));s.dv(B.Y(pn.b[1]),B.Y(pn.a[1]),B.X(62)+14,f(pn.d.T),B.X(62));s.dh(B.X(-12.5),B.X(12.5),B.Y(pn.a[1])+14,'25',B.Y(pn.a[1])+7);
 s.text(200,24,'Бічна стійка, 2 шт.','h');[`Лице: ${f(pf.d.L)} × ${f(pf.d.W)} × ${f(pf.d.T)}.`,`Крайка 0,8 з усіх боків.`,`Тил: ${f(pb.d.L)} × ${f(pb.d.W)} × ${f(pb.d.T)}.`,'Крайка 0,8: зовнішня сторона і торці.','Шари скрутити з тилу 3,5×30.','Зовнішні краї — врівень.','','Стіна зверху, кімната знизу.','Чорний профіль біля стіни — рейка.','Блакитне — Click 2.'].forEach((t,i)=>s.text(200,31+i*5.6,t));
 s.text(200,102,'Зазор по центру','h');['У щілину між панелями входять','кронштейни. Рейка стоїть на стіні,','панелі — на Click 2, за 10 мм від стіни.'].forEach((t,i)=>s.text(200,109+i*5.6,t))}

// ---------- 9. Вузол полиці
{const s=new Sheet('Стіл на кронштейні, розріз A–A','1:2,5','Вузол 1:1'),K=2.5,by=50,bx=250,d=items.find(x=>x.i.name==='Стіл правий'),Y=v=>bx+v/K,Z=v=>by-(v-d.b[2])/K;
 const draw=(Y,Z,id,box)=>{s.raw(`<clipPath id="${id}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/></clipPath><g clip-path="url(#${id})">`);
  const k=Math.abs(Y(1)-Y(0));s.rect(Y(0),box[1]-2,20*k,box[3]+4,'hat');const pn=of('01')[0];s.rect(Y(pn.a[1]),box[1]-2,18*k,box[3]+4,'b');
  of('05').filter(x=>x.a[0]<5&&x.b[0]>5).forEach(x=>s.path(loops(slice(x.p,x.d.i,0,5.01)),q=>[Y(q[0]),Z(q[1])],'bk'));
  s.path(loops(slice(d.p,d.d.i,0,5.4)),q=>[Y(q[0]),Z(q[1])],'hat');
  items.filter(x=>x.i.grp===d.i.grp&&x.t==='06'&&x.a[0]<5.01&&x.b[0]>4.9).forEach(x=>s.path(loops(slice(x.p,x.d.i,0,5.01)),q=>[Y(q[0]),Z(q[1])],'br'));s.raw('</g>')};
 draw(Y,Z,'kA',[14,22,250,81]);
 s.dh(Y(d.a[1]),Y(d.b[1]),by-11,f(d.d.W),by);s.dh(Y(d.a[1]),Y(0),by-19,f(-d.a[1]),by-11);s.dv(Z(d.b[2]),Z(d.a[2]),Y(d.a[1])-5,f(d.d.T),Y(d.a[1]));
 s.text(Y(d.a[1]),by+30,`Верх столу ${f(d.b[2])} від підлоги`);
 const h0=d.d.drill[0],yh=d.b[1]-h0.yb;s.dh(Y(yh),Y(d.b[1]),by+36,f(h0.yb),Z(d.a[2]-30));
 // збільшено: задній кінець
 const y2=v=>112+v,z2=v=>122-(v-d.a[2]);draw(y2,z2,'kB',[14,112,113,76]);s.text(14,109,'Гак кронштейна в рейці','h');
 const y3=v=>215+(v-yh),z3=v=>140-(v-d.a[2]);s.raw('');{const k='kC',box=[160,108,110,58];s.raw(`<clipPath id="${k}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"/></clipPath><g clip-path="url(#${k})">`);s.path(loops(slice(d.p,d.d.i,0,5.4)),q=>[y3(q[0]),z3(q[1])],'hat');items.filter(x=>x.i.grp===d.i.grp&&x.t==='06'&&x.a[0]<5.01&&x.b[0]>4.9).forEach(x=>s.path(loops(slice(x.p,x.d.i,0,5.01)),q=>[y3(q[0]),z3(q[1])],'br'));s.raw('</g>')}
 s.text(160,172,'Носик кронштейна в гнізді Ø15','h').text(160,178,'Полиця не зсувається з кронштейна вперед.');}

// ---------- 10. Розкрій (пильні розміри, ті самі що у ViyarPro_*.csv; зшивні заготовки з припуском 20)
{const K=25,kerf=4.4,trim=10,s=new Sheet('Розкрій на два листи','1:25','Орієнтовно: ВіЯр розкладає за своєю програмою');
 const A=[[776.4,[[1998.4,'Панель']]],[776.4,[[1998.4,'Панель']]],[298,[[796,'Полиця'],[796,'Полиця'],[796,'Полиця']]],[60.4,[[1998.4,'Стійка, лице']]],[60.4,[[1998.4,'Стійка, лице']]]];
 const st=n=>[816,n];const B=[[518,[st('Стіл, шар'),st('Стіл, шар'),st('Стіл, шар')]],[518,[st('Стіл, шар'),[816,'Книжкова, шар',318],[816,'Книжкова, шар',318]]],[298,[[796,'Полиця'],[796,'Полиця'],[796,'Полиця']]],[50.2,[[1998.4,'Стійка, тил']]],[50.2,[[1998.4,'Стійка, тил']]]];
 [A,B].forEach((rows,n)=>{const ox=22+n*136,oy=34;s.text(ox,24,`Лист ${n+1}: 2800 × 2070`,'h');s.rect(ox,oy,2800/K,2070/K,'off');s.dh(ox,ox+2800/K,oy-4,'2800',oy);s.dv(oy,oy+2070/K,ox-4,'2070',ox);let y=trim;
  rows.forEach(([h,ps],ri)=>{let x=trim;ps.forEach(([l,t,w])=>{const hh=w||h,px=ox+x/K,py=oy+y/K;s.rect(px,py,l/K,hh/K);if(hh>100){s.text(px+l/K/2,py+hh/K/2-.4,t,'m s');s.text(px+l/K/2,py+hh/K/2+3.2,`${f(l)} × ${f(hh)}`,'m s')}else s.text(px+l/K+1.2,py+hh/K/2+1,rows.findIndex(q=>q[0]===h)===ri?t+', 2 шт.':`${f(l)} × ${f(hh)}`,'s lt');x+=l+kerf});y+=h+kerf})});
 ['Розміри пильні, без крайки. Заготовки столу й книжкової полиці — з припуском 20 мм, їх обрізають після зшивки.','Текстура — вздовж 2800. Обпил листа 10 мм, пропил 4,4 мм.'].forEach((t,i)=>s.text(22,130+i*5.8,t))}

window.SHEETS=sheets.map((s,i)=>({title:s.title,scale:s.scale,svg:s.svg(i+1,sheets.length)}));
})();
