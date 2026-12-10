/* Analytics over the two real sources. Nothing is estimated: metrics the data cannot support return null and the UI says so. */
(function(){
  const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0),mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,pc=(n,d)=>d?n/d*100:null;
  const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const ITEMS=[["overall_satisfaction","Overall satisfaction"],["organized","Organized & easy to follow"],["knowledgeable","Instructors knowledgeable"],["encouraged","Encouraged participation"],["learned","Learned something useful"],["help","Could seek help"]];
  const LEVELS=[[5,"Strongly agree / Very satisfied"],[4,"Agree / Satisfied"],[3,"Neutral"],[2,"Disagree / Dissatisfied"],[1,"Strongly disagree / Very dissatisfied"]];
  const fmtDay=d=>{const x=new Date(d+"T00:00:00Z");return MON[x.getUTCMonth()]+" "+x.getUTCDate()};
  function weekStart(d){const x=new Date(d+"T00:00:00Z"),k=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-k);return x.toISOString().slice(0,10)}

  function model(data){
    const P=Object.fromEntries(data.programs.map(p=>[p.id,p])),X=Object.fromEntries(data.presenters.map(p=>[p.id,p])),PT=Object.fromEntries(data.participants.map(p=>[p.id,p]));
    const sp={};data.session_presenters.forEach(l=>(sp[l.session_id]=sp[l.session_id]||[]).push(X[l.presenter_id]));
    const offerings=data.sessions.map(s=>({...s,program:P[s.program_id]||null,presenters:(sp[s.id]||[]).filter(Boolean)}));
    const S=Object.fromEntries(offerings.map(s=>[s.id,s]));
    const responses=data.feedback.filter(f=>f.submitted_at).map(f=>{const date=String(f.submitted_at).slice(0,10),d=new Date(date+"T00:00:00Z");
      const session=S[f.session_id]||null;return {...f,date,year:d.getUTCFullYear(),sem:d.getUTCMonth()<6?"Spring":"Fall",session,program:session?.program||null,person:PT[f.participant_id]||null}});
    const media=(data.media||[]).map(x=>({...x,session:S[x.session_id]||null})).sort((a,b)=>(b.featured-a.featured)||String(b.taken_on||b.created_at).localeCompare(String(a.taken_on||a.created_at)));
    return {offerings,responses,media,data,programs:data.programs.slice().sort((a,b)=>a.sort_order-b.sort_order)}}
  const offIn=(s,sc)=>(sc.year==="all"||s.academic_year==sc.year)&&(sc.semester==="all"||s.semester===sc.semester);
  const resIn=(r,sc)=>(sc.year==="all"||r.year==sc.year)&&(sc.semester==="all"||r.sem===sc.semester);

  function likertCounts(res){return ITEMS.map(([k,l])=>{const v=res.map(r=>r[k]).filter(x=>x!=null);return {key:k,label:l,n:v.length,mean:mean(v),counts:Object.fromEntries(LEVELS.map(([lv])=>[lv,v.filter(x=>x===lv).length])),
      top2:pc(v.filter(x=>x>=4).length,v.length),topBox:pc(v.filter(x=>x===5).length,v.length)}})}
  function weekly(res){const m={};res.forEach(r=>(m[weekStart(r.date)]=m[weekStart(r.date)]||[]).push(r));const seen=new Set();
    return Object.keys(m).sort().map(k=>{const g=m[k],ppl=new Set(g.map(r=>r.participant_id));let nw=0;ppl.forEach(p=>{if(!seen.has(p)){nw++;seen.add(p)}});
      const sat=g.filter(r=>r.overall_satisfaction!=null),lr=g.filter(r=>r.learned!=null);
      return {key:k,label:"Wk "+fmtDay(k),responses:g.length,unique:ppl.size,newFaculty:nw,returning:ppl.size-nw,cumulative:seen.size,satisfaction:pc(sat.filter(r=>r.overall_satisfaction>=4).length,sat.length),learning:pc(lr.filter(r=>r.learned>=4).length,lr.length)}})}
  function daily(res){const m={};res.forEach(r=>m[r.date]=(m[r.date]||0)+1);return Object.entries(m).sort().map(([d,n])=>({day:d,label:fmtDay(d),n}))}
  function facilitators(off){const m={};off.forEach(s=>s.presenters.forEach(p=>{if(p.kind==="Organisation")return;const g=m[p.id]=m[p.id]||{p,off:[]};g.off.push(s)}));
    return Object.values(m).map(g=>({id:g.p.id,name:g.p.name,type:g.p.presenter_type,offerings:g.off.length,cpd:sum(g.off,s=>s.cpd_points),delivery:{"Face to Face":g.off.filter(s=>s.delivery_mode==="Face to Face").length,"Online":g.off.filter(s=>s.delivery_mode==="Online").length,"Unspecified":g.off.filter(s=>!["Face to Face","Online"].includes(s.delivery_mode)).length},
      programs:[...new Set(g.off.map(s=>s.program?.name).filter(Boolean))],titles:[...new Set(g.off.map(s=>s.title))].length})).sort((a,b)=>b.offerings-a.offerings||a.name.localeCompare(b.name))}
  function kpis(off,res){const sat=res.filter(r=>r.overall_satisfaction!=null),lr=res.filter(r=>r.learned!=null);
    const pdh=off.filter(s=>s.duration_hours!=null);
    return {participants:new Set(res.map(r=>r.participant_id).filter(Boolean)).size,responses:res.length,sessions:off.length,
      opportunities:new Set(off.map(s=>s.title.toLowerCase().replace(/[^a-z0-9]/g,""))).size,
      facilitators:new Set(off.flatMap(s=>s.presenters.filter(p=>p.kind!=="Organisation").map(p=>p.id))).size,providers:new Set(off.flatMap(s=>s.presenters.filter(p=>p.kind==="Organisation").map(p=>p.id))).size,
      programs:new Set(off.map(s=>s.program_id).filter(Boolean)).size,
      satisfaction:pc(sat.filter(r=>r.overall_satisfaction>=4).length,sat.length),satisfactionMean:mean(sat.map(r=>r.overall_satisfaction)),veryHigh:pc(sat.filter(r=>r.overall_satisfaction===5).length,sat.length),
      learning:pc(lr.filter(r=>r.learned>=4).length,lr.length),learningMean:mean(lr.map(r=>r.learned)),
      cpd:sum(off,s=>s.cpd_points),pdHours:pdh.length?sum(pdh,s=>s.duration_hours):null,surveyed:new Set(res.map(r=>r.session_id)).size}}
  const NOISE=/^(thanks?( you)?( so much)?|thank you.*|non|none|no( comment| comments)?|nothing|good|very good|verry good|excellent|ok|n\/a|nil|all|great|all (is )?good|all sections)\W*$/i;
  const THEMES_USEFUL=[["Practical, hands-on activities",/practical|hands.?on|activit|example|interactive/i],["AI tools & applications",/\bai\b|tool|applicat|notebook|gemini|software|slides?|powerpoint/i],["Visual & multimedia design",/visual|multimedia|image|video|drawing|graphic/i],["Rubrics & assessment",/rubric|assess/i],["The whole session",/\ball\b.*(session|section|element|component)|whole|everything|all of it/i]];
  const THEMES_SUGG=[["More time / longer sessions",/time|extend|hour|longer/i],["More practical examples",/practical|example|activit/i],["Focus on one tool at a time",/one (software|application|app|tool)|not more|focus/i],["Step-by-step guidance & materials",/step|guideline|distribute|material|handout/i],["Discipline-specific relevance",/specialis|discipline|applicab|relevan/i],["More discussion & Q&A",/discussion|question|q&a/i]];
  function themes(texts,defs){return defs.map(([label,re])=>({label,n:texts.filter(t=>re.test(t)).length})).filter(t=>t.n).sort((a,b)=>b.n-a.n)}
  function stories(res){
    const ok=t=>t&&t.length>=8&&!NOISE.test(t);
    const useful=res.map(r=>r.most_useful).filter(ok),sugg=res.map(r=>r.suggestions).filter(t=>ok(t)&&!/^(none|nothing|non)\b/i.test(t));
    const pool=[];res.forEach(r=>[["Most useful",r.most_useful,30],["Instructor",r.instructor_comments,25],["Content",r.content_comments,25],["Overall",r.other_comments,35]].forEach(([k,t,min])=>{if(t&&t.length>=min&&!NOISE.test(t))pool.push({kind:k,text:t,date:r.date})}));
    const seen=new Set(),voices=pool.sort((a,b)=>b.text.length-a.text.length).filter(q=>{const key=q.text.toLowerCase().slice(0,40);if(seen.has(key))return false;seen.add(key);return true}).slice(0,8);
    return {useful,sugg,usefulThemes:themes(useful,THEMES_USEFUL),suggThemes:themes(sugg,THEMES_SUGG),voices,commentCount:pool.length}}
  function view(m,sc){
    const off=m.offerings.filter(s=>offIn(s,sc)),res=m.responses.filter(r=>resIn(r,sc)),k=kpis(off,res);
    const cats=Object.entries(off.reduce((a,s)=>(a[s.category||"Uncategorised"]=(a[s.category||"Uncategorised"]||0)+1,a),{})).map(([name,n])=>({name:name.trim(),n})).sort((a,b)=>b.n-a.n);
    const mix={};off.forEach(s=>{const p=s.provider_type||"Not recorded",d=["Face to Face","Online"].includes(s.delivery_mode)?s.delivery_mode:"Not recorded";(mix[p]=mix[p]||{})[d]=(mix[p][d]||0)+1});
    const programs=m.programs.map(p=>{const o=off.filter(s=>s.program_id===p.id),r=res.filter(x=>x.program?.id===p.id),kk=kpis(o,r);
      const w=weekly(r),n=w.length;return {program:p,...kk,list:o,res:r,weekly:w,growth:n>=2&&w[n-2].responses?(w[n-1].responses-w[n-2].responses)/w[n-2].responses*100:null,facilitators:facilitators(o),internalShare:pc(o.filter(s=>s.provider_type==="Internal").length,o.filter(s=>s.provider_type).length)}});
    const per={};m.offerings.forEach(s=>{const key=`${s.academic_year} ${s.semester}`;(per[key]=per[key]||{key,off:[],res:[]}).off.push(s)});
    m.responses.forEach(r=>{const key=`${r.year} ${r.sem}`;(per[key]=per[key]||{key,off:[],res:[]}).res.push(r)});
    const periods=Object.values(per).sort((a,b)=>a.key.localeCompare(b.key)).map(g=>({key:g.key,...kpis(g.off,g.res)}));
    const depthMap={};res.forEach(r=>depthMap[r.participant_id]=(depthMap[r.participant_id]||0)+1);const depth=Object.values(depthMap).reduce((a,n)=>(a[n]=(a[n]||0)+1,a),{});
    const quality=[["No facilitator recorded",off.filter(s=>!s.presenters.length).length],["Delivery mode missing",off.filter(s=>!["Face to Face","Online"].includes(s.delivery_mode)).length],["CPD points missing",off.filter(s=>s.cpd_points==null).length],["Provider type missing",off.filter(s=>!s.provider_type).length],["No survey feedback yet",off.filter(s=>!res.some(r=>r.session_id===s.id)).length]].map(([l,n])=>({label:l,n,pct:pc(n,off.length)||0}));
    return {sc,m,off,res,k,weekly:weekly(res),daily:daily(res),cats,mix,fac:facilitators(off),programs,periods,likert:likertCounts(res),depth,quality,stories:stories(res),all:m.data,allOff:m.offerings,allRes:m.responses}}

  /* ---------- AI insights (rule-based narrative engine; works offline) ---------- */
  function insights(V){
    const k=V.k,f=(v,d=0)=>v==null?"—":(+v).toFixed(d),out=[],lbl=V.sc.year==="all"?"all periods":(V.sc.semester==="all"?V.sc.year:V.sc.semester+" "+V.sc.year);
    const s=V.stories,lk=V.likert,w=V.weekly,items=lk.filter(i=>i.key!=="overall_satisfaction"&&i.n);
    // participation
    const p=[`${k.sessions} course offerings (${k.opportunities} distinct PD opportunities) ran in ${lbl}, delivered by ${k.facilitators} facilitators${k.providers?` and ${k.providers} external provider${k.providers>1?"s":""}`:""}.`];
    if(k.responses){const peak=V.daily.slice().sort((a,b)=>b.n-a.n)[0],rep=Object.entries(V.depth).filter(([n])=>+n>=2).reduce((a,[,c])=>a+c,0);
      p.push(`${k.responses} survey responses came from ${k.participants} faculty across ${V.daily.length} session days; peak day ${peak.label} (${peak.n} responses).`);
      p.push(`${f(pc(rep,k.participants),0)}% of surveyed faculty (${rep} of ${k.participants}) returned for 2+ sessions – strong repeat engagement.`)}
    else p.push("No survey responses fall in this period yet – import a satisfaction survey to unlock participation analytics.");
    out.push({key:"participation",title:"Participation trends",items:p});
    // satisfaction
    const sa=[];if(k.responses){sa.push(`${f(k.satisfaction,0)}% satisfied or very satisfied (${f(k.veryHigh,0)}% very satisfied); mean ${f(k.satisfactionMean,2)} / 5.`);sa.push(`${f(k.learning,0)}% agree they learned something useful (mean ${f(k.learningMean,2)} / 5).`);
      if(items.length){const lo=items.slice().sort((a,b)=>a.mean-b.mean)[0],hi=items.slice().sort((a,b)=>b.mean-a.mean)[0];sa.push(`Strongest item: “${hi.label}” (${f(hi.mean,2)}). Lowest: “${lo.label}” (${f(lo.mean,2)}, ${lo.n-Math.round(lo.n*lo.top2/100)} neutral).`)}
      if(w.length>1)sa.push(`Weekly satisfaction ranged ${f(Math.min(...w.map(x=>x.satisfaction)),0)}%–${f(Math.max(...w.map(x=>x.satisfaction)),0)}%.`)}
    else sa.push("Satisfaction cannot be calculated: no survey responses in this period.");
    out.push({key:"satisfaction",title:"Satisfaction analysis",items:sa});
    // growth
    const g=[],cov=k.sessions?k.surveyed/k.sessions*100:0;
    g.push(`Only ${k.surveyed} of ${k.sessions} offerings (${f(cov,0)}%) have survey evidence – the biggest opportunity is collecting feedback for every programme.`);
    const noFb=V.programs.filter(x=>x.sessions&&!x.responses).sort((a,b)=>b.sessions-a.sessions).slice(0,3);if(noFb.length)g.push(`Programmes with offerings but no feedback yet: ${noFb.map(x=>`${x.program.name} (${x.sessions})`).join(", ")}.`);
    const on=V.off.filter(x=>x.delivery_mode==="Online").length,f2=V.off.filter(x=>x.delivery_mode==="Face to Face").length;if(on+f2)g.push(`Delivery mix: ${f(pc(f2,on+f2),0)}% face-to-face, ${f(pc(on,on+f2),0)}% online (where recorded).`);
    const q=V.quality.find(x=>x.label==="CPD points missing");if(q&&q.n)g.push(`${q.n} offerings (${f(q.pct,0)}%) carry no CPD points – recording them would raise reportable PD points.`);
    const ext=V.off.filter(x=>x.provider_type==="External").length;if(V.off.some(x=>x.provider_type))g.push(`${ext} offerings (${f(pc(ext,V.off.filter(x=>x.provider_type).length),0)}%) use external providers (e.g. FutureLearn self-paced courses).`);
    out.push({key:"growth",title:"Growth opportunities",items:g});
    // recommendations
    const r=[];s.suggThemes.slice(0,3).forEach(t=>r.push(`${t.label} – raised by ${t.n} participant${t.n>1?"s":""}.`));
    r.push("Add a short end-of-session survey link to every offering so each programme can report satisfaction and learning impact.");
    if(V.quality.find(x=>x.label==="No facilitator recorded")?.n)r.push(`Complete facilitator names for ${V.quality.find(x=>x.label==="No facilitator recorded").n} offerings to enable full facilitator reporting.`);
    r.push("Record session dates and registration counts in Moodle/TLC records to unlock attendance-rate and semester-over-semester trends.");
    out.push({key:"recommendations",title:"Programme recommendations",items:r});
    // recognition
    const rc=V.fac.slice(0,5).map((x,i)=>`${i+1}. ${x.name} – ${x.offerings} offerings (${x.titles} distinct courses), ${f(x.cpd,0)} CPD points offered.`);
    if(k.responses){const kn=lk.find(i=>i.key==="knowledgeable");if(kn&&kn.n)rc.push(`Survey instructors rated knowledgeable by ${f(kn.top2,0)}% (${f(kn.topBox,0)}% strongly agree).`);const ic=V.res.filter(r=>/excellent|knowledgeable|competent|well-prepared|skilled|expert/i.test(r.instructor_comments||"")).length;if(ic)rc.push(`${ic} participant comments specifically praise the instructor.`)}
    out.push({key:"recognition",title:"Facilitator recognition",items:rc.length?rc:["Facilitators appear once offerings with named presenters are imported."]});
    return out}
  function achievements(V){const k=V.k,f=(v,d=0)=>v==null?"—":(+v).toFixed(d),a=[],rep=Object.entries(V.depth).filter(([n])=>+n>=2).reduce((x,[,c])=>x+c,0),kn=V.likert.find(i=>i.key==="knowledgeable"),org=V.likert.find(i=>i.key==="organized");
    if(k.responses){a.push(`${k.participants} faculty members shared ${k.responses} pieces of feedback – ${f(pc(rep,k.participants),0)}% attended two or more sessions.`);a.push(`${f(k.satisfaction,0)}% satisfied or very satisfied overall (${f(k.veryHigh,0)}% very satisfied).`);a.push(`${f(k.learning,0)}% agree they learned something useful.`);
      if(kn&&kn.n)a.push(`${f(kn.top2,0)}% found the instructors knowledgeable; ${f(org.top2,0)}% found the sessions organized and easy to follow.`)}
    a.push(`${k.sessions} course offerings across ${k.opportunities} distinct PD opportunities, led by ${k.facilitators} facilitators${k.providers?` plus ${k.providers} external provider${k.providers>1?"s":""}`:""}.`);
    if(k.cpd)a.push(`${f(k.cpd,0)} CPD points offered to faculty across ${V.off.filter(s=>s.cpd_points).length} accredited offerings.`);return a}
  const mediaIn=(x,sc)=>{if(x.taken_on){const d=new Date(x.taken_on+"T00:00:00Z");return (sc.year==="all"||d.getUTCFullYear()==sc.year)&&(sc.semester==="all"||(d.getUTCMonth()<6?"Spring":"Fall")===sc.semester)}return x.session?offIn(x.session,sc):true};
  window.TLC_A={mediaIn,model,view,insights,achievements,offIn,resIn,fmtDay,ITEMS,LEVELS,MON};
})();
