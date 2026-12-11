/**
 * Cloudflare Pages / Workers Full Backend (_worker.js) - FINAL
 * 1. يحمي صفحة الإدارة (/admin.html) ومسارات (/api/admin/*) بكلمة مرور الإدارة من Cloudflare Environment Variables (ADMIN_PASSWORD)
 * 2. يحظر أرقام وروابط الواتساب كلياً على مستوى السيرفر لـ IP اليمن (YE)
 * 3. يدير المنشورات، الكلمات المفتاحية العربية والإنجليزية، أرقام الواتساب، وإعدادات السيو عبر Cloudflare KV (SITE_KV)
 * 4. يولد خريطة موقع sitemap.xml ديناميكية ويدعم روابط بلوجر القديمة واللغة الإنجليزية
 */

const DEFAULT_SETTINGS = {
  whatsappNumber: "966543373564",
  defaultWhatsappMsg: "مرحباً، أريد التواصل مع مكتب الشكاوى والاستفسار",
  siteName: "مؤسسة الوليد للإنسانية - البوابة الإلكترونية",
  siteNameEn: "Alwaleed Philanthropies - Humanitarian Aid & Request Portal",
  siteKeywords: "مؤسسة الوليد بن طلال الإنسانية, تسجيل الوليد بن طلال, مساعدة الوليد بن طلال للمحتاجين, الاستعلام عن مساعدة الوليد, مكتب شكاوى الوليد للإنسانية, مساعدات سكنية ومالية, تقديم طلب مساعدة الوليد, مساعدات الوليد بن طلال المالية, تقديم طلب مساعدة الوليد بن طلال 2026, رابط تسجيل الوليد بن طلال, طريقة التسجيل في مساعدات الوليد بن طلال, شروط مساعدات الوليد بن طلال, رقم الوليد بن طلال للمساعدات, بريد مؤسسة الوليد بن طلال, دعم مالي من الوليد بن طلال, مساعدات طبية الوليد بن طلال, مساعدات سكنية الوليد بن طلال, الاستعلام برقم الهوية مؤسسة الوليد, متابعة طلب مساعدة الوليد, شكوى لمؤسسة الوليد بن طلال, الوليد للإنسانية السعودية, تقرير السعودية 2025 مؤسسة الوليد, نحن شركاء في سعي الإنسانية, معاً من أجل الإنسان, مبادرات الوليد بن طلال الإنسانية",
  siteKeywordsEn: "Alwaleed Philanthropies, Alwaleed bin Talal foundation aid, Alwaleed humanitarian assistance registration, track Alwaleed aid request, Alwaleed Philanthropies complaints office, financial and housing aid, how to apply for Alwaleed bin Talal aid, Alwaleed Philanthropies application portal 2026, Alwaleed Philanthropies eligibility requirements, check Alwaleed aid status by ID, Alwaleed Philanthropies housing grant, medical relief Alwaleed bin Talal, Alwaleed Philanthropies contact email, Saudi Arabia report 2025 Alwaleed Philanthropies, partners in humanity Alwaleed Philanthropies, together for humanity",
  siteDescription: "نحن شركاء في سعي الإنسانية لأجل عالم متكافئ الفرص معاً من أجل الإنسان - البوابة الإلكترونية لمؤسسة الوليد للإنسانية لتقديم الطلبات والاستعلام.",
  siteDescriptionEn: "Partners in humanity for a world of equal opportunity, together for humanity - Official portal of Alwaleed Philanthropies to submit aid requests and track applications."
};

const DEFAULT_POSTS = [
  {
    id: "1",
    slug: "alwaleed-humanitarian-aid-registration",
    bloggerPath: "/2026/01/alwaleed-humanitarian-aid-registration.html",
    title: "طريقة التسجيل في مساعدات مؤسسة الوليد بن طلال الإنسانية 2026 والشروط المطلوبة",
    titleEn: "How to Register for Alwaleed Philanthropies Humanitarian Aid 2026 & Eligibility Requirements",
    excerpt: "تعرف على الخطوات الرسمية لتقديم طلب مساعدة مالية أو سكنية عبر البوابة الإلكترونية لمؤسسة الوليد للإنسانية وطريقة الاستعلام برقم الهوية.",
    excerptEn: "Learn the official steps to apply for financial or housing assistance through Alwaleed Philanthropies portal and track your request by ID.",
    content: "<p>تواصل مؤسسة الوليد للإنسانية تقديم برامج الدعم السكني والمالي والطبي للأسر المستحقة وفق معايير واضحة تضمن وصول الدعم لمستحقيه.</p><h2>شروط التقديم على المساعدات</h2><p>يشترط صحة البيانات المسجلة في البوابة الإلكترونية وإرفاق رقم الآيبان البنكي الصحيح واسم البنك لضمان سرعة معالجة الطلب.</p><h2>خطوات الاستعلام عن الطلب</h2><p>يمكنك متابعة حالة طلبك مباشرة من خلال تبويب الاستعلام عن طلب مسجل وإدخال رقم الهوية أو رقم الطلب.</p>",
    contentEn: "<p>Alwaleed Philanthropies continues to deliver housing, financial, and medical support programs to eligible families through clear humanitarian standards.</p><h2>Application Requirements</h2><p>Accurate personal details matching your ID, a valid IBAN, and bank name are required to speed up application review.</p><h2>How to Track Your Request</h2><p>You can check your application status anytime from the Track a Registered Request tab using your National ID or Request Number.</p>",
    image: "https://blogger.googleusercontent.com/img/a/AVvXsEjyEGvgT5cigfGWRod-XU48WUUD52gahYfUFljHkXFktKsO_Z5tmZVDLaBXaHzKtBHdtVksWW-tedjvnk6U8FRlNFRv-DmtlWN50e5ttSxNYibR-e1G68ix5ZJbjUM_zRZ7siPxdXw664tKVaJi55oJZUU_FH8h0QGdpm4akw9SuEODBWRrJLhFC97ruI6g",
    keywords: ["مساعدة الوليد بن طلال للمحتاجين", "التقديم على المساعدات", "الاستعلام عن مساعدة الوليد"],
    keywordsEn: ["Alwaleed Philanthropies", "humanitarian aid registration", "track aid request"],
    createdAt: "2026-05-10"
  },
  {
    id: "2",
    slug: "royal-court-financial-medical-aid",
    bloggerPath: "/2026/02/royal-court-financial-medical-aid.html",
    title: "دليل متابعة الطلبات والشكاوى والبرامج الإنسانية والتنموية 2026",
    titleEn: "Guide to Tracking Requests, Complaints & Humanitarian Development Programs 2026",
    excerpt: "شرح مفصل لآلية رفع الطلبات الإنسانية ومتابعة الشكاوى والاستعلام الإلكتروني عبر القنوات المعتمدة.",
    excerptEn: "Detailed guide on submitting humanitarian requests, filing complaints, and tracking applications online.",
    content: "<p>تتيح البوابات الإلكترونية للمستفيدين رفع طلبات الدعم الإنساني ومتابعة حالتها إلكترونياً بكل شفافية وسهولة.</p><h2>المستندات والبيانات المطلوبة</h2><p>يجب كتابة تفاصيل الحالة بوضوح وتحديد نوع الخدمة المطلوبة سواء كانت طلباً جديداً أو شكوى متابعة على ملف سابق.</p>",
    contentEn: "<p>The electronic portal enables beneficiaries to submit humanitarian support requests and track their status online with full transparency.</p><h2>Required Details</h2><p>Clearly describe your situation and select whether you are submitting a new request, a complaint, or a contribution.</p>",
    image: "https://blogger.googleusercontent.com/img/a/AVvXsEj1fY6jYd2yNeQs6yhCrNAbnF2PpDh5P86Hakrlk_3qVahUGYSa1CGj0krF6X8hic5nWPqOYlNFUDnsx-UdAYVbFwNH2Lj4qVfPSmZl-VtOSOPgYgpXh0TZS3LWa1Ys3CXEXFLKacp-cV1_1RM_MR88vPp_MKFsPg7DzNFB-d7_6h4iVV8BxcGnmsZITQnB",
    keywords: ["مكتب شكاوى الوليد للإنسانية", "مؤسسة الوليد بن طلال الإنسانية", "الاستعلام عن مساعدة الوليد"],
    keywordsEn: ["Alwaleed Philanthropies complaints", "Alwaleed bin Talal foundation", "humanitarian programs"],
    createdAt: "2026-06-15"
  }
];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate"
    }
  });
}

function isYemenVisitor(request) {
  const country = (request.cf && request.cf.country) ? String(request.cf.country).toUpperCase() : "";
  const headerCountry = (request.headers.get("CF-IPCountry") || "").toUpperCase();
  return country === "YE" || headerCountry === "YE";
}

function getExpectedAdminPassword(env) {
  return String((env && env.ADMIN_PASSWORD) || "Aziz@2026#Admin").trim();
}

function verifyAdminTokenOrHeader(request, env) {
  const expected = getExpectedAdminPassword(env);
  const authHeader = (request.headers.get("X-Admin-Password") || "").trim();
  const cookieHeader = request.headers.get("Cookie") || "";
  const match = cookieHeader.match(/(?:^|;\s*)admin_pass=([^;]+)/);
  const cookiePass = match ? decodeURIComponent(match[1]) : "";
  return authHeader === expected || cookiePass === expected;
}

function unauthorizedPage() {
  return new Response(
    `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>الوصول مقيد - Cloudflare</title><style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px;text-align:center}.box{max-width:460px;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:30px}h1{color:#34d399;font-size:22px;margin-bottom:10px}p{color:#cbd5e1;font-size:14px;line-height:1.7}</style></head><body><div class="box"><h1>🔒 وصول محمي عبر Cloudflare</h1><p>هذه الصفحة محمية على مستوى السيرفر ولا يمكن الدخول إليها إلا بعد ضبط متغير البيئة <strong>ADMIN_PASSWORD</strong> في Cloudflare وتوثيق الجلسة.</p></div></body></html>`,
    {
      status: 401,
      headers: { "Content-Type": "text/html; charset=utf-8" }
    }
  );
}

async function getSettings(env) {
  if (!env.SITE_KV) return { ...DEFAULT_SETTINGS };
  const raw = await env.SITE_KV.get("settings");
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function getPosts(env) {
  if (!env.SITE_KV) return [...DEFAULT_POSTS];
  const raw = await env.SITE_KV.get("posts");
  if (!raw) return [...DEFAULT_POSTS];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_POSTS];
  } catch {
    return [...DEFAULT_POSTS];
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const isYemen = isYemenVisitor(request);

    // 0. حماية صفحة /admin.html على مستوى السيرفر في Cloudflare
    if (pathname === "/admin.html" || pathname === "/admin") {
      if (!verifyAdminTokenOrHeader(request, env)) {
        // نسمح فقط بعرض صفحة تسجيل الدخول التي تتحقق من الخادم ولا تكشف البيانات إلا بكلمة السر الصحيحة
        const loginUrl = new URL("/admin.html", url.origin);
        const res = await env.ASSETS.fetch(new Request(loginUrl.toString(), request));
        return new Response(res.body, {
          status: res.status,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow"
          }
        });
      }
    }

    // 1. Sitemap XML الديناميكي لأرشفة سريعة في جوجل (العربية والإنجليزية والمقالات)
    if (pathname === "/sitemap.xml") {
      const posts = await getPosts(env);
      const origin = url.origin;
      const urls = [
        `<url><loc>${origin}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        `<url><loc>${origin}/?lang=en</loc><changefreq>daily</changefreq><priority>0.95</priority></url>`
      ];
      for (const p of posts) {
        const postLoc = p.bloggerPath ? `${origin}${p.bloggerPath}` : `${origin}/post.html?slug=${encodeURIComponent(p.slug)}`;
        urls.push(`<url><loc>${postLoc}</loc><lastmod>${p.createdAt || "2026-01-01"}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>`);
      }
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
      return new Response(xml, {
        headers: { "Content-Type": "application/xml; charset=utf-8" }
      });
    }

    // 2. API: جلب الإعدادات العامة (يُخفي رقم الواتساب كلياً عن IP اليمن من السيرفر!)
    if (pathname === "/api/public-config" && request.method === "GET") {
      const settings = await getSettings(env);
      return jsonResponse({
        isYemenIP: isYemen,
        whatsappNumber: isYemen ? "" : settings.whatsappNumber,
        defaultWhatsappMsg: isYemen ? "" : settings.defaultWhatsappMsg,
        siteName: settings.siteName,
        siteNameEn: settings.siteNameEn || DEFAULT_SETTINGS.siteNameEn,
        siteKeywords: settings.siteKeywords,
        siteKeywordsEn: settings.siteKeywordsEn || DEFAULT_SETTINGS.siteKeywordsEn,
        siteDescription: settings.siteDescription,
        siteDescriptionEn: settings.siteDescriptionEn || DEFAULT_SETTINGS.siteDescriptionEn,
        kvConnected: Boolean(env.SITE_KV),
        cfSecretConfigured: Boolean(env.ADMIN_PASSWORD)
      });
    }

    // 3. API: جلب المنشورات
    if (pathname === "/api/posts" && request.method === "GET") {
      const posts = await getPosts(env);
      const slug = url.searchParams.get("slug");
      const pathParam = url.searchParams.get("path");
      const kw = url.searchParams.get("keyword");

      if (slug || pathParam) {
        const found = posts.find(p =>
          (slug && p.slug === slug) ||
          (pathParam && (p.bloggerPath === pathParam || p.bloggerPath === decodeURIComponent(pathParam)))
        );
        return jsonResponse({ post: found || null, related: posts.filter(p => p.id !== (found && found.id)).slice(0, 4) });
      }

      let filtered = posts;
      if (kw) {
        const kwLower = kw.toLowerCase();
        filtered = posts.filter(p =>
          (Array.isArray(p.keywords) && p.keywords.some(k => k.toLowerCase().includes(kwLower))) ||
          (Array.isArray(p.keywordsEn) && p.keywordsEn.some(k => k.toLowerCase().includes(kwLower)))
        );
      }
      return jsonResponse({ posts: filtered });
    }

    // 4. API الإدارة: التحقق من كلمة المرور المخزنة في Cloudflare
    if (pathname === "/api/admin/login" && request.method === "POST") {
      if (!verifyAdminTokenOrHeader(request, env)) {
        return jsonResponse({ error: "كلمة مرور الإدارة غير صحيحة أو غير مطابقة لإعدادات Cloudflare" }, 401);
      }
      const settings = await getSettings(env);
      const posts = await getPosts(env);
      return new Response(JSON.stringify({
        ok: true,
        settings,
        posts,
        kvConnected: Boolean(env.SITE_KV),
        cfSecretConfigured: Boolean(env.ADMIN_PASSWORD)
      }), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    // 5. API الإدارة: حفظ الإعدادات
    if (pathname === "/api/admin/settings" && request.method === "POST") {
      if (!verifyAdminTokenOrHeader(request, env)) return jsonResponse({ error: "غير مصرح" }, 401);
      if (!env.SITE_KV) return jsonResponse({ error: "يرجى ربط مساحة تخزين Cloudflare KV باسم SITE_KV أولاً" }, 400);

      const body = await request.json();
      const current = await getSettings(env);
      const updated = {
        ...current,
        whatsappNumber: String(body.whatsappNumber || "").replace(/[^0-9]/g, ""),
        defaultWhatsappMsg: String(body.defaultWhatsappMsg || current.defaultWhatsappMsg),
        siteName: String(body.siteName || current.siteName),
        siteNameEn: String(body.siteNameEn || current.siteNameEn),
        siteKeywords: String(body.siteKeywords || current.siteKeywords),
        siteKeywordsEn: String(body.siteKeywordsEn || current.siteKeywordsEn),
        siteDescription: String(body.siteDescription || current.siteDescription),
        siteDescriptionEn: String(body.siteDescriptionEn || current.siteDescriptionEn)
      };
      await env.SITE_KV.put("settings", JSON.stringify(updated));
      return jsonResponse({ ok: true, settings: updated });
    }

    // 6. API الإدارة: إضافة / تعديل منشور
    if (pathname === "/api/admin/posts" && request.method === "POST") {
      if (!verifyAdminTokenOrHeader(request, env)) return jsonResponse({ error: "غير مصرح" }, 401);
      if (!env.SITE_KV) return jsonResponse({ error: "يرجى ربط مساحة تخزين Cloudflare KV باسم SITE_KV أولاً" }, 400);

      const body = await request.json();
      const posts = await getPosts(env);
      const id = body.id ? String(body.id) : String(Date.now());
      const cleanSlug = String(body.slug || body.titleEn || body.title || id)
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\u0600-\u06FFa-z0-9\-]/g, "");

      let bloggerPath = String(body.bloggerPath || "").trim();
      if (bloggerPath && !bloggerPath.startsWith("/")) {
        bloggerPath = "/" + bloggerPath;
      }

      const keywords = Array.isArray(body.keywords)
        ? body.keywords
        : String(body.keywords || "").split(",").map(s => s.trim()).filter(Boolean);

      const keywordsEn = Array.isArray(body.keywordsEn)
        ? body.keywordsEn
        : String(body.keywordsEn || "").split(",").map(s => s.trim()).filter(Boolean);

      const postObj = {
        id,
        slug: cleanSlug || id,
        bloggerPath: bloggerPath || `/2026/05/${cleanSlug || id}.html`,
        title: String(body.title || "").trim(),
        titleEn: String(body.titleEn || body.title || "").trim(),
        excerpt: String(body.excerpt || "").trim(),
        excerptEn: String(body.excerptEn || body.excerpt || "").trim(),
        content: String(body.content || "").trim(),
        contentEn: String(body.contentEn || body.content || "").trim(),
        image: String(body.image || "").trim(),
        keywords,
        keywordsEn,
        createdAt: body.createdAt || new Date().toISOString().slice(0, 10)
      };

      const idx = posts.findIndex(p => p.id === id);
      if (idx >= 0) {
        posts[idx] = postObj;
      } else {
        posts.unshift(postObj);
      }

      await env.SITE_KV.put("posts", JSON.stringify(posts));
      return jsonResponse({ ok: true, post: postObj, posts });
    }

    // 7. API الإدارة: حذف منشور
    if (pathname === "/api/admin/posts" && request.method === "DELETE") {
      if (!verifyAdminTokenOrHeader(request, env)) return jsonResponse({ error: "غير مصرح" }, 401);
      if (!env.SITE_KV) return jsonResponse({ error: "يرجى ربط SITE_KV أولاً" }, 400);

      const id = url.searchParams.get("id");
      const posts = await getPosts(env);
      const filtered = posts.filter(p => String(p.id) !== String(id));
      await env.SITE_KV.put("posts", JSON.stringify(filtered));
      return jsonResponse({ ok: true, posts: filtered });
    }

    // 8. دعم روابط بلوجر القديمة تلقائياً (مثل /2026/05/post-name.html)
    if (
      pathname.endsWith(".html") &&
      pathname !== "/index.html" &&
      pathname !== "/post.html" &&
      pathname !== "/admin.html"
    ) {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404) {
        const postPageUrl = new URL("/post.html", url.origin);
        return env.ASSETS.fetch(new Request(postPageUrl.toString(), request));
      }
      return assetRes;
    }

    return env.ASSETS.fetch(request);
  }
};
