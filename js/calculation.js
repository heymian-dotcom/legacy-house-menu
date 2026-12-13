function getItemPrice(item, customPrices = state.draft.customPrices) {
  if (item.price !== null) return item.price;
  const custom = Number(customPrices[item.id]);
  return custom > 0 ? custom : null;
}

function calcTotals(draft = state.draft, cfg = state.config) {
  // Compute in cents. Round the two independent service charges before adding them.
  const cents = (amount) => Math.round(amount * 100);
  const guests = cfg.guests;
  const capPP = cfg.budgetPerPerson;
  const teaPP = cfg.teaPerPerson;
  const cap = guests * cents(capPP);
  const tea = guests * cents(teaPP);
  const basisPoints = Math.round(cfg.serviceRate * 100);
  const rate = basisPoints / 10000;
  const fee = (amount) => Math.round((amount * basisPoints) / 10000);

  let food = 0,
    dessert = 0,
    drinks = 0;
  let tbdCount = 0,
    mainItemCount = 0,
    dessertItemCount = 0,
    drinkCount = 0;
  for (const [id, qty] of Object.entries(draft.quantities)) {
    const item = MENU_MAP[id];
    if (!item || qty <= 0) continue;
    const price = getItemPrice(item, draft.customPrices);
    if (price === null) tbdCount++;
    if (item.isDessert) {
      dessertItemCount++;
      dessert += cents(price) * qty;
    } else {
      mainItemCount++;
      food += cents(price) * qty;
    }
  }
  for (const d of draft.drinks) {
    if (d.qty <= 0) continue;
    drinks += cents(d.price) * d.qty;
    drinkCount++;
  }
  const subtotal = food + drinks + tea;
  const main = subtotal + fee(subtotal);
  const sweets = dessert + fee(dessert);
  const grand = main + sweets;
  const capTotal = cap / 100,
    teaTotal = tea / 100;
  const foodRaw = food / 100,
    drinksRaw = drinks / 100,
    dessertRaw = dessert / 100;
  const mainSubtotal = subtotal / 100,
    mainTotal = main / 100,
    mainFee = fee(subtotal) / 100;
  const dessertTotal = sweets / 100,
    dessertFee = fee(dessert) / 100;
  const grandTotal = grand / 100;
  const mainPP = Math.round(main / guests) / 100,
    dessertPP = Math.round(sweets / guests) / 100;
  const grandPP = Math.round(grand / guests) / 100;
  const remaining = (cap - main) / 100,
    grandRemaining = (cap - grand) / 100;
  const preTaxRoom = remaining / (1 + rate);

  return {
    guests,
    capPP,
    capTotal,
    teaPP,
    teaTotal,
    rate,
    foodRaw,
    drinksRaw,
    mainSubtotal,
    mainFee,
    mainTotal,
    mainPP,
    remaining,
    preTaxRoom,
    dessertRaw,
    dessertFee,
    dessertTotal,
    dessertPP,
    grandTotal,
    grandPP,
    grandRemaining,
    tbdCount,
    mainItemCount,
    dessertItemCount,
    drinkCount,
    totalSelectedTypes: mainItemCount + dessertItemCount + drinkCount,
  };
}
function computeSummaryData() {
  const includedPlans = state.savedPlans.filter((p) => !state.summaryExcludedIds[p.id]);
  const dishStats = {};
  const notesList = [];

  for (const p of includedPlans) {
    const who = p.author || tr('未命名');
    if (p.notes && p.notes.trim()) notesList.push({ who, notes: p.notes.trim() });
    for (const [id, qty] of Object.entries(p.quantities || {})) {
      const q = Number(qty) || 0;
      if (q <= 0 || !MENU_MAP[id]) continue;
      if (!dishStats[id]) dishStats[id] = { item: MENU_MAP[id], votes: 0, totalQty: 0, voters: [] };
      dishStats[id].votes += 1;
      dishStats[id].totalQty += q;
      dishStats[id].voters.push(`${who}(×${q})`);
    }
  }

  const allStats = Object.values(dishStats).sort((a, b) => b.votes - a.votes || b.totalQty - a.totalQty);
  return {
    includedPlans,
    notesList,
    mainStats: allStats.filter((s) => !s.item.isDessert),
    dessertStats: allStats.filter((s) => s.item.isDessert),
  };
}
