'use strict';

// A photo can illustrate more than one size of the same dish. Embed it once.
for (const photo of [...Object.values(rooms), ...Object.values(pictures)]) {
  const prefix = 'data:image/webp;base64,';
  if (!photo.file.startsWith(prefix) || !URL.createObjectURL) continue;
  const binary = atob(photo.file.slice(prefix.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  photo.file = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
}

function credit(photo) {
  return `<a class="credit" href="${esc(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(photo.credit)} ↗</a>`;
}

function photoNote(photo) {
  const thumbnail = photo.thumbnail
    ? L('此為 Yahoo 圖片索引收錄的原帖縮圖。', 'Yahoo 画像検索に収録された元投稿のサムネイルです。')
    : '';
  return [L(photo.note, photo.ja || photo.note), thumbnail].filter(Boolean).join(' ');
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
  const count = Object.keys(pictures).length;
  const multi = dishes.filter((i) => photos[i.id].length > 1).length;
  openDialog(
    L('相片來源', '写真の出典'),
    `<p>${L('餐廳實景來自香港瑰麗酒店。菜相來自酒店官網、主廚及食客公開分享，部分為拼盤或不同份量。同款菜的不同份量可共用實拍，每張只計一次。', '店内写真はホテル公式サイトより。料理写真は公式サイト・シェフ・来店客の公開投稿から。盛り合わせや分量違いを含み、共通写真は一度だけ集計しています。')}</p>
    ${credit(rooms.hall)}
    <p>${L(`${dishes.length} 道菜有相，當中 ${multi} 道有多張相。共 ${count} 張實拍。`, `${dishes.length} 品の写真があり、うち ${multi} 品は複数枚です。全 ${count} 枚。`)}</p>
    <div class="source-list">${dishes.map((i) => row(dishName(i), photos[i.id].map((photo, n) => `<span class="source-line">${n + 1}. ${credit(photo)}</span>`).join(''))).join('')}</div>`,
  );
}

function albumMarkup(item) {
  const album = photos[item.id];
  const name = dishName(item);
  if (!album) return '';
  const multi = album.length > 1;
  return `<div class="album" data-album="${item.id}" data-index="0" role="group" aria-label="${esc(name)}">
    <div class="photo-stage">
      <button type="button" class="photo-zoom" data-act="enlarge" aria-label="${L('放大相片', '写真を拡大')}" aria-pressed="false">
        <img class="hero-dish" alt="${esc(name)}" src="${album[0].file}" draggable="false">${icon('expand', 17)}
      </button>
      ${multi ? iconButton('previous-photo', L('上一張', '前の写真'), 'left', 'photo-arrow') + iconButton('next-photo', L('下一張', '次の写真'), 'right', 'photo-arrow') : ''}
    </div>
    ${
      multi
        ? `<div class="album-nav">
       <div class="thumbnails">${album.map((p, n) => `<button type="button" data-act="pick-photo" data-key="${n}" aria-label="${L(`第 ${n + 1} 張相片`, `${n + 1} 枚目`)}" aria-pressed="${n === 0}"><img alt="" loading="lazy" src="${p.file}"></button>`).join('')}</div>
       <span class="position">1 / ${album.length}</span>
    </div>`
        : ''
    }
    <div class="caption" aria-live="polite">${caption(album[0], 0, album.length)}</div>
  </div>`;
}
function caption(photo, n, total) {
  return `<small class="byline">${L('相片來源', '写真の出典')}${total > 1 ? ' ' + (n + 1) : ''} · ${credit(photo)}</small><small>${esc(photoNote(photo))}</small>${evidence(photo)}`;
}
function changePhoto(step, target) {
  const box = dialog.querySelector('.album');
  if (!box) return;
  const album = photos[box.dataset.album];
  const n = target ?? (Number(box.dataset.index) + step + album.length) % album.length;
  if (Number(box.dataset.index) === n || !album[n]) return;
  box.dataset.index = n;
  box.querySelector('.hero-dish').src = album[n].file;
  const track = box.querySelector('.thumbnails');
  [...track.children].forEach((child, i) => child.setAttribute('aria-pressed', i === n));
  const current = track.children[n];
  track.scrollLeft = current.offsetLeft - (track.clientWidth - current.clientWidth) / 2;
  box.querySelector('.position').textContent = `${n + 1} / ${album.length}`;
  box.querySelector('.caption').innerHTML = caption(album[n], n, album.length);
}
function enlargePhoto(btn) {
  const enlarged = btn.closest('.album').classList.toggle('enlarged');
  btn.setAttribute('aria-pressed', enlarged);
  btn.setAttribute(
    'aria-label',
    enlarged ? L('縮小相片', '元のサイズに戻す') : L('放大相片', '写真を拡大'),
  );
  btn.querySelector('svg').outerHTML = icon(enlarged ? 'shrink' : 'expand', 17);
  dialog.scrollTop = 0;
}

function allowSwipe(panel) {
  let start;
  panel.addEventListener('keydown', (e) => {
    if (
      !panel.querySelector('.album') ||
      e.target.closest('input, textarea, select') ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      changePhoto(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  panel.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 && e.target.closest('.photo-stage') ? e.touches[0] : null;
    },
    { passive: true },
  );
  panel.addEventListener(
    'touchend',
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (e.cancelable) e.preventDefault();
        changePhoto(dx < 0 ? 1 : -1);
      }
    },
    { passive: false },
  );
  panel.addEventListener('touchcancel', () => {
    start = null;
  });
  panel.addEventListener('cancel', (e) => {
    const zoom = panel.querySelector('.enlarged .photo-zoom');
    if (zoom) {
      e.preventDefault();
      enlargePhoto(zoom);
    }
  });
}
