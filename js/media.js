/* Media helpers: video link parsing (YouTube / Vimeo / Microsoft Stream-SharePoint / mp4 / HLS), URL resolution, image downscaling, lightbox viewer. */
(function(){
  const DB=TLC_DB;
  function parseVideo(input){input=String(input||"").trim();if(!input)return null;const ifr=input.match(/<iframe[^>]+src=["']([^"']+)["']/i);const url=ifr?ifr[1].replace(/&amp;/g,"&"):input;if(!ifr&&/\s|</.test(url))return null;let m;
    if((m=url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/i)))return {type:"youtube",id:m[1],embed:`https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`,thumb:`https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`,watch:`https://youtu.be/${m[1]}`,url};
    if((m=url.match(/vimeo\.com\/(?:video\/|.*\/)?(\d{6,})/i)))return {type:"vimeo",id:m[1],embed:`https://player.vimeo.com/video/${m[1]}`,watch:`https://vimeo.com/${m[1]}`,url};
    if(/\.m3u8(\?|#|$)/i.test(url))return {type:"hls",src:url,watch:url,url};
    if(/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(url))return {type:"file",src:url,watch:url,url};
    if(/^https:\/\/[^/]*(sharepoint\.com|microsoftstream\.com|stream\.microsoft\.com|office\.com|teams\.microsoft\.com|vimeopro\.com|wistia\.(com|net)|loom\.com)\//i.test(url))return {type:"iframe",embed:url,watch:url,url};
    return null}
  const hlsLoad=()=>window.Hls?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement("script");s.src="js/vendor/hls.min.js";s.onload=res;s.onerror=()=>rej(new Error("Could not load HLS player"));document.head.appendChild(s)});
  /* resolve an item to {src,thumb,v} so views can render it */
  async function resolve(item){const o={...item};
    if(item.kind==="photo"){o.src=await DB.mediaUrl(item);o.thumb=o.src}
    else{if(item.source==="upload"){o.v={type:"file",src:await DB.mediaUrl(item)};o.src=o.v.src}else{o.v=parseVideo(item.url);o.thumb=o.v?.thumb||null;o.src=o.v?.watch||item.url}}
    return o}
  const resolveAll=items=>Promise.all(items.map(resolve));
  /* downscale an image file for storage. Returns {blob,dataUrl,w,h} */
  function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>res(i);i.onerror=()=>rej(new Error("Could not read image"));i.src=src})}
  async function downscale(file,max=1600,q=.82){const url=URL.createObjectURL(file);try{const img=await loadImg(url),k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k);
    const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);const dataUrl=c.toDataURL("image/jpeg",q);const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q));return {blob,dataUrl,w,h}}finally{URL.revokeObjectURL(url)}}
  /* data URL of any image src for PDF/PPT (CORS permitting) */
  async function toDataUrl(src,max=1100){if(!src)return null;try{const img=await loadImg(src),k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);return {data:c.toDataURL("image/jpeg",.85),w,h}}catch(e){return null}}
  async function prepareExport(items,maxPhotos=6){const res=await resolveAll(items),photos=[];
    for(const p of res.filter(x=>x.kind==="photo").slice(0,maxPhotos)){const d=await toDataUrl(p.src);if(d)photos.push({title:p.title||"",caption:p.caption||"",event:p.session?.title||"",...d})}
    return {photos,videos:res.filter(x=>x.kind==="video").map(v=>({title:v.title||"Video",caption:v.caption||"",event:v.session?.title||"",url:v.src||v.url||""})).filter(v=>v.url),photoTotal:items.filter(x=>x.kind==="photo").length}}
  /* ---------- lightbox ---------- */
  let LB,state={items:[],i:0,opener:null};
  function ensure(){if(LB)return;LB=document.createElement("div");LB.className="lightbox";LB.hidden=true;LB.setAttribute("role","dialog");LB.setAttribute("aria-modal","true");LB.setAttribute("aria-label","Media viewer");
    LB.innerHTML=`<button class="lb-btn lb-close" aria-label="Close viewer">×</button><button class="lb-btn lb-prev" aria-label="Previous">‹</button><div class="lb-stage"></div><button class="lb-btn lb-next" aria-label="Next">›</button><div class="lb-cap"></div>`;document.body.appendChild(LB);
    LB.addEventListener("click",e=>{if(e.target===LB||e.target.classList.contains("lb-stage"))close()});LB.querySelector(".lb-close").onclick=close;LB.querySelector(".lb-prev").onclick=()=>go(-1);LB.querySelector(".lb-next").onclick=()=>go(1);
    document.addEventListener("keydown",e=>{if(LB.hidden)return;if(e.key==="Escape")close();else if(e.key==="ArrowLeft")go(-1);else if(e.key==="ArrowRight")go(1)})}
  async function show(){const it=state.items[state.i],st=LB.querySelector(".lb-stage"),cap=LB.querySelector(".lb-cap");st.innerHTML="";
    LB.querySelector(".lb-prev").style.visibility=LB.querySelector(".lb-next").style.visibility=state.items.length>1?"visible":"hidden";
    const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    if(it.kind==="photo"){const im=new Image();im.src=it.src;im.alt=it.caption||it.title||"Event photo";st.appendChild(im)}
    else{const v=it.v;if(!v){st.innerHTML=`<p style="color:#fff">This video link is not supported. <a style="color:#f6c900" href="${esc(it.url)}" target="_blank" rel="noopener">Open it in a new tab</a></p>`}
      else if(v.type==="file"||v.type==="hls"){const el=document.createElement("video");el.controls=true;el.autoplay=true;el.playsInline=true;el.preload="metadata";st.appendChild(el);
        if(v.type==="hls"&&!el.canPlayType("application/vnd.apple.mpegurl")){try{await hlsLoad();if(Hls.isSupported()){const h=new Hls();h.loadSource(v.src);h.attachMedia(el)}}catch(e){st.innerHTML=`<p style="color:#fff">${esc(e.message)}</p>`}}else el.src=v.src}
      else{const f=document.createElement("iframe");f.src=v.embed;f.title=it.title||"Video";f.allow="autoplay; fullscreen; picture-in-picture; encrypted-media";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";st.appendChild(f)}}
    cap.innerHTML=`<b>${esc(it.title||"")}</b>${it.caption?`<span>${esc(it.caption)}</span>`:""}${it.session?`<small>${esc(it.session.title)}</small>`:""}<small>${state.i+1} / ${state.items.length}</small>`}
  function open(items,i=0){ensure();state={items,i,opener:document.activeElement};LB.hidden=false;document.body.style.overflow="hidden";show();LB.querySelector(".lb-close").focus()}
  function go(d){state.i=(state.i+d+state.items.length)%state.items.length;show()}
  function close(){LB.hidden=true;LB.querySelector(".lb-stage").innerHTML="";document.body.style.overflow="";state.opener?.focus?.()}
  window.TLC_MEDIA={parseVideo,resolve,resolveAll,downscale,toDataUrl,prepareExport,openLightbox:open};
})();
