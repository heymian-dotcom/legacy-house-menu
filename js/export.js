// Exports keep restaurant names alongside the Japanese translations.
function exportDishName(item) {
  return L(item.name, `${dishName(item)} ／ ${item.name}`);
}

function exportFilename(name) {
  return Array.from((name || tr('菜單')).replace(/[\\/:*?"<>|\s\u0000-\u001f]+/g, '_'))
    .slice(0, 48)
    .join('');
}

function downloadFile(filename, content, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function downloadPlans(filename, plans) {
  const payload = {
    app: 'LegacyHouseDinnerPlanner',
    version: 1,
    exportedAt: new Date().toISOString(),
    plans,
  };
  downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
}

function exportPlanJSON(plan = state.draft) {
  downloadPlans(tr('彤福軒點菜_{0}.json', exportFilename(plan.author)), [
    { ...plan, config: plan.config || state.config },
  ]);
  showToast(tr('已匯出 JSON 檔案（可傳給組織者匯入）'));
}

function exportAllJSON() {
  if (!state.savedPlans.length) return showToast(tr('目前沒有已保存的方案可匯出'));
  downloadPlans(tr('彤福軒_全部同事方案備份.json'), state.savedPlans);
  showToast(tr('已匯出全部 {0} 份方案', state.savedPlans.length));
}

function downloadCSV(filename, rows) {
  function cell(value) {
    let text = String(value ?? '');
    // Excel can interpret quoted text as a formula, even after whitespace.
    if (typeof value === 'string' && /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  const csv = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  downloadFile(filename, '\uFEFF' + csv, 'text/csv;charset=utf-8');
}

function selectedExportRows() {
  const food = [],
    drinks = [],
    dessert = [];
  for (const item of MENU_ITEMS) {
    const qty = state.draft.quantities[item.id];
    if (!qty) continue;
    const price = getItemPrice(item);
    (item.isDessert ? dessert : food).push({
      category: tr(item.cat),
      name: exportDishName(item),
      unit: dishUnit(item),
      price,
      qty,
      amount: price === null ? null : roundMoney(price * qty),
      note: dishNote(item),
      explanation: dishExplanation(item),
    });
  }
  for (const d of state.draft.drinks) {
    if (d.qty > 0)
      drinks.push({
        category: tr('酒水'),
        name: drinkName(d),
        unit: tr(d.unit || '項'),
        price: d.price,
        qty: d.qty,
        amount: roundMoney(d.price * d.qty),
      });
  }
  return { food, drinks, dessert };
}

function exportCurrentCSV() {
  const t = calcTotals();
  const { food, drinks, dessert } = selectedExportRows();
  const rows = [
    [
      tr('彤福軒聚餐菜單明細'),
      state.draft.author || tr('未命名方案'),
      tr('匯出時間'),
      new Date().toLocaleString(uiLocale()),
    ],
    [
      tr('用餐人數'),
      t.guests,
      tr('每位預算上限(HKD)'),
      t.capPP,
      tr('正餐總預算上限(HKD)'),
      roundMoney(t.capTotal),
    ],
    [
      tr('茶位費/位(HKD)'),
      t.teaPP,
      tr('服務費率(%)'),
      state.config.serviceRate,
      tr('口味備註'),
      state.draft.notes,
    ],
    [],
    [
      tr('歸類'),
      tr('類別'),
      tr('菜品/項目名稱'),
      tr('計價單位'),
      tr('單價(HKD)'),
      tr('數量'),
      tr('小計(HKD)'),
      tr('備註'),
    ],
  ];
  for (const [label, items] of [
    ['正餐(計入上限)', food],
    ['酒水(計入上限)', drinks],
    ['甜品(另算)', dessert],
  ]) {
    for (const i of items) {
      rows.push([
        tr(label),
        i.category,
        i.name,
        i.unit,
        i.price ?? tr('待報價'),
        i.qty,
        i.amount ?? tr('待報價'),
        [i.note, i.explanation].filter(Boolean).join(' / '),
      ]);
    }
  }
  rows.push(
    [
      tr('茶位(計入上限)'),
      tr('茶位'),
      tr('茗茶茶位費'),
      tr('每位'),
      t.teaPP,
      t.guests,
      roundMoney(t.teaTotal),
      '',
    ],
    [],
    [
      tr('費用匯總'),
      tr('項目'),
      tr('原價小計(HKD)'),
      tr('服務費({0}%)', state.config.serviceRate),
      tr('含費總計(HKD)'),
      tr('人均(HKD)'),
      tr('與上限對比'),
    ],
    [
      tr('正餐'),
      tr('菜品+酒水+茶位'),
      roundMoney(t.mainSubtotal),
      roundMoney(t.mainFee),
      roundMoney(t.mainTotal),
      roundMoney(t.mainPP),
      budgetBalance(t.remaining),
    ],
    [
      tr('甜品'),
      tr('甜品另算'),
      roundMoney(t.dessertRaw),
      roundMoney(t.dessertFee),
      roundMoney(t.dessertTotal),
      roundMoney(t.dessertPP),
      tr('不計上限'),
    ],
    [
      tr('全場總計'),
      tr('正餐+甜品'),
      roundMoney(t.mainSubtotal + t.dessertRaw),
      roundMoney(t.mainFee + t.dessertFee),
      roundMoney(t.grandTotal),
      roundMoney(t.grandPP),
      budgetBalance(t.grandRemaining),
    ],
  );
  if (t.tbdCount) rows.push([quoteWarning(t.tbdCount)]);
  downloadCSV(tr('彤福軒預算表_{0}.csv', exportFilename(state.draft.author)), rows);
  showToast(tr('已匯出 Excel 相容 CSV 檔案'));
}

function buildCurrentTextSummary() {
  const t = calcTotals();
  const { food, drinks, dessert } = selectedExportRows();
  const { author, notes } = state.draft;
  const lines = [
    tr('【彤福軒晚市點菜方案】{0}', author ? ' ' + author : ''),
    tr(
      '人數：{0}人｜預算上限：{1}/人（共 {2}，含茶位與 {3}% 服務費）',
      t.guests,
      fmt(t.capPP),
      fmt(t.capTotal),
      state.config.serviceRate,
    ),
  ];
  if (notes) lines.push(tr('口味/忌口備註：{0}', notes));
  if (t.tbdCount) lines.push(quoteWarning(t.tbdCount));

  function list(label, items) {
    lines.push('', label);
    if (!items.length) lines.push(tr('（無）'));
    for (const i of items) {
      const price = i.amount === null ? tr('時價待報') : fmt(i.amount);
      const note = i.amount === null && i.note === tr('時價') ? '' : i.note;
      lines.push(`• ${i.name}　${i.unit} × ${i.qty}　${price}${note ? ' · ' + note : ''}`);
    }
  }
  function total(label, amount, perPerson) {
    return `${label}　${fmt(amount)}（${tr('人均 {0}', fmt(perPerson))}）`;
  }
  list(tr('正餐菜品'), food);
  if (drinks.length) list(tr('酒水'), drinks);
  lines.push(
    '',
    tr(
      '▌正餐小計：菜品 {0} + 酒水 {1} + 茶位 {2} + 服務費({3}%) {4}',
      fmt(t.foodRaw),
      fmt(t.drinksRaw),
      fmt(t.teaTotal),
      state.config.serviceRate,
      fmt(t.mainFee),
    ),
    total(tr('正餐（含服務費）'), t.mainTotal, t.mainPP) + '｜' + budgetBalance(t.remaining),
  );
  list(L('甜品（另計，不佔正餐預算）', 'デザート（お食事の予算とは別計算）'), dessert);
  if (dessert.length) lines.push(total(tr('甜品另算（含費）'), t.dessertTotal, t.dessertPP));
  lines.push(
    '',
    total(tr('預計總額（含甜品）'), t.grandTotal, t.grandPP),
    tr('連甜品與預算比較') + '｜' + budgetBalance(t.grandRemaining),
  );
  return lines.join('\n');
}

function buildSummaryText() {
  const { includedPlans, mainStats, dessertStats, notesList } = computeSummaryData();
  const n = includedPlans.length;
  if (!n) return '';
  const lines = [tr('【彤福軒聚餐 · 同事選擇匯總報告】（共 {0} 份方案）', n)];
  for (const [heading, stats] of [
    ['▌正餐熱門排行：', mainStats],
    ['▌甜品熱門排行（另算）：', dessertStats],
  ]) {
    lines.push('', tr(heading));
    if (!stats.length) lines.push(tr('（無）'));
    stats.forEach((s, i) =>
      lines.push(
        tr('{0}. {1} — {2}/{3}票（{4}）', i + 1, exportDishName(s.item), s.votes, n, s.voters.join('、')),
      ),
    );
  }
  lines.push('', tr('▌口味與忌口備註：'));
  if (!notesList.length) lines.push(tr('（無）'));
  for (const note of notesList) lines.push(`• ${note.who}：${note.notes}`);
  return lines.join('\n');
}

function exportSummaryCSV() {
  const { includedPlans, mainStats, dessertStats, notesList } = computeSummaryData();
  const n = includedPlans.length;
  if (!n) return showToast(tr('請先保存或勾選同事方案'));
  const rows = [
    [
      tr('彤福軒聚餐同事選擇匯總表'),
      tr('參與統計方案數：{0}', n),
      tr('匯出時間'),
      new Date().toLocaleString(uiLocale()),
    ],
    [],
    [
      tr('歸類'),
      tr('類別'),
      tr('菜名'),
      tr('計價單位'),
      tr('單價(HKD)'),
      tr('得票數'),
      tr('得票率'),
      tr('平均建議份數'),
      tr('選擇同事名單'),
    ],
  ];
  for (const s of [...mainStats, ...dessertStats]) {
    const i = s.item;
    rows.push([
      tr(i.isDessert ? '甜品(另算)' : '正餐(計上限)'),
      tr(i.cat),
      exportDishName(i),
      dishUnit(i),
      i.price ?? tr('時價'),
      s.votes,
      Math.round((s.votes / n) * 100) + '%',
      Math.round(s.totalQty / s.votes),
      s.voters.join('、'),
    ]);
  }
  if (notesList.length) rows.push([], [tr('同事忌口與口味備註')]);
  for (const note of notesList) rows.push([note.who, note.notes]);
  downloadCSV(tr('彤福軒_同事口味匯總統計.csv'), rows);
  showToast(tr('已匯出同事匯總 CSV'));
}
