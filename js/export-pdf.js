/* Executive PDF report (jsPDF). Charts render offscreen in light theme. opts.only="stories" produces the Success Stories report alone. */
(function(){
  const BLUE=[57,169,220],ORANGE=[242,159,0],K90=[65,64,66],K70=[109,110,113];
  async function logo(){try{const r=await fetch(window.TLC_CONFIG.LOGO_URL);if(!r.ok)return null;const b=await r.blob();return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})}catch(e){return null}}
  const f0=v=>v==null?"—":Math.round(v).toLocaleString(),f1=v=>v==null?"—":(Math.round(v*10)/10).toFixed(1);
  const ascii=s=>String(s??"").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,"-").replace(/…/g,"...").replace(/[^\x20-\x7E -ÿ]/g,"");
  async function generate(ctx,opts={}){
    const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"}),W=210,H=297,M=16,k=ctx.k,V=ctx.V,L=await logo(),stories=opts.only==="stories";let page=1;
    const ring=(cx,cy,r,col)=>{doc.setDrawColor(...col);doc.setLineWidth(1.6);doc.circle(cx,cy,r,"S");doc.setLineWidth(.25);doc.circle(cx,cy,r-3,"S")};
    const pattern=(x,y)=>{ring(x,y,26,BLUE);ring(x+34,y+10,26,ORANGE);ring(x+12,y+38,26,BLUE);ring(x+46,y+46,26,ORANGE)};
    const header=(title,eb)=>{doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(...K70);doc.text((eb||(stories?"SUCCESS STORIES":"EXECUTIVE REPORT")).toUpperCase(),M,16);doc.setFontSize(22);doc.setTextColor(...BLUE);doc.text(title,M,26);doc.setDrawColor(...BLUE);doc.setLineWidth(.6);doc.line(M,30,W-M,30)};
    const footer=()=>{doc.setDrawColor(...ORANGE);doc.setLineWidth(.5);doc.line(M,H-14,W-M,H-14);doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(...K70);doc.text(`Ajman University - Teaching and Learning Center - ${ctx.label}`,M,H-9);doc.text(String(page),W-M,H-9,{align:"right"})};
    const newPage=(t,eb)=>{footer();doc.addPage();page++;header(t,eb)};
    const chart=(name,x,y,w,h,title)=>{doc.setFont("helvetica","bold");doc.setFontSize(11);doc.setTextColor(0,0,0);doc.text(title,x,y);doc.addImage(TLC_CHARTS.toImage(name,V,900,Math.round(900*h/w)),"PNG",x,y+2,w,h)};
    function bullets(items,y,title){doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(...BLUE);if(title){doc.text(title,M,y);doc.setDrawColor(...ORANGE);doc.setLineWidth(.6);doc.line(M,y+2,M+20,y+2);y+=9}
      doc.setFont("helvetica","normal");doc.setFontSize(10);doc.setTextColor(0,0,0);
      items.forEach(it=>{const ln=doc.splitTextToSize(ascii(it),W-2*M-6);if(y+ln.length*4.8>H-22){newPage((stories?"Success Stories":"Insights")+" (cont.)");y=42;doc.setFont("helvetica","normal");doc.setFontSize(10);doc.setTextColor(0,0,0)}doc.setFillColor(...ORANGE);doc.circle(M+1.2,y-1.2,.9,"F");doc.text(ln,M+5,y);y+=ln.length*4.8+2.5});return y+5}
    // cover
    doc.setFillColor(...BLUE);doc.rect(0,0,W,165,"F");
    if(L){doc.setFillColor(255,255,255);doc.rect(M,14,70,22,"F");doc.addImage(L,"PNG",M+2,15,66,20)}else{doc.setFillColor(255,255,255);doc.rect(M,14,70,16,"F");doc.setTextColor(0,0,0);doc.setFont("helvetica","bold");doc.setFontSize(13);doc.text("AJMAN UNIVERSITY",M+4,24.5)}
    doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(30);doc.text(stories?"FACULTY":"FACULTY DEVELOPMENT",M,92);doc.setFont("helvetica","bold");doc.setFontSize(stories?40:38);doc.text(stories?"SUCCESS STORIES":"ANALYTICS REPORT",M,108);
    doc.setFontSize(14);doc.text(ctx.label.toUpperCase(),M,124);doc.setFont("helvetica","normal");doc.setFontSize(12);doc.text("Teaching and Learning Center",M,134);doc.setDrawColor(...ORANGE);doc.setLineWidth(1.2);doc.line(M,142,M+60,142);
    pattern(W-60,185);doc.setTextColor(0,0,0);doc.setFont("helvetica","bold");doc.setFontSize(12);doc.text("MAKE IT HAPPEN",M,H-24);doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(...K70);doc.text("Generated "+new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric"}),M,H-16);
    const rep=Object.entries(V.depth).filter(([n])=>+n>=2).reduce((a,[,c])=>a+c,0);
    if(!stories){
      doc.addPage();page++;header("KPI Summary");
      const tiles=[["Total Participants",f0(k.participants)],["Total Sessions",f0(k.sessions)],["Total Facilitators",f0(k.facilitators)],["Total Programs",f0(k.programs)],["Average Satisfaction",k.satisfaction==null?"-":f1(k.satisfaction)+"%"],["Learning Impact",k.learning==null?"-":f1(k.learning)+"%"],["PD Hours",k.pdHours==null?"n/a":f0(k.pdHours)],["PD Points (CPD offered)",f0(k.cpd)]];
      const tw=(W-2*M-8)/2;tiles.forEach((t,i)=>{const x=M+(i%2)*(tw+8),y=42+Math.floor(i/2)*38;doc.setFillColor(245,246,246);doc.rect(x,y,tw,32,"F");doc.setFillColor(...ORANGE);doc.rect(x,y,18,1.6,"F");doc.setFont("helvetica","bold");doc.setFontSize(8.5);doc.setTextColor(...K90);doc.text(t[0].toUpperCase(),x+5,y+10);doc.setFontSize(26);doc.setTextColor(0,0,0);doc.text(t[1],x+5,y+25)});
      bullets([`Participants = unique faculty who submitted survey feedback (${f0(k.responses)} responses). Satisfaction = % satisfied or very satisfied (mean ${f1(k.satisfactionMean)}/5). Learning Impact = % agreeing they learned something useful.`,`Sessions = live Moodle course offerings (${k.opportunities} distinct courses). PD Hours are not recorded in the Moodle report. PD Points = CPD points offered across offerings.`],200,"How to read these numbers");
      newPage("Trend Analysis");chart("participation",M,38,W-2*M,62,"Participation trend (weekly)");chart("satisfaction",M,112,W-2*M,62,"Satisfaction and learning impact");chart("engagement",M,186,W-2*M,62,"Faculty engagement trend");
      newPage("Course Effectiveness","Survey results");chart("likert",M,38,W-2*M,80,"How faculty rated the sessions");chart("depth",M,130,(W-2*M)/2-3,70,"Sessions attended per faculty");chart("category",M+(W-2*M)/2+3,130,(W-2*M)/2-3,70,"Offerings by category");
      newPage("Program Analysis");let y=40;const cols=[["Program",0],["Offer.",64],["Courses",82],["CPD",104],["Resp.",120],["Satisf.",138],["Facil.",160]];
      doc.setFillColor(...BLUE);doc.rect(M,y-5,W-2*M,8,"F");doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(0,0,0);cols.forEach(c=>doc.text(c[0],M+2+c[1],y));y+=8;doc.setFont("helvetica","normal");
      ctx.programs.forEach((p,i)=>{if(i%2===0){doc.setFillColor(245,246,246);doc.rect(M,y-4.5,W-2*M,7,"F")}doc.setTextColor(0,0,0);[p.program.name,p.sessions,p.opportunities,f0(p.cpd),p.responses||"-",p.satisfaction==null?"-":f1(p.satisfaction)+"%",p.facilitators.length].forEach((v,j)=>doc.text(ascii(v),M+2+cols[j][1],y));y+=7});
      chart("effectiveness",M,y+10,W-2*M,90,"Offerings, survey evidence and CPD points by programme");
      newPage("Facilitators");y=40;doc.setFillColor(...BLUE);doc.rect(M,y-5,W-2*M,8,"F");doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(0,0,0);[["#",0],["Facilitator",8],["Type",90],["Offerings",112],["Courses",138],["CPD pts",160]].forEach(c=>doc.text(c[0],M+2+c[1],y));y+=8;doc.setFont("helvetica","normal");
      V.fac.slice(0,10).forEach((p,i)=>{if(i%2===0){doc.setFillColor(245,246,246);doc.rect(M,y-4.5,W-2*M,7,"F")}doc.setTextColor(0,0,0);[i+1,p.name,p.type||"-",p.offerings,p.titles,f0(p.cpd)].forEach((v,j)=>doc.text(ascii(v),M+2+[0,8,90,112,138,160][j],y));y+=7});
      chart("presenters",M,y+8,W-2*M,70,"Facilitators by courses delivered");chart("mix",M,y+90,W-2*M,50,"Delivery and provider mix");
    }
    // success stories
    const st=V.stories;
    if(k.responses){ if(stories){doc.addPage();page++;header("Success Stories")}else newPage("Success Stories");
      let y=bullets(ctx.achievements,42,"Key achievements");
      if(st.usefulThemes.length)y=bullets(st.usefulThemes.map(t=>`${t.label} - ${t.n} mention${t.n>1?"s":""}`),y,"What faculty found most useful");
      if(y>H-60){newPage("Success Stories (cont.)");y=42}
      doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(...BLUE);doc.text("Participant voices",M,y);doc.setDrawColor(...ORANGE);doc.setLineWidth(.6);doc.line(M,y+2,M+20,y+2);y+=9;
      st.voices.forEach(q=>{const calc=()=>{doc.setFont("helvetica","italic");doc.setFontSize(10);const ln=doc.splitTextToSize('"'+ascii(q.text)+'"',W-2*M-12);return [ln,ln.length*4.8+11]};let [ln,h]=calc();if(y+h>H-20){newPage("Success Stories (cont.)");y=42;[ln,h]=calc()}
        doc.setFillColor(245,246,246);doc.rect(M,y-4,W-2*M,h,"F");doc.setFillColor(...ORANGE);doc.rect(M,y-4,1.6,h,"F");doc.setFont("helvetica","italic");doc.setFontSize(10);doc.setTextColor(0,0,0);doc.text(ln,M+6,y);doc.setFont("helvetica","bold");doc.setFontSize(7.5);doc.setTextColor(...K70);doc.text(("FACULTY PARTICIPANT - "+q.kind).toUpperCase(),M+6,y+ln.length*4.8+1.5);y+=h+4});
      if(st.suggThemes.length||st.sugg.length){if(y>H-60){newPage("Improvement Ideas");y=42}y=bullets([...st.suggThemes.map(t=>`${t.label} - ${t.n} mention${t.n>1?"s":""}`),...st.sugg.slice(0,6)],y+2,"What to improve")}
    }
    const md=ctx.media;
    if(md&&(md.photos.length||md.videos.length)){
      newPage("Event Gallery","Photos and videos");let y=40;const cw=(W-2*M-6)/2,ch=62;
      md.photos.forEach((p,i)=>{const col=i%2;if(col===0&&i>0){y+=ch+16}if(y+ch+14>H-20){newPage("Event Gallery (cont.)","Photos and videos");y=40}
        const x=M+col*(cw+6),r=Math.min(cw/p.w,ch/p.h),w=p.w*r,h=p.h*r;try{doc.addImage(p.data,"JPEG",x+(cw-w)/2,y+(ch-h)/2,w,h)}catch(e){}
        doc.setDrawColor(209,211,212);doc.setLineWidth(.2);doc.rect(x,y,cw,ch);const cap=ascii(p.caption||p.title||p.event||"");if(cap){doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(...K70);doc.text(doc.splitTextToSize(cap,cw).slice(0,2),x,y+ch+4.5)}});
      if(md.photos.length)y+=ch+16;if(md.photoTotal>md.photos.length){doc.setFont("helvetica","italic");doc.setFontSize(8.5);doc.setTextColor(...K70);doc.text(`Showing ${md.photos.length} of ${md.photoTotal} photos. See the Media Gallery for all.`,M,y);y+=8}
      if(md.videos.length){if(y>H-60){newPage("Event Gallery (cont.)","Photos and videos");y=40}
        doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(...BLUE);doc.text("Videos",M,y);doc.setDrawColor(...ORANGE);doc.setLineWidth(.6);doc.line(M,y+2,M+20,y+2);y+=9;
        md.videos.forEach(v=>{if(y>H-26){newPage("Event Gallery (cont.)","Photos and videos");y=40}doc.setFont("helvetica","bold");doc.setFontSize(10);doc.setTextColor(0,0,0);doc.text(ascii(v.title).slice(0,90),M,y);
          doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(0,102,170);const u=v.url.length>95?v.url.slice(0,92)+"...":v.url;doc.textWithLink(u,M,y+4.5,{url:v.url});y+=11})}
    }
    if(!stories){
      newPage("Executive Insights","Insights");let y=42;ctx.insights.filter(i=>i.key!=="recommendations").forEach(i=>{if(y>H-60){newPage("Executive Insights (cont.)","Insights");y=42}y=bullets(i.items,y,i.title)});
      newPage("Recommendations","Next steps");bullets(ctx.insights.find(i=>i.key==="recommendations").items,42,"Programme recommendations");
      newPage("Data Notes","Appendix");bullets(["Sources: Moodle Course Report (live course offerings; master/template and test courses excluded) and Microsoft Forms satisfaction survey(s).","The Moodle report has no dates, registrations or attendance; survey submissions are used as evidence of attendance. Attendance rate and department comparison need those fields.","Departments are not in the source files, so department comparison is not reported.",...V.quality.map(q=>`${q.label}: ${q.n} of ${k.sessions} offerings (${f0(q.pct)}%).`)],42,"Method and data coverage")}
    footer();doc.save(`TLC-${stories?"Success-Stories":"Faculty-Development-Report"}-${ctx.label.replace(/\s+/g,"-")}.pdf`);
  }
  window.TLC_PDF={generate};
})();
