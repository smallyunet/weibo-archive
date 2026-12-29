const posts = window.weiboArchive;
const form = document.querySelector('#filters');
const { q, year, images } = form.elements;
const rows = document.querySelector('#posts');
const template = document.querySelector('#post');
const status = document.querySelector('#results-status');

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
    // New media paths may still have cached 404 responses from the initial deployment.
    const src = block.src.startsWith('assets/post-') ? block.src + '?rev=48693b5' : block.src;
    link.href = src;
    link.target = '_blank';
    link.rel = 'noopener';
    image.src = src;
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
  // Small emoji and link icons in older posts are not photographs.
  const matches = posts.filter(post => {
    if (year.value && !post.date.startsWith(year.value + '-')) return false;
    if (images.checked && !post.blocks.some(block => block.type === 'image' && block.width > 60)) return false;
    const text = post.blocks.map(block => block.text ?? '').join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  rows.replaceChildren(...matches.map(makePost));
  status.textContent = matches.length ? '共 ' + matches.length + ' 条' : '没有符合条件的微博';
  if (targetId) document.getElementById(targetId)?.scrollIntoView();
}

function clearFilters() {
  q.value = '';
  year.value = '';
  images.checked = false;
}

if (!Array.isArray(posts)) {
  status.textContent = '归档加载失败，请刷新页面。';
} else {
  const years = [...new Set(posts.map(post => post.date.slice(0, 4)))].sort().reverse();
  year.append(...years.map(value => new Option(value, value)));
  form.closest('.filter-panel').hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    render();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    clearFilters();
    render();
  });
  q.addEventListener('input', event => {
    if (!event.isComposing) render();
  });
  q.addEventListener('compositionend', () => render());
  year.addEventListener('change', () => render());
  images.addEventListener('change', () => render());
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
