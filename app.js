(() => {
  const C = window.JOURNEY_CONTENT;
  const SHARE_MODE = new URLSearchParams(location.search).get("share") === "hk";
  const STORAGE_KEY = SHARE_MODE ? "xinglu-hk-2026-share-v1" : "xinglu-hk-2026-v1";
  const defaultState = {
    completed: {},
    observations: {},
    journal: {},
    quickNote: "",
    customChapters: [],
    chapterNotes: {},
    chapterDetails: {},
    records: [],
    photos: [],
    chapterCategory: "全部",
    chapterSort: "time",
    chapterOrder: [],
    privacyMode: "public",
    updatedAt: null
  };
  let state = loadState();

  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const esc = (v="") => String(v).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

  function loadState() {
    try {
      const loaded = { ...defaultState, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
      if (SHARE_MODE) loaded.privacyMode = "public";
      return loaded;
    }
    catch { return structuredClone(defaultState); }
  }
  function saveState(message="已儲存") {
    if (SHARE_MODE) state.privacyMode = "public";
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    toast(message);
    updateHomeProgress();
  }
  function toast(text) {
    const el = $("#toast"); el.textContent = text; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 1600);
  }
  function download(name, text, type="text/plain") {
    const blob = new Blob([text], {type}); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=name; a.click(); URL.revokeObjectURL(url);
  }
  function viewHeader(id, title, intro, parentLabel="回到首頁", parentView="library") {
    const back = id === "library" ? "" : `<button class="back-link" data-view="${esc(parentView)}">${esc(parentLabel)}</button>`;
    return `<header class="section-head">${back}<p class="kicker">${esc(id)}</p><h1 id="${esc(id)}-title">${esc(title)}</h1><p>${esc(intro)}</p></header>`;
  }
  function linkButtons(links=[]) {
    return `<div class="actions">${links.map((l,i)=>`<a ${i===0?'class="primary"':''} href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}</div>`;
  }
  const chapterCategories = ["全部", "出坡", "走江湖", "培訓", "隨意行"];
  function baseChapters() {
    return [...(state.customChapters || []), ...(C.library.chapters || [])];
  }
  function dateKey(ch) {
    const match = String(ch.dates || "").match(/\d{4}\.\d{2}\.\d{2}/);
    return match ? match[0].replaceAll(".", "") : "99999999";
  }
  function allChapters() {
    let chapters = baseChapters();
    if (state.chapterCategory && state.chapterCategory !== "全部") {
      chapters = chapters.filter(ch => (ch.category || "隨意行") === state.chapterCategory);
    }
    if (state.chapterSort === "manual") {
      const order = state.chapterOrder || [];
      chapters = [...chapters].sort((a,b)=>{
        const ai = order.indexOf(a.id), bi = order.indexOf(b.id);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
    } else {
      chapters = [...chapters].sort((a,b)=>dateKey(a).localeCompare(dateKey(b)));
    }
    return chapters;
  }
  function isPrivateMode() {
    return state.privacyMode === "private";
  }
  function privacyBadge() {
    return isPrivateMode()
      ? `<span class="privacy-badge private">私人模式</span>`
      : `<span class="privacy-badge public">公開模式</span>`;
  }
  function privacyNotice() {
    return isPrivateMode()
      ? `<div class="notice private-notice">私人模式：會顯示住宿、集合、費用等個人寶藏。只建議在自己的裝置使用。</div>`
      : `<div class="notice">公開模式：已隱藏住宿、集合、費用、姓名、訂單等個人寶藏。分享網址時建議使用這個模式。</div>`;
  }
  function safeDetail(value, fallback="公開模式已隱藏。切換到私人模式後可查看與編輯。") {
    return isPrivateMode() ? (value || "") : fallback;
  }
  function publicTreasure(item) {
    const text = String(item || "");
    return !/(住宿|入住|退房|地址|費用|旅客|TWD|訂單|集合|電話|房|床|文化街|西悠|背包倉庫)/i.test(text);
  }
  function visibleTreasures(ch) {
    const items = ch.treasures || [];
    if (isPrivateMode()) return items;
    const safe = items.filter(publicTreasure);
    return safe.length ? safe : ["此篇含住宿、集合或費用等私人寶藏，公開模式已隱藏。"];
  }

  function renderLibrary() {
    const lib = C.library;
    $("#library").innerHTML = `
      <div class="hero library-hero">
        <p class="kicker">Journey Library · 2026</p>
        <h1 id="library-title">${esc(lib.title)}</h1>
        <h2>${esc(lib.subtitle)}</h2>
        <p class="lead">${esc(lib.intro)}</p>
        <blockquote class="quote">${esc(lib.quote)}</blockquote>
      </div>
      <section class="library-tools card">
        <div>
          <span class="tag">分享狀態</span>
          ${privacyBadge()}
          <p class="subtle">公開分享時會隱藏個人寶藏；完整資料只在私人模式查看。</p>
        </div>
        <div>
          <span class="tag">分類</span>
          <div class="segmented">${chapterCategories.map(cat=>`<button class="${(state.chapterCategory || "全部") === cat ? "active" : ""}" data-category-filter="${esc(cat)}">${esc(cat)}</button>`).join("")}</div>
        </div>
        <div>
          <span class="tag">排序</span>
          <div class="segmented"><button class="${state.chapterSort !== "manual" ? "active" : ""}" data-sort-mode="time">依時間</button><button class="${state.chapterSort === "manual" ? "active" : ""}" data-sort-mode="manual">手動</button></div>
        </div>
      </section>
      <section class="chapter-grid">
        ${allChapters().map((ch,idx)=>`<article class="chapter-card ${esc(ch.status || "draft")}">
          <span class="tag">${esc(ch.volume)} · ${esc(ch.category || "隨意行")} · ${esc(ch.status === "ready" ? "可使用" : ch.status === "draft" ? "可擴充" : "待整理")}</span>
          <h2>${esc(ch.title)}</h2>
          <p class="chapter-meta">${esc(ch.dates)} · ${esc(ch.place)}</p>
          <p>${esc(ch.theme)}</p>
          <p class="subtle">${esc(ch.intention)}</p>
          <div class="actions">
            <button class="primary" data-open-chapter="${esc(ch.id)}">${ch.openView ? "進入篇章" : "建立筆記"}</button>
            ${state.chapterSort === "manual" ? `<button data-move-chapter="${esc(ch.id)}" data-move-dir="-1" aria-label="上移 ${esc(ch.title)}">上移</button><button data-move-chapter="${esc(ch.id)}" data-move-dir="1" aria-label="下移 ${esc(ch.title)}">下移</button>` : ""}
          </div>
        </article>`).join("")}
      </section>`;
  }

  function renderNewChapter() {
    $("#newChapter").innerHTML = viewHeader("newChapter","新增篇章","新增篇章已移到設定。首頁只負責瀏覽、分類與進入篇章。") +
      `<article class="card"><h2>請到設定新增</h2><p class="subtle">這樣首頁會保持乾淨，不會把管理功能和瀏覽功能混在一起。</p><div class="actions"><button class="primary" data-view="settings">前往設定</button></div></article>`;
  }

  function chapterForm() {
    return `<form class="chapter-form" id="chapterForm">
      <label>篇名<input name="title" required placeholder="例如：農禪寺半日行"></label>
      <label>分類<select name="category">${chapterCategories.filter(c=>c !== "全部").map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></label>
      <label>日期<input name="dates" placeholder="例如：2026.08.03"></label>
      <label>地點<input name="place" placeholder="例如：台北北投"></label>
      <label>卷名<input name="volume" placeholder="例如：八月篇"></label>
      <label>主題<input name="theme" placeholder="例如：寺院參訪、展覽、出坡、散步"></label>
      <label>為什麼值得記錄<textarea name="intention" placeholder="這一趟，我想觀察什麼？"></textarea></label>
      <label>交通速記<textarea name="transport" placeholder="出發地、路線、班次、票價、地圖連結都可以先丟在這裡。"></textarea></label>
      <label>住宿／集合速記<textarea name="lodging" placeholder="住宿、集合地點、報到時間、聯絡資訊。"></textarea></label>
      <label>觀察提問<textarea name="prompts" placeholder="每行一題。例如：今天最安靜的一刻是什麼？"></textarea></label>
      <div class="actions"><button class="primary" type="submit">新增並回首頁</button></div>
    </form>`;
  }

  function renderRecords() {
    const records = state.records || [];
    $("#records").innerHTML = viewHeader("records","札記","札記包含每日書寫，也包含不受時間、空間限制的自由札記。可以是一句話、一個展品、一段身體感、一個人、一張照片旁邊的念頭。") + `
      <div class="grid two">
        <article class="card">
          <span class="tag">自由札記</span>
          <h2>先寫，右側立刻預覽</h2>
          <label>分類<input id="recordType" placeholder="例如：身體、展品、聲音、人物、路上、夢想"></label>
          <label>標題<input id="recordTitle" placeholder="這則紀錄的名字"></label>
          <label>內容<textarea id="recordBody" placeholder="先寫，不必整理。右側會立刻變成文章預覽。"></textarea></label>
          <label>關聯篇章<select id="recordChapter"><option value="">不指定</option>${allChapters().map(ch=>`<option value="${esc(ch.id)}">${esc(ch.title)}</option>`).join("")}</select></label>
          <div class="actions"><button class="primary" id="addRecord">加入札記</button><button id="clearRecordDraft">清空草稿</button></div>
        </article>
        <aside class="card live-preview">
          <span class="tag">即時預覽</span>
          <h2 id="previewTitle">未命名札記</h2>
          <p class="chapter-meta" id="previewMeta">自由札記</p>
          <div id="previewBody" class="article-preview">開始輸入後，這裡會立刻呈現成一篇可閱讀的短文。</div>
        </aside>
      </div>
      <section class="card daily-journal-link"><span class="tag">每日札記</span><h2>香港篇每日提問</h2><p class="subtle">香港第一冊仍保留完整的每日提問、照片線索與 Markdown 匯出。</p><div class="actions"><button class="primary" data-view="journal">進入香港札記</button></div></section>
      <section class="record-list">${records.length ? records.map((r,i)=>renderRecord(r,i)).join("") : `<p class="empty">尚未有自由札記。</p>`}</section>`;
  }

  function renderRecord(r, i) {
    const ch = allChapters().find(item => item.id === r.chapterId);
    return `<article class="card record-card"><span class="tag">${esc(r.type || "自由札記")}${ch ? " · " + esc(ch.title) : ""}</span><h2>${esc(r.title || "未命名札記")}</h2><p>${esc(r.body || "")}</p><p class="subtle">${esc(new Date(r.createdAt).toLocaleString("zh-TW"))}</p><button class="text-button danger" data-remove-record="${i}">移除</button></article>`;
  }

  function renderHome() {
    $("#home").innerHTML = `
      <div class="hero">
        ${SHARE_MODE ? "" : `<button class="back-link" data-view="library">回到首頁</button>`}
        <p class="kicker">${esc(C.meta.edition)} · ${esc(C.meta.dates)}</p>
        <h1 id="home-title">${esc(C.meta.title)}</h1>
        <h2>${esc(C.meta.subtitle)}</h2>
        <p class="lead">香港篇已整理好行程、交通、道場、蔬食、人文與札記。這些不是全站目錄，而是本篇的寶藏資料。</p>
        ${SHARE_MODE ? `<div class="notice">這是香港分享版。你寫下的勾選與札記只會存在自己的手機或瀏覽器，不會傳給網站主人。</div>` : ""}
        <blockquote class="quote">${esc(C.meta.quote)}</blockquote>
        <div class="chapter-menu">
          <button data-go="itinerary"><span>行程</span><small>三日時間軸與完成狀態</small></button>
          <button data-go="transport"><span>交通</span><small>台灣出發、機場、道場移動</small></button>
          <button data-go="venues"><span>道場</span><small>地址、開放時間、觀察卡</small></button>
          <button data-go="food"><span>蔬食</span><small>分區候選與地圖入口</small></button>
          <button data-go="culture"><span>人文</span><small>藝術、書店、街區路線</small></button>
          <button data-go="journal"><span>札記</span><small>每日提問、照片線索、匯出</small></button>
        </div>
      </div>
      <section class="grid two">
        <article class="card"><span class="tag">旅程進度</span><h2><span id="progressText">0%</span> 已完成</h2><div class="progress"><span id="progressBar" style="width:0%"></span></div><p class="subtle">勾選完成的行程會保存在這個瀏覽器。</p></article>
        <article class="card"><span class="tag">今日速記</span><h2>先留一句，不急著寫完整</h2><textarea data-quick-note placeholder="例如：今天在入口前停了很久，城市聲音忽然變小。">${esc(state.quickNote || "")}</textarea></article>
        <article class="card"><span class="tag">住宿寶藏</span>${privacyBadge()}<h2>${esc(isPrivateMode() ? C.meta.lodging : "公開模式已隱藏住宿名稱")}</h2><p>${esc(isPrivateMode() ? C.meta.lodgingAddress : "私人住宿地址不公開顯示。")}</p><p class="subtle">${esc(C.meta.verifiedAt || "")}</p>${isPrivateMode() ? linkButtons([{label:"開啟地圖",url:"https://www.google.com/maps/search/?api=1&query=Ooootopia+Tai+Kok+Tsui"}]) : ""}</article>
      </section>
      <section class="card" style="margin-top:16px"><span class="tag">航班</span>${C.flights.map(f=>`<div class="flight"><div><strong>${esc(f.label)} · ${esc(f.code)}</strong><div class="subtle">${esc(f.route)}</div></div><div>${esc(f.time)}</div></div>`).join("")}</section>`;
    updateHomeProgress();
  }

  function renderChapter(id) {
    const ch = allChapters().find(item => item.id === id);
    if (!ch) return;
    if (ch.openView) { showView(ch.openView); return; }
    const note = state.chapterNotes[id] || "";
    const details = state.chapterDetails[id] || {};
    $("#chapter").innerHTML = viewHeader("chapter", ch.title, `${ch.volume} · ${ch.dates} · ${ch.place}`) + `
      <article class="card chapter-open">
        <span class="tag">${esc(ch.theme)}</span>
        <h2>這一篇先從一句話開始</h2>
        <p>${esc(ch.intention)}</p>
        <div class="grid two chapter-detail">
          <section>
            <h3>行程骨架</h3>
            <ol class="steps">${(ch.items || []).map(item=>`<li>${esc(item)}</li>`).join("")}</ol>
          </section>
          <section>
            <h3>觀察提問</h3>
            <ol class="steps">${(ch.prompts || []).map(item=>`<li>${esc(item)}</li>`).join("")}</ol>
          </section>
        </div>
        <div class="grid two chapter-detail">
          <label>交通設定<textarea ${isPrivateMode() ? "" : "disabled"} data-chapter-detail="${esc(id)}" data-detail-field="transport" placeholder="路線、班次、票價、地圖連結。">${esc(safeDetail(details.transport || ch.transport, "公開模式已隱藏交通細節。私人模式可查看與編輯。"))}</textarea></label>
          <label>住宿／集合設定<textarea ${isPrivateMode() ? "" : "disabled"} data-chapter-detail="${esc(id)}" data-detail-field="lodging" placeholder="住宿、集合地點、報到時間、聯絡資訊。">${esc(safeDetail(details.lodging || ch.lodging))}</textarea></label>
        </div>
        ${(ch.treasures || []).length ? `<section class="treasure-list"><span class="tag">寶藏資料</span>${privacyBadge()}<ul>${visibleTreasures(ch).map(item=>`<li>${esc(item)}</li>`).join("")}</ul></section>` : ""}
        <label class="note-label" for="chapter-note">篇章速記</label>
        <textarea id="chapter-note" data-chapter-note="${esc(id)}" placeholder="先記下日期、地點、同行者、想觀察的事。">${esc(note)}</textarea>
        <section class="article-preview"><span class="tag">篇章預覽</span><h2>${esc(ch.title)}</h2><p>${esc(note || ch.intention || "開始書寫後，這裡會像文章草稿一樣呈現。")}</p></section>
        <div class="actions"><button class="primary" id="saveChapterNote">儲存篇章筆記</button><button data-view="library">回到首頁</button></div>
      </article>`;
    showView("chapter");
  }

  function renderItinerary() {
    $("#itinerary").innerHTML = viewHeader("itinerary","三日行程","它是一條可調整的路徑，不是一張必須完成的清單。","回到香港篇","home") +
      `<div class="grid">${C.days.map(day=>`<article class="card"><span class="tag">${esc(day.day)} · ${esc(day.date)}</span><h2>${esc(day.title)}</h2><div class="timeline">${day.items.map((item,i)=>{
        const key=`${day.id}-${i}`, done=!!state.completed[key];
        return `<div class="timeline-item ${done?'done':''}"><header><div><div class="time">${esc(item.time)}</div><h3>${esc(item.title)}</h3></div><button class="check" data-complete="${key}" aria-pressed="${done}" aria-label="切換完成狀態">${done?'✓':''}</button></header><p class="subtle">${esc(item.detail)}</p>${item.map?linkButtons([{label:"地圖",url:item.map}]):''}</div>`;
      }).join("")}</div></article>`).join("")}</div>`;
  }

  function renderTransport() {
    $("#transport").innerHTML = viewHeader("transport","交通","每一段保留三種選擇。點開官方網站查閱當日班次與票價，再用地圖完成最後一哩。","回到香港篇","home") +
      `<div class="grid">${C.transportGroups.map(g=>`<article class="card"><span class="tag">移動段落</span><h2>${esc(g.title)}</h2><p class="subtle">${esc(g.note)}</p>${g.options.map(o=>`<div class="option"><span class="tag">${esc(o.tag)}</span><h3>${esc(o.title)}</h3><p>${esc(o.metrics)}</p><ol class="steps">${o.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>${linkButtons(o.links)}</div>`).join("")}</article>`).join("")}</div>`;
  }

  function renderVenues() {
    $("#venues").innerHTML = viewHeader("venues","道場觀察","不只記下地址，也記下光線、聲音、人的互動，以及自己在空間中的變化。","回到香港篇","home") +
      `<div class="grid">${C.venues.map(v=>`<article class="card"><span class="tag">法鼓山香港道場</span><h2>${esc(v.name)}</h2><p>${esc(v.subtitle)}</p><dl class="facts"><div><dt>地址</dt><dd>${esc(v.address)}</dd></div><div><dt>開放</dt><dd>${esc(v.hours || "出發前請查閱官方網站")}</dd></div><div><dt>電話</dt><dd>${esc(v.phone || "")}</dd></div><div><dt>停留</dt><dd>${esc(v.duration)}</dd></div></dl>${linkButtons([{label:"開啟地圖",url:v.map},{label:"官方網站",url:v.official}])}<details class="accordion"><summary>展開觀察紀錄</summary><div>${v.prompts.map((p,i)=>{const k=`${v.id}-${i}`;return `<div class="prompt"><label for="obs-${k}">${esc(p)}</label><textarea id="obs-${k}" data-observation="${k}" placeholder="寫下一句也可以……">${esc(state.observations[k]||"")}</textarea></div>`}).join("")}</div></details></article>`).join("")}</div>`;
  }

  function renderFood() {
    $("#food").innerHTML = viewHeader("food","蔬食","每一區保留三種用餐候選。出發前再用地圖確認營業時間、距離、是否需訂位。","回到香港篇","home") +
      `<div class="grid three">${C.foodAreas.map(a=>`<article class="card"><span class="tag">${esc(a.area)}</span>${a.choices.map(c=>`<div class="option"><small class="tag">${esc(c.type)}</small><h3>${esc(c.name)}</h3><p class="subtle">${esc(c.note)}</p>${linkButtons(c.links || [])}</div>`).join("")}</article>`).join("")}</div>`;
  }

  function renderCulture() {
    $("#culture").innerHTML = viewHeader("culture","人文藝術","讓道場參訪與香港的藝術、建築、閱讀文化彼此映照。三條路線擇一即可。","回到香港篇","home") +
      `<div class="grid three">${C.cultureRoutes.map(r=>`<article class="card"><span class="tag">${esc(r.tag)}</span><h2>${esc(r.title)}</h2><p>${esc(r.subtitle)}</p><ol class="steps">${r.stops.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>${linkButtons([{label:"開啟地圖",url:r.map}, ...(r.links || [])])}</article>`).join("")}</div>`;
  }

  function renderJournal() {
    $("#journal").innerHTML = viewHeader("journal","香港札記","不必一次寫成文章。先保存那些照片拍不到的細節，旅後再整理成札記、遊記或參訪報告。","回到札記","records") +
      `<div class="grid two"><article class="card">${C.journalPrompts.map((p,i)=>`<div class="prompt"><label for="journal-${i}">${esc(p)}</label><textarea id="journal-${i}" data-journal="${i}" placeholder="此刻想到什麼，就寫什麼……">${esc(state.journal[i]||"")}</textarea></div>`).join("")}<div class="actions"><button class="primary" id="saveJournal">儲存札記</button><button id="exportMd">匯出 Markdown</button></div></article><aside class="card"><span class="tag">照片線索</span><h2>照片旁邊補一句話</h2><p class="subtle">手機旅行時不用長寫。選一張照片，補一句「我為什麼拍它」，回電腦後就能接著整理。</p><div class="actions"><button class="primary" id="addPhoto">加入照片</button></div><div id="photoList" class="photo-list">${renderPhotos()}</div></aside></div>`;
  }

  function renderPhotos() {
    const photos = state.photos || [];
    if (!photos.length) return `<p class="empty">尚未加入照片。適合拍：入口、街口、光線、餐食、回程路上的一個畫面。</p>`;
    return photos.map((p,i)=>`<article class="photo-card"><img src="${esc(p.src)}" alt="${esc(p.title || "旅行照片")}" loading="lazy"><label for="photo-title-${i}">標題</label><input id="photo-title-${i}" data-photo-title="${i}" value="${esc(p.title||"")}" placeholder="例如：荔枝角入口的光"><label for="photo-note-${i}">一句說明</label><textarea id="photo-note-${i}" data-photo-note="${i}" placeholder="我為什麼拍下這張照片？">${esc(p.note||"")}</textarea><button class="text-button danger" data-remove-photo="${i}">移除</button></article>`).join("");
  }

  function renderSettings() {
    const updated = state.updatedAt ? new Date(state.updatedAt).toLocaleString("zh-TW") : "尚未儲存";
    const shareUrl = `${location.origin}${location.pathname}?share=hk#home`;
    $("#settings").innerHTML = viewHeader("settings","接手與備份","你可以把整個資料夾帶回家，直接修改內容；旅行紀錄也能匯出後在另一台電腦匯入。") + `
      <div class="grid two">
        <article class="card"><span class="tag">隱私模式</span><h2>分享前先切公開模式</h2>${privacyNotice()}<div class="segmented privacy-controls"><button class="${!isPrivateMode() ? "active" : ""}" data-privacy-mode="public">公開模式</button><button class="${isPrivateMode() ? "active" : ""}" data-privacy-mode="private">私人模式</button></div><p class="subtle">提醒：真正的訂單號、身分證件、完整電話、住宿截圖，不要寫進 GitHub repo。請放在不會上傳的 private/ 資料夾。</p></article>
        <article class="card"><span class="tag">分享網址</span><h2>香港分享版</h2><p class="subtle">只顯示香港篇。對方填寫的勾選與札記只存在對方手機，不會傳回你這裡。</p><input id="shareUrl" readonly value="${esc(shareUrl)}"><div class="actions"><button class="primary" id="copyShareUrl">複製分享網址</button><a href="${esc(shareUrl)}" target="_blank" rel="noopener">開啟分享版</a></div></article>
        <article class="card"><span class="tag">新增篇章</span><h2>讓首頁多一篇</h2>${chapterForm()}</article>
        <article class="card"><span class="tag">資料備份</span><h2>旅行紀錄</h2><p class="subtle">最後更新：${esc(updated)}</p><div class="actions"><button class="primary" id="exportJson">匯出 JSON</button><button id="importJson">匯入 JSON</button><button id="exportMarkdown">匯出 Markdown</button></div></article>
        <article class="card"><span class="tag">回家修改</span><h2>最常修改的檔案</h2><p><code>content.js</code>：行程、交通、道場、餐食、人文與提問。<br><code>styles.css</code>：黑白棕色與版面。<br><code>README.md</code>：完整操作步驟。</p></article>
        <article class="card"><span class="tag">跨裝置</span><h2>目前的同步方式</h2><p>先在手機匯出 JSON，再於筆電「匯入 JSON」。第二階段部署後可接 Supabase，達成自動同步。</p><div class="notice">瀏覽器 localStorage 只存在目前裝置與瀏覽器，請定期匯出備份。</div></article>
        <article class="card"><span class="tag">重設</span><h2>清除本機紀錄</h2><p class="subtle">不會刪除網站內容，只清除勾選與文字紀錄。</p><div class="actions"><button class="danger" id="clearData">清除紀錄</button></div></article>
      </div>`;
  }

  function setupShareMode() {
    if (!SHARE_MODE) return;
    document.title = "行履｜香港分享版";
    const nav = $("#siteNav");
    nav.innerHTML = `
      <button data-view="home" class="active">香港篇</button>
      <button data-view="itinerary">行程</button>
      <button data-view="transport">交通</button>
      <button data-view="venues">道場</button>
      <button data-view="food">蔬食</button>
      <button data-view="culture">人文</button>
      <button data-view="journal">札記</button>
    `;
    $(".wordmark")?.setAttribute("data-view", "home");
  }

  function updateHomeProgress() {
    const total = C.days.reduce((n,d)=>n+d.items.length,0);
    const done = Object.values(state.completed).filter(Boolean).length;
    const pct = total ? Math.round(done/total*100) : 0;
    const text=$("#progressText"), bar=$("#progressBar"); if(text) text.textContent=`${pct}%`; if(bar) bar.style.width=`${pct}%`;
  }
  function markdown() {
    const lines=[`# ${C.meta.title}｜${C.meta.subtitle}`,"",`日期：${C.meta.dates}`,"",`資料核對：${C.meta.verifiedAt || "出發前請再次確認官方資訊"}`,"",`> ${C.meta.quote}`,"","## 今日速記","",state.quickNote || "（尚未記錄）","","## 行程完成","",...C.days.flatMap(day=>[`### ${day.date} ${day.title}`, ...day.items.map((it,i)=>`- [${state.completed[`${day.id}-${i}`]?'x':' '}] ${it.time} ${it.title} — ${it.detail}`),""]),"## 道場資訊",""];
    C.venues.forEach(v=>lines.push(`### ${v.name}`,"",`- 地址：${v.address}`,`- 開放：${v.hours || "請查閱官方網站"}`,`- 電話：${v.phone || ""}`,""));
    lines.push("## 道場觀察","");
    C.venues.forEach(v=>{lines.push(`### ${v.name}`,"");v.prompts.forEach((p,i)=>{lines.push(`**${p}**`,"",state.observations[`${v.id}-${i}`]||"（尚未記錄）","")})});
    lines.push("## 旅行札記","");C.journalPrompts.forEach((p,i)=>lines.push(`### ${p}`,"",state.journal[i]||"（尚未記錄）",""));
    lines.push("## 照片線索","");(state.photos || []).forEach((p,i)=>lines.push(`### ${i+1}. ${p.title || "未命名照片"}`,"",p.note || "（尚未記錄）",""));
    lines.push("## 其他篇章速記","");
    Object.entries(state.chapterNotes || {}).forEach(([id,note])=>{
      const ch = allChapters().find(item => item.id === id);
      lines.push(`### ${ch ? ch.title : id}`,"",note || "（尚未記錄）","");
    });
    lines.push("## 自由札記","");
    (state.records || []).forEach(r => lines.push(`### ${r.title || "未命名札記"}`,"",`分類：${r.type || "自由札記"}`,"",r.body || "（尚未記錄）",""));
    return lines.join("\n");
  }
  function exportJSON() { download("行履-香港-旅行紀錄.json", JSON.stringify({version:1, exportedAt:new Date().toISOString(), state},null,2), "application/json"); toast("已匯出 JSON"); }
  function exportMD() { download("行履-香港-旅行札記.md", markdown(), "text/markdown"); toast("已匯出 Markdown"); }
  function showView(id, updateHistory=true) {
    $$(".view").forEach(v=>v.classList.toggle("active",v.id===id));
    $$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===id));
    $("#siteNav").classList.remove("open"); $("#menuButton").setAttribute("aria-expanded","false");
    if (updateHistory && location.hash !== `#${id}`) history.pushState({view:id},"",`#${id}`);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function bind() {
    document.addEventListener("click", e=>{
      const view=e.target.closest("[data-view]"); if(view) showView(view.dataset.view);
      const go=e.target.closest("[data-go]"); if(go) showView(go.dataset.go);
      const chapter=e.target.closest("[data-open-chapter]"); if(chapter) renderChapter(chapter.dataset.openChapter);
      const category=e.target.closest("[data-category-filter]"); if(category){state.chapterCategory=category.dataset.categoryFilter;saveState("分類已切換");renderLibrary();}
      const sort=e.target.closest("[data-sort-mode]"); if(sort){state.chapterSort=sort.dataset.sortMode;ensureChapterOrder();saveState("排序已切換");renderLibrary();}
      const move=e.target.closest("[data-move-chapter]"); if(move){moveChapter(move.dataset.moveChapter, Number(move.dataset.moveDir));}
      const privacy=e.target.closest("[data-privacy-mode]"); if(privacy){state.privacyMode=privacy.dataset.privacyMode;saveState(state.privacyMode==="private"?"已切換私人模式":"已切換公開模式");renderAll();showView("settings", false);}
      const check=e.target.closest("[data-complete]"); if(check){const k=check.dataset.complete;state.completed[k]=!state.completed[k];saveState();renderItinerary();}
      if(e.target.id==="menuButton"){const nav=$("#siteNav"),open=nav.classList.toggle("open");e.target.setAttribute("aria-expanded",String(open));}
      if(["exportJson"].includes(e.target.id)) exportJSON();
      if(["exportMd","exportMarkdown"].includes(e.target.id)) exportMD();
      if(e.target.id==="importJson"){ $("#importInput").click(); }
      if(e.target.id==="copyShareUrl"){copyShareUrl();}
      if(e.target.id==="addPhoto"){ $("#photoInput").click(); }
      if(e.target.id==="saveJournal") saveState("札記已儲存");
      if(e.target.id==="saveChapterNote") saveState("篇章筆記已儲存");
      if(e.target.id==="addRecord") addRecord();
      if(e.target.id==="clearRecordDraft") clearRecordDraft();
      const remove=e.target.closest("[data-remove-photo]"); if(remove){state.photos.splice(Number(remove.dataset.removePhoto),1);saveState("照片已移除");renderJournal();}
      const removeRecord=e.target.closest("[data-remove-record]"); if(removeRecord){state.records.splice(Number(removeRecord.dataset.removeRecord),1);saveState("札記已移除");renderRecords();}
      if(e.target.id==="clearData" && confirm("確定清除這個瀏覽器中的旅行紀錄？")){state=structuredClone(defaultState);localStorage.removeItem(STORAGE_KEY);renderAll();toast("紀錄已清除");}
    });
    document.addEventListener("input", e=>{
      if(e.target.matches("[data-quick-note]")){state.quickNote=e.target.value;debouncedSave();}
      if(e.target.matches("[data-observation]")){state.observations[e.target.dataset.observation]=e.target.value;debouncedSave();}
      if(e.target.matches("[data-journal]")){state.journal[e.target.dataset.journal]=e.target.value;debouncedSave();}
      if(e.target.matches("[data-chapter-note]")){state.chapterNotes[e.target.dataset.chapterNote]=e.target.value;debouncedSave();}
      if(e.target.matches("[data-chapter-detail]")){const id=e.target.dataset.chapterDetail;state.chapterDetails[id] ||= {};state.chapterDetails[id][e.target.dataset.detailField]=e.target.value;debouncedSave();}
      if(["recordType","recordTitle","recordBody","recordChapter"].includes(e.target.id)) updateRecordPreview();
      if(e.target.matches("[data-photo-title]")){state.photos[Number(e.target.dataset.photoTitle)].title=e.target.value;debouncedSave();}
      if(e.target.matches("[data-photo-note]")){state.photos[Number(e.target.dataset.photoNote)].note=e.target.value;debouncedSave();}
    });
    $("#importInput").addEventListener("change", async e=>{
      const file=e.target.files[0]; if(!file) return;
      try { const data=JSON.parse(await file.text()); state={...defaultState,...(data.state||data)}; saveState("匯入完成"); renderAll(); }
      catch { alert("無法讀取這份 JSON 備份。"); }
      e.target.value="";
    });
    $("#photoInput").addEventListener("change", async e=>{
      const file=e.target.files[0]; if(!file) return;
      try { const src=await resizeImage(file); state.photos.unshift({src,title:"",note:"",createdAt:new Date().toISOString()}); saveState("照片已加入"); renderJournal(); }
      catch { alert("無法加入這張照片。"); }
      e.target.value="";
    });
    document.addEventListener("submit", e=>{
      if(!e.target.matches("#chapterForm")) return;
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target).entries());
      const id = `custom-${Date.now()}`;
      state.customChapters.unshift({
        id,
        status: "draft",
        volume: data.volume || "新篇章",
        category: data.category || "隨意行",
        title: data.title,
        dates: data.dates || "日期待補",
        place: data.place || "地點待補",
        theme: data.theme || "主題待補",
        intention: data.intention || "",
        transport: data.transport || "",
        lodging: data.lodging || "",
        prompts: String(data.prompts || "").split(/\n+/).map(s=>s.trim()).filter(Boolean),
        items: ["行程待補", "交通待補", "札記待補"]
      });
      saveState("已加入首頁");
      renderAll();
      showView("library");
    });
  }
  function ensureChapterOrder() {
    const ids = baseChapters().map(ch=>ch.id);
    const existing = state.chapterOrder || [];
    state.chapterOrder = [...existing.filter(id=>ids.includes(id)), ...ids.filter(id=>!existing.includes(id))];
  }
  function moveChapter(id, dir) {
    ensureChapterOrder();
    const order = [...state.chapterOrder];
    const idx = order.indexOf(id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= order.length) return;
    [order[idx], order[target]] = [order[target], order[idx]];
    state.chapterOrder = order;
    state.chapterSort = "manual";
    saveState("順序已更新");
    renderLibrary();
  }
  function updateRecordPreview() {
    const title = $("#recordTitle")?.value || "未命名札記";
    const type = $("#recordType")?.value || "自由札記";
    const body = $("#recordBody")?.value || "開始輸入後，這裡會立刻呈現成一篇可閱讀的短文。";
    const chapterId = $("#recordChapter")?.value;
    const ch = allChapters().find(item => item.id === chapterId);
    if ($("#previewTitle")) $("#previewTitle").textContent = title;
    if ($("#previewMeta")) $("#previewMeta").textContent = ch ? `${type} · ${ch.title}` : type;
    if ($("#previewBody")) $("#previewBody").textContent = body;
  }
  function addRecord() {
    const body = $("#recordBody")?.value.trim();
    const title = $("#recordTitle")?.value.trim();
    if (!body && !title) { toast("先寫一點內容"); return; }
    state.records.unshift({
      type: $("#recordType")?.value.trim() || "自由札記",
      title: title || "未命名札記",
      body: body || "",
      chapterId: $("#recordChapter")?.value || "",
      createdAt: new Date().toISOString()
    });
    saveState("札記已加入");
    renderRecords();
  }
  function clearRecordDraft() {
    ["recordType","recordTitle","recordBody"].forEach(id=>{ const el=$("#"+id); if(el) el.value=""; });
    const ch=$("#recordChapter"); if(ch) ch.value="";
    updateRecordPreview();
  }
  async function copyShareUrl() {
    const value = $("#shareUrl")?.value;
    if (!value) return;
    try { await navigator.clipboard.writeText(value); toast("分享網址已複製"); }
    catch { $("#shareUrl").select(); document.execCommand("copy"); toast("分享網址已複製"); }
  }
  function resizeImage(file) {
    return new Promise((resolve,reject)=>{
      const img=new Image(), reader=new FileReader();
      reader.onerror=reject; img.onerror=reject;
      reader.onload=()=>{img.src=reader.result;};
      img.onload=()=>{
        const max=1100, scale=Math.min(1,max/Math.max(img.width,img.height));
        const canvas=document.createElement("canvas"); canvas.width=Math.round(img.width*scale); canvas.height=Math.round(img.height*scale);
        canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",.78));
      };
      reader.readAsDataURL(file);
    });
  }
  let saveTimer; function debouncedSave(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveState("自動儲存"),700);}
  function renderAll(){renderLibrary();renderNewChapter();renderRecords();renderHome();renderItinerary();renderTransport();renderVenues();renderFood();renderCulture();renderJournal();renderSettings();}
  renderAll(); bind();
  setupShareMode();
  const initial=location.hash.slice(1);
  if($("#"+CSS.escape(initial)) && !(SHARE_MODE && ["library","newChapter","records","settings","chapter"].includes(initial))) showView(initial, false);
  else {
    const start = SHARE_MODE ? "home" : "library";
    history.replaceState({view:start},"",`${location.pathname}${location.search}#${start}`);
    showView(start, false);
  }
  window.addEventListener("popstate", ()=>{
    const id = location.hash.slice(1) || "library";
    if(SHARE_MODE && ["library","newChapter","records","settings","chapter"].includes(id)) { showView("home", false); return; }
    if($("#"+CSS.escape(id))) showView(id, false);
  });
  if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
