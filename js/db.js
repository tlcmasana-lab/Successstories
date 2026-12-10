/* Data layer: Supabase when configured, otherwise a localStorage-backed demo store. Same API either way. */
(function(){
  const C=window.TLC_CONFIG,TABLES=["programs","presenters","session_presenters","participants","sessions","attendance","feedback","session_files","media","reports"];
  const LS="tlc.demo.v2";let sb=null,mode="demo";
  const uid=()=>"id-"+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  const loadLocal=()=>{try{const d=JSON.parse(localStorage.getItem(LS));if(d)return d}catch(e){}const d=TLC_SEED();saveLocal(d);return d};
  const saveLocal=d=>{try{localStorage.setItem(LS,JSON.stringify(d))}catch(e){throw new Error("Browser storage is full. Connect Supabase to keep large photo/video galleries.")}};
  const clean=row=>{const o={};for(const k in row){if(row[k]===undefined||k==="created_at"||(k==="id"&&!row[k]))continue;o[k]=row[k]}return o};
  const assertAuth=()=>{if(!DB._user)throw new Error("Sign in (Settings) to modify data.")};
  const DB={
    get mode(){return mode},get user(){return DB._user||null},
    async init(){
      if(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase&&!DB._sb){
        sb=DB._sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);mode="supabase";
        const {data}=await sb.auth.getSession();DB._user=data.session?.user||null;
        let rt;sb.channel("tlc-live").on("postgres_changes",{event:"*",schema:"public"},()=>{clearTimeout(rt);rt=setTimeout(()=>document.dispatchEvent(new Event("tlc:remote")),1200)}).subscribe();
        sb.auth.onAuthStateChange((_e,s)=>{DB._user=s?.user||null;document.dispatchEvent(new Event("tlc:auth"))});
      }
      const out={};
      if(mode==="supabase"){await Promise.all(TABLES.map(async t=>{const rows=[];let from=0;
        for(;;){const {data,error}=await sb.from(t).select("*").range(from,from+999);if(error)throw new Error(t+": "+error.message);rows.push(...data);if(data.length<1000)break;from+=1000}out[t]=rows}))}
      else{const d=loadLocal();TABLES.forEach(t=>out[t]=d[t]||[])}
      return out},
    async insert(t,row){row=clean(row);
      if(mode==="supabase"){assertAuth();const {data,error}=await sb.from(t).insert(row).select().single();if(error)throw error;return data}
      const d=loadLocal();row.id=row.id||uid();row.created_at=new Date().toISOString();(d[t]=d[t]||[]).push(row);saveLocal(d);return row},
    async insertMany(t,rows){if(!rows.length)return[];rows=rows.map(clean);
      if(mode==="supabase"){assertAuth();const out=[];for(let i=0;i<rows.length;i+=400){const {data,error}=await sb.from(t).insert(rows.slice(i,i+400)).select();if(error)throw error;out.push(...data)}return out}
      const d=loadLocal();rows.forEach(r=>{r.id=r.id||uid();r.created_at=new Date().toISOString();(d[t]=d[t]||[]).push(r)});saveLocal(d);return rows},
    async update(t,id,patch){patch=clean(patch);
      if(mode==="supabase"){assertAuth();const {data,error}=await sb.from(t).update(patch).eq("id",id).select().single();if(error)throw error;return data}
      const d=loadLocal(),i=d[t].findIndex(x=>x.id===id);d[t][i]={...d[t][i],...patch};saveLocal(d);return d[t][i]},
    async remove(t,id){
      if(mode==="supabase"){assertAuth();const {error}=await sb.from(t).delete().eq("id",id);if(error)throw error;return}
      const d=loadLocal();d[t]=d[t].filter(x=>x.id!==id);
      if(t==="sessions"){["attendance","feedback","session_files","session_presenters"].forEach(k=>d[k]=(d[k]||[]).filter(x=>x.session_id!==id));(d.media||[]).forEach(m=>{if(m.session_id===id)m.session_id=null})}
      if(t==="participants"){d.attendance=d.attendance.filter(x=>x.participant_id!==id);d.feedback.forEach(f=>{if(f.participant_id===id)f.participant_id=null})}
      saveLocal(d)},
    async removeWhere(t,col,val){
      if(mode==="supabase"){assertAuth();const {error}=await sb.from(t).delete().eq(col,val);if(error)throw error;return}
      const d=loadLocal();d[t]=d[t].filter(x=>x[col]!==val);saveLocal(d)},
    async uploadFile(sessionId,kind,file){const path=`${sessionId}/${kind}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g,"_")}`;
      if(mode==="supabase"){assertAuth();const {error}=await sb.storage.from(C.STORAGE_BUCKET).upload(path,file);if(error)throw error}
      return DB.insert("session_files",{session_id:sessionId,kind,name:file.name,storage_path:path})},
    /* ---- media: demo mode keeps (downscaled) photos as data URLs; Supabase uses private storage + signed URLs ---- */
    async uploadMedia(file,dataUrl){
      if(mode==="supabase"){assertAuth();const path=`media/${Date.now()}-${Math.random().toString(36).slice(2,6)}-${file.name.replace(/[^\w.\-]+/g,"_")}`;
        const {error}=await sb.storage.from(C.STORAGE_BUCKET).upload(path,file,{contentType:file.type||undefined});if(error)throw error;return {storage_path:path}}
      if(!dataUrl)throw new Error("Uploading video files needs Supabase. In demo mode, paste a video link instead.");return {url:dataUrl}},
    async mediaUrl(item){if(item.url&&!item.storage_path)return item.url;if(mode!=="supabase"||!item.storage_path)return item.url||null;
      const hit=DB._sign&&DB._sign[item.storage_path];if(hit&&hit.t>Date.now())return hit.u;const {data,error}=await sb.storage.from(C.STORAGE_BUCKET).createSignedUrl(item.storage_path,3600);if(error)return null;
      (DB._sign=DB._sign||{})[item.storage_path]={u:data.signedUrl,t:Date.now()+3300e3};return data.signedUrl},
    async removeMediaFile(item){if(mode==="supabase"&&item.storage_path)await sb.storage.from(C.STORAGE_BUCKET).remove([item.storage_path])},
    async signIn(email,password){if(mode!=="supabase")return;const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error},
    async signOut(){if(sb)await sb.auth.signOut()},
    resetDemo(){localStorage.removeItem(LS)},
    clearAll(){saveLocal(TLC_EMPTY())}
  };
  window.TLC_DB=DB;
})();
