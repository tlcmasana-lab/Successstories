/* Importers for the two source files:  (1) Moodle "Course Report" (catalogue)  (2) Microsoft Forms satisfaction survey.
   Re-importing is safe: courses are matched by short name, survey rows by email+completion time. */
(function(){
  const DB=TLC_DB,C=TLC_CONFIG;
  const norm=s=>String(s??"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const str=v=>String(v??"").replace(/\s+/g," ").trim();
  const num=v=>{if(v===""||v==null)return null;const n=parseFloat(String(v).replace(/,/g,""));return isNaN(n)?null:n};

  /* ---------- file reading (handles UTF-8, Windows-1252 CSVs, and xlsx) ---------- */
  async function readFile(file){
    const buf=await file.arrayBuffer(),name=file.name;let wb;
    if(/\.(csv|txt)$/i.test(name)){let t;try{t=new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){t=new TextDecoder("windows-1252").decode(buf)}
      if(t.charCodeAt(0)===0xFEFF)t=t.slice(1);wb=XLSX.read(t,{type:"string",raw:true})}
    else wb=XLSX.read(buf,{type:"array"});
    const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:"",raw:true});
    const h=Object.keys(rows[0]||{}).map(norm);
    const kind=h.includes("courseshortname")?"catalogue":h.some(x=>x.startsWith("howsatisfied"))?"survey":null;
    return {name,rows,kind}}

  /* ---------- helpers ---------- */
  function cleanName(n){return str(String(n).replace(/[?�]+/g," ").replace(/[^\x20-\x7E]+/g," "))}
  function cleanText(t){t=str(t);if(!t)return "";const q=(t.match(/[?�]/g)||[]).length;if(q>=3&&q/t.length>.35)return "\u0000AR";return t}   // Arabic lost to "?" in CSV export
  const LIK={"very satisfied":5,"satisfied":4,"strongly agree":5,"agree":4,"neutral":3,"dissatisfied":2,"disagree":2,"very dissatisfied":1,"strongly disagree":1};
  const lik=v=>LIK[str(v).toLowerCase()]??null;
  function parseDT(v,mdy){let y,m,d,hh=0,mm=0;
    if(typeof v==="number"){const dt=new Date(Date.UTC(1899,11,30)+Math.round(v*86400000));[y,m,d,hh,mm]=[dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),dt.getUTCHours(),dt.getUTCMinutes()]}
    else{const s=str(v);let x=s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/);if(x)[y,m,d,hh,mm]=[+x[1],+x[2],+x[3],+x[4],+x[5]];
      else{x=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);if(!x)return null;let a=+x[1],b=+x[2];[m,d]=mdy?[a,b]:[b,a];y=+x[3];hh=+(x[4]||0);mm=+(x[5]||0)}}
    const p=n=>String(n).padStart(2,"0");return `${y}-${p(m)}-${p(d)}T${p(hh)}:${p(mm)}`}

  /* ---------- presenter resolution ---------- */
  const TITLE=/^(dr|mr|ms|mrs|prof|professor)\.?\s+/i;
  function pkey(name){let n=str(name);while(TITLE.test(n))n=n.replace(TITLE,"");const t=n.toLowerCase().replace(/[^a-z\s]/g," ").split(/\s+/).filter(Boolean);return t.length>1?t[0]+"|"+t[t.length-1]:(t[0]||"")}
  const display=n=>{n=str(n).replace(/^dr\s/i,"Dr. ").replace(/^mr\s/i,"Mr. ").replace(/^ms\s/i,"Ms. ").replace(/^prof\s/i,"Prof. ");return n}
  function splitPresenters(raw){return str(raw).split(/\s*(?:\||;|,|\band\b|&)\s*/i).map(str).filter(Boolean)}
  class Registry{
    constructor(existing){this.byKey=new Map();this.variants=new Map();this.created=new Map();this.alias=new Map();existing.forEach(p=>this.byKey.set(pkey(p.name),{id:p.id,name:p.name,existing:true}))}
    canon(k){return this.alias.get(k)||k}
    resolve(raw,provider){const k0=pkey(raw);if(!k0)return null;let k=k0;const all=()=>[...this.byKey.keys(),...this.created.keys()];
      if(!k.includes("|")){const hit=all().find(kk=>kk.includes("|")&&kk.split("|")[0]===k);if(hit)k=hit}
      else{const lone=this.created.get(k0.split("|")[0]);if(lone&&!this.byKey.has(k0)&&!this.created.has(k0)){   // earlier "Dr Mahinour" now has a full name
        this.created.delete(lone.key);this.created.set(k0,{key:k0,name:lone.name,types:lone.types});this.alias.set(lone.key,k0);
        const lv=this.variants.get(lone.key);if(lv)this.variants.set(k0,lv)}}
      const d=display(raw),v=this.variants.get(k)||new Map();v.set(d,(v.get(d)||0)+1);this.variants.set(k,v);
      let rec=this.byKey.get(k)||this.created.get(k);if(!rec){rec={key:k,name:d,types:{Internal:0,External:0}};this.created.set(k,rec)}
      if(provider&&rec.types)rec.types[provider]=(rec.types[provider]||0)+1;return k}
    finalize(){for(const [k,rec] of this.created){const v=[...(this.variants.get(k)||[])].sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length);if(v[0])rec.name=v[0][0]}}}

  /* ---------- program mapping ---------- */
  function programFor(row,programs){const hay=`${row.cat} | ${row.title} | ${row.code}`;
    for(const [name,re] of C.PROGRAM_RULES){if(re.test(hay)){const p=programs.find(x=>x.name===name);if(p)return p.id}}
    return programs.find(p=>p.name==="Other Internal Training")?.id||null}

  /* ---------- 1. Moodle course report ---------- */
  function parseCatalogue(file,data,opts){
    const plan={kind:"catalogue",name:file.name,rows:[],skipped:{master:0,test:0,dupe:0},warnings:[],created:0,updated:0,orgs:new Set()};
    const reg=new Registry(data.presenters),bySess=Object.fromEntries(data.sessions.map(s=>[s.session_code,s])),seen=new Set(),out=[];
    file.rows.forEach((raw,i)=>{const r={};for(const k in raw)r[norm(k)]=raw[k];
      const cat=str(r.categoryname),code=str(r.courseshortname),title=str(r.coursefullname);if(!code)return;
      const isMaster=/^(sp-?\s?)?master\s?courses$/i.test(cat),isTest=/^course catalogue$/i.test(cat)||/\b(test|duplicate)\b|dup\d|^t$|^ds$/i.test(code+" "+title);
      if(isTest){plan.skipped.test++;return}if(isMaster&&!opts.includeMasters){plan.skipped.master++;return}
      if(seen.has(code)){plan.skipped.dupe++;return}seen.add(code);
      const provider=/ext/i.test(r.providertype)?"External":/int/i.test(r.providertype)?"Internal":null;
      const delivery=/online/i.test(r.typeofdelivery)?"Online":/face/i.test(r.typeofdelivery)?"Face to Face":/hybrid/i.test(r.typeofdelivery)?"Hybrid":"Unspecified";
      const keys=[];splitPresenters(r.presenter).forEach(n=>{const nn=norm(n);
        if(C.IGNORE_PRESENTERS.includes(n.toLowerCase()))return;const k=reg.resolve(n,provider);if(!k)return;keys.push({k,n,org:C.ORGANISATIONS.includes(n.toLowerCase())})});
      out.push({code,title,cat,provider,delivery,cpd:num(r.cpdpoints),keys,existing:bySess[code]})});
    reg.finalize();out.forEach(o=>o.keys.forEach(x=>x.k=reg.canon(x.k)));
    out.forEach(o=>{o.existing?plan.updated++:plan.created++});
    plan.rows=out;plan.reg=reg;plan.opts=opts;plan.newPresenters=[...reg.created.values()];
    plan.stats={noPresenter:out.filter(o=>!o.keys.length).length,noDelivery:out.filter(o=>o.delivery==="Unspecified").length,noCpd:out.filter(o=>o.cpd==null).length};
    return plan}
  async function commitCatalogue(plan,data,progress){
    const progs=data.programs,reg=plan.reg,ids={};let step=0;const tick=()=>progress&&progress(Math.min(1,++step/4));
    data.presenters.forEach(p=>ids[pkey(p.name)]=p.id);
    const newP=plan.newPresenters.map(p=>{const t=p.types||{};const type=(t.External||0)>(t.Internal||0)?"External":(t.Internal||t.External)?"Internal":null;
      return {name:p.name,kind:C.ORGANISATIONS.includes(p.name.toLowerCase())?"Organisation":"Person",presenter_type:type,key:p.key}});
    const made=await DB.insertMany("presenters",newP.map(({key,...r})=>r));made.forEach((m,i)=>ids[newP[i].key]=m.id);tick();
    // orgs flagged by provider names
    const toNew=plan.rows.filter(o=>!o.existing),sem=plan.opts.semester,yr=plan.opts.year;
    const rows=toNew.map(o=>({session_code:o.code,title:o.title,category:o.cat,program_id:programFor({cat:o.cat,title:o.title,code:o.code},progs),semester:sem,academic_year:yr,delivery_mode:o.delivery,provider_type:o.provider,cpd_points:o.cpd,description:"",source:"moodle"}));
    const created=await DB.insertMany("sessions",rows);tick();
    const links=[];created.forEach((s,i)=>toNew[i].keys.forEach(k=>links.push({session_id:s.id,presenter_id:ids[k.k]})));
    for(const o of plan.rows.filter(o=>o.existing)){await DB.update("sessions",o.existing.id,{title:o.title,category:o.cat,delivery_mode:o.delivery,provider_type:o.provider,cpd_points:o.cpd});
      await DB.removeWhere("session_presenters","session_id",o.existing.id);o.keys.forEach(k=>links.push({session_id:o.existing.id,presenter_id:ids[k.k]}))}
    const uniq=[...new Map(links.map(l=>[l.session_id+l.presenter_id,l])).values()];await DB.insertMany("session_presenters",uniq);tick()}

  /* ---------- 2. Satisfaction survey ---------- */
  const QCOLS={sat:/how satisfied/i,organized:/organi[sz]ed/i,knowledgeable:/knowledgeable/i,encouraged:/encouraged/i,learned:/learned/i,help:/seek help/i,most_useful:/most useful/i,suggestions:/suggestions/i,instructor_comments:/^comments on\/?for instructor|comments on.*instructor/i,content_comments:/comments on content/i,other_comments:/any other/i};
  function tokens(s){return str(s).replace(/sheet\d*$/i,"").replace(/[_\-]+/g," ").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2&&!["satisfaction","survey","csv","xlsx","and","the"].includes(w))}
  function bestMatch(name,sessions){const t=new Set(tokens(name));if(!t.size)return null;let best=null,sc=0;
    sessions.forEach(s=>{const u=new Set(tokens(s.title));const inter=[...t].filter(w=>u.has(w)).length,score=inter/Math.max(t.size,u.size);if(score>sc){sc=score;best=s}});return sc>=.5?best:null}
  function parseSurvey(file,data){
    const headers=Object.keys(file.rows[0]||{}),col={};for(const k in QCOLS)col[k]=headers.find(h=>QCOLS[k].test(h));
    const ct=headers.find(h=>/completion time/i.test(h)),em=headers.find(h=>/^email/i.test(h)),nm=headers.find(h=>/^name/i.test(h));
    const strs=file.rows.map(r=>str(r[ct])).filter(Boolean);const mdy=!strs.some(s=>{const m=s.match(/^(\d{1,2})\//);return m&&+m[1]>12});
    const plan={kind:"survey",name:file.name,responses:[],warnings:[],arabic:0,mdy,created:0,duplicates:0,people:new Map()};
    const have=new Set(data.feedback.map(f=>f.response_key));
    file.rows.forEach((raw,i)=>{const email=str(raw[em]).toLowerCase(),ts=parseDT(raw[ct],mdy),sat=lik(raw[col.sat]);
      if(!email||!ts){if(Object.values(raw).some(v=>str(v)))plan.warnings.push(`Row ${i+2}: missing email or completion time – skipped`);return}
      if(sat==null){plan.warnings.push(`Row ${i+2}: no overall satisfaction – skipped`);return}
      const key=email+"|"+ts;if(have.has(key)){plan.duplicates++;return}
      const rec={key,email,ts,name:cleanName(raw[nm]),overall_satisfaction:sat};
      ["organized","knowledgeable","encouraged","learned","help"].forEach(k=>rec[k]=lik(raw[col[k]]));
      ["most_useful","suggestions","instructor_comments","content_comments","other_comments"].forEach(k=>{const t=cleanText(raw[col[k]]);if(t==="\u0000AR"){plan.arabic++;rec[k]=""}else rec[k]=t});
      plan.responses.push(rec);const p=plan.people.get(email)||{email,name:rec.name,n:0};p.n++;if(rec.name.length>p.name.length)p.name=rec.name;plan.people.set(email,p)});
    plan.created=plan.responses.length;
    const have2=new Set(data.participants.map(p=>p.email?.toLowerCase()));plan.newPeople=[...plan.people.keys()].filter(e=>!have2.has(e)).length;
    plan.match=bestMatch(file.name,data.sessions);
    const ds=plan.responses.map(r=>r.ts.slice(0,10)).sort();plan.range=ds.length?[ds[0],ds[ds.length-1]]:null;
    return plan}
  async function commitSurvey(plan,data,sessionId,progress){
    const pid={};data.participants.forEach(p=>{if(p.email)pid[p.email.toLowerCase()]=p.id});
    const np=[...plan.people.values()].filter(p=>!pid[p.email]).map(p=>({full_name:p.name||p.email.split("@")[0],email:p.email}));
    const made=await DB.insertMany("participants",np);made.forEach(m=>pid[m.email.toLowerCase()]=m.id);progress&&progress(.4);
    await DB.insertMany("attendance",plan.responses.map(r=>({session_id:sessionId,participant_id:pid[r.email],attended_on:r.ts.slice(0,10),response_key:r.key,source:"survey"})));progress&&progress(.7);
    await DB.insertMany("feedback",plan.responses.map(r=>{const {key,email,ts,name,...rest}=r;return {session_id:sessionId,participant_id:pid[email],response_key:key,submitted_at:ts,...rest}}));progress&&progress(1)}

  /* ---------- export current data ---------- */
  function exportData(model){const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([["Course short name","Course full name","Category","Program","Semester","Year","Delivery","Provider","CPD points","Facilitators","Survey responses"],...model.offerings.map(s=>[s.session_code,s.title,s.category,s.program?.name||"",s.semester,s.academic_year,s.delivery_mode,s.provider_type||"",s.cpd_points??"",s.presenters.map(p=>p.name).join(" | "),model.responses.filter(r=>r.session_id===s.id).length])]),"Course offerings");
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([["Submitted","Course","Email","Overall satisfaction","Organized","Knowledgeable","Encouraged","Learned","Could seek help","Most useful","Suggestions","Instructor comments","Content comments","Other comments"],...model.responses.map(r=>[r.submitted_at,r.session?.title||"",r.person?.email||"",r.overall_satisfaction,r.organized,r.knowledgeable,r.encouraged,r.learned,r.help,r.most_useful,r.suggestions,r.instructor_comments,r.content_comments,r.other_comments])]),"Survey responses");
    XLSX.writeFile(wb,`TLC-Data-Export-${new Date().toISOString().slice(0,10)}.xlsx`)}
  window.TLC_IMPORT={readFile,parseCatalogue,commitCatalogue,parseSurvey,commitSurvey,exportData,programFor};
})();
