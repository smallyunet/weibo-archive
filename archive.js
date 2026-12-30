const posts = window.weiboArchive;
const form = document.querySelector('#filters');
const { q, images } = form.elements;
const rows = document.querySelector('#posts');
const template = document.querySelector('#post');
const statusText = document.querySelector('#results-status');
const tabs = document.querySelector('#years');
const viewer = document.querySelector('#viewer');
const preview = viewer.querySelector('img');
const years = [...new Set((Array.isArray(posts) ? posts : []).map(post => post.date.slice(0, 4)))].sort().reverse();
let year = years[0];
let photos = [];
let current = 0;

// Older archives include small emoji and link icons.
const isPhoto = block => block.type === 'image' && block.width > 60;

function makePost(post) {
  const item = template.content.firstElementChild.cloneNode(true);
  item.id = post.id;
  item.dataset.month = post.date.slice(5, 7);
  const time = item.querySelector('time');
  time.dateTime = post.date + 'T' + post.time + ':00+08:00';
  const prefix = document.createElement('span');
  prefix.className = 'date-year';
  prefix.textContent = post.date.slice(0, 4) + '.';
  time.append(prefix, post.date.slice(5).replace('-', '.') + '　' + post.time);
  item.querySelector('.location').textContent = post.location ?? '';
  item.querySelector('.permalink').href = '#' + post.id;
  const body = item.querySelector('.post-body');
  let gallery;
  let number = 0;
  for (const block of post.blocks) {
    if (block.type === 'text') {
      gallery = null;
      const paragraph = document.createElement('p');
      paragraph.textContent = block.text;
      if (block.text.startsWith('@') && body.childElementCount) paragraph.className = 'quote';
      body.append(paragraph);
      continue;
    }
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    if (!isPhoto(block)) {
      image.src = block.src;
      image.alt = '';
      image.className = 'icon';
      body.append(image);
      continue;
    }
    if (!gallery) {
      gallery = document.createElement('div');
      gallery.className = 'gallery';
      body.append(gallery);
    }
    const link = document.createElement('a');
    link.href = block.src + (block.src.startsWith('assets/post-') ? '?rev=48693b5' : '');
    image.src = block.src.replace('assets/', 'thumbs/') + '.webp';
    image.alt = post.date + ' 的微博配图 ' + (++number);
    image.width = image.height = 320;
    if (block.src.endsWith('.gif')) link.className = 'gif';
    link.append(image);
    gallery.append(link);
  }
  const source = item.querySelector('.source');
  const related = item.querySelector('.related');
  for (const entry of post.links) {
    if (entry.label === '原微博') {
      source.href = entry.url;
      continue;
    }
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.url;
    link.textContent = entry.label + ' ↗';
    li.append(link);
    related.append(li);
  }
  return item;
}

// Group the visible posts so a month jump always lands on a matching entry.
function showMonths(nav, entries) {
  nav.querySelector('.months')?.remove();
  const selected = nav.querySelector('a[aria-current]');
  if (!selected || !entries.length) return;
  const months = new Map();
  for (const entry of entries) {
    const month = entry.dataset.month;
    if (!months.has(month)) months.set(month, { first: entry, count: 0 });
    months.get(month).count++;
  }
  const group = document.createElement('div');
  group.className = 'months';
  for (const [month, { first, count }] of months) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = Number(month) + ' 月';
    const badge = document.createElement('small');
    badge.textContent = count;
    button.append(badge);
    button.setAttribute('aria-label', Number(month) + ' 月，' + count + ' 条');
    button.onclick = () => first.scrollIntoView({ block: 'start' });
    group.append(button);
  }
  selected.after(group);
}

function render() {
  const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = posts.filter(post => {
    if (!post.date.startsWith(year)) return false;
    if (images.checked && !post.blocks.some(isPhoto)) return false;
    if (!terms.length) return true;
    const text = post.blocks.map(block => block.text ?? '').join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  rows.replaceChildren(...matches.map(makePost));
  showMonths(tabs, rows.children);
  form.querySelector('button').hidden = !q.value && !images.checked;
  statusText.textContent = matches.length ? matches.length + ' 条' : '无匹配结果';
}

function navigate() {
  const id = location.hash.slice(1);
  const target = posts.find(post => post.id === id);
  if (target && document.getElementById(id)) {
    document.getElementById(id).scrollIntoView();
    return;
  }
  if (target) {
    year = target.date.slice(0, 4);
    q.value = '';
    images.checked = false;
  } else {
    year = years.includes(id) ? id : years[0];
  }
  for (const tab of tabs.querySelectorAll('a')) {
    if (tab.hash === '#' + year) {
      tab.setAttribute('aria-current', 'page');
      tab.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    } else tab.removeAttribute('aria-current');
  }
  render();
  if (target) document.getElementById(id).scrollIntoView();
}

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const photo = photos[current];
  preview.alt = photo.firstElementChild.alt;
  preview.src = photo.href;
  document.querySelector('#original').href = photo.href;
  document.querySelector('#counter').textContent = (current + 1) + ' / ' + photos.length;
  for (const button of viewer.querySelectorAll('.controls button')) button.hidden = photos.length === 1;
}

rows.addEventListener('click', event => {
  const photo = event.target.closest('.gallery a');
  if (!photo || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  photos = [...photo.closest('article').querySelectorAll('.gallery a')];
  showPhoto(photos.indexOf(photo));
  viewer.showModal();
});
document.querySelector('#prev').onclick = () => showPhoto(current - 1);
document.querySelector('#next').onclick = () => showPhoto(current + 1);
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => {
  if (event.target === viewer || event.target.matches('.stage')) viewer.close();
};
viewer.onkeydown = event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
  if (event.key === 'ArrowRight') showPhoto(current + 1);
};
viewer.onclose = () => {
  preview.removeAttribute('src');
  photos = [];
};

let startTouch;
viewer.ontouchstart = event => {
  startTouch = event.touches.length === 1 ? event.touches[0] : null;
};
viewer.ontouchend = event => {
  if (!startTouch || photos.length < 2 || window.visualViewport?.scale > 1) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.5)) showPhoto(current + (dx < 0 ? 1 : -1));
};

if (!Array.isArray(posts)) {
  rows.textContent = '归档加载失败，请刷新页面。';
} else {
  for (const value of years) {
    const tab = document.createElement('a');
    tab.href = '#' + value;
    tab.textContent = value;
    const count = document.createElement('small');
    count.textContent = posts.filter(post => post.date.startsWith(value)).length;
    tab.append(count);
    tab.onclick = () => {
      if (matchMedia('(min-width: 960px)').matches) window.scrollTo(0, 0);
    };
    tabs.append(tab);
  }
  form.hidden = false;
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    q.value = '';
    images.checked = false;
    render();
  };
  q.oninput = event => { if (!event.isComposing) render(); };
  q.oncompositionend = render;
  images.onchange = render;
  window.addEventListener('hashchange', navigate);
  document.querySelector('#top').onclick = () => window.scrollTo(0, 0);
  navigate();
}
