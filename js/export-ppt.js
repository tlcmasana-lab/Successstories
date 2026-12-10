/* PowerPoint export (PptxGenJS): big-numeral "Success in Numbers" storytelling on AU Blue / white cells. */
(function(){
  const BLUE="39A9DC",ORANGE="F29F00",FONT="Calibri";
  const f0=v=>v==null?"—":Math.round(v).toLocaleString(),f1=v=>v==null?"—":(Math.round(v*10)/10).toFixed(1);
  async function generate(ctx){
    const P=new PptxGenJS();P.layout="LAYOUT_WIDE";P.title="TLC Faculty Development – "+ctx.label;P.author="Teaching and Learning Center";const k=ctx.k,V=ctx.V;
    const base=(s,title,eb)=>{s.background={color:"FFFFFF"};s.addText((eb||"Faculty Development").toUpperCase(),{x:.6,y:.35,w:8,h:.3,fontFace:FONT,fontSize:12,bold:true,color:"6D6E71",charSpacing:2});s.addText(title,{x:.6,y:.65,w:12,h:.7,fontFace:FONT,fontSize:32,bold:true,color:BLUE});
      s.addShape(P.ShapeType.line,{x:.6,y:7.0,w:9.5,h:0,line:{color:ORANGE,width:1.5}});s.addText("Ajman University · Teaching and Learning Center · "+ctx.label,{x:.6,y:7.05,w:9,h:.3,fontFace:FONT,fontSize:10,color:"6D6E71"});
      s.addShape(P.ShapeType.ellipse,{x:11.6,y:6.5,w:1.6,h:1.6,fill:{type:"none"},line:{color:BLUE,width:3}});s.addShape(P.ShapeType.ellipse,{x:12.3,y:6.9,w:1.4,h:1.4,fill:{type:"none"},line:{color:ORANGE,width:3}})};
    let s=P.addSlide();s.background={color:BLUE};s.addText("FACULTY DEVELOPMENT",{x:.8,y:2.0,w:11,h:.8,fontFace:FONT,fontSize:34,color:"FFFFFF"});s.addText("ANALYTICS REPORT",{x:.8,y:2.7,w:11,h:1.1,fontFace:FONT,fontSize:54,bold:true,color:"FFFFFF"});
    s.addShape(P.ShapeType.line,{x:.8,y:4.0,w:2.2,h:0,line:{color:ORANGE,width:4}});s.addText(ctx.label.toUpperCase(),{x:.8,y:4.2,w:9,h:.5,fontFace:FONT,fontSize:20,bold:true,color:"000000",charSpacing:3});s.addText("Teaching and Learning Center · Ajman University",{x:.8,y:4.75,w:9,h:.4,fontFace:FONT,fontSize:16,color:"000000"});
    [[10.4,.6,3.6,"FFFFFF"],[11.8,2.0,3.2,ORANGE],[9.6,3.6,3.4,"FFFFFF"]].forEach(c=>s.addShape(P.ShapeType.ellipse,{x:c[0],y:c[1],w:c[2],h:c[2],fill:{type:"none"},line:{color:c[3],width:5}}));
    s=P.addSlide();s.background={color:BLUE};s.addText([{text:"SUCCESS ",options:{fontSize:40,color:"000000"}},{text:"IN NUMBERS",options:{fontSize:40,bold:true,color:"000000"}}],{x:.6,y:.35,w:9,h:.9,fontFace:FONT});s.addText(ctx.label.toUpperCase(),{x:.6,y:1.15,w:8,h:.4,fontFace:FONT,fontSize:16,bold:true,color:"000000",charSpacing:3});
    [[k.satisfaction==null?"—":f1(k.satisfaction)+"%","Satisfaction"],[k.learning==null?"—":f1(k.learning)+"%","Learning Impact"],[f0(k.participants),"Participants"],[f0(k.opportunities),"PD Opportunities"],[f0(k.facilitators),"Facilitators"],[f0(k.sessions),"Sessions"]].forEach((c,i)=>{const x=.6+(i%3)*4.1,y=1.8+Math.floor(i/3)*2.55,alt=i%2===1;
      s.addShape(P.ShapeType.rect,{x,y,w:4.0,h:2.45,fill:{color:alt?"FFFFFF":BLUE},line:{color:"000000",width:1.5}});s.addText(c[0],{x,y:y+.35,w:4.0,h:1.2,align:"center",fontFace:FONT,fontSize:56,bold:true,color:"000000"});s.addText(c[1].toUpperCase(),{x,y:y+1.6,w:4.0,h:.5,align:"center",fontFace:FONT,fontSize:15,bold:true,color:"000000",charSpacing:2})});
    s.addShape(P.ShapeType.line,{x:.6,y:7.0,w:12.2,h:0,line:{color:ORANGE,width:3}});
    const cs=(name,title,eb,w=1100,h=420)=>{const sl=P.addSlide();base(sl,title,eb);sl.addImage({data:TLC_CHARTS.toImage(name,V,w,h),x:.6,y:1.55,w:12.1,h:Math.min(5.3,12.1*h/w)})};
    if(k.responses){cs("participation","Participation Trend","Trend analysis");cs("satisfaction","Satisfaction & Learning Impact","Trend analysis");cs("likert","How Faculty Rated the Sessions","Survey results",1100,440);cs("engagement","Faculty Engagement Trend","Trend analysis")}
    s=P.addSlide();base(s,"Program Analysis","Programs");
    const hdr=["Program","Offerings","Courses","CPD pts","Responses","Satisfied","Facilitators"].map(t=>({text:t,options:{bold:true,fill:{color:BLUE},color:"000000",fontFace:FONT,fontSize:13}}));
    s.addTable([hdr,...ctx.programs.map(p=>[p.program.name,p.sessions,p.opportunities,f0(p.cpd),p.responses||"—",p.satisfaction==null?"—":f1(p.satisfaction)+"%",p.facilitators.length].map((v,i)=>({text:String(v),options:{fontFace:FONT,fontSize:13,color:"000000",align:i?"center":"left"}})))],{x:.6,y:1.6,w:12.1,colW:[3.6,1.3,1.3,1.3,1.5,1.5,1.6],border:{type:"solid",color:"D1D3D4",pt:.75},rowH:.45});
    cs("category","Offerings by Category","Breakdown",1100,460);cs("presenters","Facilitators by Courses Delivered","Facilitators",1100,440);cs("effectiveness","Program Effectiveness","Programs");
    if(k.responses){s=P.addSlide();base(s,"Success Stories","Participant voices");s.addText(ctx.achievements.slice(0,4).map(t=>({text:t,options:{bullet:true,breakLine:true}})),{x:.6,y:1.5,w:12,h:2,fontFace:FONT,fontSize:14,color:"000000",valign:"top"});
      V.stories.voices.slice(0,3).forEach((q,i)=>{const x=.6+i*4.1;s.addShape(P.ShapeType.rect,{x,y:3.7,w:3.95,h:3.0,fill:{color:"F4F5F5"},line:{color:"D1D3D4",width:1}});s.addShape(P.ShapeType.rect,{x,y:3.7,w:.08,h:3.0,fill:{color:ORANGE},line:{color:ORANGE,width:0}});
        s.addText("“"+(q.text.length>230?q.text.slice(0,227)+"…":q.text)+"”",{x:x+.2,y:3.8,w:3.6,h:2.4,fontFace:FONT,fontSize:12,italic:true,color:"000000",valign:"top"});s.addText("FACULTY PARTICIPANT · "+q.kind.toUpperCase(),{x:x+.2,y:6.3,w:3.6,h:.3,fontFace:FONT,fontSize:9,bold:true,color:"6D6E71"})})}
    const md=ctx.media;
    if(md&&md.photos.length){s=P.addSlide();base(s,"Event Gallery","Photos");const n=Math.min(6,md.photos.length),cols=n>4?3:n>1?2:1,rows=Math.ceil(n/cols),cw=12.1/cols-.15,chh=(5.2/rows)-.45;
      md.photos.slice(0,n).forEach((p,i)=>{const cx=.6+(i%cols)*(cw+.15),cy=1.55+Math.floor(i/cols)*(chh+.45),r=Math.min(cw/p.w,chh/p.h),w=p.w*r,h=p.h*r;
        s.addImage({data:p.data,x:cx+(cw-w)/2,y:cy+(chh-h)/2,w,h});const cap=p.caption||p.title||p.event;if(cap)s.addText(cap.length>80?cap.slice(0,77)+"…":cap,{x:cx,y:cy+chh+.02,w:cw,h:.38,fontFace:FONT,fontSize:10,color:"6D6E71",valign:"top"})})}
    if(md&&md.videos.length){s=P.addSlide();base(s,"Watch the Highlights","Videos");md.videos.slice(0,7).forEach((v,i)=>{s.addText(v.title,{x:.6,y:1.55+i*.7,w:12,h:.3,fontFace:FONT,fontSize:14,bold:true,color:"000000"});s.addText(v.url.length>110?v.url.slice(0,107)+"…":v.url,{x:.6,y:1.85+i*.7,w:12,h:.3,fontFace:FONT,fontSize:11,color:"0066AA",hyperlink:{url:v.url,tooltip:"Open video"}})})}
    const text=(title,secs)=>{const sl=P.addSlide();base(sl,title,"Insights");let y=1.5;secs.forEach(sec=>{sl.addText(sec.title,{x:.6,y,w:12,h:.4,fontFace:FONT,fontSize:18,bold:true,color:BLUE});y+=.42;sl.addText(sec.items.slice(0,4).map(t=>({text:t,options:{bullet:true,breakLine:true}})),{x:.8,y,w:11.8,h:1.1,fontFace:FONT,fontSize:13,color:"000000",valign:"top"});y+=1.2})};
    const K=Object.fromEntries(ctx.insights.map(i=>[i.key,i]));text("Executive Insights",[K.participation,K.satisfaction,K.growth]);text("Recognition & Recommendations",[K.recognition,K.recommendations]);
    s=P.addSlide();s.background={color:BLUE};s.addText("MAKE IT HAPPEN",{x:.8,y:3,w:12,h:1.4,fontFace:FONT,fontSize:60,bold:true,color:"000000"});s.addText("Thank you · Teaching and Learning Center",{x:.8,y:4.5,w:10,h:.5,fontFace:FONT,fontSize:20,color:"000000"});
    await P.writeFile({fileName:`TLC-Success-In-Numbers-${ctx.label.replace(/\s+/g,"-")}.pptx`});
  }
  window.TLC_PPT={generate};
})();
