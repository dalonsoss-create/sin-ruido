/* Agrupación local de titulares: no elimina artículos del archivo ni consulta servicios externos. */
(function(root){
  "use strict";
  const stop=new Set(("el la los las un una unos unas de del al a en por para con sin sobre entre tras ante desde hasta se su sus que como cuando donde quien y o e u es son ha han hay ser esta este estos estas fue fueron ya mas muy tan tambien pero segun nuevo nueva nuevos nuevas hoy ayer ahora noticia noticias ultima ultimas hora horas directo video fotos asi anos ano caso antes despues minuto minutos ultimo ultima ultimas ultimos plazo".split(" ")));
  // Equivalencias deliberadamente pequeñas, sin confundir temas con sucesos.
  const aliases={soldado:"militar",soldados:"militar",militares:"militar",mueren:"muere",murio:"muere",fallece:"muere",fallecido:"muere",fallecen:"muere",maniobra:"maniobras",entra:"entrar",entran:"entrar",entrada:"entrar",investiga:"investigar",investigan:"investigar",investigacion:"investigar",vehiculos:"vehiculo",presunto:"presunt",presunta:"presunt",presuntos:"presunt",presuntas:"presunt",publicacion:"publicar",desvelar:"publicar",obligaba:"obligar",obligaria:"obligar",obliga:"obligar"};
  const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const words=s=>norm(s).match(/[a-z0-9]+/g)||[];
  function profile(a){
    const raw=words(a.title);
    const tokens=new Set(raw.filter(w=>w.length>=3&&!stop.has(w)&&!/^\d+$/.test(w)).map(w=>aliases[w]||w));
    return {article:a,full:raw.join(" "),tokens,numbers:new Set(raw.filter(w=>/^\d+$/.test(w))),date:Date.parse(a.date),source:norm(a.source),link:String(a.link||"").split(/[?#]/)[0]};
  }
  function same(a,b){
    if(a.link&&a.link===b.link)return true;
    if(!Number.isFinite(a.date)||!Number.isFinite(b.date)||Math.abs(a.date-b.date)>18*3600000)return false;
    if(a.full&&a.full===b.full)return true;
    // No ocultar otros artículos de la misma cabecera solo por similitud.
    if(a.source===b.source)return false;
    if(a.numbers.size&&b.numbers.size&&![...a.numbers].some(n=>b.numbers.has(n)))return false;
    const small=Math.min(a.tokens.size,b.tokens.size),large=Math.max(a.tokens.size,b.tokens.size);
    if(small<3)return false;
    let shared=0;
    for(const t of a.tokens)if(b.tokens.has(t))shared++;
    return (shared>=4&&shared/small>=0.66&&shared/large>=0.40)||
      (shared>=4&&shared===small&&shared/large>=0.33)||
      (shared>=3&&shared===small&&shared/large>=0.60);
  }
  // Preferencias editoriales, no una medición de audiencia ni garantía de acceso.
  const openLikely=new Set(["rtve noticias","20minutos","agencia sinc","the conversation espana","xataka","genbeta","motorpasion","directo al paladar","el blog salmon"]);
  const reference=new Set(["el pais","el mundo","abc","la vanguardia","el espanol","el confidencial","eldiario.es","el periodico","marca","as","expansion","cinco dias"]);
  function priority(a){
    const access=root.SinRuidoAcceso?.status(a)||a.access_status||"unknown";
    if(access==="subscription")return 0;
    if(access==="free")return 4;
    if(openLikely.has(norm(a.source)))return 3;
    if(reference.has(norm(a.source)))return 2;
    return 1;
  }
  function dedupe(articles,reviewed=[]){
    const ordered=articles.map(profile).sort((a,b)=>b.date-a.date);
    const past=Array.from(reviewed,profile);
    const groups=[];
    for(const a of ordered){
      // Ancla fija: no encadenar coincidencias de sucesos distintos.
      const group=groups.find(g=>same(a,g.anchor));
      if(group){group.members.push(a)}
      else groups.push({anchor:a,members:[a]});
    }
    const selected=[];
    for(const g of groups){
      if(past.length&&g.members.some(a=>past.some(b=>same(a,b))))continue;
      let best=g.members[0];
      for(const a of g.members.slice(1)){
        if(priority(a.article)>priority(best.article))best=a;
      }
      selected.push(best.article);
    }
    return selected.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  }
  root.SinRuidoDuplicados={dedupe,sameEvent:(a,b)=>same(profile(a),profile(b))};
})(typeof window==="undefined"?globalThis:window);
