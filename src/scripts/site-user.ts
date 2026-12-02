// 全站轻量脚本：品牌收藏、文章收藏、浏览记录与顶栏角标。只读写本机 localStorage，不发任何网络请求。
import { STORE_KEY, parseStored, type UserData } from '@/lib/userCore';

const today = () => new Date().toISOString().slice(0, 10);
function load(): UserData {
  try {
    return parseStored(localStorage.getItem(STORE_KEY));
  } catch {
    return parseStored(null);
  }
}
function save(d: UserData): boolean {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

function paint(d: UserData) {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-fav-brand]')) {
    const on = d.favorites.some((f) => f.brandId === b.dataset.favBrand);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '★ 已收藏' : '☆ 收藏';
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-bookmark]')) {
    const on = d.bookmarks.some((f) => f.url === b.dataset.bookmark);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '★ 已收藏本文' : '☆ 收藏本文';
  }
  const badge = document.querySelector<HTMLElement>('[data-user-badge]');
  if (badge) {
    const n = d.favorites.length + d.bookmarks.length;
    badge.hidden = n === 0;
    badge.textContent = n > 99 ? '99+' : String(n);
  }
}

document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-fav-brand],[data-bookmark]');
  if (!t) return;
  const d = load();
  if (t.dataset.favBrand) {
    const id = t.dataset.favBrand;
    const i = d.favorites.findIndex((f) => f.brandId === id);
    if (i >= 0) d.favorites.splice(i, 1);
    else d.favorites.push({ brandId: id, category: '未分类', note: '', addedAt: today() });
  } else if (t.dataset.bookmark) {
    const url = t.dataset.bookmark;
    const i = d.bookmarks.findIndex((f) => f.url === url);
    if (i >= 0) d.bookmarks.splice(i, 1);
    else d.bookmarks.push({ url, category: t.dataset.category ?? '机场选购攻略', addedAt: today() });
  }
  if (!save(d)) t.title = '浏览器存储不可用，本次收藏不会保留';
  paint(d);
  document.dispatchEvent(new CustomEvent('jcbd:user-changed'));
});

// 浏览记录：只记录本站的品牌档案、文章与指南页面；可在设置中关闭。
const d0 = load();
const path = location.pathname;
const isUserPage = path.startsWith('/user/');
const type = path.startsWith('/brands/') && path !== '/brands/' ? '品牌档案' : path.startsWith('/articles/') && path !== '/articles/' ? '知识文章' : document.querySelector('article.doc-main [data-bookmark]') ? '选购指南' : path === '/prices/' ? '套餐详情' : null;
if (d0.settings.historyEnabled && !isUserPage && type && document.querySelector('h1')) {
  const title = document.querySelector('h1')!.textContent?.trim() ?? document.title;
  d0.history = [{ url: path, title, type, at: new Date().toISOString() }, ...d0.history.filter((h) => h.url !== path)].slice(0, 100);
  save(d0);
}
paint(d0);
document.addEventListener('jcbd:user-saved', () => paint(load()));
