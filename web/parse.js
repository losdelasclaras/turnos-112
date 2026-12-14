function parseSheet(items){
  // items: [{s,x,y,w}] y grows downward
  const MESES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
  const norm=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
  // split multi-token items into tokens with estimated x
  const toks=[];
  for(const it of items){
    const s=it.s; if(!s.trim()) continue;
    const per=it.w/Math.max(1,s.length);
    const re=/\S+/g;let m;
    while((m=re.exec(s))){toks.push({s:m[0],x:it.x+m.index*per,w:m[0].length*per,y:it.y});}
  }
  // rows by y
  const rows=[];
  for(const t of [...toks].sort((a,b)=>a.y-b.y)){
    const r=rows.find(r=>Math.abs(r.y-t.y)<2.5);
    if(r)r.t.push(t);else rows.push({y:t.y,t:[t]});
  }
  rows.forEach(r=>r.t.sort((a,b)=>a.x-b.x));
  // day row: numeric tokens forming exactly 1..N in x order
  let dayRow=null;
  for(const r of rows){
    const nums=r.t.filter(t=>/^\d{1,2}$/.test(t.s));
    if(nums.length<28)continue;
    if(nums.every((t,i)=>+t.s===i+1)){dayRow={y:r.y,cols:nums.map(t=>({d:+t.s,c:t.x+t.w/2}))};break;}
  }
  if(!dayRow) throw new Error('No encuentro la fila de días (1, 2, 3…) en el documento.');
  // month / year: primero en la cabecera (encima de la fila de días), para no confundir apellidos como «Mayo»
  let month=-1,year=null;
  const headT=toks.filter(t=>t.y<=dayRow.y+2);
  for(const src of [headT,toks]){if(month>=0)break;for(const t of src){const i=MESES.indexOf(norm(t.s).replace(/[^A-Z]/g,''));if(i>=0){month=i;break;}}}
  const all=toks.map(t=>norm(t.s));
  for(const a of all){if(/^20\d\d$/.test(a)){year=+a;break;}}
  const m2=all.join(' ').match(/(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s*(20\d\d)/);
  if(m2){month=MESES.indexOf(m2[1]);year=+m2[2];}
  if(year==null){ // fecha «actualizada a» dd/mm/aaaa
    for(const a of all){const f=a.match(/^(\d{1,2})\/(\d{1,2})\/(20\d\d)$/);if(f){year=+f[3];const fm=+f[2]-1;if(month>=0){if(fm-month>6)year++;else if(month-fm>6)year--;}break;}}
  }
  const cols=dayRow.cols;
  const step=(cols[cols.length-1].c-cols[0].c)/(cols.length-1);
  const left=cols[0].c-step*0.75;
  const SKIP=/^(OPERADOR|MANANA|TARDE|NOCHE|TOTAL)/;
  // Algunas carteleras escriben el código pegado a la izquierda de la casilla y el número del día a la derecha:
  // se mide ese desplazamiento (mediana) y, si es grande, se usa el inicio de cada código para asignar el día.
  const isCode=t=>/^[A-ZÑ]{1,3}\d{0,2}$/.test(t.s.toUpperCase());
  const offs=[];
  for(const r of rows){if(r.y<=dayRow.y+1)continue;for(const t of r.t){if(t.x<left||!isCode(t))continue;const cx=t.x+t.w/2;let bd=1e9,bo=0;for(const c of cols){const d=Math.abs(c.c-cx);if(d<bd){bd=d;bo=cx-c.c;}}offs.push(bo);}}
  offs.sort((a,b)=>a-b);const medC=offs.length?offs[offs.length>>1]:0;
  let shiftX=null;
  if(medC<-step*0.3){const so=[];for(const r of rows){if(r.y<=dayRow.y+1)continue;for(const t of r.t){if(t.x<left||!isCode(t))continue;const ph=((t.x-cols[0].c)%step+step)%step;so.push(ph>0?ph-step:0);}}
    so.sort((a,b)=>a-b);shiftX=so[so.length>>1];}
  const people=[];
  for(const r of rows){
    if(r.y<=dayRow.y+1)continue;
    const nameT=r.t.filter(t=>t.x+t.w<left+1);
    if(!nameT.length)continue;
    const name=nameT.map(t=>t.s).join(' ').replace(/\s+/g,' ').trim();
    if(!/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(name)||SKIP.test(norm(name)))continue;
    const days={},pos={};
    for(const t of r.t){
      if(t.x+t.w<left+1)continue;
      const cx=shiftX==null?t.x+t.w/2:t.x-shiftX;
      let best=null,bd=1e9;
      for(const c of cols){const d=Math.abs(c.c-cx);if(d<bd){bd=d;best=c;}}
      if(!best||bd>step*0.5)continue;
      const up=t.s.toUpperCase();
      const code=up.replace(/[^A-ZÑ]/g,'');
      if(!code)continue;
      days[best.d]=code;
      const pn=up.match(/^[A-ZÑ]+(\d{2})$/);if(pn)pos[best.d]=pn[1]; // puesto: 65 emisora, 68 contraemisora
    }
    people.push(Object.keys(pos).length?{name,days,pos}:{name,days});
  }
  return {month,year,nDays:cols.length,people};
}

// Cartelera anual personal (SAP "PRENOMINA"): una fila por mes, columnas 01..31, leyenda de códigos y horas
function parseSap(items,rects){
  const MESES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
  const norm=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
  const toks=[];
  for(const it of items){const s=it.s;if(!s.trim())continue;const per=it.w/Math.max(1,s.length);const re=/\S+/g;let m;
    while((m=re.exec(s)))toks.push({s:m[0],x:it.x+m.index*per,w:m[0].length*per,y:it.y});}
  const rows=[];
  for(const t of [...toks].sort((a,b)=>a.y-b.y)){const r=rows.find(r=>Math.abs(r.y-t.y)<3);if(r)r.t.push(t);else rows.push({y:t.y,t:[t]});}
  rows.forEach(r=>r.t.sort((a,b)=>a.x-b.x));
  const head=rows.find(r=>r.t.some(t=>t.s==='MES/DIA'));
  if(!head)return null;
  const cols=head.t.filter(t=>/^\d\d$/.test(t.s)).map(t=>({d:+t.s,c:t.x+t.w/2})).filter((c,i)=>c.d===i+1);
  if(cols.length<28)throw new Error('No encuentro los días 01…31 en la cartelera anual.');
  const step=(cols[cols.length-1].c-cols[0].c)/(cols.length-1);
  const left=cols[0].c-step*0.6,right=cols[cols.length-1].c+step*0.6;
  // nombre y año
  let name='',year=null;
  const pr=rows.find(r=>r.t.some(t=>/^Personal:?$/.test(t.s)));
  if(pr){const i=pr.t.findIndex(t=>/^Personal:?$/.test(t.s));const rest=pr.t.slice(i+1);const di=rest.findIndex(t=>t.s==='DEL');
    name=rest.slice(0,di<0?rest.length:di).filter(t=>!/^\d+$/.test(t.s)).map(t=>t.s).join(' ').trim();
    if(di>=0&&rest[di+1]){const m=rest[di+1].s.match(/(\d{4})$/);if(m)year=+m[1];}}
  const months=[];
  for(const r of rows){
    if(r.y<=head.y)continue;
    const lab=r.t.filter(t=>t.x+t.w<left).map(t=>norm(t.s)).join('');
    const mi=MESES.indexOf(lab);if(mi<0)continue;
    const days={};let hours=null;
    for(const t of r.t){
      const cx=t.x+t.w/2;
      if(cx>right){if(/^\d{1,3}(\.\d{3})*,\d+$/.test(t.s))hours=t.s;continue;}
      if(t.x+t.w<left)continue;
      let best=null,bd=1e9;for(const c of cols){const d=Math.abs(c.c-cx);if(d<bd){bd=d;best=c;}}
      if(!best||bd>step*0.5)continue;
      const code=t.s.toUpperCase();
      if(code==='D')continue; // D = libre
      days[best.d]=code;
    }
    // festivos: casillas pintadas (azul = domingo o festivo, rojo oscuro = ausencia en domingo o festivo); se quitan los domingos
    const fest={};
    if(rects&&year){for(const q of rects){const col=String(q.c||'').replace(/[^\d,]/g,'');if(col!=='102,153,204'&&col!=='238,97,94')continue;
      const cy=q.y+q.h/2;if(Math.abs(cy-r.y)>6)continue;const cx=q.x+q.w/2;
      let best=null,bd=1e9;for(const c of cols){const d=Math.abs(c.c-cx);if(d<bd){bd=d;best=c;}}
      if(!best||bd>step*0.5)continue;
      if(new Date(year,mi,best.d).getDay()!==0)fest[best.d]=1;}}
    months.push({month:mi,days,hours,fest});
  }
  // leyenda: código, horas, descripción
  const legend=[];
  const lh=rows.find(r=>r.t[0]&&r.t[0].s==='TIPO');
  if(lh){
    const descX=(lh.t.find(t=>t.s==='DESCRIPCION')||{x:80}).x;const nX=(lh.t.find(t=>t.s==='Nº')||{x:240}).x;
    for(const r of rows){
      if(r.y<=lh.y)continue;
      const tt=r.t.filter(t=>t.x<nX-4);if(!tt.length||tt[0].x>descX-30)continue;
      const c=tt[0].s.toUpperCase();if(!/^[A-Z0-9#]{1,4}$/.test(c))continue;
      let h=null;const rest=tt.slice(1);
      if(rest[0]&&/^(\d+,\d+|-)$/.test(rest[0].s)){if(rest[0].s!=='-')h=parseFloat(rest[0].s.replace(',','.'));rest.shift();}
      const l=rest.map(t=>t.s).join(' ').trim();
      if(l)legend.push({c,h,l});
    }
  }
  // resumen: jornada (A..G) y contadores disponibles
  const jo=[],disp=[];
  const contH=rows.find(r=>r.t.some(t=>t.s==='CONT.'));
  const aRow=rows.find(r=>r.t.some(t=>t.s==='A)'));
  const xA=aRow?aRow.t.find(t=>t.s==='A)').x:1e9;
  const xC=contH?contH.t.find(t=>t.s==='CONT.').x-8:1e9;
  const num=v=>parseFloat(String(v).replace(/\./g,'').replace(',','.').replace('/',''));
  for(const r of rows){
    const i=r.t.findIndex(t=>/^[A-G]\)$/.test(t.s));
    if(i>=0){const rest=r.t.slice(i+1).filter(t=>t.s!==':');const val=rest.length?rest[rest.length-1].s:'';
      if(/^[\d.]+,\d+$/.test(val))jo.push({k:r.t[i].s[0],l:rest.slice(0,-1).map(t=>t.s).join(' ').replace(/\s*:$/,''),v:num(val)});}
    if(contH&&r.y>contH.y){
      const tt=r.t.filter(t=>t.x>=xC&&t.x<xA-4);
      if(tt.length&&/^[A-Z]{1,4}$/.test(tt[0].s)){
        const nums=tt.slice(1).map(t=>t.s).filter(v=>/^[\d.]+,\d+\/?$/.test(v)).map(num);
        if(nums.length)disp.push({c:tt[0].s,a:nums[0],b:nums.length>1?nums[1]:null});
      }
    }
  }
  return {kind:'sap',name,year,months,legend,jo,disp};
}
if(typeof module!=='undefined')module.exports={parseSheet,parseSap};
