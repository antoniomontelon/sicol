/* Arma los PDF como archivo (cotización y orden de ejecución), sin pasar por la ventana de impresión del navegador. */
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL(src,import.meta.url).href;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('No se pudo cargar '+src))};document.head.append(s)});
let lib=null;
/* se carga solo cuando hace falta; si falla (sin señal) se puede volver a intentar */
export const cargarPdf=()=>lib??=(async()=>{await script('./vendor/jspdf.js');await script('./vendor/jspdf-autotable.js');return logo()})().catch(e=>{lib=null;throw e});
const imagen=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagen'));i.src=src});
/* el logo tiene fondo transparente: se pasa a blanco */
async function logo(){const i=await imagen(new URL('./logo.png',import.meta.url).href);const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0);return{src:c.toDataURL('image/png'),r:c.width/c.height}}

const M=15,W=215.9,H=279.4,VERDE=[165,205,57]; /* carta, en milímetros */
/* las letras del PDF no traen emojis ni comillas tipográficas */
const t=s=>String(s??'').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/…/g,'...').replace(/•/g,'·').replace(/\t/g,' ').replace(/[^\n\x20-\x7E\xA0-\xFF]/g,'');

function encabezado(d,lg,izq,der){
  d.addImage(lg.src,'PNG',M,M,12*lg.r,12);
  d.setFont('helvetica','bold').setFontSize(10).text('SERVICIOS INTEGRALES DE COLIMA',M,M+18);
  d.setFont('helvetica','normal').setFontSize(9);
  if(izq)d.text(t(izq),M,M+23);
  d.text(der.filter(Boolean).map(t),W-M,M+6,{align:'right'});
  d.setDrawColor(...VERDE).setLineWidth(1.6).line(M,M+27,W-M,M+27);
  return M+35}
/* escribe párrafos y pasa de hoja si ya no caben */
function parrafo(d,txt,y,{size=9,bold=false,align='left'}={}){
  d.setFont('helvetica',bold?'bold':'normal').setFontSize(size);const alto=size*0.45;
  for(const l of d.splitTextToSize(t(txt),W-2*M)){if(y>H-M){d.addPage();y=M+5}
    d.text(l,align==='center'?W/2:align==='right'?W-M:M,y,{align});y+=alto}
  return y}
function pie(d){const n=d.getNumberOfPages();if(n>1)for(let i=1;i<=n;i++){d.setPage(i);d.setFont('helvetica','normal').setFontSize(8).text(`${i} de ${n}`,W-M,H-8,{align:'right'})}return d.output('blob')}
const nuevo=()=>new window.jspdf.jsPDF({unit:'mm',format:'letter',compress:true});
const TABLA={theme:'plain',margin:{left:M,right:M,top:M,bottom:M},styles:{font:'helvetica',fontSize:9,cellPadding:1.8,textColor:20,lineColor:[221,221,221],lineWidth:{bottom:0.2}},rowPageBreak:'avoid'};

export async function pdfCotizacion(c){const lg=await cargarPdf();const d=nuevo();
  let y=encabezado(d,lg,'',[c.fecha,c.folio]);
  y=parrafo(d,'Cliente: '+c.cliente,y,{size:10});if(c.direccion)y=parrafo(d,'Dirección: '+c.direccion,y+0.6,{size:10});
  y=parrafo(d,'COTIZACIÓN DE PANELES SOLARES',y+5,{size:14,bold:true,align:'center'});
  d.autoTable({...TABLA,startY:y,head:[['CONCEPTO','PRECIO','CANTIDAD','IMPORTE']],body:c.filas.map(f=>f.map(t)),
    headStyles:{fontStyle:'bold',lineColor:VERDE,lineWidth:{bottom:0.6}},columnStyles:{1:{halign:'right',cellWidth:30},2:{halign:'right',cellWidth:24},3:{halign:'right',cellWidth:32}},
    didParseCell:h=>{if(h.section==='head'&&h.column.index)h.cell.styles.halign='right'}});
  y=d.lastAutoTable.finalY+8;if(y>H-M-10){d.addPage();y=M+5}
  y=parrafo(d,'TOTAL: '+c.total,y,{size:13,bold:true,align:'right'});
  y=parrafo(d,c.letra,y+2,{align:'center'});
  y=parrafo(d,'NOTA:',y+5,{bold:true});for(const n of c.notas)y=parrafo(d,n,y+0.8);
  parrafo(d,'Atendió: '+c.atendio,y+4);
  return pie(d)}

export async function pdfOrden(o){const lg=await cargarPdf();const d=nuevo();
  let y=encabezado(d,lg,'Orden de ejecución '+o.folio,['Emitida: '+o.emitida,'Por: '+o.por]);
  d.autoTable({...TABLA,startY:y,body:o.datos.map(f=>f.map(t)),columnStyles:{0:{fontStyle:'bold',cellWidth:36}}});
  y=parrafo(d,'Evidencias del levantamiento',d.lastAutoTable.finalY+9,{size:11,bold:true})+2;
  if(!o.fotos.length)y=parrafo(d,'Sin fotos.',y+2);
  const an=(W-2*M-10)/3,al=45;let col=0;
  for(const f of o.fotos){let i;try{i=await imagen(f.src)}catch{continue}
    if(y+al+8>H-M){d.addPage();y=M;col=0}
    const k=Math.min(an/i.naturalWidth,al/i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k,x=M+col*(an+5);
    d.addImage(i,'JPEG',x+(an-w)/2,y+(al-h)/2,w,h);
    d.setFont('helvetica','normal').setFontSize(8).text(d.splitTextToSize(t(f.texto),an).slice(0,2),x,y+al+4);
    if(++col===3){col=0;y+=al+12}}
  if(col)y+=al+12;
  y+=22;if(y>H-M-6){d.addPage();y=M+25}
  d.setDrawColor(51,51,51).setLineWidth(0.3).setFontSize(9);
  [['Responsable de la cuadrilla',W*0.3],['Cliente (conformidad)',W*0.7]].forEach(([n,x])=>{d.line(x-32,y,x+32,y);d.text(n,x,y+5,{align:'center'})});
  return pie(d)}
