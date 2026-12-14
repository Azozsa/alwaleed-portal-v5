// التقاط impressionId من رابط الصفحة وتخزينه
function getQueryParam(param) {
  var urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}
var popadsImpressionId = getQueryParam('aid') || getQueryParam('impressionId') || '';

(function () {
  'use strict';

  var SUPABASE_URL = 'https://bmgqejwpxklxacxjaodj.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_AL23kOXBSECrUoteo-_Slg_n8BEhssb';

  // إعدادات ديناميكية تُجلب من Cloudflare Worker
  var SITE_CONFIG = {
    isYemenIP: false,
    whatsappNumber: '',
    defaultWhatsappMsg: 'مرحباً، أريد الاستفسار',
    siteKeywords: '',
    siteKeywordsEn: '',
    siteDescription: '',
    siteDescriptionEn: '',
    loaded: false
  };

  var redirectTimer = null;
  var currentLang = localStorage.getItem('portalLang') || 'ar';

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function normalize(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
  }

  // التحقق الصارم من اليمن (سواء عبر Cloudflare IP أو الجنسية أو مفتاح الدولة 967)
  function isYemenRestricted(nationalityValue, phoneCode) {
    if (SITE_CONFIG.isYemenIP === true) return true;
    var nat = normalize(nationalityValue);
    var code = String(phoneCode || '').replace(/[^0-9]/g, '');
    if (nat === 'اليمن' || nat === 'yemen' || code === '967' || code.indexOf('967') === 0) {
      return true;
    }
    var selectedNat = document.getElementById('nationality');
    var selectedCode = document.getElementById('countryCode');
    if (selectedNat && (normalize(selectedNat.value) === 'اليمن' || normalize(selectedNat.value) === 'yemen')) {
      return true;
    }
    if (selectedCode && String(selectedCode.value) === '967') {
      return true;
    }
    return false;
  }

  // تحديث أزرار الواتساب الثابتة في الموقع حسب الدولة والـ IP
  function enforceWhatsappVisibility() {
    var blocked = isYemenRestricted();
    var waElements = document.querySelectorAll('[data-wa-dynamic]');

    waElements.forEach(function (el) {
      if (blocked || !SITE_CONFIG.whatsappNumber) {
        el.style.display = 'none';
        el.setAttribute('href', '#');
      } else {
        el.style.display = el.getAttribute('data-wa-display') || 'inline-flex';
        var customMsg = el.getAttribute('data-wa-msg') || SITE_CONFIG.defaultWhatsappMsg;
        el.setAttribute('href', 'https://wa.me/' + SITE_CONFIG.whatsappNumber + '?text=' + encodeURIComponent(customMsg));
      }
    });

    if (blocked && redirectTimer) {
      clearInterval(redirectTimer);
      redirectTimer = null;
    }
  }

  // منع أي محاولة نقر على رابط واتساب إذا كان محظوراً لليمنيين
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a');
    if (link && link.href && (link.href.indexOf('wa.me') !== -1 || link.href.indexOf('whatsapp.com') !== -1)) {
      if (isYemenRestricted() || !SITE_CONFIG.whatsappNumber) {
        e.preventDefault();
        e.stopPropagation();
        alert('عذراً، خدمة التواصل عبر الواتساب غير متاحة في منطقتك حالياً.');
      }
    }
  }, true);

function buildPostUrl(post, isEn) {
  var rawPath = String((post && post.bloggerPath) || '').trim();
  rawPath = rawPath.replace(/^https?:\/\/[^/]+/i, '').trim();
  var cleanSub = rawPath.replace(/^\/?post(\/|$)/i, '').replace(/^\/+/, '');

  var url = '';
  if (cleanSub) {
    url = '/post/' + cleanSub;
  } else {
    var slug = encodeURIComponent((post && (post.slug || post.id)) || '1');
    url = '/post.html?slug=' + slug;
  }

  if (isEn) {
    url += (url.indexOf('?') === -1 ? '?' : '&') + 'lang=en';
  }
  return url;
}

  // جلب الإعدادات وحالة الـ IP من Cloudflare Worker
  async function loadPublicConfig() {
    try {
      var res = await fetch('/api/public-config');
      if (res.ok) {
        var data = await res.json();
        SITE_CONFIG.isYemenIP = Boolean(data.isYemenIP);
        SITE_CONFIG.whatsappNumber = data.isYemenIP ? '' : (data.whatsappNumber || '');
        SITE_CONFIG.defaultWhatsappMsg = data.defaultWhatsappMsg || SITE_CONFIG.defaultWhatsappMsg;
        SITE_CONFIG.loaded = true;

        SITE_CONFIG.siteKeywords = data.siteKeywords || '';
        SITE_CONFIG.siteKeywordsEn = data.siteKeywordsEn || '';
        SITE_CONFIG.siteDescription = data.siteDescription || '';
        SITE_CONFIG.siteDescriptionEn = data.siteDescriptionEn || '';
        applySeoByLanguage(currentLang);
      }
    } catch (e) {
      console.warn('Config fetch fallback');
    }
    enforceWhatsappVisibility();
  }

  // جلب المنشورات من Cloudflare KV وعرضها في الصفحة الرئيسية (بحد أقصى 10 مقالات)
  async function loadHomePosts() {
    var grid = document.getElementById('dynamicPostsGrid');
    if (!grid) return;

    var keywordFilter = getQueryParam('keyword') || '';
    var filterBanner = document.getElementById('keywordFilterBanner');
    if (keywordFilter && filterBanner) {
      filterBanner.style.display = 'flex';
      filterBanner.innerHTML =
        '<span>عرض المقالات المرتبطة بالكلمة المفتاحية: <strong>' + escapeHtml(keywordFilter) + '</strong></span>' +
        '<a href="/" style="color:#008060;font-weight:bold;text-decoration:underline;">عرض الكل</a>';
    } else if (filterBanner) {
      filterBanner.style.display = 'none';
      filterBanner.innerHTML = '';
    }

    try {
      var apiUrl = '/api/posts' + (keywordFilter ? '?keyword=' + encodeURIComponent(keywordFilter) : '');
      var res = await fetch(apiUrl);
      var data = await res.json();
      var posts = data.posts || [];

      if (!posts.length) {
        grid.innerHTML = '<p style="text-align:center;color:#6b7280;grid-column:1/-1;">لا توجد منشورات متاحة حالياً.</p>';
        return;
      }

      var isEn = currentLang === 'en';
      var fallbackImg = 'https://blogger.googleusercontent.com/img/a/AVvXsEjyEGvgT5cigfGWRod-XU48WUUD52gahYfUFljHkXFktKsO_Z5tmZVDLaBXaHzKtBHdtVksWW-tedjvnk6U8FRlNFRv-DmtlWN50e5ttSxNYibR-e1G68ix5ZJbjUM_zRZ7siPxdXw664tKVaJi55oJZUU_FH8h0QGdpm4akw9SuEODBWRrJLhFC97ruI6g';

      grid.innerHTML = posts.slice(0, 10).map(function (post) {
        var postTitle = isEn ? (post.titleEn || post.title) : post.title;
        var postExcerpt = isEn ? (post.excerptEn || post.excerpt) : post.excerpt;
        var postKws = isEn && Array.isArray(post.keywordsEn) && post.keywordsEn.length ? post.keywordsEn : (post.keywords || []);
        var postUrl = buildPostUrl(post, isEn);

        var imgUrl = post.image || fallbackImg;
        var kwHtml = postKws.slice(0, 3).map(function (k) {
          return '<a class="kw-badge" href="/?keyword=' + encodeURIComponent(k) + (isEn ? '&lang=en' : '') + '">#' + escapeHtml(k) + '</a>';
        }).join('');

        return (
          '<article class="article-card" itemscope itemtype="https://schema.org/BlogPosting">' +
            '<div class="article-thumbnail-wrapper">' +
              '<a href="' + escapeHtml(postUrl) + '">' +
                '<img class="article-img" itemprop="image" alt="' + escapeHtml(postTitle) + '" src="' + escapeHtml(imgUrl) + '" loading="lazy"/>' +
              '</a>' +
            '</div>' +
            '<div class="article-details">' +
              '<div>' +
                '<span class="article-date"><time itemprop="datePublished">' + escapeHtml(post.createdAt || '') + '</time></span>' +
                '<h3 class="article-title" itemprop="headline"><a href="' + escapeHtml(postUrl) + '">' + escapeHtml(postTitle) + '</a></h3>' +
                '<p class="article-snippet" itemprop="description">' + escapeHtml(postExcerpt || '') + '</p>' +
                '<div class="article-keywords">' + kwHtml + '</div>' +
              '</div>' +
              '<div style="margin-top:10px;">' +
                '<a class="btn-readmore" href="' + escapeHtml(postUrl) + '">' + (isEn ? 'Read More & Details →' : 'عرض التفاصيل والمعلومات ←') + '</a>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    } catch (err) {
      grid.innerHTML = '<p style="text-align:center;color:#ef4444;grid-column:1/-1;">تعذر تحميل المنشورات.</p>';
    }
  }

  // تبديل اللغة
  window.toggleLangPopover = function (e) {
    if (e && e.stopPropagation) e.stopPropagation();
    var pop = document.getElementById('languagesPopover');
    if (pop) pop.classList.toggle('show');
  };

  window.closeLangPopover = function () {
    var pop = document.getElementById('languagesPopover');
    if (pop) pop.classList.remove('show');
  };

  function applySeoByLanguage(lang) {
    var metaKw = document.querySelector('meta[name="keywords"]');
    var metaDesc = document.querySelector('meta[name="description"]');
    if (lang === 'en') {
      if (metaKw && SITE_CONFIG.siteKeywordsEn) metaKw.setAttribute('content', SITE_CONFIG.siteKeywordsEn);
      if (metaDesc && SITE_CONFIG.siteDescriptionEn) metaDesc.setAttribute('content', SITE_CONFIG.siteDescriptionEn);
      document.title = 'Alwaleed Philanthropies - Humanitarian Aid & Request Portal';
    } else {
      if (metaKw && SITE_CONFIG.siteKeywords) metaKw.setAttribute('content', SITE_CONFIG.siteKeywords);
      if (metaDesc && SITE_CONFIG.siteDescription) metaDesc.setAttribute('content', SITE_CONFIG.siteDescription);
      document.title = 'مؤسسة الوليد للإنسانية - البوابة الإلكترونية لتقديم الطلبات والاستعلام';
    }
  }

  window.setSiteLanguage = function (lang) {
    currentLang = lang === 'en' ? 'en' : 'ar';
    var heroTitle = document.getElementById('heroMainTitle');
    if (heroTitle) {
      if (currentLang === 'en') {
        heroTitle.innerHTML = 'Partners in <span>Humanity</span> for Equal Opportunity';
      } else {
        heroTitle.innerHTML = 'نحن شركاء في سعي الإنسانية لأجل عالم متكافئ الفرص';
      }
    }
    applySeoByLanguage(currentLang);
    loadHomePosts();
    var body = document.body;
    var flagImg = document.getElementById('mainLangFlag');
    var flagText = document.getElementById('mainLangText');

    var saudiFlagSvg = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><path fill="%23006C35" d="M0 0h3v2H0z"/><path fill="%23FFF" d="M1.9 1.2c-.1 0-.2-.1-.2-.2s.1-.2.2-.2.2.1.2.2-.1.2-.2.2zm-.1-.7h.3V1h-.3zm-1 .3h1.2v.1H.8z"/></svg>';
    var usFlagSvg = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 26"><path fill="%23B22234" d="M0 0h50v26H0z"/><path fill="%23FFF" d="M0 2h50v2H0zm0 4h50v2H0zm0 4h50v2H0zm0 4h50v2H0zm0 4h50v2H0zm0 4h50v2H0z"/><path fill="%233C3B6E" d="M0 0h20v14H0z"/></svg>';

    if (currentLang === 'ar') {
      body.classList.remove('ltr');
      body.classList.add('rtl');
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'ar';
      if (flagImg) flagImg.src = saudiFlagSvg;
      if (flagText) flagText.innerText = 'العربية';
      localStorage.setItem('portalLang', 'ar');
    } else {
      body.classList.remove('rtl');
      body.classList.add('ltr');
      document.documentElement.dir = 'ltr';
      document.documentElement.lang = 'en';
      if (flagImg) flagImg.src = usFlagSvg;
      if (flagText) flagText.innerText = 'English';
      localStorage.setItem('portalLang', 'en');
    }

    document.querySelectorAll('[data-lang-ar]').forEach(function (el) {
      el.innerText = currentLang === 'ar' ? el.getAttribute('data-lang-ar') : el.getAttribute('data-lang-en');
    });
    document.querySelectorAll('[data-ar]').forEach(function (el) {
      el.textContent = el.getAttribute('data-' + currentLang);
    });
    document.querySelectorAll('[data-placeholder-ar]').forEach(function (el) {
      el.setAttribute('placeholder', el.getAttribute('data-placeholder-' + currentLang));
    });
  };

  document.addEventListener('DOMContentLoaded', async function () {
    var urlLang = getQueryParam('lang');
    if (urlLang === 'en' || urlLang === 'ar') {
      currentLang = urlLang;
      localStorage.setItem('portalLang', urlLang);
    }
    setSiteLanguage(currentLang);
    var yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // القائمة في الجوال
    var menuBtn = document.getElementById('mobileMenuBtn');
    var siteNav = document.getElementById('siteNav');
    if (menuBtn && siteNav) {
      menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        siteNav.classList.toggle('active');
      });
      document.addEventListener('click', function (e) {
        if (!siteNav.contains(e.target) && !menuBtn.contains(e.target)) {
          siteNav.classList.remove('active');
        }
        closeLangPopover();
      });
    }

    await loadPublicConfig();
    await loadHomePosts();

    // تهيئة Supabase لنموذج تقديم الطلب والاستعلام (نفس قاعدة البيانات السابقة)
    var unifiedForm = document.getElementById('unifiedForm');
    if (!unifiedForm || typeof window.supabase === 'undefined') return;

    var supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    var $ = function (id) { return document.getElementById(id); };

    var mainBtnApply = $('mainBtnApply');
    var mainBtnSearch = $('mainBtnSearch');
    var applySection = $('applySection');
    var searchBoxSection = $('searchBoxSection');
    var searchBtn = $('searchBtn');
    var searchInput = $('searchNationalId');
    var statusDiv = $('status');
    var searchStatus = $('searchStatus');
    var searchResults = $('searchResults');
    var submitBtn = $('submitBtn');
    var nationality = $('nationality');
    var countryCode = $('countryCode');

    function setStatus(message, type) {
      if (!statusDiv) return;
      statusDiv.className = type ? 'status-' + type : '';
      statusDiv.innerHTML = escapeHtml(message || '');
    }

    function setSearchStatus(message, type) {
      if (!searchStatus) return;
      searchStatus.className = type ? 'status-' + type : '';
      searchStatus.textContent = message || '';
    }

    function switchMainTab(tab, autoSearch) {
      if (statusDiv) statusDiv.innerHTML = '';
      if (searchStatus) searchStatus.textContent = '';

      if (tab === 'search') {
        if (mainBtnSearch) mainBtnSearch.classList.add('active');
        if (mainBtnApply) mainBtnApply.classList.remove('active');
        if (searchBoxSection) searchBoxSection.style.display = 'block';
        if (applySection) applySection.style.display = 'none';
        if (!autoSearch && searchBoxSection) searchBoxSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        if (mainBtnApply) mainBtnApply.classList.add('active');
        if (mainBtnSearch) mainBtnSearch.classList.remove('active');
        if (searchBoxSection) searchBoxSection.style.display = 'none';
        if (applySection) applySection.style.display = 'block';
        if (!autoSearch && applySection) applySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function updateCountryCode() {
      if (!nationality || !countryCode) return;
      var selectedOption = nationality.options[nationality.selectedIndex];
      var code = selectedOption ? selectedOption.getAttribute('data-code') : '';
      if (code && code !== '0') {
        countryCode.value = code;
      }
      enforceWhatsappVisibility();
    }

    if (nationality) nationality.addEventListener('change', updateCountryCode);
    if (countryCode) countryCode.addEventListener('change', enforceWhatsappVisibility);

    function selectSubService(type) {
      if ($('requestType')) $('requestType').value = type;
      [$('cardNew'), $('cardComplaint'), $('cardDonate')].forEach(function (c) {
        if (c) c.classList.remove('active');
      });

      unifiedForm.style.display = 'block';
      if ($('newRequestFields')) $('newRequestFields').style.display = 'none';
      if ($('complaintFields')) $('complaintFields').style.display = 'none';
      if ($('donationFields')) $('donationFields').style.display = 'none';

      if ($('iban')) $('iban').required = false;
      if ($('bankName')) $('bankName').required = false;
      if ($('caseDetails')) $('caseDetails').required = false;
      if ($('complaintDetails')) $('complaintDetails').required = false;
      if ($('donationDetails')) $('donationDetails').required = false;

      if (type === 'طلب جديد') {
        if ($('cardNew')) $('cardNew').classList.add('active');
        if ($('newRequestFields')) $('newRequestFields').style.display = 'block';
        if ($('iban')) $('iban').required = true;
        if ($('bankName')) $('bankName').required = true;
        if ($('caseDetails')) $('caseDetails').required = true;
      } else if (type === 'شكوى على الملف') {
        if ($('cardComplaint')) $('cardComplaint').classList.add('active');
        if ($('complaintFields')) $('complaintFields').style.display = 'block';
        if ($('complaintDetails')) $('complaintDetails').required = true;
      } else {
        if ($('cardDonate')) $('cardDonate').classList.add('active');
        if ($('donationFields')) $('donationFields').style.display = 'block';
        if ($('donationDetails')) $('donationDetails').required = true;
      }
      unifiedForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if ($('cardNew')) $('cardNew').addEventListener('click', function () { selectSubService('طلب جديد'); });
    if ($('cardComplaint')) $('cardComplaint').addEventListener('click', function () { selectSubService('شكوى على الملف'); });
    if ($('cardDonate')) $('cardDonate').addEventListener('click', function () { selectSubService('مساهمة / دعم'); });

    if (mainBtnApply) mainBtnApply.addEventListener('click', function () { switchMainTab('apply', false); });
    if (mainBtnSearch) mainBtnSearch.addEventListener('click', function () { switchMainTab('search', false); });

    // إرسال الطلب إلى قاعدة بيانات Supabase
    unifiedForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var reqType = $('requestType') ? $('requestType').value : '';
      if (!reqType) {
        setStatus('اختر نوع الخدمة أولاً.', 'error');
        return;
      }
      if (!unifiedForm.checkValidity()) {
        unifiedForm.reportValidity();
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'جاري حفظ البيانات في النظام...';
      }

      var phoneCode = $('countryCode') ? $('countryCode').value : '';
      var rawWhatsapp = $('whatsapp') ? $('whatsapp').value.replace(/[^0-9]/g, '') : '';
      var whatsappNum = phoneCode + rawWhatsapp;
      var nat = nationality ? nationality.value : '';

      var iban = '-';
      var bankName = '-';
      var details = '';
      var aidAmount = '0';

      if (reqType === 'طلب جديد') {
        iban = $('iban') ? $('iban').value.trim() : '-';
        bankName = $('bankName') ? $('bankName').value.trim() : '-';
        details = $('caseDetails') ? $('caseDetails').value.trim() : '';
        aidAmount = ($('requestedAid') && $('requestedAid').value.trim()) ? $('requestedAid').value.trim() : '0';
      } else if (reqType === 'شكوى على الملف') {
        details = $('complaintDetails') ? $('complaintDetails').value.trim() : '';
      } else {
        var donationType = $('donationType') ? $('donationType').value : '';
        var donationAmount = ($('donationAmount') && $('donationAmount').value.trim()) ? $('donationAmount').value.trim() : '0';
        var donationNotes = $('donationDetails') ? $('donationDetails').value.trim() : '';
        details = 'نوع المساهمة: ' + donationType + ' | ملاحظات: ' + donationNotes;
        aidAmount = donationAmount;
      }

      var payload = {
        fullName: $('fullName') ? $('fullName').value.trim() : '',
        nationalId: $('nationalId') ? $('nationalId').value.trim() : '',
        whatsapp: whatsappNum,
        email: $('email') ? $('email').value.trim() : '',
        nationality: nat,
        iban: iban,
        bankName: bankName,
        address: details,
        requestType: reqType,
        status: 'قيد الانتظار',
        aidAmount: aidAmount,
        feesAmount: '0'
      };

      try {
        var checkResult = await supabaseClient
          .from('clients')
          .select('id,nationalId')
          .eq('nationalId', payload.nationalId);

        if (checkResult.error) throw checkResult.error;

        if (checkResult.data && checkResult.data.length > 0) {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'إرسال البيانات والتسجيل في النظام';
          }
          var existingId = String(checkResult.data[0].id);

          if (statusDiv) {
            statusDiv.innerHTML =
              '<div class="alert-warning-box">' +
              'عذراً، هذا الرقم مسجل مسبقاً في النظام.<br>' +
              '<span class="ref-number">' + escapeHtml(existingId) + '</span>' +
              '<button class="small-action" id="goExistingSearch" type="button">الانتقال إلى الاستعلام</button>' +
              '</div>';
          }

          if ($('goExistingSearch')) {
            $('goExistingSearch').addEventListener('click', function () {
              switchMainTab('search', false);
              if (searchInput) searchInput.value = existingId;
              searchClient();
            });
          }
          return;
        }

        var insertResult = await supabaseClient
          .from('clients')
          .insert([payload])
          .select('id,nationalId')
          .single();

        if (insertResult.error) throw insertResult.error;

        if (popadsImpressionId) {
          var postbackUrl = 'https://serve.popads.net/cpixel.php?s2s=1&aid=a6f55f3c635c2686c0c35067bf5712ee&id=' + encodeURIComponent(popadsImpressionId) + '&value=0.05';
          fetch(postbackUrl, { mode: 'no-cors' }).catch(function () {});
        }

        var requestId = String(insertResult.data.id);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'إرسال البيانات والتسجيل في النظام';
        }

        if (statusDiv) {
          statusDiv.innerHTML =
            '<div class="success-box">' +
            '<strong>تم رفع طلبك بنجاح</strong><br>' +
            'رقم طلبك:<br><span class="ref-number">' + escapeHtml(requestId) + '</span><br>' +
            'سيتم نقلك تلقائياً إلى الاستعلام عن الطلب.' +
            '</div>';
        }

        setTimeout(function () {
          switchMainTab('search', true);
          if (searchInput) searchInput.value = requestId;
          searchClient();
        }, 1600);
      } catch (err) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'إرسال البيانات والتسجيل في النظام';
        }
        setStatus('حدث خطأ أثناء رفع الطلب: ' + (err && err.message ? err.message : 'خطأ غير معروف'), 'error');
      }
    });

    function isApproved(status) {
      var s = normalize(status);
      return s.indexOf('قبول') !== -1 || s.indexOf('مقبول') !== -1 || s.indexOf('approved') !== -1 || s.indexOf('نجاح') !== -1;
    }

    function buildWhatsappMessage(item, approved) {
      var parts = [
        'مرحباً، أريد متابعة طلبي المسجل عبر المؤسسة.',
        '',
        'رقم الطلب: ' + (item.id != null ? item.id : '-'),
        'الاسم: ' + (item.fullName || '-'),
        'رقم الهوية: ' + (item.nationalId || '-'),
        'الجنسية: ' + (item.nationality || '-'),
        'نوع الخدمة: ' + (item.requestType || '-'),
        'البنك: ' + (item.bankName || '-'),
        'رقم الآيبان: ' + (item.iban || '-'),
        'الحالة: ' + (item.status || '-')
      ];
      if (approved) {
        if (Number(item.aidAmount) > 0) parts.push('المبلغ: ' + item.aidAmount);
        if (Number(item.feesAmount) > 0) parts.push('الرسوم: ' + item.feesAmount);
      }
      if (item.address) parts.push('التفاصيل: ' + item.address);
      return parts.join('\n');
    }

    function buildResultCard(item) {
      var approved = isApproved(item.status);
      var blocked = isYemenRestricted(item.nationality, item.whatsapp ? String(item.whatsapp).slice(0, 3) : '') || !SITE_CONFIG.whatsappNumber;

      var html = '<div class="result-card">';
      html += '<div class="result-item"><span>رقم الطلب:</span><strong>' + (item.id != null ? (Number(item.id) + 1000) : '-') + '</strong></div>';
      html += '<div class="result-item"><span>نوع الخدمة:</span><strong>' + escapeHtml(item.requestType || 'غير محدد') + '</strong></div>';
      html += '<div class="result-item"><span>حالة الطلب:</span><span class="status-badge">' + escapeHtml(item.status || 'قيد الانتظار') + '</span></div>';
      html += '<div class="result-item"><span>الاسم الكامل:</span><span>' + escapeHtml(item.fullName || '-') + '</span></div>';
      html += '<div class="result-item"><span>رقم الهوية:</span><span>' + escapeHtml(item.nationalId || '-') + '</span></div>';
      html += '<div class="result-item"><span>الجنسية:</span><span>' + escapeHtml(item.nationality || '-') + '</span></div>';
      html += '<div class="result-item"><span>رقم الواتساب:</span><span dir="ltr">' + escapeHtml(item.whatsapp || '-') + '</span></div>';

      if (item.bankName && item.bankName !== '-') {
        html += '<div class="result-item"><span>البنك:</span><span>' + escapeHtml(item.bankName) + '</span></div>';
      }
      if (item.iban && item.iban !== '-') {
        html += '<div class="result-item"><span>رقم الآيبان:</span><span dir="ltr">' + escapeHtml(item.iban) + '</span></div>';
      }

      if (approved) {
        html += '<div class="finance-box">';
        html += '<div class="finance-row"><span>المبلغ:</span><strong>' + escapeHtml(item.aidAmount || '0') + '</strong></div>';
        html += '<div class="finance-row"><span>الرسوم:</span><strong>' + escapeHtml(item.feesAmount || '0') + '</strong></div>';
        html += '</div>';
      }

      html += '<div style="margin-top:12px;font-size:13px;color:#334155;"><strong>تفاصيل الطلب:</strong><br>' + escapeHtml(item.address || 'لا توجد تفاصيل إضافية.') + '</div>';

      var waUrl = '';
      if (!blocked) {
        waUrl = 'https://wa.me/' + SITE_CONFIG.whatsappNumber + '?text=' + encodeURIComponent(buildWhatsappMessage(item, approved));
        html += '<a class="whatsapp-action" href="' + waUrl + '" target="_blank" rel="noopener noreferrer">💬 التواصل عبر واتساب</a>';
        html += '<div class="whatsapp-countdown" id="waCountdown_' + escapeHtml(item.id) + '">سيتم تحويلك تلقائياً خلال 5 ثوانٍ...</div>';
      }

      html += '</div>';
      return { html: html, whatsappUrl: waUrl, blocked: blocked };
    }

    function startWhatsappRedirect(item, info) {
      if (!info || info.blocked || !info.whatsappUrl) return;
      if (redirectTimer) clearInterval(redirectTimer);

      var seconds = 5;
      var countdown = $('waCountdown_' + String(item.id));
      redirectTimer = setInterval(function () {
        if (isYemenRestricted()) {
          clearInterval(redirectTimer);
          redirectTimer = null;
          return;
        }
        seconds -= 1;
        if (countdown) {
          countdown.textContent = 'سيتم تحويلك تلقائياً خلال ' + seconds + ' ثوانٍ...';
        }
        if (seconds <= 0) {
          clearInterval(redirectTimer);
          redirectTimer = null;
          window.location.href = info.whatsappUrl;
        }
      }, 1000);
    }

    async function searchClient() {
      var input = searchInput ? searchInput.value.trim() : '';
      if (redirectTimer) {
        clearInterval(redirectTimer);
        redirectTimer = null;
      }
      if (searchResults) searchResults.innerHTML = '';
      setSearchStatus('', '');

      if (!input) {
        setSearchStatus('يرجى إدخال رقم الهوية أو رقم الطلب.', 'error');
        return;
      }

      setSearchStatus('جاري الاستعلام عن البيانات...', 'info');
      try {
        var data = [];
        if (/^\d+$/.test(input)) {
          var byId = await supabaseClient.from('clients').select('*').eq('id', input).limit(10);
          if (!byId.error && byId.data && byId.data.length) {
            data = byId.data;
          } else {
            var byNat = await supabaseClient.from('clients').select('*').eq('nationalId', input).limit(10);
            if (byNat.error) throw byNat.error;
            data = byNat.data || [];
          }
        } else {
          var byNat2 = await supabaseClient.from('clients').select('*').eq('nationalId', input).limit(10);
          if (byNat2.error) throw byNat2.error;
          data = byNat2.data || [];
        }

        if (!data.length) {
          setSearchStatus('لم يتم العثور على أي بيانات مسجلة بهذا الرقم.', 'error');
          return;
        }

        setSearchStatus('', '');
        var firstInfo = null;
        var firstItem = null;
        data.forEach(function (item) {
          var built = buildResultCard(item);
          if (searchResults) searchResults.insertAdjacentHTML('beforeend', built.html);
          if (!firstInfo && !built.blocked && built.whatsappUrl) {
            firstInfo = built;
            firstItem = item;
          }
        });
        if (firstInfo && firstItem) {
          startWhatsappRedirect(firstItem, firstInfo);
        }
      } catch (err) {
        setSearchStatus('حدث خطأ أثناء البحث: ' + (err && err.message ? err.message : 'خطأ'), 'error');
      }
    }

    if (searchBtn) searchBtn.addEventListener('click', searchClient);
    if (searchInput) {
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          searchClient();
        }
      });
    }

    updateCountryCode();
  });
})();
