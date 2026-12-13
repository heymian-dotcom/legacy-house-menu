// Read the original v1 format into a fresh object. Only known menu IDs can become keys.
function readPlan(raw, draft = false) {
  function check(ok) {
    if (!ok) throw new Error('Invalid plan');
  }
  const record = (obj) => obj && typeof obj === 'object' && !Array.isArray(obj);
  function number(n, max = 9999999, integer = false) {
    check(Number.isFinite(n) && n >= 0 && n <= max);
    if (integer) check(Number.isInteger(n));
    return Number(n.toFixed(2));
  }
  function text(value = '') {
    check(typeof value === 'string');
    return value;
  }
  function id(value) {
    if (value == null) return uid();
    check(typeof value === 'string' && /^[\w-]{1,128}$/.test(value) && !(value in Object.prototype));
    return value;
  }

  check(record(raw) && record(raw.quantities));
  const { config = {}, customPrices = {}, drinks = [] } = raw;
  check(record(config) && record(customPrices) && Array.isArray(drinks));
  const quantities = {},
    prices = {};
  for (const key of Object.keys(raw.quantities).sort()) {
    check(Object.hasOwn(MENU_MAP, key));
    const qty = number(raw.quantities[key], 999, true);
    if (qty) quantities[key] = key === 'm06' ? Math.max(2, qty) : qty;
  }
  for (const key of Object.keys(customPrices).sort()) {
    check(Object.hasOwn(MENU_MAP, key) && MENU_MAP[key].price === null);
    const price = number(customPrices[key]);
    if (price) prices[key] = price;
  }
  const seen = new Set();
  const lines = drinks
    .map((d) => {
      check(record(d) && text(d.name).trim());
      const key = id(d.id);
      check(!seen.has(key) && !Object.hasOwn(MENU_MAP, key));
      seen.add(key);
      return {
        id: key,
        name: d.name,
        unit: text(d.unit) || '項',
        price: number(d.price),
        qty: number(d.qty, 999, true),
      };
    })
    .filter((d) => d.qty);
  check(draft || Object.keys(quantities).length || lines.length);

  const plan = {
    id: draft && raw.id == null ? null : id(raw.id),
    author: text(raw.author),
    notes: text(raw.notes),
    quantities,
    customPrices: prices,
    drinks: lines,
  };
  const cfg = { ...state.config, ...config };
  check(cfg.guests >= 1);
  plan.config = {
    guests: number(cfg.guests, 100, true),
    budgetPerPerson: number(cfg.budgetPerPerson),
    teaPerPerson: number(cfg.teaPerPerson),
    serviceRate: number(cfg.serviceRate, 30),
  };
  if (!draft) plan.updatedAt = new Date(text(raw.updatedAt) || Date.now()).toISOString();
  return plan;
}

// Some file viewers disable storage. Keep the planner usable for the open session.
let temporarySession = false;
function sessionWarning() {
  return L(
    '瀏覽器已停用儲存。餐單只保留至關閉或重新整理頁面，請匯出 JSON 備份。',
    '保存が無効です。閉じるか再読み込みすると消えます。JSON でバックアップしてください。',
  );
}
function loadStorage() {
  try {
    localStorage.getItem(STORAGE_KEY_PLANS);
  } catch {
    temporarySession = true;
    return;
  }
  let failed = false;
  try {
    const plans = JSON.parse(localStorage.getItem(STORAGE_KEY_PLANS) || '[]');
    state.savedPlans = [];
    for (const plan of plans) {
      try {
        state.savedPlans.push(readPlan(plan));
      } catch {
        failed = true;
      }
    }
  } catch {
    failed = true;
  }
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY_DRAFT) || 'null');
    if (data) {
      const { config, ...draft } = readPlan({ ...data.draft, config: data.config }, true);
      state.draft = draft;
      state.config = config;
    }
  } catch {
    failed = true;
  }
  if (failed) showToast(L('部分本機資料無法讀取', '一部の保存データを読み込めませんでした'));
}

function writeLocal(key, data) {
  if (temporarySession) return false;
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    showToast(
      L('未能儲存到瀏覽器，請匯出 JSON 備份', 'ブラウザに保存できません。JSONでバックアップしてください'),
    );
    return false;
  }
}
function persistDraft() {
  return writeLocal(STORAGE_KEY_DRAFT, { config: state.config, draft: state.draft });
}
function persistPlans() {
  return writeLocal(STORAGE_KEY_PLANS, state.savedPlans);
}

async function importFiles(files) {
  const selected = Array.from(files);
  if (!selected.length) return;
  const incoming = [];
  let invalid = 0,
    repeated = 0;
  for (const file of selected) {
    try {
      const data = JSON.parse(await file.text());
      const plans = data.plans === undefined ? [data] : data.plans;
      if (!Array.isArray(plans) || !plans.length || (data.version !== undefined && data.version !== 1)) {
        invalid++;
        continue;
      }
      for (const raw of plans) {
        try {
          const plan = readPlan(raw);
          plan.author ||= file.name.replace(/\.json$/i, '');
          incoming.push(plan);
        } catch {
          invalid++;
        }
      }
    } catch {
      invalid++;
    }
  }

  // Re-exporting changes timestamps. Keep different selections even if IDs collide.
  const signature = ({ id, updatedAt, ...content }) => JSON.stringify(content);
  const known = new Set(state.savedPlans.map((p) => signature(readPlan(p))));
  const ids = new Set(state.savedPlans.map((p) => p.id));
  const additions = [];
  for (const plan of incoming) {
    const key = signature(plan);
    if (known.has(key)) {
      repeated++;
      continue;
    }
    if (ids.has(plan.id)) plan.id = uid();
    ids.add(plan.id);
    known.add(key);
    additions.push(plan);
  }
  if (additions.length) {
    const previous = state.savedPlans;
    state.savedPlans = additions.concat(previous);
    if (!persistPlans() && !temporarySession) {
      state.savedPlans = previous;
      return;
    }
    renderAll();
  }
  const result = [L(`匯入 ${additions.length} 份`, `${additions.length} 件取り込み`)];
  if (repeated) result.push(L(`重複 ${repeated} 份`, `重複 ${repeated} 件`));
  if (invalid) result.push(L(`格式錯誤 ${invalid} 項`, `形式エラー ${invalid} 件`));
  showToast(result.join(' · '));
}
