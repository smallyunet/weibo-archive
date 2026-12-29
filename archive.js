const posts = window.weiboArchive;
const form = document.querySelector('#filters');
const { q, images } = form.elements;
const rows = document.querySelector('#posts');
const template = document.querySelector('#post');
const statusText = document.querySelector('#results-status');
const tabs = document.querySelector('#years');
const viewer = document.querySelector('#viewer');
const preview = viewer.querySelector('img');
let year = '';
let photos = [];
let current = 0;

// Older archives include small emoji and link icons.
const isPhoto = block => block.type === 'image' && block.width > 60;

function makePost(post) {
  const item = template.content.firstElementChild.cloneNode(true);
  item.id = post.id;
  const time = item.querySelector('time');
  time.dateTime = post.date + 'T' + post.time + ':00+08:00';
  time.textContent = post.date.replaceAll('-', '.') + '　' + post.time;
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

function render() {
  const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = posts.filter(post => {
    if (year && !post.date.startsWith(year)) return false;
    if (images.checked && !post.blocks.some(isPhoto)) return false;
    if (!terms.length) return true;
    const text = post.blocks.map(block => block.text ?? '').join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  rows.replaceChildren(...matches.map(makePost));
  form.querySelector('button').hidden = !year && !q.value && !images.checked;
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
    year = /^20\d\d$/.test(id) ? id : '';
  }
  for (const tab of tabs.children) {
    if (tab.hash === '#' + (year || 'all')) {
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
  const years = [...new Set(posts.map(post => post.date.slice(0, 4)))].sort().reverse();
  for (const value of ['all', ...years]) {
    const tab = document.createElement('a');
    tab.href = '#' + value;
    tab.textContent = value === 'all' ? '全部' : value;
    tabs.append(tab);
  }
  form.hidden = false;
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    q.value = '';
    images.checked = false;
    history.replaceState(null, '', '#all');
    navigate();
  };
  q.oninput = event => { if (!event.isComposing) render(); };
  q.oncompositionend = render;
  images.onchange = render;
  window.addEventListener('hashchange', navigate);
  document.querySelector('#top').onclick = () => window.scrollTo(0, 0);
  navigate();
}
