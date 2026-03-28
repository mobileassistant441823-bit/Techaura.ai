/* ══════════════════════════════════════
   TECHAURA.AI — script.js
   Full functionality: routing, posts, admin,
   search, filter, CSV export, likes, views
══════════════════════════════════════ */

'use strict';

// ── State ──
let allPosts = [];
let siteData = {};
let currentPage = 'home';
let adminLoggedIn = false;
const ADMIN_PASS = 'techaura2025'; // Change this!

// ── Init ──
window.addEventListener('load', async () => {
  await loadPosts();
  initTheme();
  initNav();
  initParticles();
  initScrollBehavior();
  setTimeout(() => {
    document.getElementById('loader').classList.add('out');
    navigate('home');
    initScrollReveal();
  }, 2000);
});

// ── Load Posts from JSON ──
async function loadPosts() {
  try {
    const res = await fetch('posts.json');
    const data = await res.json();
    allPosts = data.posts || [];
    siteData = data.site || {};
    // Merge localStorage overrides (likes/views from user interactions)
    allPosts = allPosts.map(p => {
      const saved = getPostData(p.id);
      return {
        ...p,
        views: saved.views !== undefined ? saved.views : p.views,
        likes: saved.likes !== undefined ? saved.likes : p.likes,
        liked: saved.liked || false
      };
    });
    // Check for local-only posts (added via admin)
    const localPosts = getLocalPosts();
    allPosts = [...allPosts, ...localPosts];
    updateSiteStats();
  } catch (e) {
    console.log('Using embedded data');
    allPosts = getEmbeddedPosts();
    updateSiteStats();
  }
}

// ── LocalStorage Helpers ──
function getPostData(id) {
  try { return JSON.parse(localStorage.getItem(`ta_post_${id}`)) || {}; }
  catch { return {}; }
}
function savePostData(id, data) {
  localStorage.setItem(`ta_post_${id}`, JSON.stringify(data));
}
function getLocalPosts() {
  try { return JSON.parse(localStorage.getItem('ta_local_posts')) || []; }
  catch { return []; }
}
function saveLocalPosts(posts) {
  localStorage.setItem('ta_local_posts', JSON.stringify(posts));
}
function updateSiteStats() {
  const total = allPosts.length;
  const el = document.getElementById('totalPosts');
  if (el) el.textContent = total + '+';
  const artC = allPosts.filter(p => p.category === 'AI Art').length;
  const toolsC = allPosts.filter(p => p.category === 'AI Tools').length;
  const insightsC = allPosts.filter(p => p.category === 'AI Insights').length;
  const ac = document.getElementById('artCount');
  const tc = document.getElementById('toolsCount');
  const ic = document.getElementById('insightsCount');
  if (ac) ac.textContent = artC + ' posts';
  if (tc) tc.textContent = toolsC + ' posts';
  if (ic) ic.textContent = insightsC + ' posts';
}

// ── Theme ──
let isDark = true;
function initTheme() {
  const saved = localStorage.getItem('ta_theme') || 'dark';
  isDark = saved === 'dark';
  applyTheme();
  document.getElementById('themeToggle').addEventListener('click', () => {
    isDark = !isDark;
    applyTheme();
    localStorage.setItem('ta_theme', isDark ? 'dark' : 'light');
  });
}
function applyTheme() {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.getElementById('themeToggle').textContent = isDark ? '☀' : '🌙';
}

// ── Router ──
const PAGES = ['home','gallery','blog','about','contact','admin'];
function navigate(pageId, opts = {}) {
  if (!PAGES.includes(pageId)) return;
  PAGES.forEach(p => {
    const el = document.getElementById(`page-${p}`);
    if (el) el.classList.remove('active');
  });
  const target = document.getElementById(`page-${pageId}`);
  if (target) { target.classList.add('active'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  currentPage = pageId;
  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.page === pageId);
  });
  const footer = document.querySelector('.site-footer');
  footer.style.display = pageId === 'admin' ? 'none' : 'block';
  closeMobileMenu();
  closeThreeDot();
  // Render page content
  if (pageId === 'home') renderHome();
  if (pageId === 'gallery') renderGallery(opts.cat || 'All', opts.search || '');
  if (pageId === 'blog') renderBlog();
  if (pageId === 'admin') initAdmin();
  setTimeout(initScrollReveal, 100);
}
// Handle [data-page] links
document.addEventListener('click', e => {
  const link = e.target.closest('[data-page]');
  if (link && link.dataset.page) {
    e.preventDefault();
    navigate(link.dataset.page);
  }
});
function navigateTo(page, cat) {
  navigate(page, { cat });
}
function triggerSearch() {
  const q = document.getElementById('navSearch').value.trim();
  if (q) navigate('gallery', { search: q });
}
document.getElementById('navSearch')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') triggerSearch();
});

// ── Nav ──
function initNav() {
  // Hamburger
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('hamburger').classList.toggle('open');
    document.getElementById('navLinks').classList.toggle('mob-open');
  });
  // 3-dot
  document.getElementById('threeDotBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    document.getElementById('threeDotMenu').classList.toggle('open');
  });
  document.addEventListener('click', closeThreeDot);
}
function closeMobileMenu() {
  document.getElementById('hamburger').classList.remove('open');
  document.getElementById('navLinks').classList.remove('mob-open');
}
function closeThreeDot() {
  document.getElementById('threeDotMenu')?.classList.remove('open');
}
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  nav.style.background = window.scrollY > 40
    ? (isDark ? 'rgba(5,8,16,.98)' : 'rgba(240,244,255,.98)')
    : '';
  document.getElementById('scrollTopBtn').classList.toggle('show', window.scrollY > 500);
});

// ── Particles ──
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const colors = ['#00d4ff', '#7b5ea7', '#a855f7', '#00c864'];
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 3 + 1;
    p.style.cssText = `
      width:${size}px;height:${size}px;
      left:${Math.random()*100}%;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      animation-duration:${Math.random()*15+10}s;
      animation-delay:-${Math.random()*15}s;
    `;
    container.appendChild(p);
  }
}

// ── Scroll Reveal ──
function initScrollReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.style.opacity='1'; e.target.style.transform='none'; obs.unobserve(e.target); } });
  }, { threshold: 0.08 });
  document.querySelectorAll('.post-card,.cat-card,.ta-card,.bc-card,.blog-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    el.style.transition = 'opacity .5s ease,transform .5s ease';
    obs.observe(el);
  });
}

// ── Render: HOME ──
function renderHome() {
  renderTrending();
  renderFeatured();
  updateSiteStats();
}
function renderTrending() {
  const grid = document.getElementById('trendingGrid');
  if (!grid) return;
  const trending = allPosts.filter(p => p.trending).slice(0, 3);
  grid.innerHTML = trending.map(p => postCardHTML(p, '220px')).join('');
}
function renderFeatured() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  const featured = allPosts.filter(p => p.featured).slice(0, 3);
  grid.innerHTML = featured.map((p, i) => postCardHTML(p, i === 0 ? '300px' : '200px')).join('');
}

// ── Post Card HTML ──
function postCardHTML(p, imgH = '220px') {
  const catClass = {
    'AI Art': 'cat-ai-art',
    'AI Tools': 'cat-ai-tools',
    'AI Insights': 'cat-ai-insights'
  }[p.category] || 'cat-ai-art';
  const tags = Array.isArray(p.tags) ? p.tags : (p.tags || '').split(',');
  const tagHtml = tags.slice(0, 3).map(t => `<span class="pc-tag">${t.trim()}</span>`).join('');
  const views = formatNum(p.views || 0);
  const likes = formatNum(p.likes || 0);
  const likedClass = p.liked ? 'liked' : '';
  const dlBtn = p.download_url ? `<button class="pob-btn dl" onclick="event.stopPropagation();downloadPost(${p.id})">⬇ Download</button>` : '';
  const affBtn = p.affiliate_link ? `<button class="pob-btn" onclick="event.stopPropagation();openAffiliate(${p.id})">🔗 Visit Tool</button>` : '';
  return `
  <div class="post-card" onclick="openPost(${p.id})">
    <div class="pc-img" style="height:auto;">
      <img src="${p.thumbnail || p.image_url}" alt="${p.title}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\'pc-img-placeholder\\'>🎨</div>'"/>
      <div class="pc-overlay"></div>
      <div class="pc-overlay-btns">
        <button class="pob-btn" onclick="event.stopPropagation();openPost(${p.id})">👁 View</button>
        ${dlBtn}${affBtn}
      </div>
      <span class="pc-cat-badge ${catClass}">${p.category}</span>
      ${p.trending ? '<span class="pc-trending-badge">🔥 Trending</span>' : ''}
    </div>
    <div class="pc-body">
      <h3>${p.title}</h3>
      <p>${p.description}</p>
      <div class="pc-footer">
        <div class="pc-stats">
          <span class="pc-stat">👁 ${views}</span>
          <span class="pc-stat ${likedClass}" onclick="event.stopPropagation();likePost(${p.id},this)">♥ ${likes}</span>
        </div>
        <div class="pc-tags">${tagHtml}</div>
      </div>
    </div>
  </div>`;
}

// ── Render: GALLERY ──
function renderGallery(cat = 'All', search = '') {
  const grid = document.getElementById('galleryGrid');
  const noRes = document.getElementById('noResults');
  if (!grid) return;
  let posts = [...allPosts];
  if (cat !== 'All') posts = posts.filter(p => p.category === cat);
  if (search) posts = posts.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase()) ||
    (p.tags || []).join(' ').toLowerCase().includes(search.toLowerCase())
  );
  const sort = document.getElementById('gallerySort')?.value || 'date';
  if (sort === 'views') posts.sort((a, b) => (b.views || 0) - (a.views || 0));
  else if (sort === 'likes') posts.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  else posts.sort((a, b) => new Date(b.date) - new Date(a.date));
  if (posts.length === 0) {
    grid.innerHTML = '';
    noRes.classList.remove('hidden');
  } else {
    noRes.classList.add('hidden');
    grid.innerHTML = posts.map(p => `<div class="masonry-item">${postCardHTML(p, '220px')}</div>`).join('');
  }
  // Update filter tabs
  document.querySelectorAll('#galleryFilter .f-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });
  // Setup filter tabs
  document.querySelectorAll('#galleryFilter .f-tab').forEach(btn => {
    btn.onclick = () => renderGallery(btn.dataset.cat, document.getElementById('gallerySearch')?.value || '');
  });
  // Setup search + sort
  document.getElementById('gallerySearch')?.addEventListener('input', function() {
    renderGallery(cat, this.value);
  });
  document.getElementById('gallerySort')?.addEventListener('change', function() {
    renderGallery(cat, document.getElementById('gallerySearch')?.value || '');
  });
}

// ── Render: BLOG ──
function renderBlog() {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;
  const renderBlogPosts = (cat = 'all') => {
    let posts = cat === 'all' ? allPosts : allPosts.filter(p => p.category === cat);
    grid.innerHTML = posts.map(p => {
      const catClass = { 'AI Art': 'cat-ai-art', 'AI Tools': 'cat-ai-tools', 'AI Insights': 'cat-ai-insights' }[p.category] || '';
      return `
      <div class="blog-card ${p.category === cat || cat === 'all' ? '' : 'hidden'}" onclick="openPost(${p.id})">
        <div class="bc-img">
          <img src="${p.thumbnail || p.image_url}" alt="${p.title}" loading="lazy" onerror="this.src='https://picsum.photos/seed/${p.id}/180/160'"/>
        </div>
        <div class="bc-body">
          <span class="bc-cat">${p.category}</span>
          <h3>${p.title}</h3>
          <p>${p.description}</p>
          <div class="bc-meta">
            <span>👁 ${formatNum(p.views || 0)}</span>
            <span>·</span>
            <span>♥ ${formatNum(p.likes || 0)}</span>
            <span>·</span>
            <span>${p.date}</span>
          </div>
        </div>
      </div>`;
    }).join('');
  };
  renderBlogPosts('all');
  document.querySelectorAll('#page-blog .f-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#page-blog .f-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderBlogPosts(btn.dataset.blog === 'all' ? 'all' : btn.dataset.blog);
    });
  });
}

// ── Open Post Modal ──
function openPost(id) {
  const post = allPosts.find(p => p.id == id);
  if (!post) return;
  // Increment view
  post.views = (post.views || 0) + 1;
  const saved = getPostData(id);
  savePostData(id, { ...saved, views: post.views });
  const tags = Array.isArray(post.tags) ? post.tags : (post.tags || '').split(',');
  const tagHtml = tags.map(t => `<span class="modal-tag">${t.trim()}</span>`).join('');
  const dlBtn = post.download_url ? `<a href="${post.download_url}" target="_blank" class="btn-primary" onclick="downloadPost(${id})">⬇ Download Free</a>` : '';
  const affBtn = post.affiliate_link ? `<a href="${post.affiliate_link}" target="_blank" rel="noopener" class="btn-outline">🔗 Visit Tool →</a>` : '';
  const gumBtn = post.gumroad_link ? `<a href="${post.gumroad_link}" target="_blank" rel="noopener" class="btn-primary">🛍 Buy on Gumroad</a>` : '';
  const likedClass = post.liked ? 'liked' : '';
  document.getElementById('postModalBody').innerHTML = `
    <img class="modal-img" src="${post.image_url}" alt="${post.title}" loading="lazy" onerror="this.style.display='none'"/>
    <div class="modal-body">
      <div class="modal-cat-badge">${post.category}</div>
      <h2 class="modal-title">${post.title}</h2>
      <p class="modal-desc">${post.description}</p>
      <div class="modal-tags">${tagHtml}</div>
      <div class="modal-stats">
        <span class="modal-stat">👁 ${formatNum(post.views)} views</span>
        <span class="modal-stat ${likedClass}" id="likeBtn_${id}" onclick="likePostModal(${id})">♥ <span id="likeCount_${id}">${formatNum(post.likes || 0)}</span> likes</span>
        <span class="modal-stat">📅 ${post.date}</span>
      </div>
      <div class="modal-actions">${dlBtn}${affBtn}${gumBtn}</div>
      <div class="modal-share-btns">
        <button class="msb-btn" onclick="sharePinterest(${id})">📌 Pin to Pinterest</button>
        <button class="msb-btn" onclick="shareTwitter(${id})">🐦 Tweet</button>
        <button class="msb-btn" onclick="copyLink(${id})">🔗 Copy Link</button>
      </div>
    </div>`;
  document.getElementById('postModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  // Update SEO
  document.title = `${post.seo_title || post.title} — TechAura.ai`;
}
function closePostModal(e) {
  if (e.target === document.getElementById('postModal')) closeModal();
}
function closeModal() {
  document.getElementById('postModal').classList.remove('open');
  document.body.style.overflow = '';
  document.title = 'TechAura.ai — Daily AI Art, Insights & Tools';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ── Like ──
function likePost(id, el) {
  const post = allPosts.find(p => p.id == id);
  if (!post) return;
  const saved = getPostData(id);
  if (saved.liked) {
    post.likes = Math.max(0, (post.likes || 0) - 1);
    post.liked = false;
    savePostData(id, { ...saved, liked: false, likes: post.likes });
    el.classList.remove('liked');
    el.textContent = `♥ ${formatNum(post.likes)}`;
  } else {
    post.likes = (post.likes || 0) + 1;
    post.liked = true;
    savePostData(id, { ...saved, liked: true, likes: post.likes });
    el.classList.add('liked');
    el.textContent = `♥ ${formatNum(post.likes)}`;
    showToast('❤️ Liked!');
  }
}
function likePostModal(id) {
  const post = allPosts.find(p => p.id == id);
  if (!post) return;
  const saved = getPostData(id);
  const btn = document.getElementById(`likeBtn_${id}`);
  const cnt = document.getElementById(`likeCount_${id}`);
  if (saved.liked) {
    post.likes = Math.max(0, (post.likes || 0) - 1);
    post.liked = false;
    savePostData(id, { ...saved, liked: false, likes: post.likes });
    btn?.classList.remove('liked');
  } else {
    post.likes = (post.likes || 0) + 1;
    post.liked = true;
    savePostData(id, { ...saved, liked: true, likes: post.likes });
    btn?.classList.add('liked');
    showToast('❤️ Liked!');
  }
  if (cnt) cnt.textContent = formatNum(post.likes);
}

// ── Download ──
function downloadPost(id) {
  const post = allPosts.find(p => p.id == id);
  if (post?.download_url) {
    window.open(post.download_url, '_blank');
    showToast('⬇️ Download started!');
  }
}
function openAffiliate(id) {
  const post = allPosts.find(p => p.id == id);
  if (post?.affiliate_link) {
    window.open(post.affiliate_link, '_blank', 'noopener');
    showToast('🔗 Opening tool...');
  }
}

// ── Share ──
function sharePinterest(id) {
  const post = allPosts.find(p => p.id == id);
  if (!post) return;
  const url = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent('https://techaura.ai')}&media=${encodeURIComponent(post.image_url)}&description=${encodeURIComponent(post.title + ' ' + (post.tags || []).join(' '))}`;
  window.open(url, '_blank', 'noopener');
  showToast('📌 Opening Pinterest...');
}
function shareTwitter(id) {
  const post = allPosts.find(p => p.id == id);
  if (!post) return;
  const text = `${post.title} — via @techauraaai\nhttps://techaura.ai\n${(post.tags || []).slice(0, 3).join(' ')}`;
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  showToast('🐦 Opening Twitter...');
}
function copyLink(id) {
  navigator.clipboard.writeText(`https://techaura.ai/?post=${id}`).then(() => showToast('🔗 Link copied!'));
}

// ── Pinterest CSV Export ──
function exportCSV() {
  const headers = ['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords'];
  const rows = allPosts.map(p => [
    `"${p.title}"`,
    `"${p.image_url}"`,
    `"${p.pinterest_board || 'TechAura AI'}"`,
    `"${p.thumbnail || p.image_url}"`,
    `"${p.description.replace(/"/g, "'")}"`,
    `"https://techaura.ai/?post=${p.id}"`,
    `"${p.date}"`,
    `"${Array.isArray(p.tags) ? p.tags.join(' ') : p.tags}"`
  ]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'TechAura_Pinterest_Bulk_Upload.csv';
  a.click(); URL.revokeObjectURL(url);
  showToast('📌 CSV exported for Pinterest!');
  // Show preview
  const preview = document.getElementById('csvPreview');
  if (preview) {
    preview.classList.remove('hidden');
    preview.textContent = [headers, ...rows.slice(0, 3)].map(r => r.join(',')).join('\n') + '\n...';
  }
}

// ── CSV Import (Bulk) ──
function importCSV() {
  const raw = document.getElementById('csvInput')?.value.trim();
  if (!raw) { showToast('⚠️ Paste CSV data first!'); return; }
  const lines = raw.split('\n').filter(l => l.trim());
  let imported = 0;
  lines.forEach((line, i) => {
    if (i === 0 && line.toLowerCase().includes('title')) return; // skip header
    const parts = line.split(',').map(s => s.replace(/^"|"$/g, '').trim());
    if (parts.length < 2) return;
    const newPost = {
      id: Date.now() + i,
      title: parts[0] || 'Untitled',
      image_url: parts[1] || '',
      pinterest_board: parts[2] || 'TechAura AI',
      thumbnail: parts[3] || parts[1] || '',
      description: parts[4] || '',
      affiliate_link: parts[5] || '',
      date: parts[6] || new Date().toISOString().split('T')[0],
      tags: (parts[7] || '').split(' ').filter(Boolean),
      category: 'AI Art',
      views: 0, likes: 0,
      featured: false, trending: false,
      seo_title: parts[0],
      seo_description: parts[4]?.substring(0, 155) || ''
    };
    const local = getLocalPosts();
    local.push(newPost);
    saveLocalPosts(local);
    allPosts.push(newPost);
    imported++;
  });
  showToast(`✅ ${imported} posts imported!`);
  renderAdminPosts();
}

// ── Newsletter ──
function subscribeNewsletter(e) {
  e.preventDefault();
  const form = e.target;
  const email = form.querySelector('input[type="email"]').value;
  const saved = JSON.parse(localStorage.getItem('ta_subscribers') || '[]');
  if (!saved.includes(email)) {
    saved.push(email);
    localStorage.setItem('ta_subscribers', JSON.stringify(saved));
  }
  form.reset();
  showToast('📧 Subscribed! Welcome to TechAura.ai!');
}

// ── Contact Form ──
document.getElementById('contactForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  if (validateForm(this)) {
    this.reset();
    document.getElementById('contactSuccess').style.display = 'block';
    showToast('✅ Message sent!');
    setTimeout(() => document.getElementById('contactSuccess').style.display = 'none', 5000);
  }
});
function validateForm(form) {
  let ok = true;
  form.querySelectorAll('input,select,textarea').forEach(f => {
    const err = f.nextElementSibling;
    if (err?.classList.contains('ferr')) { err.textContent = ''; f.classList.remove('err'); }
    if (f.required && !f.value.trim()) {
      if (err) err.textContent = 'Required.';
      f.classList.add('err'); ok = false;
    } else if (f.type === 'email' && f.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value)) {
      if (err) err.textContent = 'Invalid email.';
      f.classList.add('err'); ok = false;
    }
  });
  return ok;
}

// ── ADMIN ──
function initAdmin() {
  const isLoggedIn = sessionStorage.getItem('ta_admin') === '1';
  if (isLoggedIn) { showAdminPanel(); }
  else { document.getElementById('adminLogin').classList.remove('hidden'); document.getElementById('adminPanel').classList.add('hidden'); }
}
function adminLogin(e) {
  e.preventDefault();
  const pass = document.getElementById('adminPass').value;
  if (pass === ADMIN_PASS) {
    sessionStorage.setItem('ta_admin', '1');
    adminLoggedIn = true;
    showAdminPanel();
  } else {
    document.getElementById('loginError').classList.remove('hidden');
    document.getElementById('adminPass').value = '';
  }
}
function showAdminPanel() {
  document.getElementById('adminLogin').classList.add('hidden');
  document.getElementById('adminPanel').classList.remove('hidden');
  updateAdminStats();
  renderAdminPosts();
}
function adminLogout() {
  sessionStorage.removeItem('ta_admin');
  adminLoggedIn = false;
  navigate('home');
}
function updateAdminStats() {
  document.getElementById('adminTotalPosts').textContent = allPosts.length + ' Posts';
  document.getElementById('adminTotalViews').textContent = formatNum(allPosts.reduce((s, p) => s + (p.views || 0), 0)) + ' Views';
  document.getElementById('adminTotalLikes').textContent = formatNum(allPosts.reduce((s, p) => s + (p.likes || 0), 0)) + ' Likes';
}
function renderAdminPosts(filter = '') {
  const list = document.getElementById('adminPostsList');
  if (!list) return;
  let posts = filter ? allPosts.filter(p => p.title.toLowerCase().includes(filter.toLowerCase())) : allPosts;
  list.innerHTML = posts.map(p => `
    <div class="admin-post-row">
      <img class="apr-thumb" src="${p.thumbnail || p.image_url}" alt="${p.title}" onerror="this.src='https://picsum.photos/seed/${p.id}/48/48'"/>
      <div class="apr-info">
        <strong>${p.title}</strong>
        <span>${p.category} · 👁 ${formatNum(p.views||0)} · ♥ ${formatNum(p.likes||0)} · ${p.date}</span>
      </div>
      <div class="apr-actions">
        <button class="apr-btn edit" onclick="editPost(${p.id})">✏ Edit</button>
        <button class="apr-btn del" onclick="deletePost(${p.id})">🗑 Delete</button>
      </div>
    </div>`).join('');
}
function filterAdminPosts(val) { renderAdminPosts(val); }
function savePost(e) {
  e.preventDefault();
  const title = document.getElementById('pTitle').value.trim();
  const desc = document.getElementById('pDesc').value.trim();
  const img = document.getElementById('pImage').value.trim();
  if (!title || !desc || !img) { showToast('⚠️ Fill required fields!'); return; }
  const editId = document.getElementById('editId').value;
  const tags = document.getElementById('pTags').value.split(',').map(t => t.trim()).filter(Boolean);
  const post = {
    id: editId ? parseInt(editId) : Date.now(),
    title, description: desc,
    image_url: img,
    thumbnail: document.getElementById('pThumb').value.trim() || img,
    category: document.getElementById('pCategory').value,
    tags,
    download_url: document.getElementById('pDownload').value.trim(),
    affiliate_link: document.getElementById('pAffiliate').value.trim(),
    gumroad_link: document.getElementById('pGumroad').value.trim(),
    pinterest_board: document.getElementById('pBoard').value.trim() || 'TechAura AI',
    seo_description: document.getElementById('pSeoDesc').value.trim(),
    featured: document.getElementById('pFeatured').checked,
    trending: document.getElementById('pTrending').checked,
    date: new Date().toISOString().split('T')[0],
    views: 0, likes: 0
  };
  if (editId) {
    const idx = allPosts.findIndex(p => p.id == editId);
    if (idx >= 0) allPosts[idx] = { ...allPosts[idx], ...post };
    // Update local
    const local = getLocalPosts();
    const li = local.findIndex(p => p.id == editId);
    if (li >= 0) { local[li] = post; saveLocalPosts(local); }
    showToast('✅ Post updated!');
  } else {
    allPosts.unshift(post);
    const local = getLocalPosts();
    local.unshift(post);
    saveLocalPosts(local);
    showToast('✅ Post added!');
  }
  clearForm();
  renderAdminPosts();
  updateAdminStats();
}
function editPost(id) {
  const p = allPosts.find(post => post.id == id);
  if (!p) return;
  document.getElementById('editId').value = p.id;
  document.getElementById('pTitle').value = p.title;
  document.getElementById('pDesc').value = p.description;
  document.getElementById('pImage').value = p.image_url;
  document.getElementById('pThumb').value = p.thumbnail || '';
  document.getElementById('pCategory').value = p.category;
  document.getElementById('pTags').value = Array.isArray(p.tags) ? p.tags.join(', ') : (p.tags || '');
  document.getElementById('pDownload').value = p.download_url || '';
  document.getElementById('pAffiliate').value = p.affiliate_link || '';
  document.getElementById('pGumroad').value = p.gumroad_link || '';
  document.getElementById('pBoard').value = p.pinterest_board || '';
  document.getElementById('pSeoDesc').value = p.seo_description || '';
  document.getElementById('pFeatured').checked = p.featured || false;
  document.getElementById('pTrending').checked = p.trending || false;
  document.getElementById('formTitle').textContent = '✏️ Edit Post';
  document.querySelector('.admin-card').scrollIntoView({ behavior: 'smooth' });
}
function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  allPosts = allPosts.filter(p => p.id != id);
  const local = getLocalPosts().filter(p => p.id != id);
  saveLocalPosts(local);
  renderAdminPosts();
  updateAdminStats();
  showToast('🗑 Post deleted!');
}
function clearForm() {
  document.getElementById('postForm').reset();
  document.getElementById('editId').value = '';
  document.getElementById('formTitle').textContent = '➕ Add New Post';
}

// ── Scroll Behavior ──
function initScrollBehavior() {
  window.addEventListener('scroll', () => {
    document.getElementById('scrollTopBtn').classList.toggle('show', window.scrollY > 500);
  });
}

// ── Helpers ──
function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toString();
}
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── Embedded fallback data ──
function getEmbeddedPosts() {
  return [
    { id:1, title:'Neural Dreams — AI Art Series', description:'Breathtaking neural network patterns and dreamlike landscapes created by AI.', image_url:'https://picsum.photos/seed/ai001/800/1000', thumbnail:'https://picsum.photos/seed/ai001/400/500', category:'AI Art', tags:['#AIArt','#NeuralArt','#TechAura'], pinterest_board:'AI Art', download_url:'https://picsum.photos/seed/ai001/1920/2400', affiliate_link:'', gumroad_link:'', views:2847, likes:412, featured:true, trending:true, date:'2025-01-17', seo_title:'Neural Dreams AI Art', seo_description:'AI-generated neural art.' },
    { id:2, title:'Cyberpunk City 2087', description:'Dystopian future cityscape imagined entirely by AI. Neon lights and megastructures.', image_url:'https://picsum.photos/seed/ai002/800/1000', thumbnail:'https://picsum.photos/seed/ai002/400/500', category:'AI Art', tags:['#Cyberpunk','#AIArt','#TechAura'], pinterest_board:'AI Art', download_url:'https://picsum.photos/seed/ai002/1920/2400', affiliate_link:'', gumroad_link:'', views:1923, likes:287, featured:true, trending:true, date:'2025-01-16', seo_title:'Cyberpunk City AI Art', seo_description:'AI cyberpunk cityscape.' },
    { id:3, title:'Top 10 AI Tools 2025', description:'From ChatGPT to Midjourney — the 10 AI tools reshaping how we work and create.', image_url:'https://picsum.photos/seed/ai003/800/600', thumbnail:'https://picsum.photos/seed/ai003/400/300', category:'AI Tools', tags:['#AITools','#ChatGPT','#TechAura'], pinterest_board:'AI Tools', download_url:'', affiliate_link:'https://chat.openai.com', gumroad_link:'', views:5621, likes:891, featured:true, trending:true, date:'2025-01-15', seo_title:'Top 10 AI Tools 2025', seo_description:'Best AI tools of 2025.' },
  ];
}
