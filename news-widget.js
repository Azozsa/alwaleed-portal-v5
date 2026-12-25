(function () {
  const SUPABASE_URL = 'https://bmgqejwpxklxacxjaodj.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_AL23kOXBSECrUoteo-_Slg_n8BEhssb';

  const scriptEl = document.currentScript || document.querySelector('script[data-site-id]');
  const container = document.getElementById('alw-news-container');
  const SITE_ID = (scriptEl && scriptEl.getAttribute('data-site-id')) || (container && container.getAttribute('data-site-id'));
  if (!SITE_ID || !container) return;

  let currentLang = 'ar';
  let postsCache = [];
  let sb = null;

  const style = document.createElement('style');
  style.textContent =
    '.alw-nw-wrap{max-width:1100px;margin:28px auto;padding:0 14px;font-family:"Cairo",system-ui,sans-serif;direction:rtl}' +
    '.alw-nw-wrap.en{direction:ltr;text-align:left}' +
    '.alw-nw-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;flex-wrap:wrap;gap:10px}' +
    '.alw-nw-title{margin:0;font-size:22px;color:#066341;font-weight:800}' +
    '.alw-lang-toggle{background:#066341;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer;font-weight:700;font-family:inherit}' +
    '.alw-nw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px}' +
    '.alw-nw-card{background:#fff;border:1px solid #dde5e0;border-radius:16px;overflow:hidden;cursor:pointer;transition:.2s;box-shadow:0 6px 18px rgba(0,0,0,.05)}' +
    '.alw-nw-card:hover{transform:translateY(-3px);border-color:#066341}' +
    '.alw-nw-card img{width:100%;height:180px;object-fit:cover;display:block}' +
    '.alw-nw-body{padding:14px 16px}' +
    '.alw-nw-body h3{margin:0 0 8px;font-size:16px;color:#1c2b24;line-height:1.5}' +
    '.alw-nw-body p{margin:0;font-size:13px;color:#5d6e65;line-height:1.6}' +
    '.alw-full-article{background:#fff;border:1px solid #dde5e0;border-radius:18px;padding:26px;box-shadow:0 10px 28px rgba(0,0,0,.06)}' +
    '.alw-full-article img{max-width:100%;border-radius:14px;margin:14px 0}' +
    '.alw-back-list{background:#eef4f1;color:#066341;border:1px solid #cde0d5;border-radius:8px;padding:8px 16px;cursor:pointer;font-weight:700;margin-bottom:14px;font-family:inherit}';
  document.head.appendChild(style);

  function setSeoMeta(title, desc, keywords) {
    document.title = title;
    let md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = desc || '';
    let mk = document.querySelector('meta[name="keywords"]');
    if (!mk) { mk = document.createElement('meta'); mk.name = 'keywords'; document.head.appendChild(mk); }
    mk.content = keywords || '';
  }

  async function logAnalytics(eventType, postId) {
    try {
      await sb.from('site_analytics').insert([{ site_id: SITE_ID, post_id: postId || null, event_type: eventType, page_path: location.pathname + location.search }]);
      if (postId) {
        const p = postsCache.find(function (x) { return x.id === postId; });
        if (p) await sb.from('site_posts').update({ views_count: (p.views_count || 0) + 1 }).eq('id', postId);
      }
    } catch (_) {}
  }

  function renderList() {
    const isEn = currentLang === 'en';
    container.innerHTML =
      '<div class="alw-nw-wrap ' + (isEn ? 'en' : '') + '">' +
        '<div class="alw-nw-head">' +
          '<h2 class="alw-nw-title">' + (isEn ? 'Latest News & Guides' : 'أحدث الأخبار والأدلة') + '</h2>' +
          '<button class="alw-lang-toggle" id="alwLangBtn">' + (isEn ? 'العربية' : 'English') + '</button>' +
        '</div>' +
        '<div class="alw-nw-grid" id="alwGrid"></div>' +
      '</div>';
    document.getElementById('alwLangBtn').onclick = function () { currentLang = isEn ? 'ar' : 'en'; renderList(); };
    const grid = document.getElementById('alwGrid');
    postsCache.forEach(function (p) {
      const card = document.createElement('div');
      card.className = 'alw-nw-card';
      card.onclick = function () { openPost(p); };
      card.innerHTML =
        (p.image_url ? '<img src="' + p.image_url + '" alt="' + (isEn ? p.title_en : p.title_ar) + '" loading="lazy">' : '') +
        '<div class="alw-nw-body"><h3>' + (isEn ? p.title_en : p.title_ar) + '</h3><p>' + (isEn ? p.desc_en : p.desc_ar) + '</p></div>';
      grid.appendChild(card);
    });
  }

  function openPost(p) {
    const isEn = currentLang === 'en';
    const title = isEn ? p.title_en : p.title_ar;
    const desc = isEn ? p.desc_en : p.desc_ar;
    const content = isEn ? p.content_en : p.content_ar;
    const kw = isEn ? p.keywords_en : p.keywords_ar;
    setSeoMeta(title, desc, kw);
    logAnalytics('post_view', p.id);
    container.innerHTML =
      '<div class="alw-nw-wrap ' + (isEn ? 'en' : '') + '">' +
        '<div class="alw-nw-head">' +
          '<button class="alw-back-list" id="alwBackBtn">' + (isEn ? '← Back to News' : '← العودة للأخبار') + '</button>' +
          '<button class="alw-lang-toggle" id="alwLangBtn">' + (isEn ? 'العربية' : 'English') + '</button>' +
        '</div>' +
        '<article class="alw-full-article">' +
          '<h1 style="margin-top:0;color:#066341;font-size:24px;">' + title + '</h1>' +
          '<p style="color:#5d6e65;font-weight:700;">' + desc + '</p>' +
          (p.image_url ? '<img src="' + p.image_url + '" alt="' + title + '">' : '') +
          '<div style="white-space:pre-wrap;line-height:1.9;font-size:15px;color:#1c2b24;">' + content + '</div>' +
        '</article>' +
      '</div>';
    document.getElementById('alwBackBtn').onclick = function () { history.replaceState({}, '', location.pathname); renderList(); };
    document.getElementById('alwLangBtn').onclick = function () { currentLang = isEn ? 'ar' : 'en'; openPost(p); };
    container.scrollIntoView({ behavior: 'smooth' });
  }

  function init() {
    if (!window.supabase) return setTimeout(init, 100);
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    logAnalytics('pageview');
    sb.from('site_posts').select('*').eq('site_id', SITE_ID).order('id', { ascending: false }).then(function (res) {
      postsCache = res.data || [];
      const slugParam = new URLSearchParams(location.search).get('post');
      const matched = slugParam ? postsCache.find(function (x) { return x.slug === slugParam; }) : null;
      if (matched) openPost(matched);
      else renderList();
    });
  }
  init();
})();
