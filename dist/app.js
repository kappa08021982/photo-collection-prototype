"use strict";
/* D-002. Только демонстрация: без сети, файловых API, локального хранилища и операций над SQLite. */
(function () {
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const PHOTO_SOURCE = "./approved/01-main-gallery.png";
  const IMAGES = {
    family:  { x: 340, y: 218, w: 278, name: "Семья в горах.jpg", date: "18 ноября 2026", place: "Горы", group: "today" },
    mountain:{ x: 628, y: 218, w: 210, name: "Горная долина.jpg", date: "18 ноября 2026", place: "Горная долина", group: "today" },
    sunset:  { x: 848, y: 218, w: 228, name: "На берегу озера.jpg", date: "18 ноября 2026, 17:42", place: "Озеро Абрау, Краснодарский край", group: "today" },
    child:   { x:1086, y: 218, w: 170, name: "Поход с детьми.jpg", date: "18 ноября 2026", place: "Поход", group: "today" },
    town:    { x: 341, y: 492, w: 242, name: "Приморский город.jpg", date: "17 ноября 2026", place: "Путешествие", group: "yesterday" },
    flowers: { x: 592, y: 492, w: 204, name: "Весенние цветы.jpg", date: "17 ноября 2026", place: "Сад", group: "yesterday" },
    pier:    { x: 807, y: 492, w: 226, name: "Причал на закате.jpg", date: "17 ноября 2026", place: "Озеро", group: "yesterday" },
    cat:     { x:1045, y: 492, w: 208, name: "Наш кот.jpg", date: "17 ноября 2026", place: "Дом", group: "yesterday" },
    hike:    { x: 341, y: 733, w: 265, name: "Семейный поход.jpg", date: "15 ноября 2026", place: "Горы", group: "older" },
    lupine:  { x: 616, y: 733, w: 172, name: "Люпины.jpg", date: "15 ноября 2026", place: "Природа", group: "older" },
    valley:  { x: 799, y: 733, w: 293, name: "Долина у гор.jpg", date: "15 ноября 2026", place: "Долина", group: "older" }
  };
  const GROUPS = [
    { key:"today", title:"Сегодня", date:"18 ноября 2026", ids:["family","mountain","sunset","child"] },
    { key:"yesterday", title:"Вчера", date:"17 ноября 2026", ids:["town","flowers","pier","cat"] },
    { key:"older", title:"15 ноября 2026", date:"Воскресенье", ids:["hike","lupine","valley"] }
  ];
  const ALBUMS = [
    {key:"family",title:"Семья",count:"3 642",cover:"family",ids:["family","child","hike","sunset"]},
    {key:"travel",title:"Путешествия",count:"1 248",cover:"town",ids:["town","mountain","pier","hike"]},
    {key:"children",parent:"family",title:"Дети",count:"2 091",cover:"child",ids:["child","family","hike"]},
    {key:"nature",parent:"travel",title:"Природа",count:"936",cover:"mountain",ids:["mountain","lupine","flowers","valley","cat"]},
    {key:"holidays",title:"Праздники",count:"487",cover:"flowers",ids:["flowers","family","town"]},
    {key:"favorites",title:"Избранное",count:"172",cover:"sunset",ids:["sunset","pier","mountain"]}
  ];
  const FOLDERS = [
    {key:"root",title:"Семейный архив",path:"D:\\Семейный архив",parent:null,ids:[]},
    {key:"2026",title:"2026",path:"D:\\Семейный архив\\2026",parent:"root",ids:[]},
    {key:"november",title:"Ноябрь",path:"D:\\Семейный архив\\2026\\11",parent:"2026",ids:[]},
    {key:"nov18",title:"18",path:"D:\\Семейный архив\\2026\\11\\18",parent:"november",ids:["family","mountain","sunset","child"]},
    {key:"nov17",title:"17",path:"D:\\Семейный архив\\2026\\11\\17",parent:"november",ids:["town","flowers","pier","cat"]},
    {key:"2025",title:"2025",path:"D:\\Семейный архив\\2025",parent:"root",ids:["hike","lupine","valley"]},
    {key:"external",title:"Подключенные источники",path:"Источники только для чтения",parent:null,ids:[]},
    {key:"olympus",title:"OLYMPUS",path:"E:\\OLYMPUS\\Фото",parent:"external",ids:["family","town","sunset"]},
    {key:"onedrive",title:"OneDrive (локальная папка)",path:"C:\\OneDrive\\Фото",parent:"external",ids:["hike","lupine","cat"]}
  ];
  const MEMORIES = [
    {key:"day",title:"Этот день в прошлые годы",subtitle:"Семейные фотографии разных лет",cover:"sunset",ids:["sunset","family","pier","hike"]},
    {key:"trip",title:"Летнее путешествие",subtitle:"Событие · 8 фотографий",cover:"town",ids:["town","mountain","child","pier"]},
    {key:"walk",title:"Наши прогулки",subtitle:"Подборка · 12 фотографий",cover:"hike",ids:["hike","lupine","valley","flowers"]},
    {key:"home",title:"Семейные моменты",subtitle:"Подборка · 7 фотографий",cover:"family",ids:["family","child","cat","flowers"]}
  ];
  const state = {
    screen:"photos",selected:"sunset",setting:"overview",query:"",filter:"all",sort:"date",
    album:null,folder:"nov18",viewer:null,operationSimulated:false,theme:"light",source:null,sourceSelection:[],sourceFilter:"all",sourceAlbum:null,sectionState:{},wizard:null,result:null,history:[],archiveReady:true,archivePath:"D:\\Семейный архив"
  };
  const MANAGED=new Set(["family","mountain","sunset","child","town","pier","hike"]);
  const FAVORITES=new Set(["sunset","mountain","pier","cat"]);
  const makePhoto=(id,base,name,group="today")=>{IMAGES[id]={...IMAGES[base],name,group};};
  makePhoto("existing1","hike","Поход из существующего хранилища.jpg","older");
  makePhoto("existing2","flowers","Цветы из существующего хранилища.jpg","older");
  makePhoto("phone1","child","Прогулка с телефона.jpg");makePhoto("phone2","cat","Кот с телефона.jpg");makePhoto("phone3","flowers","Цветы с телефона.jpg");
  makePhoto("cloud1","mountain","Горы из облака.jpg");makePhoto("cloud2","pier","Вечер из облака.jpg");
  makePhoto("usb1","hike","Поход с флешки.jpg");makePhoto("usb2","town","Город с флешки.jpg");
  const SOURCES=[
    {key:"olympus",type:"olympus",name:"OLYMPUS",icon:"◉",path:"E:\\OLYMPUS · база отдельно от фотографий",kind:"stable",saved:true,available:true,ids:["family","flowers","cat","lupine"],albums:[{key:"ol-family",title:"Семья",ids:["family"]},{key:"ol-walk",title:"Прогулки",parent:"ol-family",ids:["family","cat"]},{key:"ol-trip",title:"Путешествия",ids:["family"]},{key:"ol-nature",title:"Природа",parent:"ol-trip",ids:["flowers","lupine","family"]}]},
    {key:"local",type:"folder",name:"Семейные фотографии",icon:"▢",path:"E:\\Фотографии",kind:"stable",saved:true,available:true,ids:["valley","hike"]},
    {key:"onedrive-local",type:"synced",name:"OneDrive (папка)",icon:"☁",path:"C:\\OneDrive\\Фото",kind:"stable",saved:true,available:true,ids:["flowers","valley"]},
    {key:"phone",type:"phone",name:"Телефон",icon:"▯",path:"USB · подключение устройства",kind:"remote",saved:true,available:false,ids:["phone1","phone2","phone3"],issues:["phone3"],planned:true},
    {key:"cloud",type:"cloud",name:"OneDrive (облако)",icon:"☁",path:"Вход в облачный аккаунт",kind:"remote",saved:true,available:true,ids:["cloud1","cloud2"],planned:true},
    {key:"usb",type:"usb",name:"Съемный носитель",icon:"▢",path:"F:\\Фото",kind:"remote",saved:false,available:true,ids:["usb1","usb2"]}
  ];
  // Demo collections retain their own catalog state when another collection is opened.
  const catalogSnapshots=new Map();
  const sourceTemplates=structuredClone(SOURCES);
  function snapshotCatalog(){return {managed:[...MANAGED],favorites:[...FAVORITES],albums:structuredClone(ALBUMS),sources:structuredClone(SOURCES),memories:structuredClone(MEMORIES),pending:!!state.existingPending,history:structuredClone(state.history)};}
  function switchCatalog(path,existing){
    catalogSnapshots.set(state.archivePath.toLowerCase(),snapshotCatalog());
    const next=catalogSnapshots.get(path.toLowerCase())||{managed:[],favorites:[],albums:[],sources:sourceTemplates.map(s=>({...structuredClone(s),saved:false})),memories:[],pending:existing,history:[]};
    MANAGED.clear();next.managed.forEach(id=>MANAGED.add(id));FAVORITES.clear();next.favorites.forEach(id=>FAVORITES.add(id));
    ALBUMS.splice(0,ALBUMS.length,...structuredClone(next.albums));SOURCES.splice(0,SOURCES.length,...structuredClone(next.sources));MEMORIES.splice(0,MEMORIES.length,...structuredClone(next.memories));
    state.archivePath=path;state.archiveReady=true;state.existingPending=next.pending;state.history=structuredClone(next.history);state.sectionState={};state.selected=null;state.result=null;state.query="";state.filter="all";state.sourceFilter="all";state.album=null;state.albumGroup="all";state.albumExpanded={};state.source=null;state.sourceSelection=[];state.memoryLast=null;state.quarantined=false;
    closeDialog();state.screen="photos";render();
  }
  const TYPES=[["olympus","OLYMPUS"],["folder","Папка на компьютере"],["usb","Съемный носитель"],["synced","Синхронизируемая папка"],["phone","Телефон · в разработке"],["cloud","Облако · в разработке"]];
  const findSource=k=>SOURCES.find(x=>x.key===k);
  const sourceFor=id=>SOURCES.find(x=>x.ids.includes(id));
  const managed=id=>MANAGED.has(id);
  // Demo-only content identity: renamed fixture copies, not image similarity.
  const fixtureFingerprint=id=>({usb1:"hike",usb2:"town",cloud1:"mountain",cloud2:"pier",existing1:"hike",existing2:"flowers"}[id]||id);
  const alreadyInCollection=id=>Array.from(MANAGED).some(m=>fixtureFingerprint(m)===fixtureFingerprint(id));
  const galleryIds=()=>[...new Set([...MANAGED,...SOURCES.filter(x=>x.saved&&x.available&&x.kind==="stable").flatMap(x=>x.ids)])];
  const userAlbums=()=>ALBUMS.filter(a=>!a.future&&a.key!=="favorites");
  const sourcesWithAlbums=()=>SOURCES.filter(src=>src.saved&&src.albums?.length);
  const sourceAlbums=()=>sourcesWithAlbums().flatMap(src=>src.albums.map(a=>({...a,key:"src:"+src.key+":"+a.key,parent:a.parent?"src:"+src.key+":"+a.parent:null,sourceKey:src.key,externalKey:a.key,readOnly:true})));
  const browseAlbums=()=>[...userAlbums(),...sourceAlbums()];
  function albumEntry(key){return browseAlbums().find(a=>a.key===key)||ALBUMS.find(a=>a.key===key);}
  function childAlbums(a){return browseAlbums().filter(x=>x.parent===a.key);}
  function albumPhotos(a,seen=new Set()){if(!a||seen.has(a.key))return [];seen.add(a.key);if(a.readOnly&&!findSource(a.sourceKey)?.available)return [];return [...new Set([...a.ids,...childAlbums(a).flatMap(c=>albumPhotos(c,seen))])];}
  function rawSourceAlbumIds(src,key,seen=new Set()){const a=src?.albums?.find(a=>a.key===key);if(!a||seen.has(key))return [];seen.add(key);return [...new Set([...a.ids,...src.albums.filter(c=>c.parent===key).flatMap(c=>rawSourceAlbumIds(src,c.key,seen))])];}
  function albumLabel(a){return a.readOnly?findSource(a.sourceKey)?.name+" / "+albumPath(a):"Мои альбомы / "+albumPath(a);}
  const sourceName=id=>sourceFor(id)?.name||"Основное хранилище";
  const statusLabel=id=>managed(id)?"В коллекции":"Из источника";
  const labelPhoto=id=>escapeHtml(IMAGES[id]?.name||id);
  function availableForKey(key){
    if(key.startsWith("album:")||key==="favorites")return collection(key);
    if(key.startsWith("folder:")){const k=key.substring(7);if(k==="olympus"||k==="onedrive"){const src=findSource(k==="olympus"?"olympus":"onedrive-local");return src?.saved&&src.available?src.ids.slice():[];}const group={nov18:"today",nov17:"yesterday","2025":"older"}[k];return group?[...MANAGED].filter(id=>IMAGES[id].group===group):[];}
    if(key.startsWith("source:"))return findSource(key.substring(7))?.ids.filter(id=>state.screen!=="sources"||!state.sourceAlbum||rawSourceAlbumIds(findSource(key.substring(7)),state.sourceAlbum).includes(id)).filter(id=>state.screen!=="sources"||state.sourceView==="all"||!state.sourceView||state.sourceView==="new"&&!managed(id)||state.sourceView==="added"&&managed(id))||[];
    if(key.startsWith("memory:"))return collection(key).filter(managed);
    return collection(key).filter(id=>galleryIds().includes(id));
  }
  let timer = null;
  let toastTimer = null;

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[char]));
  }
  function photoCss(id) {
    const img=IMAGES[id] || IMAGES.sunset;
    const scale=(1672/img.w*100).toFixed(3);
    const posX=(img.x/(1672-img.w)*100).toFixed(3);
    const posY=(img.y/(941-img.w/1.45)*100).toFixed(3);
    return "--photo:url('" + PHOTO_SOURCE + "');--photo-size:" + scale + "% auto;--photo-position:" + posX + "% " + posY + "%";
  }
  function art(id, extra) {
    return '<span class="photo-art ' + (extra||"") + '" role="img" aria-label="' +
      escapeHtml((IMAGES[id]||IMAGES.sunset).name) + '" style="' + photoCss(id) + '"></span>';
  }
  function collection(key) {
    if(key.startsWith("album:")) return albumPhotos(albumEntry(key.substring(6)));
    if(key.startsWith("folder:")) return (FOLDERS.find(x=>x.key===key.substring(7))||FOLDERS[0]).ids.slice();
    if(key.startsWith("memory:")) return (MEMORIES.find(x=>x.key===key.substring(7))||MEMORIES[0]).ids.slice();
    if(key.startsWith("source:")) return findSource(key.substring(7))?.ids.slice()||[];
    if(key==="favorites") return [...FAVORITES];
    if(key==="all") return galleryIds();
    return galleryIds().filter(id=>IMAGES[id].group===key);
  }
  function collectionName(key) {
    if(key.startsWith("album:")) return albumEntry(key.substring(6))?.title||"Альбом";
    if(key.startsWith("folder:")) return (FOLDERS.find(x=>x.key===key.substring(7))||FOLDERS[0]).title;
    if(key.startsWith("memory:")) return (MEMORIES.find(x=>x.key===key.substring(7))||MEMORIES[0]).title;
    if(key.startsWith("source:")) return findSource(key.substring(7))?.name||"Источник";
    if(key==="favorites")return "Избранное";
    if(key==="all") return "Все фотографии";
    return (GROUPS.find(x=>x.key===key)||GROUPS[0]).title;
  }
  function filterIds(ids) {
    let values=[...new Set(ids)].filter(id=>IMAGES[id]);
    const q=state.query.trim().toLowerCase();
    if(q)values=values.filter(id=>(IMAGES[id].name+" "+IMAGES[id].date+" "+IMAGES[id].place+" "+sourceName(id)).toLowerCase().includes(q));
    if(state.filter==="favorites")values=values.filter(id=>FAVORITES.has(id));
    if(state.filter==="managed") values=values.filter(managed);
    if(state.filter==="recent")values=values.filter(id=>state.result?.add.includes(id));
    if(state.filter==="connected") values=values.filter(id=>!managed(id));
    if(state.filter==="video")values=[];
    if(state.screen==="photos"&&state.sourceFilter!=="all")values=values.filter(id=>findSource(state.sourceFilter)?.ids.includes(id));
    if(state.sort==="date"&&state.screen==="albums")values.sort((a,b)=>GROUPS.findIndex(g=>g.key===IMAGES[a].group)-GROUPS.findIndex(g=>g.key===IMAGES[b].group));
    if(state.sort==="name")values.sort((a,b)=>IMAGES[a].name.localeCompare(IMAGES[b].name,"ru"));
    return values;
  }
  function photoTile(id,key) {
    return '<button type="button" class="photo-tile ' + (id===state.selected?"selected":"") + '" '+
      'data-action="select-photo" data-id="'+id+'" data-collection="'+escapeHtml(key)+'" '+
      'title="'+escapeHtml(IMAGES[id].name)+' (двойной щелчок - просмотр)" aria-label="'+escapeHtml(IMAGES[id].name)+'" '+
      'aria-pressed="'+String(id===state.selected)+'">' +
      art(id) + '<span class="photo-status '+(managed(id)?'owned':'external')+'">'+(!managed(id)&&((key.startsWith("album:")&&!albumEntry(key.substring(6))?.readOnly)||key==="favorites")?"Историческая связь · просмотр":statusLabel(id))+'</span><span class="checked" aria-hidden="true">'+(id===state.selected?"✓":"")+'</span>' +
      '<span class="photo-name">'+escapeHtml(IMAGES[id].name)+'</span></button>';
  }
  function photoTiles(ids,key) {
    if(!ids.length) return '<div class="card panel muted">Фотографии по заданным условиям не найдены. <button class="btn small" data-action="reset-filter">Сбросить фильтры</button></div>';
    return '<div class="photo-grid">'+ids.map(id=>photoTile(id,key)).join("")+'</div>';
  }
  function groupActions(key, count) {
    return '<button class="btn small" data-action="slideshow" data-collection="'+escapeHtml(key)+'" '+(!count?'disabled':'')+
      ' title="Показать активную выборку">▶ Слайд-шоу группы</button>';
  }
  function filterBar(){
    return '<div class="toolbar"><div class="row">'+[["all","Все"],["managed","В коллекции"],["connected","Из источников"],["favorites","Избранное"],["video","Видео · демо без роликов"],...(state.filter==="recent"?[["recent","Добавленные сейчас"]]:[])].map(([k,t])=>'<button class="btn small '+(state.filter===k?"primary":"")+'" data-action="filter" data-value="'+k+'">'+t+'</button>').join("")+'</div>'+
      '<div class="row">'+(state.screen==="photos"&&SOURCES.some(x=>x.saved&&x.kind==="stable")?'<label class="field"><span class="muted tiny">Источник</span><select id="gallery-source"><option value="all">Все доступные</option>'+SOURCES.filter(x=>x.saved&&x.kind==="stable").map(x=>'<option value="'+x.key+'">'+escapeHtml(x.name)+'</option>').join("")+'</select></label>':"")+
      '<label class="field"><span class="muted tiny">Сортировка</span><select id="sort-control">'+(state.screen==="albums"&&state.album?'<option value="manual">Порядок альбома</option>':"")+'<option value="date">По дате съемки</option><option value="name">По названию</option></select></label></div></div>';
  }
  function renderPhotos(){
    let content=filterBar();
    for(const g of GROUPS){
      const ids=filterIds(collection(g.key));if(!ids.length)continue;
      content+='<section class="gallery-group"><div class="group-head"><h2>'+g.title+'</h2><span class="small">'+g.date+' · '+ids.length+' фото</span><div class="group-actions">'+groupActions(g.key,ids.length)+'</div></div>'+photoTiles(ids,g.key)+'</section>';
    }
    if(!galleryIds().length)return '<div class="card panel"><h2>Ваша коллекция пока пуста</h2><p>Добавьте фотографии с компьютера, флешки или другого источника.</p><button class="btn primary" data-action="add-photos">Добавить фотографии</button> <button class="btn" data-action="connect-source">Подключить источник</button> '+(state.existingPending?'<button class="btn" data-action="archive-new-files">Открыть новые файлы</button>':"")+'</div>';
    if(!content.includes('class="gallery-group"'))content+='<div class="panel card">'+(state.filter==="video"?"В демонстрационной выборке нет видео.":"Совпадений нет.")+' <button class="btn small" data-action="reset-filter">Сбросить фильтры</button></div>';
    return content;
  }
  function photoActions(id){
    return managed(id)?'<p class="muted tiny">Отметки меняются в «Разобрать». Фотографию можно добавить в альбом без копирования файла.</p><div class="row"><button class="btn" data-action="triage-photo" data-id="'+id+'">Разобрать · демо</button><button class="btn" data-action="album-add" data-id="'+id+'">В альбом</button></div>' :
      '<p class="muted">Фото находится в источнике '+escapeHtml(sourceName(id))+'. Для управления добавьте его в коллекцию.</p><button class="btn primary" data-action="import-photo" data-id="'+id+'">Добавить в коллекцию</button>';
  }
  function renderInspector(){
    const el=$("#inspector");
    if(!["photos","folders","favorites"].includes(state.screen)&&!(state.screen==="albums"&&state.album)&&!(state.screen==="sources"&&state.source)){el.innerHTML="";return;}
    const id=state.selected,img=IMAGES[id];
    if(!id||!img){el.innerHTML='<div class="panel muted">Выберите фотографию, чтобы посмотреть сведения.</div>';return;}
    el.innerHTML='<div class="hero-image" role="button" tabindex="0" data-action="viewer" data-id="'+id+'" data-collection="'+escapeHtml(currentCollection())+'">'+art(id)+'</div>'+
      '<h2>'+labelPhoto(id)+'</h2><span class="pill '+(managed(id)?"ok":"warn")+'">'+statusLabel(id)+'</span>'+
      '<p class="details-line">'+escapeHtml(img.date)+'</p><p class="details-line">Источник: '+escapeHtml(sourceName(id))+'</p><p class="details-line">4608 × 3456 · демо</p>'+
      '<div class="details-rule"></div><div class="details-title">Место <span class="pill">Демо</span></div><p class="details-line">'+escapeHtml(img.place)+'</p><div class="fake-map"></div>'+
      '<p class="muted tiny">Демонстрационные сведения.</p>'+photoActions(id)+
      '<button class="btn" data-action="viewer" data-id="'+id+'" data-collection="'+escapeHtml(currentCollection())+'">На весь экран</button>';
  }
  function currentCollection() {
    if(state.screen==="albums"&&state.album)return "album:"+state.album;
    if(state.screen==="folders")return "folder:"+state.folder;
    if(state.screen==="favorites")return "favorites";
    if(state.screen==="sources"&&state.source)return "source:"+state.source;
    return (IMAGES[state.selected]||IMAGES.sunset).group;
  }
  function renderAlbums(){
    const a=albumEntry(state.album),list=browseAlbums(),groups=sourcesWithAlbums(),source=a?.readOnly?findSource(a.sourceKey):null;
    if(state.album&&!a)state.album=null;
    const scope=state.albumGroup||"all",expanded=state.albumExpanded||{};
    function treeNode(key,title,depth,children,selected,readonly=false){
      const open=expanded[key]!==false;
      return '<div class="album-tree-row" style="padding-left:'+(depth*14)+'px"><button class="album-tree-toggle" data-action="album-expand" data-value="'+escapeHtml(key)+'" aria-label="'+(open?"Свернуть":"Развернуть")+' '+escapeHtml(title)+'" aria-expanded="'+open+'" '+(!children.length?'disabled':'')+'>'+(children.length?(open?"▾":"▸"):"·")+'</button><button class="tree-node album-tree-select '+(selected?"active":"")+'" data-action="'+(key.startsWith("@")?"album-group":"open-album")+'" data-value="'+escapeHtml(key)+'" '+(selected?'aria-current="true"':'')+' title="'+escapeHtml(title)+'">'+(readonly?"▤":"▱")+' '+escapeHtml(title)+'</button></div>'+(open?children.map(c=>node(c,depth+1)).join(""):"");
    }
    function node(entry,depth){return treeNode(entry.key,entry.title,depth,childAlbums(entry),state.album===entry.key,!!entry.readOnly);}
    const tree='<aside class="card folder-tree album-tree-pane" aria-label="Дерево альбомов"><h3>Альбомы</h3><button class="tree-node '+(!state.album&&scope==="all"?"active":"")+'" data-action="album-group" data-value="@all">Все альбомы</button><div class="album-tree-heading">Внутренние</div>'+
      treeNode("@mine","Мои альбомы",0,userAlbums().filter(x=>!x.parent),!state.album&&scope==="mine")+
      '<div class="album-tree-heading">Альбомы источников</div>'+groups.map(src=>treeNode("@source:"+src.key,src.name+" · источник",0,sourceAlbums().filter(x=>x.sourceKey===src.key&&!x.parent),!state.album&&scope==="source:"+src.key,true)).join("")+
      (!groups.length?'<p class="muted tiny">Нет подключенных источников с альбомами.</p>':'')+'<p class="muted tiny">Альбомы не являются папками. Одно фото может входить в несколько альбомов.</p></aside>';
    function card(x){const ids=albumPhotos(x),cover=x.cover&&ids.includes(x.cover)?x.cover:ids[0],n=childAlbums(x).length;
      return '<article class="card album-browse-card"><button class="album-cover-link" data-action="open-album" data-value="'+escapeHtml(x.key)+'" aria-label="Открыть альбом '+escapeHtml(albumLabel(x))+'"><div class="album-cover">'+(cover?art(cover):'<div class="album-empty-cover">▤</div>')+'</div><div class="album-content"><h3>'+escapeHtml(x.title)+'</h3><p class="muted tiny">'+ids.length+' фото'+(n?' · '+n+' влож. альб.':'')+'</p>'+(x.readOnly?'<span class="pill">Источник · просмотр</span>':'<span class="pill">Мой альбом</span>')+'</div></button><div class="album-card-actions">'+groupActions("album:"+x.key,filterIds(ids).length)+'</div></article>';
    }
    function cards(items){return items.length?'<div class="album-grid album-browse-grid">'+items.map(card).join("")+'</div>':'<div class="card panel muted">Альбомов пока нет.</div>';}
    let content='';
    if(a){
      const ids=filterIds(albumPhotos(a)),children=childAlbums(a),parent=a.parent?albumEntry(a.parent):null;
      content='<div class="toolbar"><button class="btn" data-action="'+(parent?"open-album":"album-group")+'" data-value="'+escapeHtml(parent?parent.key:a.readOnly?"@source:"+a.sourceKey:"@mine")+'">← '+escapeHtml(parent?.title|| (a.readOnly?source?.name||"Источник":"Мои альбомы"))+'</button><div class="row">'+(a.readOnly?'':'<button class="btn primary" data-action="album-add-many" data-value="'+escapeHtml(a.key)+'">Добавить фотографии</button><button class="btn" data-action="edit-album" data-value="'+escapeHtml(a.key)+'">Изменить альбом</button><button class="btn" data-action="create-child-album" data-value="'+escapeHtml(a.key)+'">Создать вложенный</button>')+groupActions("album:"+a.key,ids.length)+'</div></div>'+
      '<div class="section-head"><div><p class="muted tiny">'+escapeHtml(albumLabel(a))+'</p><h2>'+escapeHtml(a.title)+'</h2></div><span class="pill '+(a.readOnly?"":"ok")+'">'+(a.readOnly?"Источник · только просмотр":"Мой альбом")+'</span></div>'+
      (a.readOnly?'<div class="card panel album-source-note"><p>Исходный альбом '+escapeHtml(source?.name||"")+'. Его структура и состав не изменяются приложением. Чтобы управлять фото, добавьте их в коллекцию и создайте свой альбом.</p><button class="btn" data-action="album-to-source" data-value="'+escapeHtml(a.key)+'">Перейти к источнику</button>'+(source?.available?'':' <span class="pill warn">Источник недоступен</span>')+'</div>':'')+
      (children.length?'<h3>Вложенные альбомы</h3>'+cards(children):'')+
      '<div class="section-head"><h3>Фотографии'+(children.length?' (включая вложенные альбомы)':'')+'</h3><span class="muted">'+ids.length+' фото · без повторов</span></div>'+filterBar()+photoTiles(ids,"album:"+a.key);
    } else {
      content='<div class="section-head"><div><h2>'+(scope==="all"?"Все альбомы":scope==="mine"?"Мои альбомы":escapeHtml(findSource(scope.substring(7))?.name||"Альбомы источника"))+'</h2><p class="muted">Логические подборки. Одно фото можно включить в несколько альбомов без копирования.</p></div>'+(scope==="all"||scope==="mine"?'<button class="btn primary" data-action="create-album">＋ Создать альбом</button>':'')+'</div>';
      if(scope==="all"||scope==="mine"){content+='<h3>Мои альбомы</h3>'+cards(userAlbums().filter(x=>!x.parent));}
      for(const src of groups.filter(src=>scope==="all"||scope==="source:"+src.key)){content+='<div class="section-head"><div><h3>'+escapeHtml(src.name)+' · источник</h3><p class="muted tiny">Исходное дерево только для просмотра. Внутренние альбомы независимы.</p></div><span class="pill '+(src.available?"ok":"warn")+'">'+(src.available?"Доступен":"Недоступен")+'</span></div>'+cards(sourceAlbums().filter(x=>x.sourceKey===src.key&&!x.parent));}
    }
    return '<div class="album-workspace">'+tree+'<section class="album-main">'+content+'</section></div>';
  }
  function renderFolders() {
    const chosen=FOLDERS.find(x=>x.key===state.folder)||FOLDERS[3];
    function node(folder,depth) {
      const children=FOLDERS.filter(x=>x.parent===folder.key);
      return '<button class="tree-node '+(folder.key===chosen.key?"active":"")+'" data-action="choose-folder" data-value="'+folder.key+'" style="padding-left:'+(12+depth*15)+'px">'+
        '<span class="arrow">'+(children.length?"⌄":"")+'</span>▢ '+escapeHtml(folder.title)+'</button>'+
        children.map(x=>node(x,depth+1)).join("");
    }
    return filterBar()+'<div class="section-head"><div><h2>Физическое расположение файлов</h2>'+
      '<p class="muted">Показываем реальные пути только в демо-структуре. Проводник не открывается.</p></div>'+
      '<span class="pill">T-002 · физические папки</span></div>'+
      '<div class="folder-layout"><div class="card folder-tree">'+FOLDERS.filter(x=>!x.parent).map(x=>node(x,0)).join("")+'</div>'+
      '<section class="card folder-content"><h2>'+escapeHtml(chosen.title)+'</h2>'+
      '<p class="folder-path">'+escapeHtml(chosen.path.replace("D:\\Семейный архив",state.archivePath))+'</p>'+
      '<div class="row"><span class="pill">'+availableForKey("folder:"+chosen.key).length+' файлов в выбранной папке</span>'+groupActions("folder:"+chosen.key,filterIds(availableForKey("folder:"+chosen.key)).length)+'</div><br>'+
      (availableForKey("folder:"+chosen.key).length?photoTiles(filterIds(availableForKey("folder:"+chosen.key)),"folder:"+chosen.key):
        '<div class="panel muted">Выберите вложенную папку, чтобы посмотреть фотографии без перехода в Проводник.</div>')+
      '</section></div>';
  }
  function renderFavorites(){
    const ids=filterIds(collection("favorites"));
    return '<div class="section-head"><div><h2>Избранное</h2><p class="muted">Новые отметки доступны для фото в коллекции. Исторические отметки доступны только для просмотра.</p></div>'+groupActions("favorites",ids.length)+'</div>'+photoTiles(ids,"favorites");
  }
  function renderMemories(){
    const m=MEMORIES[0];
    if(!m)return '<div class="section-head"><h2>Воспоминания</h2><button class="btn primary" data-action="memory-edit">Создать событие</button></div><div class="card panel">В коллекции пока нет событий.</div>';
    return '<div class="memory-hero">'+art(m.cover)+'<div><span class="pill">T-012 · семейные воспоминания</span>'+
      '<h2>В этот день</h2><p>Семейные истории, события и снимки разных лет</p>'+
      groupActions("memory:"+m.key,filterIds(m.ids.filter(managed)).length)+'</div></div>'+
      '<div class="section-head"><h2>Памятные моменты</h2><button class="btn primary" data-action="memory-edit">Создать событие</button></div>'+
      '<div class="memory-grid">'+MEMORIES.slice(1).map(x=>
        '<article class="card memory-card">'+art(x.cover)+'<div class="panel">'+
        '<span class="pill">Семейное событие · демо</span><h3>'+escapeHtml(x.title)+'</h3>'+
        '<p class="muted">'+escapeHtml(x.subtitle.split(" · ")[0]+" · "+filterIds(x.ids.filter(managed)).length+" фото"+(x.date?" · "+x.date:""))+'</p>'+(x.description?'<p>'+escapeHtml(x.description)+'</p>':"")+
        '<button class="btn small" data-action="memory-open" data-value="'+x.key+'" '+(!filterIds(x.ids.filter(managed)).length?"disabled":"")+'>Смотреть подборку</button> <button class="btn small" data-action="memory-edit" data-value="'+x.key+'">Изменить событие</button> '+
        groupActions("memory:"+x.key,filterIds(x.ids.filter(managed)).length)+'</div></article>'
      ).join("")+'</div>';
  }
  function memoryDialog(key){
    const m=MEMORIES.find(x=>x.key===key);
    return dialog(m?"Изменить событие":"Создать событие",'<p class="pill">T-012 · демо</p><label class="field">Название<input id="event-title" value="'+escapeHtml(m?.title||"")+'"></label><label class="field">Описание<textarea id="event-description">'+escapeHtml(m?.description||"")+'</textarea></label><label class="field">Дата (необязательно)<input id="event-date" type="date" value="'+escapeHtml(m?.date||"")+'"></label><div class="wizard-grid">'+[...MANAGED].map(id=>'<label class="card preview-choice">'+art(id)+'<span>'+labelPhoto(id)+'</span><span class="checkbox-row"><input type="checkbox" data-event-check="'+id+'" '+(m?.ids.includes(id)?"checked":"")+'> Выбрать</span></label>').join("")+'</div><p>Новые связи только с управляемыми фотографиями; исторические связи сохраняются.</p>',
      '<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="memory-save" data-value="'+escapeHtml(key||"")+'">Сохранить</button>');
  }
  function settingsTabs(){
    return '<div class="settings-tabs">'+[
      ["overview","Обзор"],["new","Новые файлы"],["operations","Операции"],["backups","Резервные копии"]
    ].map(t=>'<button class="btn '+(state.setting===t[0]?"active":"")+'" data-action="settings-tab" data-value="'+t[0]+'">'+t[1]+'</button>').join("")+'</div>';
  }
  function sourceCard(icon,name,path,count,status,key){
    return '<article class="card source-card"><span class="source-icon">'+icon+'</span><div class="source-text">'+
      '<h3>'+escapeHtml(name)+'</h3><p>'+escapeHtml(path)+'</p><p>'+escapeHtml(count)+'</p></div>'+
      '<span class="pill ok">'+escapeHtml(status)+'</span>'+
      '<button class="btn small" data-action="'+(key?"open-source":"modal")+'" data-value="'+escapeHtml(key||"source-details")+'">Сведения</button></article>';
  }
  function renderSettings(){
    const tabs=settingsTabs();
    if(state.setting==="overview"){
      return '<h2>Управление коллекцией</h2><p class="muted">Источники, хранение и безопасное пополнение коллекции</p>'+tabs+
        '<div class="settings-columns"><div class="stack">'+
        '<section class="card panel"><div class="row"><strong>Основное хранилище</strong><span class="pill ok">Доступно · демонстрация</span></div>'+
        '<h2>'+escapeHtml(state.archivePath)+'</h2><p class="muted">'+MANAGED.size+' фото · демонстрационные данные</p>'+
        '<div class="progress"><span style="width:38%"></span></div><p class="muted tiny">Пример: 384 ГБ из 1 ТБ</p>'+
        '<p class="muted tiny">Каталог коллекции хранит сведения и связи, хранилище - оригиналы.</p>'+
        '<div class="row"><button class="btn" data-action="collection-transfer">Перенести коллекцию в другую папку</button></div></section>'+
        '<section class="card panel"><h2>Коллекция</h2><p>Откройте существующую коллекцию или создайте отдельную. Текущая база и фотографии останутся на своих местах.</p><div class="row"><button class="btn" data-action="archive-start" data-value="existing">Открыть другую коллекцию</button><button class="btn" data-action="archive-start" data-value="new">Создать новую коллекцию</button></div></section>'+
        '<section class="card panel"><h2>Сведения о фотографиях</h2><p>Приложение уточняет недостающие даты: сначала дата съемки EXIF, затем однозначная дата из имени файла, затем дата создания исходного файла. Известная дата источника и ручное уточнение сохраняются.</p><p class="muted">Если дату определить нельзя, фото останется в «Без даты». Дата из имени или файловой системы не подтверждает дату съемки.</p><button class="btn primary" data-action="metadata-start">Обновить сведения о фото</button></section>'+
        '<section class="card panel"><div class="section-head"><h2>Подключенные источники</h2>'+
        '<button class="btn primary" data-screen="sources">Открыть источники</button></div>'+
        SOURCES.filter(src=>src.saved).map(src=>sourceCard(src.icon,src.name,src.path,src.ids.length+" фото",src.planned?"Планируется":src.available?"Подключен":"Недоступен",src.key)).join("")+
        '</section></div><aside class="stack">'+
        '<section class="card panel"><h2>Требуют внимания</h2>'+
        alertRow("Не добавлены в каталог","28")+
        alertRow("Ожидают разбора","12")+
        alertRow("Ошибки проверки","2")+
        '<button class="btn primary" data-action="settings-tab" data-value="new">Открыть разбор</button></section>'+
        '<section class="card panel"><h2>Последние операции</h2>'+
        opRow("Сверка с OLYMPUS","Завершено · демо",100)+
        opRow("Копирование новых файлов","Демонстрация прогресса · 68%",68)+
        '<button class="btn" data-action="settings-tab" data-value="operations">Все операции</button></section></aside></div>';
    }
    if(state.setting==="sources"){
      return '<h2>Источники фотографий</h2><p class="muted">Подключение не означает копирование или удаление оригиналов.</p>'+tabs+
        '<div class="toolbar"><strong>Подключенные источники</strong>'+
        '<button class="btn primary" data-screen="sources">Открыть источники</button></div>'+
        sourceCard("◉","OLYMPUS","База: E:\\OLYMPUS\\AlbumData.xml · Фото: E:\\Фотографии","1 328 файлов","Демо")+
        sourceCard("▢","Папка Windows","E:\\Фотографии\\Семья","786 файлов","Демо")+
        sourceCard("☁","OneDrive (локальная папка)","C:\\OneDrive\\Фото","354 файла","Демо")+
        '<div class="section-head"><h2>Облачные подключения</h2></div>'+
        '<div class="stats-grid"><article class="card panel"><h3>OneDrive API <span class="pill">В разработке</span></h3>'+
        '<p class="muted">Прямое подключение отличается от локальной папки OneDrive.</p></article>'+
        '<article class="card panel"><h3>iCloud Photos <span class="pill">В разработке</span></h3>'+
        '<p class="muted">Требует отдельной реализации и проверки разрешенных API.</p></article></div>';
    }
    if(state.setting==="new"){
      return '<h2>Новые и неучтенные файлы</h2><p class="muted">Проверка перед включением в каталог. На этом экране нет реального сканирования.</p>'+tabs+
        '<div class="stats-grid"><div class="card panel"><strong>28</strong><p>Не добавлены в каталог</p></div>'+
        '<div class="card panel"><strong>12</strong><p>Ожидают разбора</p></div>'+
        '<div class="card panel"><strong>2</strong><p>Ошибки проверки</p></div></div>'+
        '<div class="section-head"><h2>Предварительный отчет</h2>'+
        '<button class="btn" data-action="add-photos">Добавить фотографии</button></div>'+
        '<div class="card panel">'+[
          ["sunset","E:\\Фотографии\\На берегу озера.jpg","Вне каталога"],
          ["hike","D:\\Семейный архив\\2026\\11\\Поход.jpg","Есть в хранилище"],
          ["cat","E:\\OLYMPUS\\Наш кот.jpg","Проверить совпадение"]
        ].map(x=>'<div class="list-row"><div class="row" style="min-width:0"><span style="width:65px;height:50px;display:block;overflow:hidden;border-radius:6px">'+art(x[0])+'</span>'+
          '<div><strong>'+escapeHtml(IMAGES[x[0]].name)+'</strong><p>'+escapeHtml(x[1])+'</p></div></div>'+
          '<span class="pill warn">'+x[2]+'</span></div>').join("")+
        '<p class="muted tiny">T-005 · учет существующих файлов на месте, без копирования. Отдельно от импорта и проверки дублей.</p><button class="btn" data-action="archive-check-existing">Проверить файлы основного хранилища</button>'+
        '<button class="btn primary" data-screen="sources">Перейти к источникам</button></div>';
    }
    if(state.setting==="operations"){
      return '<h2>Операции с фотографиями</h2><p class="muted">Копирование и перенос - разные действия. Изменение физических файлов не выполняется.</p>'+tabs+
        '<div class="toolbar"><div class="row">'+
        '<button class="btn primary" data-action="add-photos">Добавить фотографии</button>'+
        '<button class="btn" data-action="modal" data-value="move">План переноса <span class="pill">Планируется</span></button>'+
        '<button class="btn" data-action="modal" data-value="duplicates">Поиск дублей</button>'+(state.quarantined?'<button class="btn" data-action="quarantine-restore">Восстановить из карантина</button>':"")+'</div></div>'+
        '<section class="card panel"><h2>Журнал операций <span class="pill">Демо</span></h2>'+
        state.history.map(x=>opRow(escapeHtml(x.name),escapeHtml(x.status),100)).join("")+
        opRow("Сверка с OLYMPUS","Завершено · пример результата",100)+
        opRow("Копирование в основное хранилище","Показана демонстрация прогресса",68)+
        '<p class="muted tiny">Операции не запускаются в фоновом режиме и не обращаются к файловой системе.</p></section>';
    }
    return '<h2>Резервные копии и восстановление</h2><p class="muted">Согласованный комплект: каталог коллекции SQLite и оригиналы основного хранилища.</p>'+tabs+
      '<div class="stats-grid"><section class="card panel"><h3>Последняя резервная копия</h3>'+
      '<p class="muted">18 ноября 2026 · 03:20</p><span class="pill">Демонстрационный пример</span><p>Размер: 14,7 ГБ</p>'+
      '<button class="btn primary" data-action="modal" data-value="backup">Создать резервную копию</button></section>'+
      '<section class="card panel"><h3>Перенос и восстановление</h3><p>Проверка целостности и переподключение источников.</p>'+
      '<button class="btn" data-action="modal" data-value="restore">Восстановить или довосстановить</button></section></div>'+
      '<p class="muted tiny">T-007 · рабочий сценарий Windows; на сайте только демонстрация.</p>';
  }
  function alertRow(text,count){
    return '<div class="alert-row"><span>'+text+'</span><strong>'+count+'</strong></div>';
  }
  function opRow(name,status,percent){
    return '<div class="list-row"><div style="flex:1"><strong>'+name+'</strong><p>'+status+'</p>'+
      '<div class="progress"><span style="width:'+percent+'%"></span></div></div>'+
      '<span class="pill">'+percent+'%</span></div>';
  }
  function plannedPage(title,description){
    return '<section class="card panel"><span class="pill">В разработке</span><h2>'+title+'</h2>'+
      '<p>'+description+'</p><p class="muted">Раздел присутствует для проверки полной навигации Target UX/UI. Реальных данных нет.</p></section>';
  }
  function render(){
    $$("[data-screen]",$("#main-nav")).concat($$("[data-screen]",$(".sidebar-foot"))).forEach(button=>{
      button.classList.toggle("active",button.dataset.screen===state.screen);
      if(button.dataset.screen===state.screen)button.setAttribute("aria-current","page");
      else button.removeAttribute("aria-current");
    });
    const titles={photos:"Фотографии",albums:"Альбомы",folders:"Папки",memories:"Воспоминания",
      favorites:"Избранное",archive:"Архив",people:"Люди",places:"Места",settings:"Настройки",sources:"Источники",welcome:"Первый запуск"};
    $("#screen-title").textContent=titles[state.screen]||"Фотографии";
    $("#screen-count").textContent=state.screen==="photos"?filterIds(galleryIds()).length+" фото · демо":"";
    $("#search").value=state.query;
    const c=$("#content");c.innerHTML={
      photos:renderPhotos,
      albums:renderAlbums,
      folders:renderFolders,
      memories:renderMemories,
      favorites:renderFavorites,
      archive:renderArchiveFuture,
      people:()=>renderFutureGroups("Люди",[["Семья","family",["family","child","hike"]],["Алексей","mountain",["mountain","pier"]]]),
      places:()=>renderFutureGroups("Места",[["Горы","mountain",["family","mountain","hike"]],["Море","town",["town","pier"]]]),
      settings:renderSettings,sources:renderSources,welcome:renderWelcome
    }[state.screen]();
    const visible=$$(".photo-tile",c).map(n=>n.dataset.id).filter(Boolean);
    if(state.screen!=="memories"&&!visible.includes(state.selected))state.selected=visible[0]||null;
    $$(".photo-tile",c).forEach(t=>{const on=t.dataset.id===state.selected;t.classList.toggle("selected",on);t.setAttribute("aria-pressed",String(on));const mark=$(".checked",t);if(mark)mark.textContent=on?"✓":"";});
    renderInspector();
    const sourceSelect=$("#gallery-source");if(sourceSelect)sourceSelect.value=state.sourceFilter;
    const sort=$("#sort-control");if(sort)sort.value=state.sort;
  }
  function setScreen(key){
    if(key===state.screen){render();return;}
    state.sectionState[state.screen]={query:state.query,filter:state.filter,sort:state.sort,selected:state.selected,album:state.album,albumGroup:state.albumGroup,folder:state.folder,source:state.source,sourceFilter:state.sourceFilter,sourceAlbum:state.sourceAlbum,sourceView:state.sourceView,sourceSelection:state.sourceSelection.slice(),scroll:$("#content").scrollTop};
    state.screen=key;const prior=state.sectionState[key]||{query:"",filter:"all",sort:"date",selected:null,album:null,albumGroup:"all",folder:"nov18",source:null,sourceFilter:"all",sourceAlbum:null,sourceView:"all",sourceSelection:[],scroll:0};
    Object.assign(state,prior);if(key==="settings")state.setting="overview";
    render();$("#content").scrollTop=prior.scroll||0;$("#content").focus({preventScroll:true});
  }
  function setSelected(id){
    if(!IMAGES[id])return;
    state.selected=id;
    $$(".photo-tile").forEach(t=>{
      const active=t.dataset.id===id;
      t.classList.toggle("selected",active);
      t.setAttribute("aria-pressed",String(active));
      const mark=$(".checked",t);if(mark)mark.textContent=active?"✓":"";
    });
    renderInspector();
  }
  function notify(message) {
    const toast=$("#toast");toast.textContent=message;toast.classList.add("show");
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),3500);
  }
  function closeDialog(){const root=$("#dialog-root");root.innerHTML="";}
  function dialog(title,body,actions){
    $("#dialog-root").innerHTML='<div class="dialog-backdrop" data-action="dialog-outside">'+
      '<section class="dialog" role="dialog" aria-modal="true" aria-label="'+escapeHtml(title)+'">'+
      '<h2>'+title+'</h2><div class="dialog-body">'+body+'</div>'+
      '<div class="dialog-actions">'+(actions||'<button class="btn primary" data-action="close-dialog">Закрыть</button>')+'</div>'+
      '</section></div>';
    const first=$(".dialog button");if(first)first.focus();
  }
  function openDialog(kind){
    if(["source","import","review","import-review"].includes(kind))return startWizard(kind==="source"?"persistent":"once");
    if(kind==="source-details"){setScreen("sources");state.source=null;render();return;}
    return operationDialog(kind);
  }
  function openReference(){
    const filenames={photos:"01-main-gallery.png",albums:"04-albums.png",folders:"05-folders.png",
      memories:"06-memories.png",sources:"08-sources-and-import.png",settings:({
        overview:"07-archive-overview.png",sources:"08-sources-and-import.png",new:"10-processing-and-backups.png",
        operations:"09-import-and-transfers.png",backups:"10-processing-and-backups.png"
      }[state.setting])};
    const file=state.viewer?(state.viewer.mode==="slideshow"?"03-slideshow.png":"02-photo-viewer.png"):
      (filenames[state.screen]||"01-main-gallery.png");
    $("#dialog-root").innerHTML='<div class="reference-backdrop"><button class="reference-close" data-action="close-dialog">Закрыть PNG-эталон</button>'+
      '<img src="./approved/'+file+'" alt="Утвержденный визуальный эталон '+escapeHtml(file)+'"></div>';
    $(".reference-close").focus();
  }
  function stopTimer(){if(timer!==null){clearInterval(timer);timer=null;}}
  function scheduleTimer(){
    stopTimer();
    if(state.viewer&&state.viewer.mode==="slideshow"&&!state.viewer.paused){
      timer=setInterval(()=>moveViewer(1,true),state.viewer.interval*1000);
    }
  }
  function launchViewer(key,id,mode){
    const ids=filterIds(availableForKey(key));if(!ids.length){notify("В выбранной группе нет фотографий");return;}
    state.viewer={key:key,ids:ids,origin:state.screen,scroll:$("#content").scrollTop,index:Math.max(0,ids.indexOf(id)),mode:mode||"viewer",
      paused:false,interval:3,repeat:true,shuffle:false,showInfo:true,showFilm:true,zoom:1};
    if(id&&!ids.includes(id))state.viewer.index=0;
    renderViewer();scheduleTimer();
  }
  function moveViewer(delta,automatic){
    const v=state.viewer;if(!v||!v.ids.length)return;
    let next=v.index+delta;
    if(v.shuffle&&v.ids.length>1&&automatic){next=(v.index+1+Math.floor(Math.random()*(v.ids.length-1)))%v.ids.length;}
    if(next>=v.ids.length){if(!v.repeat&&automatic){v.paused=true;stopTimer();renderViewer();return;}next=0;}
    if(next<0)next=v.ids.length-1;
    v.index=next;v.zoom=1;renderViewer();
  }
  function closeViewer(){
    const v=state.viewer;stopTimer();state.viewer=null;$("#overlay-root").innerHTML="";if(v&&v.ids[v.index])state.selected=v.ids[v.index];if(v?.origin==="memories")state.memoryLast={key:v.key,id:v.ids[v.index]};render();if(v)$("#content").scrollTop=v.scroll;
  }
  function viewerDetails(id){
    const img=IMAGES[id]||IMAGES.sunset;
    return '<h2>'+escapeHtml(img.name)+'</h2><div class="details-line">▣ '+escapeHtml(img.date)+'</div>'+
      '<div class="details-line">◉ OLYMPUS E-M10 Mark III</div>'+
      '<div class="details-line">▧ 4608 × 3456 · 9,8 МБ</div><hr>'+
      '<h3>Люди <span class="pill">В разработке</span></h3><p class="details-line">Семья</p>'+
      '<h3>Место</h3><p class="details-line">'+escapeHtml(img.place)+'</p><div class="fake-map"></div>'+
      '<h3>Теги и описание <span class="pill">Демо</span></h3><p class="details-line">Синтетические метаданные.</p>'+photoActions(id);
  }
  function filmstrip(v) {
    return '<div class="filmstrip">'+v.ids.map((id,i)=>'<button type="button" class="'+(i===v.index?"active":"")+
      '" data-action="film" data-index="'+i+'" title="'+escapeHtml(IMAGES[id].name)+'" aria-label="Кадр '+(i+1)+'">'+
      art(id)+'</button>').join("")+'</div>';
  }
  function renderViewer(){
    const v=state.viewer;if(!v)return;
    const id=v.ids[v.index], group=collectionName(v.key);
    const artHtml=art(id);
    let html="";
    if(v.mode==="viewer"){
      html='<div class="overlay" role="dialog" aria-modal="true" aria-label="Полноразмерный просмотр">'+
        '<div class="viewer-head"><div class="row">'+
        '<button class="btn" data-action="close-viewer">← '+({photos:"К фотографиям",memories:"К воспоминаниям",albums:"К альбому",folders:"К папке",favorites:"В избранное",sources:"К источнику",people:"К людям",places:"К местам"}[v.origin]||"Назад")+'</button>'+
        '<h2>'+escapeHtml(group)+'</h2><span>'+(v.index+1)+' из '+v.ids.length+'</span></div>'+
        '<div class="row"><button class="btn" data-action="toggle-info">'+(v.showInfo?"Скрыть":"Показать")+' сведения</button>'+
        '<button class="btn" data-action="reference">▣ PNG-эталон</button>'+
        '<button class="btn" data-action="close-viewer">✕</button></div></div>'+
        '<div class="viewer-body"><div class="viewer-image-wrap" style="--zoom:'+v.zoom+'">'+artHtml+
        '<button class="viewer-arrow prev" data-action="prev" aria-label="Предыдущий кадр">‹</button>'+
        '<button class="viewer-arrow next" data-action="next" aria-label="Следующий кадр">›</button>'+
        '<div class="viewer-controls"><button data-action="zoom-out" aria-label="Уменьшить">−</button>'+
        '<span style="min-width:62px;text-align:center;padding-top:10px">'+Math.round(v.zoom*100)+'%</span>'+
        '<button data-action="zoom-in" aria-label="Увеличить">＋</button>'+
        '<button data-action="zoom-fit">Вписать</button></div></div>'+
        (v.showInfo?'<aside class="viewer-dark-card">'+viewerDetails(id)+'</aside>':"")+'</div>'+
        '<div class="viewer-footer"><strong>'+escapeHtml(group)+'</strong>'+filmstrip(v)+
        '<button class="btn primary" data-action="start-slideshow">▶ Слайд-шоу группы</button></div></div>';
    }else{
      html='<div class="overlay" role="dialog" aria-modal="true" aria-label="Слайд-шоу группы">'+
        '<div class="slideshow-heading"><div class="row"><strong>Фото коллекция</strong><span>Слайд-шоу · '+escapeHtml(group)+'</span>'+
        '<span>'+(v.index+1)+' из '+v.ids.length+'</span></div><div class="row">'+
        '<button class="btn" data-action="reference">▣ PNG-эталон</button>'+
        '<button class="btn" data-action="back-to-viewer">Вернуться к просмотру</button>'+
        '<button class="btn" data-action="close-viewer">✕</button></div></div>'+
        '<div class="slideshow-image" style="position:relative">'+artHtml+
        '<button class="viewer-arrow prev" data-action="prev" aria-label="Предыдущая фотография">‹</button>'+
        '<button class="viewer-arrow next" data-action="next" aria-label="Следующая фотография">›</button>'+
        '<div class="slideshow-controls">'+
        '<button data-action="toggle-shuffle" class="'+(v.shuffle?"active":"")+'">Перемешать</button>'+
        '<button data-action="toggle-repeat" class="'+(v.repeat?"active":"")+'">Повтор</button>'+
        '<button data-action="prev">◀</button>'+
        '<button data-action="pause-play" class="active">'+(v.paused?"▶":"❚❚")+'</button>'+
        '<button data-action="next">▶</button>'+
        '<label>Интервал <select id="slide-interval" aria-label="Интервал слайд-шоу">'+
        '<option value="3">3 с</option><option value="5">5 с</option><option value="8">8 с</option></select></label>'+
        '</div></div><div class="slideshow-footer '+(v.showFilm?"":"hidden")+'">'+
        '<div class="row"><strong>'+escapeHtml(group)+'</strong><span>Далее в показе: '+v.ids.length+' фото</span>'+
        '<button class="btn small" data-action="toggle-film">Скрыть ленту</button></div>'+filmstrip(v)+
        '</div>'+(v.showFilm?"":'<button class="btn" data-action="toggle-film">Показать ленту</button>')+
        '</div>';
    }
    $("#overlay-root").innerHTML=html;
    const interval=$("#slide-interval");if(interval)interval.value=String(v.interval);
    $(".overlay").setAttribute("tabindex","-1");
    $(".overlay").focus({preventScroll:true});
  }
  // D-003: all operations below are state-only simulations. No filesystem, provider or SQLite requests.
  function renderSources(){
    if(state.source){
      const src=findSource(state.source);
      if(!src){state.source=null;return renderSources();}
      const all=src.ids.filter(id=>!state.sourceAlbum||rawSourceAlbumIds(src,state.sourceAlbum).includes(id));
      const ids=filterIds(all).filter(id=>state.sourceView==="new"?!managed(id):state.sourceView==="added"?managed(id):true);
      const selected=state.sourceSelection.filter(id=>ids.includes(id));
      const header='<div class="toolbar"><button class="btn" data-action="source-back">← Все источники</button><div class="row"><span class="pill '+(src.available?"ok":"warn")+'">'+(src.available?"Доступен":"Недоступен")+'</span><button class="btn" data-action="source-info" data-value="'+src.key+'">Сведения</button></div></div>'+
        '<div class="section-head"><div><h2>'+escapeHtml(src.name)+'</h2><p class="muted">'+(src.kind==="stable"?"Стабильно доступные фотографии могут отображаться в галерее.":"Предпросмотр по запросу. В общей галерее появятся после импорта.")+'</p></div>'+(src.planned?'<span class="pill">В разработке · демо</span>':'')+'</div>';
      if(!src.available)return header+'<div class="card panel"><h3>Источник недоступен</h3><p>Подключите устройство или проверьте доступ, затем повторите.</p><button class="btn primary" data-action="source-reconnect" data-value="'+src.key+'">Повторить подключение (демо)</button></div>';
      const albumTree=src.albums?'<div class="card panel source-album-tree"><strong>Альбомы OLYMPUS · только просмотр до импорта</strong><div class="row"><button class="btn '+(!state.sourceAlbum?"primary":"")+'" data-action="source-album" data-value="">Все фото</button>'+src.albums.map(a=>'<button class="btn '+(state.sourceAlbum===a.key?"primary":"")+'" data-action="source-album" data-value="'+a.key+'">'+escapeHtml(albumPath(albumEntry("src:"+src.key+":"+a.key)||a))+'</button>').join("")+'</div></div>':'';
      return header+albumTree+'<div class="toolbar"><div class="row">'+[["all","Все"],["new","Еще не в коллекции"],["added","Уже в коллекции"]].map(([k,t])=>'<button class="btn small '+((state.sourceView||"all")===k?"primary":"")+'" data-action="source-view" data-value="'+k+'">'+t+'</button>').join("")+'</div><span class="muted">'+ids.length+' фото · '+selected.length+' выбрано</span></div>'+
        '<div class="toolbar"><div class="row"><button class="btn" data-action="source-select-all">Выбрать все</button><button class="btn" data-action="source-select-new">Выбрать новые</button><button class="btn" data-action="source-clear">Снять выбор</button></div><button class="btn primary" data-action="source-import" '+(!selected.length?"disabled":"")+'>Добавить выбранные ('+selected.length+')</button></div>'+
        '<div class="photo-grid">'+ids.map(id=>'<article class="source-thumb card">'+photoTile(id,"source:"+src.key)+'<label class="checkbox-row"><input type="checkbox" data-source-check="'+id+'" '+(state.sourceSelection.includes(id)?"checked":"")+'> Выбрать</label></article>').join("")+'</div>'+
        (!ids.length?'<div class="card panel muted">Нет фотографий в этой выборке.</div>':'')+
        '<p class="muted">Из источника можно просматривать и выбирать. Управлять фото можно после добавления в коллекцию.</p>';
    }
    return '<div class="section-head"><div><h2>Откуда добавить фотографии</h2><p class="muted">Источники для регулярного пополнения. Для разового импорта выберите «Добавить фото».</p></div><div class="row"><button class="btn" data-action="add-photos">Добавить фото</button><button class="btn primary" data-action="connect-source">＋ Подключить источник</button></div></div>'+
      '<div class="stack">'+SOURCES.filter(s=>s.saved).map(src=>'<article class="card source-card"><span class="source-icon">'+src.icon+'</span><div class="source-text"><h3>'+escapeHtml(src.name)+' '+(src.planned?'<span class="pill">В разработке</span>':'')+'</h3><p>'+escapeHtml(src.path)+'</p><p>'+src.ids.length+' фото · '+src.ids.filter(id=>!managed(id)).length+' еще не в коллекции</p></div><span class="pill '+(src.available?"ok":"warn")+'">'+(src.available?"Доступен":"Недоступен")+'</span><button class="btn primary" data-action="open-source" data-value="'+src.key+'">Открыть</button></article>').join("")+'</div>';
  }
  function sourceVisible(){
    const src=findSource(state.source);if(!src||!src.available)return [];
    return filterIds(src.ids.filter(id=>!state.sourceAlbum||rawSourceAlbumIds(src,state.sourceAlbum).includes(id))).filter(id=>state.sourceView==="new"?!managed(id):state.sourceView==="added"?managed(id):true);
  }
  function showSource(key){
    if(state.screen!=="sources")setScreen("sources");
    state.source=key;state.sourceView="all";state.sourceAlbum=null;state.sourceSelection=[];state.query="";state.selected=null;render();
  }
  function startWizard(mode="once",sourceKey=null,ids=null){
    const src=findSource(sourceKey);
    state.wizard={mode,source:src?.key||null,type:src?.type||"folder",step:src?.available?"preview":src?"config":"type",selected:ids?ids.slice():src?.ids.filter(id=>!alreadyInCollection(id))||[],filter:"all",structure:"date",mapped:false,albumImport:true,origin:state.screen};
    if(src&&src.available&&mode==="persistent"&&!src.saved)state.wizard.step="config";
    renderWizard();
  }
  function sourceForType(type){return SOURCES.find(s=>s.type===type);}
  function renderWizard(){
    const w=state.wizard;if(!w)return;const src=findSource(w.source)||sourceForType(w.type);
    const title=w.mode==="persistent"?"Подключить источник":"Добавить фотографии";
    const close='<button class="btn" data-action="close-dialog">Отмена</button>',back='<button class="btn" data-action="wizard-back">Назад</button>';
    const badge='<p class="muted"><span class="pill">Демо</span> Файлы и подключение не изменяются.</p>';
    if(w.step==="type"){
      return dialog(title,badge+'<div class="steps"><span class="step current">1. Откуда</span><span class="step">2. Выбрать фото</span><span class="step">3. Проверить и добавить</span></div>'+
        '<div class="form-grid"><label class="field full">Что сделать<select id="wizard-mode"><option value="once" '+(w.mode==="once"?"selected":"")+'>Добавить один раз</option><option value="persistent" '+(w.mode==="persistent"?"selected":"")+'>Подключить для регулярного пополнения</option></select></label><label class="field full">Откуда<select id="wizard-type">'+TYPES.map(([k,t])=>'<option value="'+k+'" '+(w.type===k?"selected":"")+'>'+t+'</option>').join("")+'</select></label></div>'+
        ''+(SOURCES.some(s=>s.saved)?'<div class="section-head"><h3>Или открыть уже подключенный источник</h3></div><div class="row">'+SOURCES.filter(s=>s.saved).map(s=>'<button class="btn" data-action="wizard-existing" data-value="'+s.key+'">'+escapeHtml(s.name)+'</button>').join("")+'</div>':"")+'',
        close+'<button class="btn primary" data-action="wizard-config">Продолжить</button>');
    }
    if(w.step==="config"){
      let fields='';
      if(w.type==="olympus")fields='<label class="field full">Файл базы OLYMPUS<input id="ol-xml" value="'+escapeHtml(w.xml||"E:\\OLYMPUS\\AlbumData.xml")+'"></label><label class="field full">Папка фотографий<input id="ol-root" value="'+escapeHtml(w.root||"E:\\Фотографии")+'"></label><p class="muted">Выберите базу и фотографии независимо. Если старые корни не совпадают, укажите фактические папки.</p>';
      else if(w.type==="phone")fields='<div class="card panel"><h3>Подключите телефон</h3><p>Разблокируйте телефон и разрешите доступ к фотографиям.</p><span class="pill">В разработке · демо USB</span></div>';
      else if(w.type==="cloud")fields='<label class="field full">Облачное хранилище<select id="cloud-provider"><option>OneDrive</option><option>iCloud Photos</option></select></label><p>В реальной версии понадобится вход в аккаунт. Здесь авторизация не выполняется.</p><span class="pill">В разработке</span>';
      else fields='<label class="field full">Папка фотографий<input value="'+escapeHtml(w.root||src?.path||"E:\\Фотографии")+'" id="local-path"></label><p class="muted">Проверим доступность и состав без копирования оригиналов.</p>'+(w.type==="synced"?'<p class="pill warn">Файлы только в облаке не скачиваются неявно.</p>':'');
      return dialog(title,badge+'<div class="steps"><span class="step current">1. Подключение: '+escapeHtml(TYPES.find(x=>x[0]===w.type)?.[1]||"Источник")+'</span><span class="step">2. Выбор</span><span class="step">3. Проверка</span></div>'+fields,
        back+'<button class="btn primary" data-action="wizard-check">Проверить доступ'+(w.type==="olympus"?" и пути":"")+'</button>');
    }
    if(w.step==="check"){
      const olympus=w.type==="olympus";
      const result=olympus?'<div class="stats-grid"><div class="card panel"><strong>'+(w.mapped?"1328":"1240")+'</strong><p>Найдено</p></div><div class="card panel"><strong>'+(w.mapped?"0":"86")+'</strong><p>Не найдены</p></div><div class="card panel"><strong>'+(w.mapped?"0":"2")+'</strong><p>Неоднозначные</p></div></div>'+
        (!w.mapped?'<div class="card panel"><h3>Сопоставить старые и фактические корни</h3><label class="field">C:\\OldPhotos → <input id="map-one" value="E:\\Фотографии"></label><label class="field">D:\\Travel → <input id="map-two" value="F:\\Путешествия"></label><p class="muted">Исходная XML не меняется. Неоднозначные файлы не включаем без проверки.</p><button class="btn" data-action="wizard-map">Повторить проверку</button></div>':'<p class="pill ok">Соответствия проверены (демо)</p>'):
        '<div class="card panel"><span class="pill ok">Доступ подтвержден · демо</span><p>'+escapeHtml(src?.name||"Источник")+' · '+(src?.ids.length||0)+' фото</p></div>';
      return dialog(olympus?"Проверка путей OLYMPUS":"Проверка источника",badge+result,back+'<button class="btn primary" data-action="wizard-ready" '+(olympus&&!w.mapped?"disabled":"")+'>'+(w.mode==="persistent"?"Подключить и открыть":"Перейти к фотографиям")+'</button>');
    }
    if(w.step==="preview"){
      const all=src?.ids||[], ids=all.filter(id=>w.filter==="new"?!alreadyInCollection(id):w.filter==="added"?alreadyInCollection(id):true);
      return dialog((src?.name||"Источник")+" · выбрать фотографии",badge+'<p class="muted">'+(w.mode==="once"?"Разовый импорт. Источник не сохраняется в списке.":"Подключение для регулярного пополнения.")+'</p>'+
        '<div class="toolbar"><div class="row">'+[["all","Все"],["new","Еще не в коллекции"],["added","Уже в коллекции"]].map(([k,t])=>'<button class="btn small '+(w.filter===k?"primary":"")+'" data-action="wizard-filter" data-value="'+k+'">'+t+'</button>').join("")+'</div><span>'+w.selected.length+' выбрано</span></div>'+
        '<div class="row"><button class="btn" data-action="wizard-all">Выбрать все</button><button class="btn" data-action="wizard-new">Выбрать новые</button><button class="btn" data-action="wizard-clear">Снять выбор</button></div>'+
        '<div class="wizard-grid">'+ids.map(id=>'<label class="card preview-choice">'+art(id)+'<span>'+labelPhoto(id)+'</span><span class="pill '+(alreadyInCollection(id)?"ok":"warn")+'">'+(alreadyInCollection(id)?"Уже в коллекции":"Не добавлено")+'</span><span class="checkbox-row"><input type="checkbox" data-wizard-check="'+id+'" '+(w.selected.includes(id)?"checked":"")+'> Выбрать</span></label>').join("")+'</div>'+
        (src?.albums?'<label class="checkbox-row"><input id="wizard-albums" type="checkbox" '+(w.albumImport?"checked":"")+'> Перенести структуру и связи альбомов OLYMPUS для добавляемых фотографий</label>':'')+
        '<label class="field">Размещение в хранилище<select id="wizard-structure"><option value="date" '+(w.structure==="date"?"selected":"")+'>По дате съемки</option><option value="source" '+(w.structure==="source"?"selected":"")+'>Сохранить структуру источника</option></select></label>',
        back+'<button class="btn primary" data-action="wizard-review" '+(!w.selected.length?"disabled":"")+'>Проверить и добавить ('+w.selected.length+')</button>');
    }
    if(w.step==="review"){
      const plan=importPlan(w,src);
      return dialog("Проверка перед добавлением",badge+'<div class="stats-grid"><div class="card panel"><strong>'+plan.add.length+'</strong><p>Будет добавлено</p></div><div class="card panel"><strong>'+plan.skip.length+'</strong><p>Уже в коллекции</p></div><div class="card panel"><strong>'+plan.fail.length+'</strong><p>Требуют проверки</p></div></div>'+
        '<p>Основное хранилище: '+escapeHtml(state.archivePath)+' · '+(w.structure==="date"?"по дате съемки":"структура источника")+'</p><div class="card panel">'+w.selected.map(id=>'<div class="list-row"><strong>'+labelPhoto(id)+'</strong><span class="pill '+(plan.fail.includes(id)?"warn":"ok")+'">'+(plan.fail.includes(id)?"Не удалось прочитать":plan.skip.includes(id)?"Уже в коллекции":"Копировать")+'</span></div>').join("")+'</div><p>Проверка точных совпадений по содержимому, независимо от имени и источника. Дубли не копируются. Оригиналы не изменяются. Демо использует заданные отпечатки.</p>',
        back+'<button class="btn primary" data-action="wizard-execute">Подтвердить добавление</button>');
    }
  }
  function wizardVisible(){const w=state.wizard,src=findSource(w.source)||sourceForType(w.type);return (src?.ids||[]).filter(id=>w.filter==="new"?!alreadyInCollection(id):w.filter==="added"?alreadyInCollection(id):true);}
  function importPlan(w,src){
    const chosen=w.selected.filter(id=>src?.ids.includes(id)),seen=new Set(Array.from(MANAGED,fixtureFingerprint));
    const skip=[],fail=[],add=[];
    for(const id of chosen){
      if(src?.issues?.includes(id)){fail.push(id);continue;}
      const fingerprint=fixtureFingerprint(id);
      if(seen.has(fingerprint))skip.push(id);
      else{seen.add(fingerprint);add.push(id);}
    }
    return {skip,fail,add};
  }
  function importExecute(){
    const w=state.wizard,src=findSource(w.source)||sourceForType(w.type),plan=importPlan(w,src);
    dialog("Добавление фотографий",'<p>Демонстрация копирования и проверки целостности.</p><div class="progress"><span style="width:65%"></span></div><p>'+plan.add.length+' фото к добавлению, '+plan.skip.length+' уже в коллекции.</p>','<button class="btn primary" data-action="wizard-finish">Показать результат</button>');
  }
  function importFinish(){
    const w=state.wizard,src=findSource(w.source)||sourceForType(w.type),plan=importPlan(w,src);
    plan.add.forEach(id=>MANAGED.add(id));
    if(w.albumImport&&src?.albums){
      const byKey=new Map(src.albums.map(a=>[a.key,a]));
      function ensure(a){if(!a)return null;const key="imported-"+src.key+"-"+a.key,oldKey="imported-"+a.key;
        let existing=ALBUMS.find(x=>x.key===key||x.key===oldKey);
        if(existing)return existing;
        const parent=ensure(byKey.get(a.parent)),created={key,title:a.title,parent:parent?.key||null,cover:null,ids:[]};ALBUMS.push(created);return created;}
      src.albums.forEach(a=>{const ids=a.ids.filter(id=>plan.add.includes(id));if(!ids.length)return;const target=ensure(a);target.ids=[...new Set([...target.ids,...ids])];if(!target.cover)target.cover=ids[0];});
    }
    // Existing archive folders are derived from managed ids; source remains readable.
    for(const f of FOLDERS){if(f.key==="nov18")f.ids=[...new Set([...f.ids,...plan.add.filter(id=>IMAGES[id].group==="today")])];}
    state.result={...plan,source:src.key,mode:w.mode,verified:[...plan.add,...plan.skip],cleaned:[],retry:w.selected.slice()};
    state.history.unshift({name:"Импорт из "+src.name,status:plan.add.length+" добавлено · "+plan.skip.length+" уже в коллекции · "+plan.fail.length+" ошибок · демо"});
    state.wizard=null;state.sourceSelection=[];render();renderImportResult();
  }
  function renderImportResult(){
    const r=state.result,src=findSource(r.source);
    dialog("Результат импорта",'<p><span class="pill ok">Демо · проверенный результат</span></p><div class="stats-grid"><div class="card panel"><strong>'+r.add.length+'</strong><p>Добавлено в коллекцию</p></div><div class="card panel"><strong>'+r.skip.length+'</strong><p>Уже в коллекции</p></div><div class="card panel"><strong>'+r.fail.length+'</strong><p>Не удалось добавить</p></div></div>'+
      (r.fail.length?'<div class="card panel"><h3>Не добавлены</h3>'+r.fail.map(id=>'<p>'+labelPhoto(id)+' · проверить доступ</p>').join("")+'<button class="btn" data-action="retry-import">Повторить выбранные</button></div>':'')+
      '<p>По умолчанию оригиналы остаются в источнике. Уже добавленные отмечены в приложении.</p>'+
      (r.mode==="once"?'<p>Разовое подключение не добавляется в список источников.</p>':'')+
      (r.verified.length&&src?.available?'<div class="card panel"><strong>Очистка источника <span class="pill">Планируется · UF-10C</span></strong><p>В текущем Windows-кандидате оригиналы сохраняются; ниже только демонстрация будущего сценария.</p><button class="btn" data-action="cleanup-review">Посмотреть будущую очистку…</button></div>':''),
      '<button class="btn" data-action="close-dialog">Вернуться</button><button class="btn primary" data-action="show-imported" '+(!r.add.length?'disabled':'')+'>Открыть добавленные фото</button>');
  }
  function cleanupReview(){
    const r=state.result,src=findSource(r.source);const ids=r.verified.filter(id=>MANAGED.has(id)&&src.ids.includes(id));
    if(!ids.length||!src.available)return dialog("Очистка недоступна","Нет подтвержденных доступных копий в хранилище.");
    dialog("Очистка источника",'<p class="pill warn">Планируется · UF-10C · отдельное подтверждение удаления</p><p>Удаляться могут только фотографии с подтвержденной копией в хранилище. Остальные файлы не затронуты.</p>'+
      (src.type==="cloud"||src.type==="synced"?'<p class="card panel">Удаление может отразиться на облаке и синхронизированных устройствах.</p>':'')+
      ids.map(id=>'<label class="checkbox-row"><input type="checkbox" data-clean-id="'+id+'"> '+labelPhoto(id)+'</label>').join("")+'<p>Выберите файлы для очистки. Копия в хранилище сохраняется.</p>',
      '<button class="btn" data-action="result-back">Назад</button><button class="btn primary" data-action="cleanup-confirm">Подтвердить очистку (демо)</button>');
  }
  function cleanupConfirm(){
    const r=state.result,src=findSource(r.source),ids=$$("[data-clean-id]:checked").map(n=>n.dataset.cleanId).filter(id=>r.verified.includes(id)&&MANAGED.has(id)&&src.ids.includes(id));
    if(!ids.length){notify("Выберите только проверенные фотографии");return;}
    src.ids=src.ids.filter(id=>!ids.includes(id));r.cleaned=ids;state.history.unshift({name:"Очистка "+src.name,status:ids.length+" удалено только в демо · реальные файлы не затронуты"});render();
    dialog("Очистка завершена",'<p>В демо удалено из источника: '+ids.length+'. Копии в основном хранилище сохранены.</p><p>Настоящие файлы и облако не изменялись.</p>','<button class="btn" data-action="close-dialog">Готово</button><button class="btn primary" data-action="show-imported">Открыть коллекцию</button>');
  }
  function renderWelcome(){
    return '<div class="section-head"><div><h2>Добро пожаловать</h2><p class="muted">Семейные фотографии в одной коллекции.</p></div><span class="pill">Демо первого запуска</span></div><div class="stats-grid"><section class="card panel"><h3>Создать новую коллекцию</h3><p>Создайте отдельный пустой каталог и выберите папку для оригиналов.</p><button class="btn primary" data-action="archive-start" data-value="new">Создать коллекцию</button></section><section class="card panel"><h3>Открыть существующую коллекцию</h3><p>Откройте ранее созданный каталог или явно создайте каталог для существующих файлов.</p><button class="btn" data-action="archive-start" data-value="existing">Открыть коллекцию</button></section><section class="card panel"><h3>Восстановить из копии</h3><p>Новая коллекция или недостающие фотографии.</p><button class="btn" data-action="modal" data-value="restore">Восстановить</button></section></div><p class="muted">В прототипе используется синтетическая коллекция.</p><button class="btn" data-screen="photos">Вернуться в демонстрационную галерею</button>';
  }
  function renderFutureGroups(title,groups){
    return '<div class="section-head"><div><h2>'+title+'</h2><p class="muted">Будущий вариант · синтетические связи и подборки</p></div><span class="pill">В разработке</span></div><div class="album-grid">'+groups.map(([t,cover,ids])=>{const key="future-"+title+"-"+cover;if(!ALBUMS.some(a=>a.key===key))ALBUMS.push({key,title:t,cover,ids:ids.filter(managed),future:true});return '<article class="card"><div class="album-cover">'+art(cover)+'</div><div class="album-content"><h3>'+t+'</h3><p>'+ids.filter(managed).length+' фото</p><button class="btn" data-action="viewer" data-collection="album:'+key+'" data-id="'+ids[0]+'">Смотреть фотографии</button></div></article>';}).join("")+'</div>';
  }
  function renderArchiveFuture(){
    return '<div class="section-head"><div><h2>Архив</h2><p class="muted">Будущий раздел. Назначение за пределами MLP уточняется отдельно.</p></div><span class="pill">Будущий вариант</span></div><div class="stats-grid"><section class="card panel"><h3>Основное хранилище</h3><p>'+escapeHtml(state.archivePath)+' · '+MANAGED.size+' фото в коллекции</p><button class="btn" data-action="archive-settings" data-value="overview">Управление коллекцией</button></section><section class="card panel"><h3>Резервные копии</h3><p>Создание, восстановление и довосстановление.</p><button class="btn" data-action="archive-settings" data-value="backups">Открыть резервные копии</button></section></div>';
  }
  function operationDialog(kind){
    const cancel='<button class="btn" data-action="close-dialog">Отмена</button>';
    if(kind==="backup")return dialog("Создать резервную копию",'<p><span class="pill">T-007 · демо</span></p><label class="field">Куда сохранить<input id="backup-path" value="F:\\Резервная копия"></label><div class="card panel"><h3>Состав</h3><p>Каталог SQLite, оригиналы основного хранилища, учтенные внешние оригиналы и пользовательские данные; недоступные файлы отмечены отдельно.</p><p class="pill ok">Доступность и место проверены · демо</p></div>',cancel+'<button class="btn primary" data-action="operation-finish" data-value="backup">Создать и проверить</button>');
    if(kind==="restore")return dialog("Восстановление коллекции",'<p><span class="pill">T-007 · демо</span></p><label class="field">Режим<select id="restore-mode"><option value="full">Восстановить коллекцию в выбранную папку</option><option value="supplement">Довосстановить существующую коллекцию</option></select></label><label class="field">Резервная копия<input id="restore-snapshot" value="F:\\Копия от 18 ноября"></label><label class="field">Папка назначения<input id="restore-destination" value="D:\\Семейный архив"></label>',cancel+'<button class="btn primary" data-action="restore-plan">Проверить копию и план</button>');
    if(kind==="duplicates")return dialog("Поиск точных дублей",'<p><span class="pill">T-009 · демо</span></p><p>Сравнение содержимого. Группа совпадений: '+labelPhoto("family")+'</p><div class="card panel"><p>Основной архив · управляемая копия <span class="pill ok">Сохранить</span></p><p>OLYMPUS · исходный файл <span class="pill">Исходник защищен</span></p><p>Дополнительная управляемая копия · демо</p><label class="checkbox-row"><input id="duplicate-choice" type="checkbox"> Выбрать дополнительную управляемую копию для карантина</label></div><p>Внешние оригиналы защищены. Карантин сохраняет копию для восстановления и не освобождает место. Очистка источника - отдельная будущая операция.</p>',cancel+'<button class="btn primary" data-action="duplicate-plan">Проверить выбор</button>');
    if(kind==="move")return dialog("План переноса управляемых файлов",'<p><span class="pill">T-021 · планируется · демо</span></p><div class="card panel"><p>5 управляемых копий · источник и папка назначения</p><label class="field">Куда переместить<input value="D:\\Семейный архив\\2026\\11"></label><p class="pill ok">Конфликты и целостность проверены · демо</p></div><p>Подключенные оригиналы и существующие защищенные файлы не затрагиваются.</p>',cancel+'<button class="btn primary" data-action="operation-finish" data-value="move">Подтвердить перенос (демо)</button>');
    return dialog("Сведения","Демонстрационное состояние.");
  }
  function restorePlan(){
    const mode=$("#restore-mode").value,dest=$("#restore-destination").value;
    state.restoreMode=mode;state.restoreDest=dest;
    dialog(mode==="supplement"?"План довосстановления":"План восстановления",'<p><span class="pill ok">Снимок проверен · демо</span></p><p>Назначение: '+escapeHtml(dest)+'</p>'+
      (mode==="supplement"?'<div class="stats-grid"><div class="card panel"><strong>3</strong><p>Недостающие файлы</p></div><div class="card panel"><strong>8</strong><p>Уже есть, сохранить</p></div><div class="card panel"><strong>1</strong><p>Конфликт, не заменять</p></div></div><p>Довосстановление восстанавливает отсутствующие данные и сохраняет текущие фото и пользовательские изменения. Конфликт требует отдельного разбора.</p>':'<p>Восстановить согласованные оригиналы и каталог коллекции. Проверить целостность и доступность назначения. Не заменять существующие данные без явного выбора.</p>')+'<p>Логический статус каждого фото сохраняется по данным копии. Подключенные фото не становятся управляемыми при размещении в хранилище. Для принятия нужна отдельная проверка и подтверждение.</p>',
      '<button class="btn" data-action="modal" data-value="restore">Назад</button><button class="btn primary" data-action="operation-finish" data-value="restore">Подтвердить (демо)</button>');
  }
  function operationFinish(kind){
    if(kind==="duplicates")state.quarantined=true;if(kind==="quarantine-restore")state.quarantined=false;
    const title=kind==="backup"?"Резервная копия создана и проверена":kind==="restore"?(state.restoreMode==="supplement"?"Довосстановление завершено: 3 файла восстановлены, 1 требует разбора":"Восстановление завершено"):kind==="move"?"Перенос завершен: целостность проверена":kind==="quarantine-restore"?"Копия восстановлена из карантина":"Дополнительная копия в карантине";
    state.history.unshift({name:title,status:"Демонстрационный результат · реальные файлы не изменены"});render();
    dialog(title,'<p>Результат показан на синтетических данных. Реальные файлы и каталог не изменялись.</p>'+(kind==="restore"?'<p>Исходный логический статус сохранен. Не принято ни одной новой управляемой фотографии. При необходимости переподключите внешние источники.</p>':''),
      '<button class="btn primary" data-action="close-dialog">Готово</button>'+(kind==="restore"?'<button class="btn" data-action="restore-sources">Переподключить источники</button>':''));
  }
  function albumPath(a,seen=new Set()){
    if(seen.has(a.key))return a.title;seen.add(a.key);
    const parent=albumEntry(a.parent);return parent?albumPath(parent,seen)+" / "+a.title:a.title;
  }
  function albumDraftDialog(){
    const d=state.albumDraft,a=ALBUMS.find(a=>a.key===d.key);
    const parents=userAlbums().filter(p=>p.key!==d.key&&!childAlbums(a||{key:"none"}).some(c=>c.key===p.key)&&!(a&&albumPath(p).startsWith(albumPath(a)+" / ")));
    const historical=a?.ids.filter(id=>!managed(id))||[];
    const order=d.ids.map((id,i)=>'<div class="list-row"><div class="row"><span class="album-order-thumb">'+art(id)+'</span><strong>'+labelPhoto(id)+'</strong></div><div class="row"><button class="btn small" data-action="album-order" data-id="'+id+'" data-value="-1" '+(!i?"disabled":"")+'>Выше</button><button class="btn small" data-action="album-order" data-id="'+id+'" data-value="1" '+(i===d.ids.length-1?"disabled":"")+'>Ниже</button></div></div>').join("");
    return dialog(a?"Изменить альбом":"Создать альбом",'<p class="muted">Меняются только название, дерево, порядок и связи моего альбома. Файлы и исходные альбомы не изменяются.</p><label class="field">Название<input id="album-name" value="'+escapeHtml(d.title)+'"></label><label class="field">Родительский альбом<select id="album-parent"><option value="">Верхний уровень</option>'+parents.map(p=>'<option value="'+p.key+'" '+(d.parent===p.key?"selected":"")+'>'+escapeHtml(albumPath(p))+'</option>').join("")+'</select></label><h3>Состав альбома</h3><p class="muted tiny">Отметьте фотографии с превью. Фото может быть и в других альбомах.</p><label class="field">Поиск фото<input id="album-editor-search" placeholder="По имени или дате"></label><div class="wizard-grid album-picker-grid">'+[...MANAGED].map(id=>'<label class="card preview-choice" data-album-editor-candidate="'+id+'">'+art(id)+'<span>'+labelPhoto(id)+'</span><span class="checkbox-row"><input type="checkbox" data-album-check="'+id+'" '+(d.ids.includes(id)?"checked":"")+'> Выбрать</span></label>').join("")+'</div><p>Подключенные фотографии недоступны для добавления.</p><h3>Ручной порядок фотографий</h3>'+order+'<label class="field">Обложка<select id="album-cover"><option value="">Не назначена</option>'+d.ids.map(id=>'<option value="'+id+'" '+(d.cover===id?"selected":"")+'>'+labelPhoto(id)+'</option>').join("")+'</select></label>'+(historical.length?'<div class="card panel"><strong>Исторические связи · только для просмотра</strong><ul>'+historical.map(id=>'<li>'+labelPhoto(id)+'</li>').join("")+'</ul><p>При сохранении альбома эти связи сохранятся.</p></div>':""),
      '<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="album-save">Сохранить</button>');
  }
  function albumAddMany(key){
    const album=ALBUMS.find(a=>a.key===key);
    if(!album)return;
    const candidates=[...MANAGED].filter(id=>!album.ids.includes(id));
    dialog("Добавить фотографии в альбом",'<h3>'+escapeHtml(albumLabel(album))+'</h3><p>Выберите фотографии из коллекции. Оригиналы не копируются и не перемещаются.</p><label class="field">Поиск по имени или дате<input id="album-add-search" placeholder="Найти фотографию"></label><p id="album-add-count" class="muted">Выбрано: 0</p><div class="wizard-grid album-picker-grid">'+candidates.map(id=>'<label class="card preview-choice" data-album-candidate="'+id+'">'+art(id)+'<span>'+labelPhoto(id)+'</span><span class="muted tiny">'+escapeHtml(IMAGES[id].date)+'</span><span class="checkbox-row"><input type="checkbox" data-album-add-id="'+id+'"> Выбрать</span></label>').join("")+'</div>'+(candidates.length?'':'<p>Все доступные фотографии уже в альбоме.</p>'),'<button class="btn" data-action="album-add-clear">Снять выбор</button><button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="album-add-confirm" data-value="'+key+'" disabled>Добавить (0)</button>');
  }
  function albumAddCount(){const n=$$("[data-album-add-id]:checked").length;$("#album-add-count").textContent="Выбрано: "+n;const btn=$("[data-action='album-add-confirm']");btn.disabled=!n;btn.textContent="Добавить ("+n+")";}
  function albumDialog(id=null,key=null){
    if(id&&!managed(id)){notify("Сначала добавьте фото в коллекцию");return;}
    if(id&&!ALBUMS.some(a=>!a.future&&a.key!=="favorites"))return dialog("Добавить в альбом",'<p>В коллекции пока нет альбомов. Сначала создайте альбом.</p>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="create-album">Создать альбом</button>');
    if(id&&userAlbums().every(a=>a.ids.includes(id)))return dialog("Добавить в мой альбом",'<p>Фото уже входит во все ваши альбомы.</p>','<button class="btn" data-action="close-dialog">Закрыть</button>');
    if(id){return dialog("Добавить в мой альбом",'<div class="album-single-preview">'+art(id)+'</div><p>'+labelPhoto(id)+'</p><label class="field">Альбом<select id="album-target">'+userAlbums().filter(a=>!a.ids.includes(id)).map(a=>'<option value="'+a.key+'">'+escapeHtml(albumPath(a))+'</option>').join("")+'</select></label>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="album-save-photo" data-id="'+id+'">Добавить</button>');}
    const a=ALBUMS.find(a=>a.key===key);
    state.albumDraft={key:a?.key||null,title:a?.title||"",parent:a?.parent||"",cover:a?.cover||"",ids:(a?.ids||[]).filter(managed)};
    albumDraftDialog();
  }

  function appAction(event){
    const button=event.target.closest("[data-action]");
    if(!button)return;
    if(button.dataset.action==="dialog-outside"&&event.target!==button)return;
    const action=button.dataset.action;
    const key=button.dataset.collection||"all";
    switch(action){
      case "add-photos":startWizard("once");break;
      case "connect-source":startWizard("persistent");break;
      case "open-source":showSource(button.dataset.value);break;
      case "source-back":state.source=null;state.sourceSelection=[];state.sourceAlbum=null;render();break;
      case "source-view":state.sourceView=button.dataset.value;state.sourceSelection=[];render();break;
      case "source-album":state.sourceAlbum=button.dataset.value||null;state.sourceSelection=[];render();break;
      case "source-select-all":state.sourceSelection=sourceVisible();render();break;
      case "source-select-new":state.sourceSelection=sourceVisible().filter(id=>!managed(id));render();break;
      case "source-clear":state.sourceSelection=[];render();break;
      case "source-import":startWizard("persistent",state.source,state.sourceSelection.filter(id=>sourceVisible().includes(id)));break;
      case "source-reconnect":findSource(button.dataset.value).available=true;render();break;
      case "source-info":{const src=findSource(button.dataset.value);dialog(src.name,"<p>"+escapeHtml(src.path)+"</p><p>"+(src.kind==="stable"?"Доступные файлы могут отображаться в общей галерее.":"Предпросмотр по запросу.")+"</p>",'<button class="btn" data-action="close-dialog">Закрыть</button>');break;}
      case "wizard-existing":{let src=findSource(button.dataset.value);state.wizard.source=src.key;state.wizard.type=src.type;state.wizard.selected=src.ids.filter(id=>!managed(id));state.wizard.step=src.available?"preview":"config";renderWizard();break;}
      case "wizard-config":{const w=state.wizard;w.mode=$("#wizard-mode").value;w.type=$("#wizard-type").value;w.source=sourceForType(w.type)?.key;w.step="config";renderWizard();break;}
      case "wizard-back":{let w=state.wizard;if(!w){closeDialog();break;}w.step=({review:"preview",preview:"type",check:"config",config:"type"})[w.step]||"type";renderWizard();break;}
      case "wizard-check":{let w=state.wizard;w.xml=$("#ol-xml")?.value;w.root=$("#ol-root")?.value||$("#local-path")?.value;w.step="check";w.mapped=false;renderWizard();break;}
      case "wizard-map":{const w=state.wizard;w.mapOne=$("#map-one").value.trim();w.mapTwo=$("#map-two").value.trim();if(!w.mapOne||!w.mapTwo){notify("Укажите фактические корни");break;}w.mapped=true;renderWizard();break;}
      case "wizard-ready":{let w=state.wizard,src=findSource(w.source)||sourceForType(w.type);w.source=src.key;src.available=true;if(w.root)src.path=w.type==="olympus"?(w.xml||"OLYMPUS")+" · "+w.root:w.root;if(w.mode==="persistent"){src.saved=true;closeDialog();state.wizard=null;showSource(src.key);}else{w.selected=src.ids.filter(id=>!managed(id));w.step="preview";renderWizard();}break;}
      case "wizard-filter":state.wizard.filter=button.dataset.value;renderWizard();break;
      case "wizard-all":state.wizard.selected=[...new Set([...state.wizard.selected,...wizardVisible()])];renderWizard();break;
      case "wizard-new":state.wizard.selected=wizardVisible().filter(id=>!alreadyInCollection(id));renderWizard();break;
      case "wizard-clear":state.wizard.selected=[];renderWizard();break;
      case "wizard-review":state.wizard.step="review";renderWizard();break;
      case "wizard-execute":importExecute();break;
      case "wizard-finish":importFinish();break;
      case "retry-import":{const r=state.result;startWizard(r.mode,r.source,r.fail);break;}
      case "cleanup-review":cleanupReview();break;
      case "cleanup-confirm":cleanupConfirm();break;
      case "result-back":renderImportResult();break;
      case "show-imported":closeDialog();setScreen("photos");state.filter="recent";state.query="";state.sourceFilter="all";state.selected=state.result?.add[0]||null;render();break;
      case "import-photo":{const id=button.dataset.id,src=sourceFor(id);if(state.viewer)closeViewer();if(src&&!managed(id))startWizard(src.saved?"persistent":"once",src.key,[id]);break;}
      case "triage-photo":{const id=button.dataset.id;if(!managed(id))break;dialog("Разобрать фотографию",'<p>'+labelPhoto(id)+'</p><label class="checkbox-row"><input id="triage-favorite" type="checkbox" '+(FAVORITES.has(id)?"checked":"")+'> Избранное</label><p class="muted">T-011: в приложении можно также выбрать несколько фото, теги и точность даты.</p>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="triage-save" data-id="'+id+'">Сохранить</button>');break;}
      case "triage-save":{const id=button.dataset.id;if(!managed(id))break;$("#triage-favorite").checked?FAVORITES.add(id):FAVORITES.delete(id);closeDialog();if(state.viewer)renderViewer();else render();break;}
      case "toggle-favorite":{const id=button.dataset.id;if(!managed(id)){notify("Сначала добавьте фото в коллекцию");break;}FAVORITES.has(id)?FAVORITES.delete(id):FAVORITES.add(id);if(state.viewer)renderViewer();else render();break;}
      case "album-add":albumDialog(button.dataset.id);break;
      case "album-add-many":albumAddMany(button.dataset.value);break;
      case "album-add-clear":$$("[data-album-add-id]").forEach(n=>n.checked=false);albumAddCount();break;
      case "album-add-confirm":{const a=ALBUMS.find(a=>a.key===button.dataset.value);if(a){const ids=$$("[data-album-add-id]:checked").map(n=>n.dataset.albumAddId).filter(id=>managed(id)&&!a.ids.includes(id));a.ids.push(...ids);if(!a.cover)a.cover=ids[0]||null;closeDialog();render();notify("Добавлено фотографий: "+ids.length+" · демо");}break;}
      case "create-album":albumDialog();break;
      case "create-child-album":albumDialog();state.albumDraft.parent=button.dataset.value;albumDraftDialog();break;
      case "album-expand":state.albumExpanded=state.albumExpanded||{};state.albumExpanded[button.dataset.value]=state.albumExpanded[button.dataset.value]===false;render();break;
      case "album-group":state.album=null;state.albumGroup=button.dataset.value.substring(1);state.sort="date";state.selected=null;render();break;
      case "album-to-source":{const a=albumEntry(button.dataset.value);if(!a?.readOnly)break;showSource(a.sourceKey);state.sourceAlbum=a.externalKey;render();break;}
      case "edit-album":albumDialog(null,button.dataset.value);break;
      case "album-save-photo":{const id=button.dataset.id,a=ALBUMS.find(a=>a.key===$("#album-target").value);if(a&&managed(id))a.ids=[...new Set([...a.ids,id])];closeDialog();render();notify("Добавлено в альбом · демо");break;}
      case "album-order":{const d=state.albumDraft,i=d.ids.indexOf(button.dataset.id),j=i+Number(button.dataset.value);if(i>=0&&j>=0&&j<d.ids.length){[d.ids[i],d.ids[j]]=[d.ids[j],d.ids[i]];albumDraftDialog();}break;}
      case "album-save":{const d=state.albumDraft,title=d.title.trim();if(!title){notify("Введите название");break;}const a=ALBUMS.find(a=>a.key===d.key),ids=d.ids.filter(managed);if(a){a.title=title;a.parent=d.parent;a.cover=ids.includes(d.cover)?d.cover:null;a.ids=[...new Set([...ids,...a.ids.filter(id=>!managed(id))])];}else{const key="user-"+Date.now();ALBUMS.push({key,title,parent:d.parent,cover:ids.includes(d.cover)?d.cover:null,ids});state.album=key;state.sort="manual";}state.albumDraft=null;closeDialog();render();break;}
      case "welcome":setScreen("welcome");break;
      case "collection-transfer":dialog("Перенос коллекции",'<p>Сейчас оригиналы хранятся в: '+escapeHtml(state.archivePath)+'</p><p>Каталог коллекции также остается по прежнему пути. Просто выбрать другую папку недостаточно.</p><div class="card panel"><h3>Как перенести коллекцию</h3><p>1. Создайте полную резервную копию каталога и оригиналов.</p><p>2. Восстановите ее в новой папке.</p><p>3. Проверьте целостность и связи. Исходные данные не удаляются.</p></div>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="transfer-backups">К резервным копиям</button>');break;
      case "transfer-backups":closeDialog();setScreen("settings");state.setting="backups";render();break;
      case "metadata-start":dialog("Обновление сведений о фото",'<p>Демонстрация чтения данных фотографий без изменения оригиналов.</p><div class="card panel"><strong>Порядок выбора недостающей даты</strong><ol><li>Дата съемки из EXIF</li><li>Однозначная дата из имени файла</li><li>Дата создания исходного файла</li></ol><p>Если дата неизвестна, фото остается в «Без даты».</p></div><div class="progress"><span style="width:60%"></span></div><p>Демо: проверено 3 из 5 фото.</p>','<button class="btn" data-action="close-dialog">Остановить</button><button class="btn primary" data-action="metadata-finish">Показать результат</button>');break;
      case "metadata-finish":dialog("Сведения обновлены",'<p>Демонстрационный результат: проверено 5 фото.</p><div class="card panel"><p>EXIF: 2</p><p>Из имени: 1</p><p>Дата создания: 1</p><p>Без даты: 1</p></div><p>Известные и вручную уточненные даты сохранены. Оригиналы не изменены.</p>','<button class="btn primary" data-action="close-dialog">Готово</button>');break;
      case "archive-start":{const mode=button.dataset.value;dialog(mode==="new"?"Создать новую коллекцию":"Открыть существующую коллекцию",'<label class="field">Папка коллекции<input id="archive-path" value="'+escapeHtml(mode==="new"?"D:\\Новая коллекция":state.archivePath)+'"></label><p>'+(mode==="new"?"Создается отдельный пустой каталог.":"Открывается ранее созданный каталог. Если каталога нет, потребуется явное подтверждение создания.")+'</p><p>Текущая коллекция, ее каталог и оригиналы останутся на месте. Это не перенос коллекции.</p><span class="pill ok">Выбор папки · демо</span>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="archive-confirm" data-value="'+mode+'">'+(mode==="existing"?"Открыть":"Продолжить")+'</button>');break;}
      case "archive-confirm":{
        const path=$("#archive-path").value.trim(),mode=button.dataset.value;if(!path){notify("Укажите папку коллекции");break;}
        if(path.toLowerCase()===state.archivePath.toLowerCase()){if(mode==="existing"){closeDialog();setScreen("photos");notify("Коллекция уже открыта · демо");}else notify("Выберите другую пустую папку");break;}
        const known=catalogSnapshots.has(path.toLowerCase());
        if(mode==="new"&&known){notify("В папке уже есть каталог коллекции. Выберите другую папку.");break;}
        if(mode==="existing"&&known){switchCatalog(path,true);notify("Коллекция открыта · демо");break;}
        state.pendingCatalog={path,mode};
        dialog(mode==="new"?"Подтвердить создание коллекции":"Каталог не найден",'<p>Выбранная папка: '+escapeHtml(path)+'</p><p>'+(mode==="new"?"Создать отдельный пустой каталог в выбранной пустой папке.":"В выбранной папке нет каталога коллекции. Можно создать отдельный каталог, затем учесть существующие фотографии через «Новые файлы».")+'</p><p>Прежние каталог и оригиналы останутся по адресу: '+escapeHtml(state.archivePath)+'</p>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="archive-create-confirm">Создать каталог</button>');break;
      }
      case "archive-create-confirm":{const p=state.pendingCatalog;if(!p)break;switchCatalog(p.path,p.mode==="existing");state.pendingCatalog=null;notify("Создан отдельный каталог · демо");break;}
      case "archive-new-files":closeDialog();setScreen("settings");state.setting="new";render();break;
      case "archive-check-existing":{
        const pending=state.existingPending?["existing1","existing2"].filter(id=>!managed(id)):[];
        dialog("Неучтенные файлы хранилища",'<p>Папка: '+escapeHtml(state.archivePath)+'</p><p>Проверка файлов на месте · демо. Копирования и перемещения нет.</p>'+
          (pending.length?'<div class="card panel">'+pending.map(id=>'<label class="checkbox-row"><input type="checkbox" data-existing-check="'+id+'" checked> '+labelPhoto(id)+'</label>').join("")+'</div>':'<p>Новых неучтенных файлов нет.</p>'),
          '<button class="btn" data-action="close-dialog">Закрыть</button><button class="btn primary" data-action="archive-index" '+(!pending.length?'disabled':'')+'>Добавить выбранные в каталог</button>');break;
      }
      case "archive-index":{
        const ids=$$("[data-existing-check]:checked").map(n=>n.dataset.existingCheck);
        if(!ids.length){notify("Выберите файлы");break;}
        ids.forEach(id=>MANAGED.add(id));state.existingPending=["existing1","existing2"].some(id=>!managed(id));
        closeDialog();render();notify("Файлы учтены без копирования · демо");break;
      }
      case "archive-settings":setScreen("settings");state.setting=button.dataset.value;render();break;
      case "restore-plan":restorePlan();break;
      case "operation-finish":operationFinish(button.dataset.value);break;
      case "restore-sources":closeDialog();setScreen("sources");break;
      case "quarantine-restore":dialog("Восстановить из карантина",'<p>Проверить исходный путь и сохраненную копию. Не перезаписывать существующие файлы · демо.</p>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="operation-finish" data-value="quarantine-restore">Подтвердить восстановление (демо)</button>');break;
      case "duplicate-plan":if(!$("#duplicate-choice")?.checked){notify("Выберите управляемую копию");break;}dialog("Подтвердить перемещение в карантин",'<p>Только дополнительная управляемая копия. Оригиналы источников защищены. Копия сохраняется в карантине; возможен возврат.</p>','<button class="btn" data-action="close-dialog">Отмена</button><button class="btn primary" data-action="operation-finish" data-value="duplicates">Подтвердить (демо)</button>');break;
      case "select-photo":setSelected(button.dataset.id);break;
      case "viewer":launchViewer(key,button.dataset.id,"viewer");break;
      case "slideshow":launchViewer(key,filterIds(availableForKey(key))[0],"slideshow");break;
      case "filter":state.filter=button.dataset.value;render();break;
      case "reset-filter":state.filter="all";state.query="";state.sourceFilter="all";render();break;
      case "open-album":{const a=albumEntry(button.dataset.value);if(!a)break;state.album=a.key;state.albumGroup=a.readOnly?"source:"+a.sourceKey:"mine";state.albumExpanded=state.albumExpanded||{};state.albumExpanded[a.readOnly?"@source:"+a.sourceKey:"@mine"]=true;let p=a;while(p?.parent){state.albumExpanded[p.parent]=true;p=albumEntry(p.parent);}state.sort="manual";if(!albumPhotos(a).includes(state.selected))state.selected=albumPhotos(a)[0]||null;render();break;}
      case "back-albums":state.album=null;state.albumGroup="all";state.sort="date";render();break;
      case "choose-folder":state.folder=button.dataset.value;render();break;
      case "memory-edit":memoryDialog(button.dataset.value);break;
      case "memory-save":{const title=$("#event-title").value.trim();if(!title){notify("Введите название события");break;}const m=MEMORIES.find(x=>x.key===button.dataset.value),ids=$$("[data-event-check]:checked").map(n=>n.dataset.eventCheck).filter(managed),description=$("#event-description").value,date=$("#event-date").value;if(m){m.title=title;m.description=description;m.date=date;m.ids=[...new Set([...ids,...m.ids.filter(id=>!managed(id))])];m.cover=ids[0]||m.cover;}else MEMORIES.push({key:"event-"+Date.now(),title,description,date,subtitle:"Событие",ids,cover:ids[0]||"family"});closeDialog();render();break;}
      case "memory-open":
        launchViewer("memory:"+button.dataset.value,state.memoryLast?.key==="memory:"+button.dataset.value?state.memoryLast.id:MEMORIES.find(x=>x.key===button.dataset.value).ids[0],"viewer");break;
      case "settings-tab":state.setting=button.dataset.value;render();break;
      case "modal":openDialog(button.dataset.value);break;
      case "planned":notify(button.dataset.message||"В разработке: демонстрационный элемент");break;
      case "close-dialog":case "dialog-outside":state.wizard=null;state.albumDraft=null;state.pendingCatalog=null;closeDialog();break;
      case "simulate-import":
        state.operationSimulated=true;closeDialog();state.screen="settings";state.setting="operations";
        render();notify("Демо завершено: настоящие файлы не изменялись");break;
      case "close-viewer":closeViewer();break;
      case "back-to-viewer":state.viewer.mode="viewer";stopTimer();renderViewer();break;
      case "start-slideshow":state.viewer.mode="slideshow";state.viewer.paused=false;renderViewer();scheduleTimer();break;
      case "prev":moveViewer(-1,false);break;
      case "next":moveViewer(1,false);break;
      case "film":
        state.viewer.index=Number(button.dataset.index);state.viewer.zoom=1;renderViewer();break;
      case "toggle-info":state.viewer.showInfo=!state.viewer.showInfo;renderViewer();break;
      case "zoom-in":state.viewer.zoom=Math.min(3,state.viewer.zoom+.25);renderViewer();break;
      case "zoom-out":state.viewer.zoom=Math.max(1,state.viewer.zoom-.25);renderViewer();break;
      case "zoom-fit":state.viewer.zoom=1;renderViewer();break;
      case "pause-play":
        state.viewer.paused=!state.viewer.paused;renderViewer();scheduleTimer();break;
      case "toggle-repeat":state.viewer.repeat=!state.viewer.repeat;renderViewer();break;
      case "toggle-shuffle":state.viewer.shuffle=!state.viewer.shuffle;renderViewer();break;
      case "toggle-film":state.viewer.showFilm=!state.viewer.showFilm;renderViewer();break;
      case "reference":openReference();break;
      default:notify("Демонстрационный сценарий");
    }
  }
  document.addEventListener("click",event=>{
    const screenButton=event.target.closest("[data-screen]");
    if(screenButton){setScreen(screenButton.dataset.screen);return;}
    appAction(event);
  });
  document.addEventListener("dblclick",event=>{
    const tile=event.target.closest("[data-action='select-photo']");
    if(tile){launchViewer(tile.dataset.collection,tile.dataset.id,"viewer");}
  });
  document.addEventListener("keydown",event=>{
    if(event.ctrlKey&&event.key.toLowerCase()==="f"){event.preventDefault();$("#search").focus();return;}
    if(event.key==="Escape"){
      if($("#dialog-root").hasChildNodes()){closeDialog();return;}
      if(state.viewer){closeViewer();return;}
    }
    if(!state.viewer)return;
    if(["INPUT","SELECT","TEXTAREA"].includes(event.target.tagName))return;
    if(event.key==="ArrowRight"){event.preventDefault();moveViewer(1,false);}
    if(event.key==="ArrowLeft"){event.preventDefault();moveViewer(-1,false);}
    if(event.key===" "&&state.viewer.mode==="slideshow"){
      event.preventDefault();state.viewer.paused=!state.viewer.paused;renderViewer();scheduleTimer();
    }
    if(event.key.toLowerCase()==="i"&&state.viewer.mode==="viewer"){
      state.viewer.showInfo=!state.viewer.showInfo;renderViewer();
    }
    if(event.key==="+"&&state.viewer.mode==="viewer"){
      state.viewer.zoom=Math.min(3,state.viewer.zoom+.25);renderViewer();
    }
    if(event.key==="-"&&state.viewer.mode==="viewer"){
      state.viewer.zoom=Math.max(1,state.viewer.zoom-.25);renderViewer();
    }
    if(event.key==="0"&&state.viewer.mode==="viewer"){state.viewer.zoom=1;renderViewer();}
  });
  function filterAlbumEditor(value){const q=value.trim().toLowerCase();$$("[data-album-editor-candidate]").forEach(n=>{const i=IMAGES[n.dataset.albumEditorCandidate];n.style.display=(i.name+" "+i.date).toLowerCase().includes(q)?"":"none";});}
  document.addEventListener("input",event=>{if(event.target.id==="album-editor-search")filterAlbumEditor(event.target.value);if(event.target.id==="album-name"&&state.albumDraft)state.albumDraft.title=event.target.value;});
  document.addEventListener("input",event=>{if(event.target.id==="album-add-search"){const q=event.target.value.trim().toLowerCase();$$("[data-album-candidate]").forEach(n=>{const i=IMAGES[n.dataset.albumCandidate];n.style.display=(i.name+" "+i.date).toLowerCase().includes(q)?"":"none";});}});
  $("#search").addEventListener("input",event=>{state.query=event.target.value;render();$("#search").focus();});
  $("#toggle-theme").addEventListener("click",()=>{
    state.theme=state.theme==="light"?"dark":"light";document.body.dataset.theme=state.theme;
  });
  $("#open-reference").addEventListener("click",openReference);
  document.addEventListener("change",event=>{
    const t=event.target,w=state.wizard,d=state.albumDraft;
    if(t.dataset.albumAddId){albumAddCount();return;}
    if(d&&t.dataset.albumCheck){const query=$("#album-editor-search")?.value||"";const id=t.dataset.albumCheck;d.ids=t.checked?[...new Set([...d.ids,id])]:d.ids.filter(x=>x!==id);if(!d.ids.includes(d.cover))d.cover="";albumDraftDialog();const search=$("#album-editor-search");if(search){search.value=query;filterAlbumEditor(query);}return;}
    if(d&&t.id==="album-parent")d.parent=t.value;
    if(d&&t.id==="album-cover")d.cover=t.value;
    if(t.dataset.sourceCheck){const id=t.dataset.sourceCheck;state.sourceSelection=t.checked?[...new Set([...state.sourceSelection,id])]:state.sourceSelection.filter(x=>x!==id);render();return;}
    if(w&&t.dataset.wizardCheck){const id=t.dataset.wizardCheck;w.selected=t.checked?[...new Set([...w.selected,id])]:w.selected.filter(x=>x!==id);renderWizard();return;}
    if(w&&t.id==="wizard-structure")w.structure=t.value;
    if(w&&t.id==="wizard-albums")w.albumImport=t.checked;
    if(w&&t.id==="wizard-type")w.type=t.value;
    if(w&&t.id==="wizard-mode")w.mode=t.value;
    if(event.target.id==="gallery-source"){state.sourceFilter=event.target.value;render();}
    if(event.target.id==="sort-control"){state.sort=event.target.value;render();}
    if(event.target.id==="slide-interval"&&state.viewer){
      state.viewer.interval=Number(event.target.value);scheduleTimer();
    }
  });
  document.addEventListener("keyup",event=>{
    if(event.key==="Enter"&&event.target.classList.contains("hero-image")){
      launchViewer(currentCollection(),state.selected,"viewer");
    }
  });
  render();
})();
