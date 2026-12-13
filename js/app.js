'use strict';
const L = (zh, ja) => (state.lang === 'ja' ? ja : zh);
const emptyDraft = () => ({
  id: null,
  author: '',
  notes: '',
  quantities: {},
  customPrices: {},
  drinks: [],
});
// A self-contained download embeds the photos in this script. Keep large
// data URLs out of the HTML that is rebuilt for every search keystroke.
for (const photo of [...Object.values(rooms), ...Object.values(photos)]) {
  const prefix = 'data:image/webp;base64,';
  if (!photo.file.startsWith(prefix) || !URL.createObjectURL) continue;
  const binary = atob(photo.file.slice(prefix.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  photo.file = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
}
let slide = 0,
  withPhoto = false;
function showRoom(n) {
  const gallery = [rooms.hall, rooms.suite, rooms.private];
  slide = (n + gallery.length) % gallery.length;
  const names = L(
    ['主餐廳', '502 包廂', '私人餐室'],
    ['メインダイニング', '個室 502', 'プライベートダイニング'],
  );
  $('hall').src = gallery[slide].file;
  $('hall').alt = '彤福軒 · ' + names[slide];
  $('photo-link').textContent = names[slide] + ' · ' + L('相片來源', '写真提供') + ' Rosewood Hong Kong ↗';
  $('slides').innerHTML =
    iconButton('prev', L('上一張', '前へ'), 'left') +
    `<span aria-live="polite">${slide + 1} / ${gallery.length}</span>` +
    iconButton('next', L('下一張', '次へ'), 'right');
}
function credit(photo) {
  return `<a class="credit" href="${esc(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(photo.credit)} ↗</a>`;
}
function photoNote(id) {
  const notes = {
    m05: L('右邊六件為魚子醬金磚豆腐。', '右側の6個がキャビア添えの豆腐です。'),
    m09: L('店員正在打開富貴雞的外層。', '富貴鶏の包みを開いているところです。'),
    m10: L('相中為前菜拼盤，百香果在前方。', '前菜の盛り合わせの手前がパッションフルーツです。'),
    m15: L('試味餐單前菜拼盤，右邊為五香燻鯧魚。', 'コースの前菜三種。右がマナガツオです。'),
    m16: L('右邊為涼拌鮑魚。', '右側がアワビの冷菜です。'),
    m17: L('右邊為釀蝦膠羊肚菌，左邊為牛肉粒。', '右がアミガサタケのエビすり身詰め、左が牛肉です。'),
    m21: L(
      '燒腩仔在拼盤後方，前排是叉燒和乳豬。',
      '奥が豚バラ肉のロースト、手前がチャーシューと仔豚です。',
    ),
    m25: L(
      '這是燒味拼盤上的乳豬特寫，份量與單點有別。',
      '盛り合わせの仔豚のアップです。単品の分量とは異なります。',
    ),
    m62: L('取自李志偉師傅分享的製作影片。', '李志偉シェフの調理動画からの一場面です。'),
    d11: L('右邊為陳皮紅豆沙。', '右側が陳皮入りのお汁粉です。'),
    m24: L('相中拼盤選配叉燒及乳豬。', '写真はチャーシューと仔豚の盛り合わせです。'),
    d09: L('左邊為楊枝甘露。', '左側が楊枝甘露です。'),
  };
  if (['m22', 'm23'].includes(id))
    return L(
      '原帖未註明燒鵝份量，請按餐牌選擇例或半隻。',
      '写真は分量の記載がありません。注文時はサイズをご確認ください。',
    );
  const gallery = ['m07', 'm16', 'm30'].includes(id)
    ? L(
        '按同組相簿的餐單、相片次序及畫面配對，未能讀取單張圖說。',
        '同じアルバムの献立と写真の順序・内容を照合しました。個別の説明文は未確認です。',
      )
    : '';
  const thumbnail = photos[id].thumbnail
    ? L('此為 Yahoo 圖片索引所收錄的原帖縮圖。', 'Yahoo 画像検索に収録された元投稿のサムネイルです。')
    : '';
  return [notes[id], gallery, thumbnail].filter(Boolean).join(' ');
}
function evidence(photo) {
  const direct =
    photo.original?.startsWith('https://') && !photo.thumbnail
      ? credit({ source: photo.original, credit: L('查看原圖', '元画像を見る') })
      : '';
  return `<details class="evidence">
    <summary>${L('相片配對資料', '写真と料理の照合情報')}</summary>
    <small>${esc(photo.evidence)}</small>${direct}
  </details>`;
}
function sources() {
  const dishes = MENU_ITEMS.filter((i) => photos[i.id]);
  openDialog(
    L('相片來源', '写真の出典'),
    `
  <p>${L('餐廳實景來自香港瑰麗酒店。菜相來自酒店官網、主廚或食客公開分享，份量及擺盤或有不同。按菜相可查看配對資料，未能核對的菜式只列文字。', '店内写真はホテル公式サイトより。料理は公式サイト・公開投稿で確認したものです。盛り付けや分量は時期により異なります。')}</p>
  ${credit(rooms.hall)}
  <p>${L('附來源的菜式', '写真あり')} · ${dishes.length} / ${MENU_ITEMS.length}</p>
  <div class="source-list">${dishes.map((i) => row(dishName(i), credit(photos[i.id]))).join('')}</div>`,
  );
}
const compact = matchMedia('(max-width: 940px)');
const dialog = $('modal');
const basket = $('basket');
let listMode = false,
  threshold = 2,
  toastTimer;
let dialogSubmit = null;
const button = (act, label, image, style = 'btn', extra = '') =>
  `<button type="button" data-act="${act}" class="${style}" ${extra}>${image ? icon(image) : ''}${label}</button>`;
const iconButton = (act, label, image, style = '', extra = '') =>
  button(act, '', image, style, `aria-label="${esc(label)}" title="${esc(label)}" ${extra}`);
const row = (label, value, cls = '') =>
  `<div class="between ${cls}"><span>${label}</span><span>${value}</span></div>`;
const warn = (message) => `<p class="warning">${esc(message)}</p>`;
function showToast(message) {
  const toast = $('toast');
  (dialog.open ? dialog : basket.open ? basket : document.body).append(toast);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}
function renderHeader() {
  document.documentElement.lang = uiLocale();
  document.title = tr('彤福軒 · 聚餐選菜與預算助手');
  $('tool-name').textContent = L('非官方點菜助手', '非公式プランナー');
  $('wordmark').title = L('前往彤福軒官網', '公式サイトへ');
  $('hotel').textContent = L('香港瑰麗酒店', 'ローズウッド香港') + ' ↗';
  $('source-book').textContent = L('相片來源', '写真の出典');
  $('intro').hidden = state.activeTab !== 'menu';
  $('cuisine').textContent = L('廣東菜　·　晚市', '広東料理　·　ディナー');
  $('dinner').textContent = L('官方晚餐菜單', '公式ディナーメニュー') + ' ↗';
  showRoom(slide);
  $('language').innerHTML = `<label>${L('繁體中文', '日本語')}${icon('down', 15)}
    <select id="lang" aria-label="${L('語言', '言語')}"><option value="zh" lang="zh-Hant">繁體中文</option><option value="ja" lang="ja">日本語</option></select></label>`;
  $('lang').value = state.lang;
  document.querySelector('nav').innerHTML = [
    ['menu', 'menu', tr('點菜選單')],
    ['plans', 'bookmark', L('已儲存', '保存済み')],
    ['summary', 'people', tr('同事匯總')],
  ]
    .map(([key, symbol, label]) =>
      button(
        'tab',
        label + (key === 'plans' ? `<b class="badge">${state.savedPlans.length}</b>` : ''),
        null,
        'tab',
        `data-key="${key}" ${state.activeTab === key ? 'aria-current="page"' : ''}`,
      ),
    )
    .join('');
}
function renderTools() {
  $('search-icon').innerHTML = icon('search', 20);
  $('search').value = state.search;
  $('search').placeholder = L('搜尋菜名、食材或類別…', '料理名・食材・カテゴリーで検索');
  $('search').setAttribute('aria-label', $('search').placeholder);
  $('reset-search').innerHTML = icon('close');
  $('reset-search').setAttribute('aria-label', L('清除搜尋', '検索をクリア'));
  $('reset-search').hidden = !state.search;
  $('with-photo').innerHTML = icon('camera', 18) + L('有相', '写真あり');
  $('with-photo').setAttribute('aria-pressed', withPhoto);
  $('only').innerHTML = `<span class="switch"></span>${L('只看已選', '選択済みのみ')}`;
  $('only').setAttribute('aria-pressed', state.onlySelected);
  $('cats').innerHTML = CATEGORIES.map((cat, i) =>
    button(
      'category',
      tr(cat),
      null,
      'category',
      `data-key="${i}" aria-pressed="${cat === state.activeCat}"`,
    ),
  ).join('');
  $('all-cats').innerHTML = icon('down');
  $('all-cats').setAttribute('aria-label', L('全部分類', 'カテゴリー一覧'));
  $('notice').textContent = L(
    '點選菜相可查看來源。此餐單只供聚餐規劃，不會送出訂單。價錢及供應以餐廳確認為準。',
    '写真を押すと出典を確認できます。会食の計画用です。注文は送信されません。価格や提供状況はお店にご確認ください。',
  );
}
function setFilter(cat = '全部', search = '', only = false) {
  if (!arguments.length) withPhoto = false;
  Object.assign(state, { activeCat: cat, search, onlySelected: only });
  renderTools();
  renderMenu();
  const active = $('cats').querySelector('[aria-pressed=true]');
  $('cats').scrollLeft = active.offsetLeft - ($('cats').clientWidth - active.offsetWidth) / 2;
  topMenu();
}
function topMenu() {
  const top = $('browser').getBoundingClientRect().top;
  if (top < 0) window.scrollBy(0, top - 12);
}
function stepper(id, qty, name) {
  const control = (direction, symbol, label) =>
    iconButton(
      'step',
      tr(label, name),
      symbol,
      symbol,
      `data-key="${id}" data-step="${direction}" ${direction > 0 && qty >= 999 ? 'disabled' : ''}`,
    );
  return `<div class="stepper">${qty ? control(-1, 'minus', '減少 {0}') + `<b>${qty}</b>` : ''}${control(1, 'plus', '增加 {0}')} </div>`;
}
function dishCard(item, photo) {
  const { id, unit, price } = item,
    qty = state.draft.quantities[id] || 0;
  const amount = getItemPrice(item),
    name = dishName(item);
  const timed = /需時|預訂/.test(item.note);
  const all =
    unit === '每位' && qty && qty !== state.config.guests && !(id === 'm06' && state.config.guests < 2);
  const note = dishNote(item);
  return `<article data-dish="${id}" class="dish ${qty ? 'chosen' : ''} ${photo ? 'photo' : ''}">
    ${
      photo
        ? `<button data-act="detail" data-key="${id}" class="picture" aria-label="${esc(name)} · ${L('實拍及來源', '写真・出典')}">
      <img loading="lazy" src="${photos[id].file}" alt="">${timed ? `<span>${icon('time', 14)}${note}</span>` : ''}</button>`
        : ''
    }
    <div class="dish-content">
      <div class="dish-copy">
        <h3><button data-act="detail" data-key="${id}">${name}</button></h3>${dishOriginalHTML(item)}
        ${note && !(timed && photo) && item.note !== '時價' ? `<small class="${timed ? 'accent' : ''}">${note}</small>` : ''}
        ${dishExplanation(item) && listMode ? `<small>${dishExplanation(item)}</small>` : ''}
      </div>
      <div class="dish-foot between">
        <div class="unit"><strong>${amount === null ? tr('時價') : fmt(amount)}</strong> <span>/ ${dishUnit(item)}</span></div>
        ${stepper(id, qty, name)}
      </div>
      ${all ? button('all', L(`全枱 ${state.config.guests} 位`, `全員分（${state.config.guests}名）`), 'people', 'link', `data-key="${id}"`) : ''}
      ${price === null ? button('detail', amount === null ? tr('填入報價') : L('更改報價', '価格を変更'), 'edit', 'link', `data-key="${id}"`) : ''}
    </div>
  </article>`;
}
function drinkCards(q) {
  const aliases = {
    '紅／白葡萄酒': '紅酒 白酒 紅葡萄酒 白葡萄酒 赤ワイン 白ワイン',
    '精釀／生啤': '啤酒 ビール',
    '香檳／氣泡酒': '香檳 シャンパン',
  };
  const matches = (name) =>
    [name, String(aliases[name] || ''), String(JAPANESE_UI[name] || ''), '酒水 飲品 ドリンク 飲み物'].some(
      (x) => x.toLowerCase().includes(q),
    );
  const lines = state.draft.drinks
    .filter((d) => matches(d.name))
    .map(
      (d) =>
        `<article class="dish chosen"><div class="dish-content"><h3>${esc(drinkName(d))}</h3>
      <div class="dish-foot between">
        ${button('drink', esc(fmt(d.price) + ' / ' + tr(d.unit)), 'edit', 'link', `data-key="${d.id}"`)}
        ${stepper(d.id, d.qty, drinkName(d))}
      </div></div></article>`,
    );
  if (!state.onlySelected) {
    DRINK_PRESETS.forEach((d, i) => {
      if (!matches(d.name) || state.draft.drinks.some((x) => x.name === d.name && x.price === d.price))
        return;
      lines.push(`<article class="dish"><div class="dish-content"><h3>${drinkName(d)}</h3>
        <div class="dish-foot between"><div class="unit"><strong>${fmt(d.price)}</strong> / ${tr(d.unit)}</div>
        ${iconButton('preset', tr('增加 {0}', drinkName(d)), 'plus', 'plus', `data-key="${i}"`)}</div></div></article>`);
    });
  }
  return lines;
}
function renderMenu() {
  const q = state.search.trim().toLowerCase();
  const groups = [];
  for (const cat of CATEGORIES.slice(1)) {
    if (state.activeCat !== '全部' && state.activeCat !== cat) continue;
    if (withPhoto && cat === '酒水') continue;
    const pictured = [];
    const cards = cat === '酒水' ? drinkCards(q) : [];
    if (cat !== '酒水') {
      const matches = MENU_ITEMS.filter((i) => {
        if (withPhoto && !photos[i.id]) return false;
        if (i.cat !== cat || (state.onlySelected && !state.draft.quantities[i.id])) return false;
        return (
          !q ||
          [i.name, i.note, i.cat, i.unit, JAPANESE_UI[i.cat], ...Object.values(JAPANESE_MENU[i.id])]
            .join(' ')
            .toLowerCase()
            .includes(q)
        );
      });
      for (const item of matches) {
        const showPhoto = !listMode && !!photos[item.id];
        (showPhoto ? pictured : cards).push(dishCard(item, showPhoto));
      }
    }
    const count = pictured.length + cards.length;
    if (!count) continue;
    const views = ['grid', 'list']
      .map((view, n) =>
        iconButton(
          view,
          n ? L('列表', 'リスト') : L('網格', 'グリッド'),
          view,
          '',
          `aria-pressed="${listMode === !!n}"`,
        ),
      )
      .join('');
    const note =
      cat === '甜品'
        ? L('另計，不佔正餐預算', '別計算・食事予算外')
        : cat === '酒水'
          ? L('參考價，可自行調整', '参考価格・変更可')
          : '';
    groups.push(`<section class="group">
      <div class="between group-title">
        <h2>${tr(cat)}<small>${cat === '酒水' ? '' : tr('{0} 道', count)}</small></h2>
        ${!groups.length ? `<div class="views">${views}</div>` : ''}
      </div>
      ${note ? `<p class="group-note">${note}</p>` : ''}
      ${pictured.length ? `<div class="dishes">${pictured.join('')}</div>` : ''}
      ${cards.length ? `<div class="dishes ${listMode || cat !== '酒水' ? 'list' : ''}">${cards.join('')}</div>` : ''}
      ${cat === '酒水' ? button('drink', L('自訂酒水', 'ドリンクを追加'), 'plus', 'btn new-drink') : ''}
    </section>`);
  }
  $('menu').innerHTML =
    groups.join('') ||
    `<div class="blank">${icon('search', 30)}
    <h3>${state.onlySelected && !calcTotals().totalSelectedTypes ? L('尚未選擇菜式', 'まだ選択していません') : L('找不到符合條件的菜式', '該当する料理がありません')}</h3>
    ${button('reset', L('顯示全部菜式', '全メニューを表示'), null, 'btn')}</div>`;
}

function budgetCard(t) {
  const pct = t.capTotal ? (t.mainTotal / t.capTotal) * 100 : t.mainTotal ? 100 : 0;
  return `<section class="panel budget ${t.remaining < 0 ? 'over' : ''}">
    <div class="between">
      <h2>${icon('wallet', 21)}${L('聚餐預算', '会食予算')}</h2>
      ${button('settings', L('設定', '設定'), 'settings', 'link')}
    </div>
    <div class="row specs">${icon('people', 16)}${t.guests} ${tr('位')}<i></i>${L('每位', '1名')} ${fmt(t.capPP)}<i></i>${tr('服務費')} ${state.config.serviceRate}%</div>
    <div class="between meter"><span>${L('正餐預算', '食事予算')}</span><span><b>${fmt(t.mainTotal)}</b> / ${fmt(t.capTotal)}</span></div>
    <div class="track"><div style="width:${Math.min(100, pct)}%"></div></div>
    <div class="between balance"><span>${budgetBalance(t.remaining)}</span>${button('breakdown', tr('費用明細'), 'right', 'link reverse')}</div>
  </section>`;
}
function cartLine(id, title, qty, price, unit, isDrink = false) {
  return `<div class="cart-line">
    <button class="cart-name" data-act="${isDrink ? 'drink' : 'detail'}" data-key="${id}">${esc(title)}<small>${price === null ? tr('填入報價') : esc(fmt(price) + ' / ' + unit)}</small></button>
    ${stepper(id, qty, title)}<b>${price === null ? tr('待報價') : fmtShort(price * qty)}</b></div>`;
}
function cartCard(t) {
  const draft = state.draft,
    count = t.totalSelectedTypes;
  const dishes = MENU_ITEMS.filter((i) => draft.quantities[i.id]);
  const lines = dishes.map((i) =>
    cartLine(i.id, dishName(i), draft.quantities[i.id], getItemPrice(i), dishUnit(i)),
  );
  for (const d of draft.drinks) lines.push(cartLine(d.id, drinkName(d), d.qty, d.price, tr(d.unit), true));
  const hasDraft =
    count || draft.notes || draft.author || draft.id || Object.keys(draft.customPrices).length;
  return `<section class="panel cart">
    <div class="between">
      <h2>${icon('cloche', 22)}${L('我的餐單', '選択中の料理')} <b class="badge">${count}</b></h2>
      ${button('clear', L('清空', 'クリア'), 'delete', 'link quiet', hasDraft ? '' : 'disabled')}
    </div>
    ${draft.author ? `<div class="draft-title">${esc(draft.author)}</div>` : ''}
    ${count ? `<div class="cart-lines">${lines.join('')}</div>` : `<div class="empty"><span>${L('尚未選擇菜式', 'まだ選択していません')}</span><small>${L('按 ＋ 加入喜愛的菜式', '＋ で料理を追加できます')}</small></div>`}
    ${t.tbdCount ? warn(quoteWarning(t.tbdCount)) : ''}
    ${count || draft.notes ? button('notes', esc(draft.notes || L('加入忌口或備註', '苦手な食材・備考を追加')), 'note', 'link note') : ''}
    <div class="bill">
      ${row(L('菜式及酒水', '料理・ドリンク'), fmt(t.foodRaw + t.drinksRaw))}
      ${row(tr('茶位') + `（${t.guests} ${tr('位')} × ${fmtShort(t.teaPP)}）`, fmt(t.teaTotal))}
      ${row(tr('服務費') + `（${state.config.serviceRate}%）`, fmt(t.mainFee))}
      ${row(L('甜品另計（含服務費）', 'デザート（サービス料込）'), fmt(t.dessertTotal))}
    </div>
    <div class="grand" aria-live="polite" aria-atomic="true">
      ${row(L('預計總額', '概算合計'), fmt(t.grandTotal), 'total')}
      ${row(tr('人均'), fmt(t.grandPP))}
    </div>
    <div class="actions row">
      ${button('save', L('儲存餐單', '保存'), 'bookmark', 'btn primary')}
      ${button('share', L('分享', '共有'), 'share')}
    </div>
  </section>`;
}
function renderCart() {
  const t = calcTotals();
  const target = compact.matches ? basket : $('side');
  const old = target.querySelector('.cart-lines')?.scrollTop || 0;
  const close = button('close-cart', L('返回選菜', 'メニューに戻る'), 'down', 'link');
  if ($('toast').parentElement === target) document.body.append($('toast'));
  target.innerHTML = (compact.matches ? close : '') + budgetCard(t) + cartCard(t);
  const list = target.querySelector('.cart-lines');
  if (list) list.scrollTop = old;
  $('mobile').innerHTML = `<div class="between">
    <button data-act="settings" class="mobile-total" title="${tr('預算設定')}">
      <strong>${fmt(t.grandTotal)} ${icon('settings', 16)}</strong>
      <small class="${t.tbdCount || t.remaining < 0 ? 'accent' : ''}">${t.tbdCount ? quoteWarning(t.tbdCount) : t.guests + ' ' + tr('位') + ' · ' + tr('人均 {0}', fmt(t.grandPP))}${t.remaining < 0 ? ' · ' + tr('超支') : ''}</small>
    </button>
    ${button('cart', L('我的餐單', '選択中') + `<b class="badge">${t.totalSelectedTypes}</b>`, 'cloche', 'btn primary')}</div>`;
}
function renderPlans() {
  const plans = state.savedPlans;
  $('plans').innerHTML = `<div class="between sub-head">
    <h2>${icon('bookmark', 22)}${L('已儲存餐單', '保存したプラン')}</h2>
    <div class="row wrap-buttons">${button('import', L('匯入 JSON', 'JSON 読み込み'), 'share', 'btn primary')}
    ${button('backup', L('匯出全部 JSON', '全件 JSON 出力'), 'download', 'btn', plans.length ? '' : 'disabled')}</div>
    </div>
    <p>${temporarySession ? '' : L('餐單只儲存在此瀏覽器。匯入同事的 JSON 檔案後，即可在「同事匯總」比較大家的選擇。', 'プランはこのブラウザに保存されます。JSON で他の方のプランを取り込み、「みんなの集計」で比較できます。')}</p>
    ${
      !plans.length
        ? blankPlans()
        : `<div class="plan-grid">${plans
            .map((p) => {
              const t = calcTotals(p, p.config),
                key = `data-key="${p.id}"`;
              return `<article class="panel plan">
        <div class="between"><h3>${esc(p.author || tr('未命名方案'))}</h3>${iconButton('delete', tr('刪除'), 'delete', 'square', key)}</div>
        <small>${new Date(p.updatedAt).toLocaleDateString(uiLocale())} · ${tr('{0} 人 · 已選 {1} 項', t.guests, t.totalSelectedTypes)}</small>
        <p>${MENU_ITEMS.filter((i) => p.quantities[i.id])
          .map((i) => dishName(i) + ' ×' + p.quantities[i.id])
          .concat(p.drinks.map((d) => esc(drinkName(d)) + ' ×' + d.qty))
          .join('、')}</p>
        ${p.notes ? `<p class="muted">${esc(p.notes)}</p>` : ''}
        ${t.tbdCount ? warn(quoteWarning(t.tbdCount)) : ''}
        <div class="bill">
          ${row(tr('正餐（含服務費）'), fmt(t.mainTotal))}
          ${row(tr('甜品另計'), fmt(t.dessertTotal))}
          ${row(L('預計總額', '概算合計'), fmt(t.grandTotal), 'bold')}
          ${row(tr('人均'), fmt(t.grandPP))}
          ${row(L('正餐預算', '食事予算'), budgetBalance(t.remaining), t.remaining < 0 ? 'accent' : '')}
        </div>
        <div class="row actions">${button('load', L('載入編輯', '編集'), 'edit', 'btn primary', key)}${button('json', 'JSON', 'download', 'btn', key)}</div>
      </article>`;
            })
            .join('')}</div>`
    }`;
}
function blankPlans() {
  return `<div class="blank"><h3>${L('暫時未有已儲存餐單', '保存したプランはありません')}</h3>
    ${button('tab', tr('點菜選單'), 'menu', 'btn', 'data-key="menu"')}</div>`;
}
function renderSummary() {
  const data = computeSummaryData(),
    n = data.includedPlans.length;
  const stats = (title, rows) =>
    !rows.length
      ? ''
      : `<section class="panel stats"><h2>${title}</h2>${rows
          .map(
            (s) => `
    <div class="vote"><div class="between"><h3>${dishName(s.item)} ${dishOriginalHTML(s.item)}</h3>
      <b>${s.votes} / ${n} ${tr('票')} · ${tr('平均 {0}', Math.round(s.totalQty / s.votes))}</b></div>
      <div class="track"><div style="width:${(s.votes / n) * 100}%"></div></div>
      <small>${esc(s.voters.join('、'))}</small></div>`,
          )
          .join('')}</section>`;
  $('summary').innerHTML =
    `<div class="between sub-head"><h2>${icon('people', 24)}${L('同事匯總', 'みんなの集計')}</h2>
    ${button('import', L('匯入 JSON', 'JSON 読み込み'), 'share')}</div>
    ${
      !state.savedPlans.length
        ? blankPlans()
        : `
      <p>${L('每份餐單每道菜只計一票。匯總時按有選該菜的餐單計算平均份數，四捨五入至整數。酒水、時價報價和預算設定沿用目前草稿。', '各プランは料理ごとに1票です。選んだ方の平均数量を四捨五入します。ドリンク、時価の入力額、予算設定は現在の下書きから引き継ぎます。')}</p>
      <div class="wrap-buttons row voters">${state.savedPlans.map((p) => `<label><input type="checkbox" data-vote="${p.id}" ${!state.summaryExcludedIds[p.id] ? 'checked' : ''}>${esc(p.author || tr('未命名方案'))}</label>`).join('')}</div>
      <div class="between wrap-buttons summary-tools">
        <div class="row wrap-buttons"><label>${L('最低票數', '必要票数')} <input id="votes" type="number" min="1" max="${Math.max(1, n)}" value="${threshold}" required></label>
        ${button('merge', L('帶入熱門菜', '人気料理を反映'), 'menu', 'btn primary', n ? '' : 'disabled')}</div>
        <div class="row">${button('report', L('匯總報告', '集計レポート'), 'copy', 'btn', n ? '' : 'disabled')}${button('report-csv', 'CSV', 'download', 'btn', n ? '' : 'disabled')}</div>
      </div>
      ${!n ? warn(L('請勾選至少一份餐單', 'プランを選択してください')) : ''}
      ${stats(tr('正餐'), data.mainStats)}${stats(tr('甜品'), data.dessertStats)}
      ${data.notesList.length ? `<section class="panel stats"><h2>${tr('同事忌口與口味備註')}</h2>${data.notesList.map((r) => row(esc(r.who), esc(r.notes), 'vote')).join('')}</section>` : ''}`
    }`;
}
function renderAll() {
  renderHeader();
  $('session').hidden = !temporarySession;
  $('session').textContent = sessionWarning();
  const menu = state.activeTab === 'menu';
  $('planner').hidden = $('mobile').hidden = !menu;
  $('plans').hidden = state.activeTab !== 'plans';
  $('summary').hidden = state.activeTab !== 'summary';
  if (menu) {
    renderTools();
    renderMenu();
    renderCart();
  } else if (state.activeTab === 'plans') renderPlans();
  else renderSummary();
}

function openDialog(title, body, ok, submit, extra = '') {
  document.body.append($('toast'));
  $('toast').hidden = true;
  dialog.innerHTML = `<form>
    <div class="between modal-head"><h2 id="modal-title">${esc(title)}</h2>${iconButton('close', L('關閉', '閉じる'), 'close', 'square')}</div>
    ${body}
    ${ok ? `<div class="row actions">${extra}<button type="submit" class="btn primary">${ok}</button></div>` : ''}
  </form>`;
  dialogSubmit = submit;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function confirmAction(title, message, callback) {
  openDialog(
    title,
    `<p>${esc(message)}</p>`,
    L('確認', '確定'),
    callback,
    button('close', L('取消', 'キャンセル')),
  );
}
function input(label, key, value, opts = 'type="text"') {
  return `<label class="field">${label}<input name="${key}" value="${esc(value)}" ${opts}></label>`;
}
const decimal = 'type="number" min="0" max="9999999" step="0.01" inputmode="decimal" required';
function settings() {
  const c = state.config;
  openDialog(
    tr('預算設定'),
    `<div class="fields">
    ${input(tr('用餐人數'), 'guests', c.guests, 'type="number" min="1" max="100" inputmode="numeric" required')}
    ${input(L('每位預算 (HK$)', '1名の予算 (HK$)'), 'budgetPerPerson', c.budgetPerPerson, decimal)}
    ${input(L('每位茶位費 (HK$)', 'お茶代 / 名 (HK$)'), 'teaPerPerson', c.teaPerPerson, decimal)}
    ${input(tr('服務費率') + ' (%)', 'serviceRate', c.serviceRate, decimal.replace('9999999', '30'))}
    </div>
    <div class="row rate">${[10, 11].map((r) => button('rate', r + '%', null, 'btn', `data-key="${r}"`)).join('')}</div>
    <p>${L('正餐預算包括菜式、酒水、茶位及服務費。甜品連服務費另計。更改人數不會改動已選份數。', '食事予算には料理、ドリンク、お茶代、サービス料を含みます。デザートとそのサービス料は別計算です。人数を変更しても選択済みの数量は変わりません。')}</p>`,
    L('套用設定', '適用'),
    (fields) => {
      state.config = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Number(v)]));
      refresh();
    },
  );
}
function breakdown() {
  const t = calcTotals();
  openDialog(
    tr('費用明細'),
    `<div class="bill">
    ${row(tr('菜品'), fmt(t.foodRaw))}${row(tr('酒水'), fmt(t.drinksRaw))}
    ${row(tr('茶位'), fmt(t.teaTotal))}${row(tr('服務費') + ' ' + state.config.serviceRate + '%', fmt(t.mainFee))}
    ${row(tr('正餐（含服務費）'), fmt(t.mainTotal), 'bold')}${row(tr('人均'), fmt(t.mainPP))}
    ${row(L('正餐預算', '食事予算'), fmt(t.capTotal))}
    ${row(t.remaining < 0 ? tr('超支') : tr('剩餘'), fmt(Math.abs(t.remaining)), t.remaining < 0 ? 'accent' : 'bold')}
    <p>${t.remaining < 0 ? tr('需減少菜單標價約 {0}', fmt(-t.preTaxRoom)) : tr('仍可加點約 {0}（未計服務費）', fmt(t.preTaxRoom))}</p>
    </div>
    <div class="bill">
    ${row(tr('甜品原價＋服務費'), fmt(t.dessertRaw) + ' + ' + fmtShort(t.dessertFee))}
    ${row(tr('甜品另計'), fmt(t.dessertTotal))}${row(tr('人均'), fmt(t.dessertPP))}
    </div>
    <div class="bill">
    ${row(L('連甜品總額', 'デザート込み合計'), fmt(t.grandTotal), 'bold')}
    ${row(tr('人均'), fmt(t.grandPP))}
    ${row(tr('連甜品與預算比較'), budgetBalance(t.grandRemaining))}
    </div>${t.tbdCount ? warn(quoteWarning(t.tbdCount)) : ''}`,
    null,
  );
}
function dishDetails(item) {
  const { id, price } = item,
    amount = getItemPrice(item),
    current = state.draft.quantities[id];
  const min = id === 'm06' ? 2 : 1;
  openDialog(
    dishName(item),
    `
    ${
      photos[id]
        ? `<img class="hero-dish" src="${photos[id].file}" alt="${esc(dishName(item))}"><small class="byline">${L('相片來源', '写真の出典')} · ${credit(photos[id])}</small><small>${photoNote(id)}</small>
       ${evidence(photos[id])}`
        : ''
    }
    ${dishOriginalHTML(item)}
    <p>${[tr(item.cat), price === null ? tr('時價') : fmt(price), dishUnit(item), dishNote(item)].filter(Boolean).join(' · ')}</p>
    ${dishExplanation(item) ? `<p>${dishExplanation(item)}</p>` : ''}
    ${price === null ? input(tr('時價 HK$'), 'price', amount ?? '', decimal.replace('required', '') + ` placeholder="${tr('待報價')}"`) : ''}
    ${input(L('數量', '数量'), 'qty', current || min, `type="number" min="${min}" max="999" inputmode="numeric" required`)}
    ${item.unit === '每位' && state.config.guests >= min ? button('everyone', L(`全枱 ${state.config.guests} 位`, `全員分（${state.config.guests}名）`), 'people', 'link') : ''}`,
    current ? L('更新餐單', '変更を保存') : L('加入餐單', '追加'),
    (fields) => {
      if (price === null) {
        if (+fields.price > 0) state.draft.customPrices[id] = +fields.price;
        else delete state.draft.customPrices[id];
      }
      setQty(id, +fields.qty);
    },
    current ? button('remove', L('移除', '削除'), 'delete', 'btn', `data-key="${id}"`) : '',
  );
}
function drinkDetails(id) {
  const d = state.draft.drinks.find((d) => d.id === id);
  openDialog(
    L('自訂酒水', 'ドリンク編集'),
    `
    ${input(L('酒水名稱', 'ドリンク名'), 'name', d?.name || '', 'required pattern=".*[^ ].*"')}
    <div class="fields">${input(tr('單位'), 'unit', d?.unit || tr('杯'), 'required')}
    ${input(tr('單價 HK$'), 'price', d?.price ?? '', decimal)}
    ${input(L('數量', '数量'), 'qty', d?.qty || 1, 'type="number" min="1" max="999" inputmode="numeric" required')}</div>`,
    d ? L('更新餐單', '変更を保存') : L('加入餐單', '追加'),
    (fields) => {
      const drink = {
        id: id || uid(),
        name: fields.name.trim(),
        unit: fields.unit.trim() || '項',
        price: +fields.price,
        qty: +fields.qty,
      };
      if (d) Object.assign(d, drink);
      else state.draft.drinks.push(drink);
      refresh();
    },
    d ? button('remove', L('移除', '削除'), 'delete', 'btn', `data-key="${id}"`) : '',
  );
}
function editPlan(save) {
  const draft = state.draft;
  const editing = save && state.savedPlans.some((p) => p.id === draft.id);
  const placeholder = tr('方案 {0}', state.savedPlans.length + 1);
  openDialog(
    save ? L('儲存餐單', 'プランを保存') : tr('口味備註'),
    `
    ${input(L('姓名或餐單名稱', 'お名前・プラン名'), 'author', draft.author, `placeholder="${placeholder}"`)}
    <label class="field">${L('口味及忌口備註', 'お好み・苦手な食材')}<textarea rows="4" name="notes" placeholder="${L('例如少鹽、花生敏感', '例、塩分控えめ、ピーナッツアレルギー')}">${esc(draft.notes)}</textarea></label>
    ${temporarySession ? warn(sessionWarning()) : save ? `<p>${L('餐單會儲存在此瀏覽器，可匯出 JSON 備份。', 'このブラウザに保存されます。JSON でバックアップできます。')}</p>` : ''}`,
    editing ? L('更新餐單', '上書き保存') : L('儲存', '保存'),
    (fields, asNew) => {
      if (!save) {
        Object.assign(draft, { author: fields.author.trim(), notes: fields.notes.trim() });
        refresh();
        return;
      }
      const author = fields.author.trim() || placeholder;
      const plan = {
        ...structuredClone(draft),
        author,
        notes: fields.notes.trim(),
        id: editing && !asNew ? draft.id : uid(),
        config: { ...state.config },
        updatedAt: new Date().toISOString(),
      };
      const previous = state.savedPlans;
      state.savedPlans = [plan, ...previous.filter((p) => p.id !== plan.id)];
      if (!persistPlans() && !temporarySession) {
        state.savedPlans = previous;
        return;
      }
      Object.assign(draft, { id: plan.id, author, notes: plan.notes });
      renderHeader();
      if (temporarySession) showToast(sessionWarning());
      if (refresh()) showToast(L('已儲存「' + author + '」', '「' + author + '」を保存しました'));
    },
    editing
      ? `<button class="btn" type="submit" value="new">${L('另存新餐單', '別名で保存')}</button>`
      : '',
  );
}
function share(report = false) {
  const text = report ? buildSummaryText() : buildCurrentTextSummary();
  openDialog(
    report ? L('匯總報告', '集計レポート') : L('分享餐單', 'プランを共有'),
    `
    <pre id="report">${esc(text)}</pre>
    <p>${L('只供聚餐規劃，不會向餐廳送出訂單。', '会食の計画用です。お店に注文は送信されません。')}</p>
    <div class="row wrap-buttons">
      ${button('copy', L('複製文字', 'コピー'), 'copy', 'btn primary')}
      ${button('print', L('列印', '印刷'), 'print')}
      ${button(report ? 'report-csv' : 'csv', 'CSV', 'download')}
      ${report ? '' : button('json', 'JSON', 'download')}
    </div>`,
  );
}
async function copyReport() {
  const pre = $('report');
  try {
    await navigator.clipboard.writeText(pre.textContent);
  } catch {
    getSelection().selectAllChildren(pre);
    if (!document.execCommand('copy'))
      return showToast(L('請長按已選文字複製', '選択したテキストを手動でコピーしてください'));
  }
  showToast(L('已複製文字', 'コピーしました'));
}
function replaceDraft(next, config = state.config) {
  const replace = () => {
    state.draft = next;
    state.config = config;
    state.activeTab = 'menu';
    basket.close();
    state.search = '';
    state.onlySelected = false;
    withPhoto = false;
    state.activeCat = '全部';
    persistDraft();
    renderAll();
    $('cats').scrollLeft = 0;
    window.scrollTo(0, 0);
  };
  const d = state.draft;
  if (calcTotals().totalSelectedTypes || d.notes || d.author || Object.keys(d.customPrices).length)
    confirmAction(
      L('取代目前草稿？', '現在の下書きを置き換えますか？'),
      L(
        '未儲存的內容會被取代，已儲存的餐單不受影響。',
        '未保存の変更は失われます。保存済みのプランには影響しません。',
      ),
      replace,
    );
  else replace();
}
function merge() {
  if (!$('votes').reportValidity()) return;
  threshold = Number($('votes').value);
  const data = computeSummaryData(),
    quantities = {};
  for (const s of [...data.mainStats, ...data.dessertStats]) {
    if (s.votes >= threshold) quantities[s.item.id] = Math.round(s.totalQty / s.votes);
  }
  if (!Object.keys(quantities).length)
    return showToast(tr('沒有達到 ≥ {0} 票的菜品，請調低門檻', threshold));
  replaceDraft({
    ...structuredClone(state.draft),
    id: null,
    author: tr('匯總定稿 (≥{0}票)', threshold),
    notes: data.notesList.map((n) => n.who + '：' + n.notes).join('；'),
    quantities,
  });
}
function refresh() {
  renderMenu();
  renderCart();
  return persistDraft();
}
function setQty(id, q) {
  const draft = state.draft;
  const qty = Math.min(999, Math.max(0, q));
  if (MENU_MAP[id]) {
    if (qty) draft.quantities[id] = qty;
    else delete draft.quantities[id];
  } else {
    const drink = draft.drinks.find((d) => d.id === id);
    if (drink) drink.qty = qty;
    draft.drinks = draft.drinks.filter((d) => d.qty);
  }
  // Leave other dish cards intact when changing a quantity.
  const card = MENU_MAP[id] && document.querySelector('[data-dish="' + id + '"]');
  if (card && (qty || !state.onlySelected)) {
    card.outerHTML = dishCard(MENU_MAP[id], card.classList.contains('photo'));
    renderCart();
    persistDraft();
  } else refresh();
}
function step(id, delta) {
  const qty = state.draft.quantities[id] || state.draft.drinks.find((d) => d.id === id)?.qty || 0;
  const next = qty + delta;
  setQty(id, id === 'm06' && next === 1 ? (delta > 0 ? 2 : 0) : next);
}

const actions = {
  tab(key) {
    state.activeTab = key;
    if (key === 'summary')
      threshold = Math.min(threshold, Math.max(1, computeSummaryData().includedPlans.length));
    renderAll();
    window.scrollTo(0, 0);
  },
  only: () => setFilter(state.activeCat, state.search, !state.onlySelected),
  'reset-search': () => {
    setFilter(state.activeCat, '', state.onlySelected);
    $('search').focus();
  },
  reset: () => setFilter(),
  'with-photo': () => {
    withPhoto = !withPhoto;
    setFilter(state.activeCat, state.search, state.onlySelected);
  },
  next: () => showRoom(slide + 1),
  prev: () => showRoom(slide - 1),
  sources,
  category: (key) => {
    dialog.close();
    setFilter(CATEGORIES[key], state.search, state.onlySelected);
  },
  'all-cats': () =>
    openDialog(L('菜單分類', 'カテゴリー'), `<div class="cat-grid">${$('cats').innerHTML}</div>`),
  grid: () => {
    listMode = false;
    renderMenu();
  },
  list: () => {
    listMode = true;
    renderMenu();
  },
  detail: (key) => dishDetails(MENU_MAP[key]),
  step: (key, btn) => step(key, +btn.dataset.step),
  remove: (key) => {
    dialog.close();
    setQty(key, 0);
  },
  all: (key) => setQty(key, state.config.guests),
  everyone: () => (dialog.querySelector('[name=qty]').value = state.config.guests),
  preset: (key) => {
    state.draft.drinks.push({ ...DRINK_PRESETS[key], id: uid(), qty: 1 });
    refresh();
  },
  drink: drinkDetails,
  cart: () => {
    basket.showModal();
    basket.scrollTop = 0;
  },
  'close-cart': () => basket.close(),
  close: () => dialog.close(),
  settings,
  breakdown,
  rate: (key) => (dialog.querySelector('[name=serviceRate]').value = key),
  clear: () => replaceDraft(emptyDraft()),
  notes: () => editPlan(false),
  save: () => editPlan(true),
  share: () => share(),
  import: () => $('files').click(),
  backup: exportAllJSON,
  json: (key) => exportPlanJSON(state.savedPlans.find((p) => p.id === key)),
  csv: exportCurrentCSV,
  'report-csv': exportSummaryCSV,
  report: () => share(true),
  copy: copyReport,
  print: () => window.print(),
  load: (key) => {
    const { config, updatedAt, ...draft } = structuredClone(state.savedPlans.find((p) => p.id === key));
    replaceDraft(draft, config);
  },
  delete: (key) => {
    const plan = state.savedPlans.find((p) => p.id === key);
    confirmAction(L('刪除餐單', '削除'), tr('確定刪除已保存方案「{0}」嗎？', plan.author), () => {
      const previous = state.savedPlans;
      state.savedPlans = previous.filter((p) => p !== plan);
      if (!persistPlans() && !temporarySession) {
        state.savedPlans = previous;
        return;
      }
      if (state.draft.id === key) {
        state.draft.id = null;
        persistDraft();
      }
      delete state.summaryExcludedIds[key];
      renderAll();
    });
  },
  merge,
};
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.disabled) return;
  const { act, key } = btn.dataset;
  if ((act === 'save' || act === 'share') && !calcTotals().totalSelectedTypes)
    return showToast(L('請先選擇菜式或酒水', '料理またはドリンクを選択してください'));
  const section = btn.closest('.cart,.group,#cats,nav');
  actions[act](key, btn);
  if (!e.detail && section && !btn.isConnected && !dialog.open) {
    const selector = `[data-act="${act}"]${key ? '[data-key="' + key + '"]' : ''}${btn.dataset.step ? '[data-step="' + btn.dataset.step + '"]' : ''}`;
    const region = section.matches('.cart') ? '.cart' : section.matches('nav') ? 'nav' : '#browser';
    document.querySelector(region + ' ' + selector)?.focus({ preventScroll: true });
  }
});
$('search').addEventListener('input', (e) => {
  state.search = e.target.value;
  $('reset-search').hidden = !state.search;
  renderMenu();
  topMenu();
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'lang') {
    state.lang = el.value;
    try {
      localStorage.setItem('legacy_house_language', state.lang);
    } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', state.lang);
      try {
        history.replaceState(null, '', url);
      } catch {}
    }
    renderAll();
  } else if (el.id === 'files') {
    importFiles(el.files);
    el.value = '';
  } else if (el.dataset.vote) {
    state.summaryExcludedIds[el.dataset.vote] = !el.checked;
    threshold = Math.min(threshold, Math.max(1, computeSummaryData().includedPlans.length));
    renderSummary();
    document.querySelector(`[data-vote="${el.dataset.vote}"]`).focus({ preventScroll: true });
  } else if (el.id === 'votes') threshold = Math.max(1, Math.round(+el.value));
});
dialog.addEventListener('submit', (e) => {
  e.preventDefault();
  const values = Object.fromEntries(new FormData(e.target));
  if ('name' in values && !values.name.trim()) {
    showToast(L('請填寫酒水名稱', 'ドリンク名を入力してください'));
    return;
  }
  dialog.close();
  dialogSubmit(values, e.submitter?.value === 'new');
});
for (const panel of [dialog, basket]) {
  panel.addEventListener('click', (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      panel.close();
  });
  panel.addEventListener('close', () => {
    if (panel.contains($('toast'))) document.body.append($('toast'));
  });
}
compact.addEventListener('change', () => {
  basket.close();
  document.body.append($('toast'));
  basket.innerHTML = $('side').innerHTML = '';
  renderCart();
});
const requested = new URLSearchParams(location.search).get('lang');
try {
  state.lang = localStorage.getItem('legacy_house_language') === 'ja' ? 'ja' : 'zh';
} catch {}
if (['zh', 'ja'].includes(requested)) state.lang = requested;
loadStorage();
renderAll();
