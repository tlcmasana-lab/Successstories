/* ECharts option builders – shared by the dashboard (live theme) and PDF/PPT export (forced light). All take a view V from TLC_A.view. */
(function(){
  const PAL=["#39a9dc","#f29f00","#164e9f","#0d657d","#6d9d31","#8c2534","#f6c900","#8c6e4b"];
  const THEMES={light:{text:"#000",sub:"#414042",muted:"#6d6e71",line:"#d1d3d4",bg:"transparent",card:"#fff"},dark:{text:"#fff",sub:"#d1d3d4",muted:"#a7a9ac",line:"rgba(255,255,255,.14)",bg:"transparent",card:"#0d1115"}};
  const R=v=>v==null?null:Math.round(v*10)/10;
  const base=t=>({color:PAL,textStyle:{fontFamily:'DIN,"DIN Pro",Calibri,Carlito,sans-serif',color:t.sub},backgroundColor:t.bg,animationDuration:800,animationEasing:"cubicOut",
    grid:{left:8,right:16,top:38,bottom:8,containLabel:true},legend:{top:0,textStyle:{color:t.sub},icon:"roundRect",itemWidth:12,itemHeight:6},
    tooltip:{trigger:"axis",confine:true,backgroundColor:"#000",borderWidth:0,textStyle:{color:"#fff"}}});
  const ax=(t,o={})=>({axisLine:{lineStyle:{color:t.line}},axisTick:{show:false},axisLabel:{color:t.sub,fontSize:12},splitLine:{lineStyle:{color:t.line}},...o});
  const none=(t,msg)=>({graphic:{type:"text",left:"center",top:"middle",style:{text:msg,fill:t.muted,fontSize:14,fontFamily:"inherit"}}});
  const wrap=(s,n=26)=>s.length>n?s.slice(0,n-1)+"…":s;
  const B={
    participation(V,t){const w=V.weekly;if(!w.length)return none(t,"No survey responses in this period");
      return {...base(t),xAxis:{type:"category",data:w.map(x=>x.label),...ax(t,{splitLine:{show:false}})},yAxis:{type:"value",minInterval:1,...ax(t)},
        series:[{name:"Survey responses (attendances)",type:"bar",data:w.map(x=>x.responses),barMaxWidth:44,itemStyle:{color:"#39a9dc"},label:{show:true,position:"top",color:t.text}},{name:"Unique faculty",type:"line",smooth:true,symbolSize:8,lineStyle:{width:3,color:"#f29f00"},itemStyle:{color:"#f29f00"},data:w.map(x=>x.unique)}]}},
    satisfaction(V,t){const w=V.weekly;if(!w.length)return none(t,"No survey responses in this period");const vals=w.flatMap(x=>[x.satisfaction,x.learning]).filter(v=>v!=null),mn=Math.max(0,Math.floor(Math.min(...vals)/10)*10-10);
      const s=(n,k,c)=>({name:n,type:"line",smooth:true,symbolSize:9,data:w.map(x=>R(x[k])),lineStyle:{width:3,color:c},itemStyle:{color:c},label:{show:w.length<=8,color:t.text,formatter:q=>q.value+"%"}});
      return {...base(t),tooltip:{...base(t).tooltip,valueFormatter:v=>v+"%"},xAxis:{type:"category",data:w.map(x=>x.label),...ax(t,{splitLine:{show:false}})},yAxis:{type:"value",min:mn,max:100,...ax(t,{axisLabel:{color:t.sub,formatter:"{value}%"}})},
        series:[s("% Satisfied / very satisfied","satisfaction","#39a9dc"),s("% Learned something useful","learning","#f29f00")]}},
    engagement(V,t){const w=V.weekly;if(!w.length)return none(t,"No survey responses in this period");
      return {...base(t),xAxis:{type:"category",data:w.map(x=>x.label),...ax(t,{splitLine:{show:false}})},yAxis:[{type:"value",minInterval:1,name:"Faculty",nameTextStyle:{color:t.sub},...ax(t)},{type:"value",minInterval:1,name:"Cumulative",nameTextStyle:{color:t.sub},...ax(t,{splitLine:{show:false}})}],
        series:[{name:"New faculty",type:"bar",stack:"f",barMaxWidth:44,data:w.map(x=>x.newFaculty),itemStyle:{color:"#39a9dc"}},{name:"Returning faculty",type:"bar",stack:"f",barMaxWidth:44,data:w.map(x=>x.returning),itemStyle:{color:"#164e9f"}},
          {name:"Cumulative unique faculty",type:"line",yAxisIndex:1,smooth:true,symbolSize:8,lineStyle:{width:3,color:"#f29f00"},itemStyle:{color:"#f29f00"},data:w.map(x=>x.cumulative)}]}},
    depth(V,t){const d=V.depth,ks=Object.keys(d).map(Number).sort((a,b)=>a-b);if(!ks.length)return none(t,"No survey responses in this period");
      return {...base(t),legend:{show:false},xAxis:{type:"category",data:ks.map(n=>n+(n===1?" session":" sessions")),...ax(t,{splitLine:{show:false}})},yAxis:{type:"value",minInterval:1,name:"Faculty",nameTextStyle:{color:t.sub},...ax(t)},
        series:[{type:"bar",barMaxWidth:60,data:ks.map(n=>d[n]),itemStyle:{color:"#0d657d"},label:{show:true,position:"top",color:t.text}}]}},
    category(V,t){const c=V.cats.slice(0,12).reverse();if(!c.length)return none(t,"No offerings in this period");
      return {...base(t),grid:{left:8,right:36,top:8,bottom:8,containLabel:true},legend:{show:false},xAxis:{type:"value",minInterval:1,...ax(t)},yAxis:{type:"category",data:c.map(x=>wrap(x.name,34)),...ax(t,{splitLine:{show:false}})},
        series:[{type:"bar",data:c.map(x=>x.n),barMaxWidth:18,itemStyle:{color:"#39a9dc"},label:{show:true,position:"right",color:t.text}}]}},
    presenters(V,t){const f=V.fac.slice(0,10).reverse();if(!f.length)return none(t,"No facilitators recorded");
      const s=(k,c)=>({name:k,type:"bar",stack:"d",barMaxWidth:18,data:f.map(x=>x.delivery[k]),itemStyle:{color:c}});
      return {...base(t),grid:{left:8,right:30,top:36,bottom:8,containLabel:true},xAxis:{type:"value",minInterval:1,...ax(t)},yAxis:{type:"category",data:f.map(x=>wrap(x.name,26)),...ax(t,{splitLine:{show:false}})},
        series:[s("Face to Face","#39a9dc"),s("Online","#f29f00"),s("Unspecified",t===THEMES.dark?"rgba(255,255,255,.3)":"#bcbec0")]}},
    mix(V,t){const ps=Object.keys(V.mix);if(!ps.length)return none(t,"No offerings in this period");const ds=["Face to Face","Online","Not recorded"],cols=["#39a9dc","#f29f00",t===THEMES.dark?"rgba(255,255,255,.3)":"#bcbec0"];
      return {...base(t),xAxis:{type:"category",data:ps.map(p=>p==="Not recorded"?"Provider not recorded":p),...ax(t,{splitLine:{show:false}})},yAxis:{type:"value",minInterval:1,...ax(t)},
        series:ds.map((d,i)=>({name:d,type:"bar",stack:"m",barMaxWidth:60,data:ps.map(p=>V.mix[p][d]||0),itemStyle:{color:cols[i]},label:{show:true,color:i===2?"#000":"#000",formatter:q=>q.value||""}}))}},
    likert(V,t){const L=V.likert.filter(i=>i.n);if(!L.length)return none(t,"No survey responses in this period");const cols={5:"#164e9f",4:"#39a9dc",3:"#bcbec0",2:"#f29f00",1:"#8c2534"};const lv=[[5,"Strongly agree / Very satisfied"],[4,"Agree / Satisfied"],[3,"Neutral"],[2,"Disagree"],[1,"Strongly disagree"]];const ls=L.slice().reverse();
      return {...base(t),grid:{left:8,right:20,top:48,bottom:8,containLabel:true},tooltip:{...base(t).tooltip,formatter:p=>{const it=ls[p[0].dataIndex];return `<b>${it.label}</b> (n=${it.n})<br/>`+lv.map(([k,l])=>`${l}: ${it.counts[k]} (${R(it.counts[k]/it.n*100)}%)`).join("<br/>")+`<br/>Mean ${R(it.mean*100)/100} / 5`}},
        legend:{top:0,textStyle:{color:t.sub,fontSize:11},icon:"roundRect",itemWidth:10,itemHeight:6,itemGap:10},xAxis:{type:"value",max:100,...ax(t,{axisLabel:{color:t.sub,formatter:"{value}%"}})},yAxis:{type:"category",data:ls.map(i=>i.label),...ax(t,{splitLine:{show:false}})},
        series:lv.map(([k,l])=>({name:l,type:"bar",stack:"s",barMaxWidth:26,data:ls.map(i=>R(i.counts[k]/i.n*100)),itemStyle:{color:cols[k]},label:{show:k>=4,color:k===5?"#fff":"#000",formatter:q=>q.value>=8?q.value+"%":""}}))}},
    effectiveness(V,t){const p=V.programs.filter(x=>x.sessions||x.responses);if(!p.length)return none(t,"No offerings in this period");
      return {...base(t),xAxis:{type:"category",data:p.map(x=>wrap(x.program.name,16)),axisLabel:{color:t.sub,fontSize:11,interval:0,rotate:p.length>5?20:0},axisLine:{lineStyle:{color:t.line}},axisTick:{show:false}},yAxis:[{type:"value",name:"Count",nameTextStyle:{color:t.sub},...ax(t)},{type:"value",name:"CPD points",nameTextStyle:{color:t.sub},...ax(t,{splitLine:{show:false}})}],
        series:[{name:"Offerings",type:"bar",barMaxWidth:26,data:p.map(x=>x.sessions),itemStyle:{color:"#39a9dc"}},{name:"Survey responses",type:"bar",barMaxWidth:26,data:p.map(x=>x.responses),itemStyle:{color:"#f29f00"}},{name:"CPD points offered",type:"line",yAxisIndex:1,symbolSize:8,lineStyle:{width:3,color:"#164e9f"},itemStyle:{color:"#164e9f"},data:p.map(x=>x.cpd)}]}},
    semesters(V,t){const p=V.periods;if(!p.length)return none(t,"No data yet");
      return {...base(t),tooltip:{...base(t).tooltip,formatter:q=>{const x=p[q[0].dataIndex];return `<b>${x.key}</b><br/>Offerings: ${x.sessions}<br/>CPD points: ${x.cpd}<br/>Survey responses: ${x.responses} (${x.participants} faculty)<br/>Satisfied: ${x.satisfaction==null?"—":R(x.satisfaction)+"%"}`}},
        xAxis:{type:"category",data:p.map(x=>x.key),...ax(t,{splitLine:{show:false}})},yAxis:{type:"value",minInterval:1,...ax(t)},
        series:[{name:"Offerings",type:"bar",barMaxWidth:44,data:p.map(x=>x.sessions),itemStyle:{color:"#39a9dc"},label:{show:true,position:"top",color:t.text}},{name:"Survey responses",type:"bar",barMaxWidth:44,data:p.map(x=>x.responses),itemStyle:{color:"#f29f00"},label:{show:true,position:"top",color:t.text}}]}},
    quality(V,t){const q=V.quality.slice().reverse();return {...base(t),grid:{left:8,right:50,top:8,bottom:8,containLabel:true},legend:{show:false},tooltip:{...base(t).tooltip,formatter:p=>`${q[p[0].dataIndex].label}: ${q[p[0].dataIndex].n} offerings (${R(q[p[0].dataIndex].pct)}%)`},
      xAxis:{type:"value",max:100,...ax(t,{axisLabel:{color:t.sub,formatter:"{value}%"}})},yAxis:{type:"category",data:q.map(x=>x.label),...ax(t,{splitLine:{show:false}})},series:[{type:"bar",barMaxWidth:18,data:q.map(x=>R(x.pct)),itemStyle:{color:"#f29f00"},label:{show:true,position:"right",color:t.text,formatter:p=>p.value+"%"}}]}},
    spark(d,t){const m=d.values;return {animation:false,grid:{left:0,right:0,top:2,bottom:2},xAxis:{type:"category",show:false,data:m.map((_,i)=>i)},yAxis:{type:"value",show:false,min:"dataMin"},tooltip:{show:false},series:[{type:"line",smooth:true,symbol:"none",data:m,lineStyle:{width:2,color:d.color||"#39a9dc"},areaStyle:{color:d.color||"#39a9dc",opacity:.15}}]}}
  };
  const summary={participation:"Weekly survey responses and unique faculty",satisfaction:"Weekly satisfaction and learning impact percentages",engagement:"New versus returning faculty per week with cumulative total",depth:"Number of faculty by sessions attended",category:"Course offerings by Moodle category",presenters:"Facilitators ranked by courses delivered",mix:"Offerings by provider type and delivery mode",likert:"Survey ratings distribution by question",effectiveness:"Offerings, survey responses and CPD points by programme",semesters:"Offerings and survey responses by semester",quality:"Share of offerings missing key data"};
  function render(el,name,V,theme){const c=echarts.getInstanceByDom(el)||echarts.init(el,null,{renderer:"canvas"});c.setOption(B[name](V,THEMES[theme]),true);el.setAttribute("role","img");el.setAttribute("aria-label",summary[name]||name);return c}
  function toImage(name,V,w=900,h=380){const el=document.createElement("div");el.style.cssText=`position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;document.body.appendChild(el);
    const c=echarts.init(el,null,{renderer:"canvas"});const o=B[name](V,{...THEMES.light,bg:"#ffffff"});o.animation=false;o.backgroundColor="#ffffff";c.setOption(o);const url=c.getDataURL({pixelRatio:2,backgroundColor:"#fff"});c.dispose();el.remove();return url}
  window.TLC_CHARTS={render,toImage,PAL,THEMES};
})();
