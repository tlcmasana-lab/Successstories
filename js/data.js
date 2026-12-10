/* Seed: the 7 programme modules, plus (if present) the bundled data built from your uploaded files. */
(function(){
  const P=[["Teaching at AU","teaching-at-au","#39a9dc"],["Moodle Certification","moodle","#f29f00"],["AI Certification","ai-certification","#164e9f"],["Gemini Academy","gemini-academy","#0d657d"],["Gulf Fellowship Network","gulf-fellowship","#6d9d31"],["AU LIFT","au-lift","#8c2534"],["Other Internal Training","other-internal","#f6c900"]];
  const EMPTY=()=>({programs:P.map((p,i)=>({id:"prog-"+p[1],name:p[0],slug:p[1],color:p[2],sort_order:i+1,description:""})),presenters:[],session_presenters:[],participants:[],sessions:[],attendance:[],feedback:[],session_files:[],media:[],reports:[]});
  window.TLC_EMPTY=EMPTY;
  window.TLC_SEED=()=>window.TLC_SEED_DATA?JSON.parse(JSON.stringify(window.TLC_SEED_DATA)):EMPTY();
})();
