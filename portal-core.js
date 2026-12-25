(function () {
  'use strict';

  const SUPABASE_URL = 'https://bmgqejwpxklxacxjaodj.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_AL23kOXBSECrUoteo-_Slg_n8BEhssb';
  const YE_FLAG_KEY = 'alw_wa_blocked_ye';

  const currentScript = document.currentScript || document.querySelector('script[data-alw-site]');
  const host =
    document.getElementById('alw-portal-root') ||
    document.getElementById('alw-news-container');

  if (!host || host.dataset.alwBooted === '1') return;
  host.dataset.alwBooted = '1';

  const SITE_ID =
    host.getAttribute('data-site-id') ||
    (currentScript && currentScript.getAttribute('data-site-id')) ||
    '';

  const MODE =
    host.getAttribute('data-mode') ||
    (currentScript && currentScript.getAttribute('data-mode')) ||
    'hosting';

  const INITIAL_CFG = {
    title: host.getAttribute('data-title') || 'مؤسسة الوليد للإنسانية - البوابة الإلكترونية',
    primary: host.getAttribute('data-primary') || '#066341',
    accent: host.getAttribute('data-accent') || '#b89b62',
    pastelBg: host.getAttribute('data-pastel-bg') || '#f3f7f5',
    pastelBorder: host.getAttribute('data-pastel-border') || '#dce7e1',
    whatsappTarget: host.getAttribute('data-wa-target') || '966573865018',
    siteName: host.getAttribute('data-site-name') || 'البوابة'
  };

  let sb = null;
  let postsCache = [];
  let lang = 'ar';
  let activeService = 'طلب جديد';

  const esc = (v) =>
    String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  function setYemenBlocked() {
    window.ALW_IS_YEMEN = true;
    try { localStorage.setItem(YE_FLAG_KEY, '1'); } catch (_) {}
  }

  function detectBrowserYemen() {
    try {
      const p = new URLSearchParams(location.search);
      if (p.get('ye') === '1') return true;
      if (localStorage.getItem(YE_FLAG_KEY) === '1') return true;
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
      const langs = (navigator.languages || [navigator.language || '']).map((s) => String(s).toLowerCase());
      return tz === 'asia/aden' || langs.some((l) => l.includes('-ye') || l === 'ye');
    } catch (_) {
      return false;
    }
  }

  if (detectBrowserYemen()) setYemenBlocked();

  function isYemenBlockedFor(nat, wp) {
    const n = String(nat || '').trim();
    const digits = String(wp || '').replace(/\D/g, '');
    if (n === 'اليمن' || n.toLowerCase() === 'yemen' || digits.startsWith('967')) {
      setYemenBlocked();
      return true;
    }
    return window.ALW_IS_YEMEN === true;
  }

  function injectStyles(cfg) {
    const id = 'alw-portal-core-style';
    let st = document.getElementById(id);
    if (!st) {
      st = document.createElement('style');
      st.id = id;
      document.head.appendChild(st);
    }
    st.textContent = `
      .alw-root {
        --p: ${cfg.primary};
        --a: ${cfg.accent};
        --bg: ${cfg.pastelBg};
        --br: ${cfg.pastelBorder};
        --txt: #1c2b24;
        --mut: #5d6e65;
        max-width: 1020px;
        margin: 24px auto;
        padding: 0 12px;
        font-family: 'Cairo', system-ui, sans-serif;
        direction: rtl;
        color: var(--txt);
      }
      .alw-root.en { direction: ltr; text-align: left; }
      .alw-stack { display: grid; gap: 20px; }
      .alw-posts-box {
        background: var(--bg);
        border: 1px solid var(--br);
        border-radius: 20px;
        padding: 20px;
      }
      .alw-posts-head {
        display: flex; justify-content: space-between; align-items: center;
        gap: 10px; flex-wrap: wrap; margin-bottom: 14px;
        border-bottom: 1px solid var(--br); padding-bottom: 10px;
      }
      .alw-posts-head h2 { margin: 0; font-size: 20px; color: var(--p); font-weight: 800; }
      .alw-btn-lang {
        background: var(--p); color: #fff; border: 0; border-radius: 10px;
        padding: 7px 14px; font-family: inherit; font-weight: 700; cursor: pointer;
      }
      .alw-posts-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px;
      }
      .alw-post-card {
        background: #fff; border: 1px solid var(--br); border-top: 4px solid var(--a);
        border-radius: 15px; overflow: hidden; cursor: pointer; transition: .2s;
        display: flex; flex-direction: column;
      }
      .alw-post-card:hover { transform: translateY(-3px); border-color: var(--p); }
      .alw-post-card img { width: 100%; height: 165px; object-fit: cover; display: block; }
      .alw-post-body { padding: 14px; }
      .alw-post-body h3 { margin: 0 0 6px; font-size: 15.5px; color: var(--p); }
      .alw-post-body p { margin: 0; font-size: 13px; color: var(--mut); line-height: 1.6; }
      .alw-portal-card {
        position: relative; background: #fff; border: 1px solid var(--br);
        border-radius: 22px; padding: 28px 24px; overflow: hidden;
        box-shadow: 0 12px 32px rgba(0,0,0,.05);
      }
      .alw-portal-card::before {
        content: ""; position: absolute; top: 0; left: 0; right: 0; height: 6px;
        background: linear-gradient(90deg, var(--p), var(--a));
      }
      .alw-tabs {
        display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
        background: var(--bg); border: 1px solid var(--br); border-radius: 14px; padding: 6px; margin-bottom: 18px;
      }
      .alw-tab {
        border: 0; background: transparent; color: var(--txt); font-family: inherit;
        font-size: 14.5px; font-weight: 800; padding: 12px; border-radius: 10px; cursor: pointer;
      }
      .alw-tab.active { background: var(--p); color: #fff; }
      .alw-services { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
      .alw-srv {
        border: 1px solid var(--br); background: var(--bg); border-radius: 14px;
        padding: 14px 10px; text-align: center; cursor: pointer; font-weight: 700;
      }
      .alw-srv.active { border-color: var(--p); background: #fff; box-shadow: 0 0 0 2px rgba(0,0,0,.06); }
      .alw-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .alw-full { grid-column: span 2; }
      .alw-inp, .alw-sel, .alw-txt {
        width: 100%; min-height: 44px; padding: 10px 12px; border-radius: 10px;
        border: 1px solid var(--br); background: #fff; color: var(--txt); font-family: inherit;
      }
      .alw-txt { min-height: 92px; resize: vertical; }
      .alw-submit {
        width: 100%; min-height: 48px; border: 0; border-radius: 12px;
        background: var(--p); color: #fff; font-family: inherit; font-size: 15px; font-weight: 800; cursor: pointer;
      }
      .alw-article { background: #fff; border: 1px solid var(--br); border-radius: 18px; padding: 24px; }
      .alw-article img { max-width: 100%; border-radius: 12px; margin: 12px 0; }
      .alw-res { margin-top: 12px; background: var(--bg); border: 1px solid var(--br); border-radius: 14px; padding: 14px; }
      @media (max-width: 760px) {
        .alw-tabs, .alw-services, .alw-form-grid { grid-template-columns: 1fr; }
        .alw-full { grid-column: span 1; }
      }
    `;
  }

  function renderUI(cfg) {
    injectStyles(cfg);
    const isEn = lang === 'en';
    host.innerHTML = `
      <div class="alw-root ${isEn ? 'en' : ''} alw-mode-${esc(MODE)}">
        <div class="alw-stack">
          <section class="alw-posts-box" id="alwPostsSection">
            <div class="alw-posts-head">
              <h2>${isEn ? 'Latest Announcements & News' : 'أحدث المنشورات والإعلانات'}</h2>
              <button type="button" class="alw-btn-lang" id="alwLangToggle">${isEn ? 'العربية' : 'English'}</button>
            </div>
            <div id="alwPostsView"></div>
          </section>

          <main class="alw-portal-card" id="alwPortalCard">
            <div style="text-align:center;margin-bottom:16px">
              <h1 style="margin:0 0 6px;color:${esc(cfg.primary)};font-size:24px;font-weight:800">${esc(cfg.title)}</h1>
              <p style="margin:0;color:#5d6e65;font-size:13.5px">${isEn ? 'Submit requests or track your application status' : 'تقديم الطلبات والشكاوى والمساهمات والاستعلام عن حالة الطلب'}</p>
            </div>

            <div class="alw-tabs">
              <button type="button" class="alw-tab active" id="alwTabApply">${isEn ? 'Submit Request' : '📝 تقديم طلب جديد / شكوى / دعم'}</button>
              <button type="button" class="alw-tab" id="alwTabTrack">${isEn ? 'Track Request' : '🔍 الاستعلام عن طلب مسجل'}</button>
            </div>

            <div id="alwPaneApply">
              <div class="alw-services">
                <div class="alw-srv active" data-srv="طلب جديد">طلب جديد</div>
                <div class="alw-srv" data-srv="شكوى على الملف">تقديم شكوى</div>
                <div class="alw-srv" data-srv="مساهمة / دعم">مساهمة / دعم</div>
              </div>
              <form id="alwApplyForm">
                <div class="alw-form-grid">
                  <div><input class="alw-inp" id="fName" required placeholder="الاسم الكامل *" /></div>
                  <div><input class="alw-inp" id="fNid" required placeholder="رقم الهوية / الإقامة *" /></div>
                  <div>
                    <select class="alw-sel" id="fNat">
                      <option value="السعودية" selected>السعودية (+966)</option>
                      <option value="اليمن">اليمن (+967)</option>
                      <option value="مصر">مصر (+20)</option>
                      <option value="الإمارات">الإمارات (+971)</option>
                      <option value="الكويت">الكويت (+965)</option>
                      <option value="قطر">قطر (+974)</option>
                      <option value="عمان">عمان (+968)</option>
                      <option value="الأردن">الأردن (+962)</option>
                      <option value="أخرى">دولة أخرى</option>
                    </select>
                  </div>
                  <div><input class="alw-inp" id="fWa" required placeholder="رقم الواتساب (بدون أصفار بادئة) *" /></div>
                  <div class="alw-full"><input class="alw-inp" type="email" id="fEmail" required placeholder="البريد الإلكتروني *" /></div>
                  <div id="bankFields" class="alw-full alw-form-grid" style="padding:0">
                    <div><input class="alw-inp" id="fBank" placeholder="اسم البنك" /></div>
                    <div><input class="alw-inp" id="fIban" placeholder="رقم الحساب البنكي (IBAN)" /></div>
                  </div>
                  <div class="alw-full"><textarea class="alw-txt" id="fDetails" required placeholder="تفاصيل الطلب / الشكوى / المساهمة *"></textarea></div>
                  <div class="alw-full"><button class="alw-submit" type="submit" id="fSubmit">إرسال البيانات والتسجيل في النظام</button></div>
                </div>
                <div id="fStatus" style="margin-top:12px;font-weight:700;text-align:center"></div>
              </form>
            </div>

            <div id="alwPaneTrack" style="display:none">
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input class="alw-inp" id="tQuery" style="flex:1;min-width:220px" placeholder="أدخل رقم الطلب أو رقم الهوية..." />
                <button type="button" class="alw-submit" id="tBtn" style="width:auto;padding:0 24px">بحث واستعلام</button>
              </div>
              <div id="tStatus" style="margin-top:10px;font-weight:700;text-align:center"></div>
              <div id="tResults"></div>
            </div>
          </main>
        </div>
      </div>
    `;

    bindEvents(cfg);
    renderPostsList();
  }

  function renderPostsList() {
    const view = document.getElementById('alwPostsView');
    if (!view) return;
    const isEn = lang === 'en';
    if (!postsCache.length) {
      view.innerHTML = `<div class="alw-post-card"><div class="alw-post-body"><p>${isEn ? 'No posts published yet.' : 'لا توجد منشورات منشورة لهذا الموقع حاليًا.'}</p></div></div>`;
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'alw-posts-grid';
    postsCache.forEach((p) => {
      const title = isEn ? (p.title_en || p.title_ar) : (p.title_ar || p.title_en);
      const desc = isEn ? (p.desc_en || p.desc_ar) : (p.desc_ar || p.desc_en);
      const card = document.createElement('article');
      card.className = 'alw-post-card';
      card.innerHTML = `
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(title)}" loading="lazy">` : ''}
        <div class="alw-post-body">
          <h3>${esc(title)}</h3>
          <p>${esc(desc)}</p>
        </div>
      `;
      card.onclick = () => openPost(p);
      grid.appendChild(card);
    });
    view.innerHTML = '';
    view.appendChild(grid);
  }

  function openPost(p) {
    const view = document.getElementById('alwPostsView');
    if (!view) return;
    const isEn = lang === 'en';
    const title = isEn ? (p.title_en || p.title_ar) : (p.title_ar || p.title_en);
    const desc = isEn ? (p.desc_en || p.desc_ar) : (p.desc_ar || p.desc_en);
    const content = isEn ? (p.content_en || p.content_ar) : (p.content_ar || p.content_en);

    try {
      sb.from('site_analytics').insert([{ site_id: SITE_ID, post_id: p.id, event_type: 'post_view', page_path: location.pathname }]);
      sb.from('site_posts').update({ views_count: (p.views_count || 0) + 1 }).eq('id', p.id);
    } catch (_) {}

    view.innerHTML = `
      <article class="alw-article">
        <button type="button" class="alw-btn-lang" id="alwBackPosts" style="margin-bottom:12px">${isEn ? '← Back' : '← العودة للمنشورات'}</button>
        <h1 style="margin:0 0 8px;color:var(--p);font-size:22px">${esc(title)}</h1>
        <p style="color:var(--mut);font-weight:700">${esc(desc)}</p>
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(title)}">` : ''}
        <div style="white-space:pre-wrap;line-height:1.9;font-size:15px">${esc(content)}</div>
      </article>
    `;
    document.getElementById('alwBackPosts').onclick = renderPostsList;
    view.scrollIntoView({ behavior: 'smooth' });
  }

  function bindEvents(cfg) {
    document.getElementById('alwLangToggle').onclick = () => {
      lang = lang === 'ar' ? 'en' : 'ar';
      renderUI(cfg);
    };

    const tabApply = document.getElementById('alwTabApply');
    const tabTrack = document.getElementById('alwTabTrack');
    const paneApply = document.getElementById('alwPaneApply');
    const paneTrack = document.getElementById('alwPaneTrack');

    tabApply.onclick = () => {
      tabApply.classList.add('active'); tabTrack.classList.remove('active');
      paneApply.style.display = 'block'; paneTrack.style.display = 'none';
    };
    tabTrack.onclick = () => {
      tabTrack.classList.add('active'); tabApply.classList.remove('active');
      paneTrack.style.display = 'block'; paneApply.style.display = 'none';
    };

    document.querySelectorAll('.alw-srv').forEach((el) => {
      el.onclick = () => {
        document.querySelectorAll('.alw-srv').forEach((x) => x.classList.remove('active'));
        el.classList.add('active');
        activeService = el.getAttribute('data-srv') || 'طلب جديد';
        document.getElementById('bankFields').style.display = activeService === 'طلب جديد' ? 'grid' : 'none';
      };
    });

    const form = document.getElementById('alwApplyForm');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = document.getElementById('fSubmit');
      const status = document.getElementById('fStatus');
      btn.disabled = true;
      status.textContent = 'جاري تسجيل الطلب...';

      const fullName = document.getElementById('fName').value.trim();
      const nationalId = document.getElementById('fNid').value.trim();
      const nationality = document.getElementById('fNat').value;
      const whatsapp = document.getElementById('fWa').value.trim();
      const email = document.getElementById('fEmail').value.trim();
      const bankName = document.getElementById('fBank').value.trim() || '-';
      const iban = document.getElementById('fIban').value.trim() || '-';
      const address = document.getElementById('fDetails').value.trim();

      const { error } = await sb.from('clients').insert([{
        fullName, nationalId, nationality, whatsapp, email, bankName, iban, address,
        requestType: activeService, status: 'قيد الانتظار', portal: cfg.siteName
      }]);

      btn.disabled = false;
      if (error) {
        status.innerHTML = `<div class="alw-res" style="color:#8c2d2d">${esc(error.message)}</div>`;
        return;
      }
      status.innerHTML = `<div class="alw-res" style="color:#1a5c38">تم تسجيل طلبك بنجاح. يمكنك الاستعلام برقم الهوية: <strong>${esc(nationalId)}</strong></div>`;
      form.reset();
      document.getElementById('tQuery').value = nationalId;
      tabTrack.click();
      runSearch(cfg);
    };

    document.getElementById('tBtn').onclick = () => runSearch(cfg);

    const preId = new URLSearchParams(location.search).get('id');
    if (preId) {
      document.getElementById('tQuery').value = preId;
      tabTrack.click();
      runSearch(cfg);
    }
  }

  async function runSearch(cfg) {
    const q = document.getElementById('tQuery').value.trim();
    const st = document.getElementById('tStatus');
    const resBox = document.getElementById('tResults');
    resBox.innerHTML = '';
    if (!q) return (st.textContent = 'أدخل رقم الطلب أو الهوية.');
    st.textContent = 'جاري البحث...';

    let r = await sb.from('clients').select('*').eq('id', q).limit(1);
    let rows = (!r.error && r.data && r.data.length) ? r.data : [];
    if (!rows.length) {
      r = await sb.from('clients').select('*').eq('nationalId', q).limit(10);
      rows = r.data || [];
    }
    if (!rows.length) {
      st.textContent = 'لم يتم العثور على أي طلب.';
      return;
    }
    st.textContent = '';

    rows.forEach((item) => {
      const nat = String(item.nationality || '').trim();
      const wp = String(item.whatsapp || '').replace(/\D/g, '');
      const blockedYe = isYemenBlockedFor(nat, wp);
      const waMsg = encodeURIComponent(`مرحباً، متابعة الطلب رقم: ${item.id} - الاسم: ${item.fullName} - الهوية: ${item.nationalId}`);
      const waUrl = `https://wa.me/${cfg.whatsappTarget}?text=${waMsg}`;

      const card = document.createElement('div');
      card.className = 'alw-res';
      card.innerHTML = `
        <div><strong>رقم الطلب:</strong> ${esc(item.id)} | <strong>الحالة:</strong> ${esc(item.status || 'قيد الانتظار')}</div>
        <div><strong>الاسم:</strong> ${esc(item.fullName)} | <strong>الهوية:</strong> ${esc(item.nationalId)}</div>
        <div><strong>النوع:</strong> ${esc(item.requestType || 'طلب جديد')}</div>
        <div style="margin-top:8px;white-space:pre-wrap">${esc(item.address || '')}</div>
        ${!blockedYe ? `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="alw-btn-lang" style="display:inline-block;margin-top:10px;text-decoration:none;background:#25D366">متابعة عبر واتساب</a>` : ''}
      `;
      resBox.appendChild(card);
    });
  }

  async function boot() {
    if (!window.supabase || !window.supabase.createClient) return setTimeout(boot, 80);
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    let cfg = Object.assign({}, INITIAL_CFG);
    if (SITE_ID) {
      try {
        const { data } = await sb.from('sites').select('*').eq('id', SITE_ID).single();
        if (data) {
          cfg = {
            title: data.portal_title || cfg.title,
            primary: data.primary_color || cfg.primary,
            accent: data.accent_color || cfg.accent,
            pastelBg: data.pastel_bg || cfg.pastelBg,
            pastelBorder: data.pastel_border || cfg.pastelBorder,
            whatsappTarget: data.whatsapp_target || data.whatsapp_number || cfg.whatsappTarget,
            siteName: data.site_name || cfg.siteName
          };
        }
        await sb.from('site_analytics').insert([{ site_id: SITE_ID, event_type: 'pageview', page_path: location.pathname }]);
        const postsRes = await sb.from('site_posts').select('*').eq('site_id', SITE_ID).order('id', { ascending: false });
        postsCache = postsRes.data || [];
      } catch (_) {}
    }
    renderUI(cfg);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();