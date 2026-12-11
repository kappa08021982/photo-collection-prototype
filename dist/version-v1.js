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
    {key:"children",title:"Дети",count:"2 091",cover:"child",ids:["child","family","hike"]},
    {key:"nature",title:"Природа",count:"936",cover:"mountain",ids:["mountain","lupine","flowers","valley","cat"]},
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
    album:null,folder:"nov18",viewer:null,operationSimulated:false,theme:"light"
  };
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
    if(key.startsWith("album:")) return (ALBUMS.find(x=>x.key===key.substring(6))||ALBUMS[0]).ids.slice();
    if(key.startsWith("folder:")) return (FOLDERS.find(x=>x.key===key.substring(7))||FOLDERS[0]).ids.slice();
    if(key.startsWith("memory:")) return (MEMORIES.find(x=>x.key===key.substring(7))||MEMORIES[0]).ids.slice();
    if(key==="all") return Object.keys(IMAGES);
    return (GROUPS.find(x=>x.key===key)||GROUPS[0]).ids.slice();
  }
  function collectionName(key) {
    if(key.startsWith("album:")) return (ALBUMS.find(x=>x.key===key.substring(6))||ALBUMS[0]).title;
    if(key.startsWith("folder:")) return (FOLDERS.find(x=>x.key===key.substring(7))||FOLDERS[0]).title;
    if(key.startsWith("memory:")) return (MEMORIES.find(x=>x.key===key.substring(7))||MEMORIES[0]).title;
    if(key==="all") return "Все фотографии";
    return (GROUPS.find(x=>x.key===key)||GROUPS[0]).title;
  }
  function filterIds(ids) {
    let values=ids.filter(id=>IMAGES[id]);
    const q=state.query.trim().toLowerCase();
    if(q) values=values.filter(id=>(IMAGES[id].name+" "+IMAGES[id].date+" "+IMAGES[id].place).toLowerCase().includes(q));
    if(state.filter==="favorites") values=values.filter(id=>["sunset","mountain","cat"].includes(id));
    if(state.sort==="name") values=values.slice().sort((a,b)=>IMAGES[a].name.localeCompare(IMAGES[b].name,"ru"));
    return values;
  }
  function photoTile(id,key) {
    return '<button type="button" class="photo-tile ' + (id===state.selected?"selected":"") + '" '+
      'data-action="select-photo" data-id="'+id+'" data-collection="'+escapeHtml(key)+'" '+
      'title="'+escapeHtml(IMAGES[id].name)+' (двойной щелчок - просмотр)" aria-label="'+escapeHtml(IMAGES[id].name)+'" '+
      'aria-pressed="'+String(id===state.selected)+'">' +
      art(id) + '<span class="checked" aria-hidden="true">'+(id===state.selected?"✓":"")+'</span>' +
      '<span class="photo-name">'+escapeHtml(IMAGES[id].name)+'</span></button>';
  }
  function photoTiles(ids,key) {
    if(!ids.length) return '<div class="card panel muted">Фотографии по заданным условиям не найдены. Измените запрос или фильтр.</div>';
    return '<div class="photo-grid">'+ids.map(id=>photoTile(id,key)).join("")+'</div>';
  }
  function groupActions(key, count) {
    return '<button class="btn small" data-action="slideshow" data-collection="'+escapeHtml(key)+'" '+(!count?'disabled':'')+
      ' title="Показать всю группу">▶ Слайд-шоу группы</button>';
  }
  function renderPhotos() {
    let content='<div class="toolbar"><div class="row">'+
      '<button class="btn small '+(state.filter==="all"?"primary":"")+'" data-action="filter" data-value="all">Все</button>'+
      '<button class="btn small '+(state.filter==="photos"?"primary":"")+'" data-action="filter" data-value="photos">Фото</button>'+
      '<button class="btn small" data-action="planned" data-message="Видео будет доступно после поддержки форматов">Видео <span class="pill">В разработке</span></button>'+
      '<button class="btn small '+(state.filter==="favorites"?"primary":"")+'" data-action="filter" data-value="favorites">♡ Избранное</button></div>'+
      '<label class="field"><span class="muted tiny">Сортировка внутри раздела</span><select id="sort-control" aria-label="Сортировка"><option value="date">По дате съемки</option><option value="name">По названию</option></select></label></div>';
    for(const g of GROUPS){
      const ids=filterIds(g.ids);
      if(!ids.length)continue;
      content+='<section class="gallery-group"><div class="group-head"><h2>'+g.title+'</h2>'+
        '<span class="small">'+g.date+' · '+ids.length+' фото</span><div class="group-actions">'+groupActions(g.key,ids.length)+'</div></div>'+
        photoTiles(ids,g.key)+'</section>';
    }
    if(!content.includes('class="gallery-group"')) content+='<div class="panel card">Совпадений нет.</div>';
    return content;
  }
  function renderInspector() {
    const el=$("#inspector");
    if(state.screen!=="photos" && !(state.screen==="albums"&&state.album)) {el.innerHTML="";return;}
    const id=state.selected; const img=IMAGES[id]||IMAGES.sunset;
    el.innerHTML='<div class="hero-image" role="button" tabindex="0" data-action="viewer" data-id="'+id+'" data-collection="'+
      escapeHtml(currentCollection())+'" title="Открыть на весь экран">'+art(id)+'</div>'+
      '<h2>'+escapeHtml(img.name)+'</h2>'+
      '<p class="details-line">▣ '+escapeHtml(img.date)+'</p>'+
      '<p class="details-line">◉ OLYMPUS E-M10 Mark III</p>'+
      '<p class="details-line">▧ 4608 × 3456 · 9,8 МБ</p>'+
      '<div class="details-rule"></div><div class="details-title">Люди <span class="pill">В разработке</span></div>'+
      '<div class="tag-list"><span class="tag">Алексей</span><span class="tag">Ольга</span><span class="tag">Семья</span></div>'+
      '<div class="details-title">Место <span class="pill">Демо</span></div>'+
      '<p class="details-line">⌖ '+escapeHtml(img.place)+'</p><div class="fake-map" aria-hidden="true"></div>'+
      '<div class="details-title">Теги <span class="pill">В разработке</span></div>'+
      '<div class="tag-list"><span class="tag">Путешествие</span><span class="tag">Природа</span><span class="tag">Семья</span></div>'+
      '<div class="details-title">Описание</div><p class="details-line">Демонстрационные сведения. Реальные метаданные не загружались.</p>'+
      '<button class="btn primary" data-action="viewer" data-id="'+id+'" data-collection="'+escapeHtml(currentCollection())+'">↗ На весь экран</button>';
  }
  function currentCollection() {
    if(state.screen==="albums"&&state.album)return "album:"+state.album;
    if(state.screen==="folders")return "folder:"+state.folder;
    return (IMAGES[state.selected]||IMAGES.sunset).group;
  }
  function renderAlbums() {
    if(state.album){
      const a=ALBUMS.find(x=>x.key===state.album)||ALBUMS[0];
      return '<div class="toolbar"><button class="btn" data-action="back-albums">← Все альбомы</button>'+
        groupActions("album:"+a.key,a.ids.length)+'</div>'+
        '<div class="section-head"><h2>'+escapeHtml(a.title)+'</h2><span class="muted">Логический альбом. Файлы остаются в исходных папках.</span></div>'+
        photoTiles(filterIds(a.ids),"album:"+a.key);
    }
    return '<div class="section-head"><div><h2>Семейные альбомы</h2><p class="muted">Подборки не зависят от физического расположения оригиналов.</p></div>'+
      '<button class="btn" data-action="planned" data-message="Создание альбомов относится к T-001">＋ Создать альбом <span class="pill">В разработке</span></button></div>'+
      '<div class="album-grid">'+ALBUMS.map(a=>
        '<article class="card"><div class="album-cover">'+art(a.cover)+'</div><div class="album-content">'+
        '<h3>'+a.title+'</h3><span class="muted tiny">'+a.count+' фотографий</span>'+
        '<div class="row"><button class="btn small" data-action="open-album" data-value="'+a.key+'">Открыть</button>'+
        groupActions("album:"+a.key,a.ids.length)+'</div></div></article>'
      ).join("")+'</div><div class="card panel" style="margin-top:18px"><strong>Импортированные альбомы OLYMPUS</strong>'+
      '<p class="muted">Вложенность и порядок сохраняются. Приведены синтетические данные.</p>'+
      '<button class="btn" data-action="open-album" data-value="travel">Просмотреть пример альбома</button></div>';
  }
  function renderFolders() {
    const chosen=FOLDERS.find(x=>x.key===state.folder)||FOLDERS[3];
    function node(folder,depth) {
      const children=FOLDERS.filter(x=>x.parent===folder.key);
      return '<button class="tree-node '+(folder.key===chosen.key?"active":"")+'" data-action="choose-folder" data-value="'+folder.key+'" style="padding-left:'+(12+depth*15)+'px">'+
        '<span class="arrow">'+(children.length?"⌄":"")+'</span>▢ '+escapeHtml(folder.title)+'</button>'+
        children.map(x=>node(x,depth+1)).join("");
    }
    return '<div class="section-head"><div><h2>Физическое расположение файлов</h2>'+
      '<p class="muted">Показываем реальные пути только в демо-структуре. Проводник не открывается.</p></div>'+
      '<span class="pill">T-002 · В разработке</span></div>'+
      '<div class="folder-layout"><div class="card folder-tree">'+FOLDERS.filter(x=>!x.parent).map(x=>node(x,0)).join("")+'</div>'+
      '<section class="card folder-content"><h2>'+escapeHtml(chosen.title)+'</h2>'+
      '<p class="folder-path">'+escapeHtml(chosen.path)+'</p>'+
      '<div class="row"><span class="pill">'+chosen.ids.length+' файлов в выбранной папке</span>'+groupActions("folder:"+chosen.key,chosen.ids.length)+'</div><br>'+
      (chosen.ids.length?photoTiles(filterIds(chosen.ids),"folder:"+chosen.key):
        '<div class="panel muted">Выберите вложенную папку, чтобы посмотреть фотографии без перехода в Проводник.</div>')+
      '</section></div>';
  }
  function renderFavorites(){
    const ids=filterIds(collection("album:favorites"));
    return '<div class="section-head"><div><h2>Избранное</h2><p class="muted">Демонстрационная подборка. Реальное управление избранным относится к T-011.</p></div>'+
      groupActions("album:favorites",ids.length)+'</div>'+photoTiles(ids,"album:favorites");
  }
  function renderMemories(){
    const m=MEMORIES[0];
    return '<div class="memory-hero">'+art(m.cover)+'<div><span class="pill">В разработке · T-012</span>'+
      '<h2>В этот день</h2><p>Семейные истории, события и снимки разных лет</p>'+
      groupActions("memory:"+m.key,m.ids.length)+'</div></div>'+
      '<div class="section-head"><h2>Памятные моменты</h2><span class="muted">Демонстрационные подборки</span></div>'+
      '<div class="memory-grid">'+MEMORIES.slice(1).map(x=>
        '<article class="card memory-card">'+art(x.cover)+'<div class="panel">'+
        '<span class="pill">В разработке</span><h3>'+escapeHtml(x.title)+'</h3>'+
        '<p class="muted">'+escapeHtml(x.subtitle)+'</p>'+
        '<button class="btn small" data-action="memory-open" data-value="'+x.key+'">Смотреть подборку</button> '+
        groupActions("memory:"+x.key,x.ids.length)+'</div></article>'
      ).join("")+'</div>';
  }
  function settingsTabs(){
    return '<div class="settings-tabs">'+[
      ["overview","Обзор"],["sources","Источники"],["new","Новые файлы"],["operations","Операции"],["backups","Резервные копии"]
    ].map(t=>'<button class="btn '+(state.setting===t[0]?"active":"")+'" data-action="settings-tab" data-value="'+t[0]+'">'+t[1]+'</button>').join("")+'</div>';
  }
  function sourceCard(icon,name,path,count,status){
    return '<article class="card source-card"><span class="source-icon">'+icon+'</span><div class="source-text">'+
      '<h3>'+escapeHtml(name)+'</h3><p>'+escapeHtml(path)+'</p><p>'+escapeHtml(count)+'</p></div>'+
      '<span class="pill ok">'+escapeHtml(status)+'</span>'+
      '<button class="btn small" data-action="modal" data-value="source-details">Сведения</button></article>';
  }
  function renderSettings(){
    const tabs=settingsTabs();
    if(state.setting==="overview"){
      return '<h2>Управление архивом</h2><p class="muted">Источники, хранение и безопасное пополнение коллекции</p>'+tabs+
        '<div class="settings-columns"><div class="stack">'+
        '<section class="card panel"><div class="row"><strong>Основное хранилище</strong><span class="pill ok">Доступно · демонстрация</span></div>'+
        '<h2>D:\\Семейный архив</h2><p class="muted">2 468 файлов · структура по дате съемки</p>'+
        '<div class="progress"><span style="width:38%"></span></div><p class="muted tiny">Пример: 384 ГБ из 1 ТБ</p>'+
        '<button class="btn" data-action="settings-tab" data-value="backups">Параметры и резервные копии</button></section>'+
        '<section class="card panel"><div class="section-head"><h2>Подключенные источники</h2>'+
        '<button class="btn primary" data-action="modal" data-value="source">＋ Подключить источник</button></div>'+
        sourceCard("◉","OLYMPUS","База и оригиналы могут находиться в разных папках","1 328 файлов","Подключен")+
        sourceCard("▢","Папка Windows","E:\\Фотографии\\Семья","786 файлов","Подключена")+
        sourceCard("☁","OneDrive (локальная папка)","C:\\OneDrive\\Фото · синхронизация Windows","354 файла","Локальная папка")+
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
        '<button class="btn primary" data-action="modal" data-value="source">＋ Подключить источник</button></div>'+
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
        '<button class="btn" data-action="modal" data-value="import">Открыть мастер импорта</button></div>'+
        '<div class="card panel">'+[
          ["sunset","E:\\Фотографии\\На берегу озера.jpg","Вне каталога"],
          ["hike","D:\\Семейный архив\\2026\\11\\Поход.jpg","Есть в хранилище"],
          ["cat","E:\\OLYMPUS\\Наш кот.jpg","Проверить совпадение"]
        ].map(x=>'<div class="list-row"><div class="row" style="min-width:0"><span style="width:65px;height:50px;display:block;overflow:hidden;border-radius:6px">'+art(x[0])+'</span>'+
          '<div><strong>'+escapeHtml(IMAGES[x[0]].name)+'</strong><p>'+escapeHtml(x[1])+'</p></div></div>'+
          '<span class="pill warn">'+x[2]+'</span></div>').join("")+
        '<p class="muted tiny">Включение существующих файлов без копирования относится к T-005.</p>'+
        '<button class="btn primary" data-action="modal" data-value="review">Проверить выбранные (демо)</button></div>';
    }
    if(state.setting==="operations"){
      return '<h2>Операции с фотографиями</h2><p class="muted">Копирование и перенос - разные действия. Изменение физических файлов не выполняется.</p>'+tabs+
        '<div class="toolbar"><div class="row">'+
        '<button class="btn primary" data-action="modal" data-value="import">Импорт и копирование</button>'+
        '<button class="btn" data-action="modal" data-value="move">План переноса</button>'+
        '<button class="btn" data-action="modal" data-value="review">Поиск дублей</button></div></div>'+
        '<section class="card panel"><h2>Журнал операций <span class="pill">Демо</span></h2>'+
        (state.operationSimulated?opRow("Демонстрационный импорт","Завершено только в прототипе · файлы не затронуты",100):"")+
        opRow("Сверка с OLYMPUS","Завершено · пример результата",100)+
        opRow("Копирование в архив","Показана демонстрация прогресса",68)+
        '<p class="muted tiny">Операции не запускаются в фоновом режиме и не обращаются к файловой системе.</p></section>';
    }
    return '<h2>Резервные копии и восстановление</h2><p class="muted">Согласованный комплект: каталог SQLite и оригиналы управляемого архива.</p>'+tabs+
      '<div class="stats-grid"><section class="card panel"><h3>Последняя резервная копия</h3>'+
      '<p class="muted">18 ноября 2026 · 03:20</p><span class="pill">Демонстрационный пример</span><p>Размер: 14,7 ГБ</p>'+
      '<button class="btn primary" data-action="modal" data-value="backup">Показать создание копии</button></section>'+
      '<section class="card panel"><h3>Перенос и восстановление</h3><p>Проверка целостности и переподключение источников.</p>'+
      '<button class="btn" data-action="modal" data-value="restore">Посмотреть сценарий</button></section></div>'+
      '<p class="muted tiny">Реальное резервирование и восстановление реализуются в T-007.</p>';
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
      favorites:"Избранное",archive:"Архив",people:"Люди",places:"Места",settings:"Настройки"};
    $("#screen-title").textContent=titles[state.screen]||"Фотографии";
    $("#screen-count").textContent=state.screen==="photos"?"12 846 фото и видео · демо":"";
    $("#search").value=state.query;
    const c=$("#content");c.innerHTML={
      photos:renderPhotos,
      albums:renderAlbums,
      folders:renderFolders,
      memories:renderMemories,
      favorites:renderFavorites,
      archive:()=>plannedPage("Архив","Отдельные сценарии архивирования и восстановления."),
      people:()=>plannedPage("Люди","Распознавание и объединение фотографий людей будет реализовано отдельно."),
      places:()=>plannedPage("Места","Навигация по местам будет доступна после реализации метаданных и карты."),
      settings:renderSettings
    }[state.screen]();
    renderInspector();
    const sort=$("#sort-control");if(sort)sort.value=state.sort;
  }
  function setScreen(key){
    state.screen=key;
    state.query="";state.album=null;
    if(key==="settings")state.setting="overview";
    render();
    $("#content").scrollTop=0;
    $("#content").focus({preventScroll:true});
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
    const close='<button class="btn" data-action="close-dialog">Отмена</button>';
    if(kind==="source"){
      return dialog("Подключить источник",'<p class="muted">Мастер только показывает проект взаимодействия. Ничего не подключается.</p>'+
        '<div class="steps"><span class="step current">1. Выбрать источник</span><span class="step">2. Проверить пути</span><span class="step">3. Подтвердить</span></div>'+
        '<div class="form-grid"><label class="field full">Тип источника<select id="mock-source-type">'+
        '<option>OLYMPUS</option><option>Папка Windows</option><option>Съемный носитель</option><option>OneDrive (локальная папка)</option>'+
        '<option>Облачный API (в разработке)</option></select></label>'+
        '<label class="field full">Файл базы OLYMPUS (отдельно от фотографий)<input value="E:\\OLYMPUS\\AlbumData.xml" readonly></label>'+
        '<label class="field full">Папка оригиналов<input value="E:\\Фотографии" readonly></label></div>'+
        '<p class="muted tiny">При несовпадении путей требуется безопасная перепривязка корня с проверкой, без изменения оригиналов.</p>',
        close+'<button class="btn primary" data-action="modal" data-value="source-check">Показать проверку путей</button>');
    }
    if(kind==="source-check"){
      return dialog("Проверка путей OLYMPUS",'<p><span class="pill warn">Демонстрационный результат</span></p>'+
        '<p>База прочитана. Пути фотографий требуют подтверждения нового корня.</p>'+
        '<div class="card panel"><p><strong>База:</strong> E:\\OLYMPUS\\AlbumData.xml</p>'+
        '<p><strong>Файлы:</strong> E:\\Фотографии</p>'+
        '<p><strong>Совпадение:</strong> 1 240 из 1 328, пример синтетических данных.</p></div>'+
        '<p class="muted">Перепривязка корня: в реальной версии приложение предложит выбрать фактическую папку фотографий, не меняя пути в исходной базе OLYMPUS, и повторно проверить соответствия.</p>',
        '<button class="btn primary" data-action="close-dialog">Завершить демонстрацию</button>');
    }
    if(kind==="import"){
      return dialog("Импорт фотографий",'<div class="steps"><span class="step current">1. Источник</span>'+
        '<span class="step">2. Что импортировать</span><span class="step">3. Размещение</span>'+
        '<span class="step">4. Проверка</span></div>'+
        '<p>Источник: <strong>OneDrive (локальная папка)</strong> · синтетический пример</p>'+
        '<div class="form-grid"><label class="field">Что включаем<select><option>Только новые фото и видео</option>'+
        '<option>Выбранную папку</option><option>Все доступные</option></select></label>'+
        '<label class="field">Действие<select><option>Учесть в каталоге без копирования</option>'+
        '<option>Скопировать в основное хранилище</option></select></label>'+
        '<label class="field full">Размещение копий<select><option>Год / месяц / день</option>'+
        '<option>Сохранить структуру источника</option></select></label></div>'+
        '<p class="muted tiny">Исходники не удаляются и не перезаписываются ни в одном режиме.</p>',
        close+'<button class="btn primary" data-action="modal" data-value="import-review">Продолжить к проверке</button>');
    }
    if(kind==="import-review"||kind==="review"){
      return dialog("Предварительная проверка файлов",'<p class="muted">Только пример отчета. Совпадения не определялись на реальных файлах.</p>'+
        '<div class="stats-grid"><div class="card panel"><strong>28</strong><p>Новых файлов</p></div>'+
        '<div class="card panel"><strong>4</strong><p>Возможных дубля</p></div>'+
        '<div class="card panel"><strong>2</strong><p>Требуют проверки</p></div></div>'+
        '<p class="muted">До реального копирования будут проверены пути, доступное место и SHA-256.</p>'+
        '<label class="checkbox-row"><input type="checkbox" checked> Включить новые файлы в демонстрационный план</label>'+
        '<label class="checkbox-row"><input type="checkbox"> Включить кандидатов с предупреждениями</label>',
        close+'<button class="btn primary" data-action="simulate-import">Сымитировать выполнение</button>');
    }
    if(kind==="move"){
      return dialog("План переноса управляемых файлов",'<p class="muted">Безопасный перенос существующего архива относится к T-021 / T-007.</p>'+
        '<div class="card panel"><p>Пример выбора: 5 управляемых копий</p>'+
        '<p>Из: D:\\Семейный архив\\Временные</p>'+
        '<p>В: D:\\Семейный архив\\2026\\11</p>'+
        '<p class="pill warn">Не выполнять до проверки конфликтов, контрольных сумм и подтверждения</p></div>'+
        '<p>Исходные файлы подключенных источников не удаляются.</p>',
        '<button class="btn primary" data-action="close-dialog">Закрыть план</button>');
    }
    if(kind==="backup"||kind==="restore"){
      return dialog(kind==="backup"?"Резервное копирование":"Восстановление архива",
        '<p class="pill warn">В разработке · T-007</p>'+
        '<p>Каталог SQLite, управляемые копии и пользовательские данные требуют согласованного снимка.</p>'+
        '<p>В этом прототипе копия не создается, а архив не изменяется.</p>');
    }
    return dialog("Сведения об источнике",'<p class="pill">Демонстрационные данные</p>'+
      '<p>При реальном подключении нужно отдельно проверять доступность, пути и права.</p>');
  }
  function openReference(){
    const filenames={photos:"01-main-gallery.png",albums:"04-albums.png",folders:"05-folders.png",
      memories:"06-memories.png",settings:({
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
    const ids=collection(key);if(!ids.length){notify("В выбранной группе нет фотографий");return;}
    state.viewer={key:key,ids:ids,index:Math.max(0,ids.indexOf(id)),mode:mode||"viewer",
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
    stopTimer();state.viewer=null;$("#overlay-root").innerHTML="";
    if(state.screen==="photos"||state.screen==="albums")renderInspector();
  }
  function viewerDetails(id){
    const img=IMAGES[id]||IMAGES.sunset;
    return '<h2>'+escapeHtml(img.name)+'</h2><div class="details-line">▣ '+escapeHtml(img.date)+'</div>'+
      '<div class="details-line">◉ OLYMPUS E-M10 Mark III</div>'+
      '<div class="details-line">▧ 4608 × 3456 · 9,8 МБ</div><hr>'+
      '<h3>Люди <span class="pill">В разработке</span></h3><p class="details-line">Семья</p>'+
      '<h3>Место</h3><p class="details-line">'+escapeHtml(img.place)+'</p><div class="fake-map"></div>'+
      '<h3>Теги и описание <span class="pill">Демо</span></h3><p class="details-line">Синтетические метаданные.</p>';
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
        '<button class="btn" data-action="close-viewer">← К галерее</button>'+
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
  function appAction(event){
    const button=event.target.closest("[data-action]");
    if(!button)return;
    if(button.dataset.action==="dialog-outside"&&event.target!==button)return;
    const action=button.dataset.action;
    const key=button.dataset.collection||"all";
    switch(action){
      case "select-photo":setSelected(button.dataset.id);break;
      case "viewer":launchViewer(key,button.dataset.id,"viewer");break;
      case "slideshow":launchViewer(key,collection(key)[0],"slideshow");break;
      case "filter":state.filter=button.dataset.value;render();break;
      case "open-album":state.album=button.dataset.value;if(!collection("album:"+state.album).includes(state.selected))state.selected=collection("album:"+state.album)[0];render();break;
      case "back-albums":state.album=null;render();break;
      case "choose-folder":state.folder=button.dataset.value;render();break;
      case "memory-open":
        launchViewer("memory:"+button.dataset.value,MEMORIES.find(x=>x.key===button.dataset.value).ids[0],"viewer");break;
      case "settings-tab":state.setting=button.dataset.value;render();break;
      case "modal":openDialog(button.dataset.value);break;
      case "planned":notify(button.dataset.message||"В разработке: демонстрационный элемент");break;
      case "close-dialog":case "dialog-outside":closeDialog();break;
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
  $("#search").addEventListener("input",event=>{state.query=event.target.value;render();$("#search").focus();});
  $("#toggle-theme").addEventListener("click",()=>{
    state.theme=state.theme==="light"?"dark":"light";document.body.dataset.theme=state.theme;
  });
  $("#open-reference").addEventListener("click",openReference);
  document.addEventListener("change",event=>{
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
