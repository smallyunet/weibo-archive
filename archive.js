const pageSize = 20;
const posts = window.weiboArchive;
const form = document.querySelector('#filters');
const { q, year, images } = form.elements;
const rows = document.querySelector('#posts');
const template = document.querySelector('#post');
const status = document.querySelector('#results-status');
const pager = document.querySelector('#pages');
const previous = document.querySelector('#prev');
const next = document.querySelector('#next');
const archive = document.querySelector('#entries');
let page = 0;

function makePost(post) {
  const fragment = template.content.cloneNode(true);
  const item = fragment.querySelector('li');
  item.id = post.id;
  const time = item.querySelector('time');
  time.dateTime = post.date + 'T' + post.time + ':00';
  time.textContent = post.date + ' ' + post.time;
  const location = item.querySelector('.location');
  location.textContent = post.location ?? '';
  location.hidden = !post.location;
  item.querySelector('.permalink').href = '#' + post.id;
  const body = item.querySelector('.post-body');
  let pictureNumber = 0;
  for (const block of post.blocks) {
    if (block.type === 'text') {
      const paragraph = document.createElement('p');
      paragraph.textContent = block.text;
      body.append(paragraph);
      continue;
    }
    pictureNumber += 1;
    const figure = document.createElement('figure');
    const link = document.createElement('a');
    const image = document.createElement('img');
    link.href = block.src;
    link.target = '_blank';
    link.rel = 'noopener';
    image.src = block.src;
    image.width = block.width;
    image.height = block.height;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = post.date + ' 的微博配图 ' + pictureNumber;
    link.append(image);
    figure.append(link);
    body.append(figure);
  }
  const related = item.querySelector('.related');
  related.hidden = !post.links.length;
  for (const entry of post.links) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.url;
    link.textContent = entry.label + ' ↗';
    li.append(link);
    related.append(li);
  }
  return fragment;
}

function render(targetId) {
  const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = posts.filter(post => {
    if (year.value && !post.date.startsWith(year.value + '-')) return false;
    if (images.checked && !post.blocks.some(block => block.type === 'image')) return false;
    const text = post.blocks.map(block => block.text ?? '').join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (targetId) {
    const target = matches.findIndex(post => post.id === targetId);
    if (target >= 0) page = Math.floor(target / pageSize);
  }
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  page = Math.min(Math.max(0, page), pageCount - 1);
  const start = page * pageSize;
  rows.replaceChildren(...matches.slice(start, start + pageSize).map(makePost));
  status.textContent = matches.length
    ? '第 ' + (start + 1) + '–' + Math.min(start + pageSize, matches.length) + ' 条，共 ' + matches.length + ' 条'
    : '没有符合条件的微博';
  pager.hidden = pageCount <= 1;
  previous.disabled = page === 0;
  next.disabled = page === pageCount - 1;
  document.querySelector('#page-number').textContent = (page + 1) + ' / ' + pageCount;
  if (targetId) document.getElementById(targetId)?.scrollIntoView();
}

function resetPage() {
  page = 0;
  render();
}

function clearFilters() {
  q.value = '';
  year.value = '';
  images.checked = false;
  page = 0;
}

if (!Array.isArray(posts)) {
  status.textContent = '归档加载失败，请刷新页面。';
} else {
  const years = [...new Set(posts.map(post => post.date.slice(0, 4)))].sort().reverse();
  year.append(...years.map(value => new Option(value, value)));
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    resetPage();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    clearFilters();
    render();
  });
  q.addEventListener('input', event => {
    if (!event.isComposing) resetPage();
  });
  q.addEventListener('compositionend', resetPage);
  year.addEventListener('change', resetPage);
  images.addEventListener('change', resetPage);
  for (const [button, step] of [[previous, -1], [next, 1]]) {
    button.addEventListener('click', () => {
      page += step;
      render();
      archive.focus();
    });
  }
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (!/^post-\d{4}$/.test(id)) return;
    if (!document.getElementById(id)) {
      clearFilters();
      render(id);
    }
  });
  render(location.hash.slice(1));
}
