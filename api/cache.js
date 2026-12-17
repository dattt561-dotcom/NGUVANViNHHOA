// api/cache.js — Vercel Serverless Edge Cache cho Physics Hub (Supabase)
// Đặt file tại: <thư_mục_gốc_repo>/api/cache.js
// Kiểm tra nhanh: https://<ten-mien-vercel>.vercel.app/api/cache?health=1

const ALLOWED_ORIGINS = '*'; // Có thể đổi thành domain cụ thể nếu muốn khóa chặt hơn

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, apikey');
}

function getSupabaseEnv() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).replace(/\/+$/, '');

  const key =
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    '';

  return { url, key };
}

function safeId(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Chỉ hỗ trợ GET.' });
  }

  const { url: supabaseUrl, key: supabaseKey } = getSupabaseEnv();

  // Kiểm tra nhanh xem endpoint & biến môi trường đã nhận chưa
  if (req.query?.health === '1') {
    return res.status(200).json({
      ok: true,
      service: 'physics-hub-vercel-cache',
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasSupabaseKey: Boolean(supabaseKey),
      timestamp: new Date().toISOString()
    });
  }

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      ok: false,
      error: 'Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_ANON_KEY trên Vercel.'
    });
  }

  const type = String(req.query?.type || 'assignments').toLowerCase();
  const classId = safeId(req.query?.classId);
  const classCode = String(req.query?.classCode || '').trim().toUpperCase();

  let restUrl = '';
  if (type === 'class' && classCode) {
    // Tra cứu thông tin cơ bản của lớp theo mã lớp (phục vụ link mời / QR)
    const cleanCode = classCode.replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) {
      return res.status(400).json({ ok: false, error: 'Mã lớp không hợp lệ.' });
    }
    restUrl =
      `${supabaseUrl}/rest/v1/classes` +
      `?code=eq.${encodeURIComponent(cleanCode)}` + `&select=id,name,code,grade,subject,teacher_code` + `&limit=1`; } else if (type === 'assignments' && classId) { // Chỉ trả về metadata công khai của danh sách bài tập (không trả đáp án / đề chi tiết) restUrl = `${supabaseUrl}/rest/v1/assignments` +
      `?class_id=eq.${encodeURIComponent(classId)}` + `&select=id,title,type,topic,due_date,time_limit,created_at` + `&order=created_at.desc` + `&limit=100`; } else { return res.status(400).json({ ok: false, error: 'Thiếu tham số hợp lệ. Dùng ?classId=... hoặc ?type=class&classCode=...' }); }  try { const headers = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`,
      Accept: 'application/json'
    };

    // Nếu người dùng truyền token đăng nhập riêng, ưu tiên dùng để RLS vẫn hoạt động đúng
    if (req.headers?.authorization && /^Bearer\s+/i.test(req.headers.authorization)) {
      headers.Authorization = req.headers.authorization;
    }

    const upstream = await fetch(restUrl, { headers });
    const text = await upstream.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    if (!upstream.ok) {
      // Không cache lỗi để tránh 1 lỗi tạm bị giữ lại trên CDN
      res.setHeader('Cache-Control', 'no-store');
      return res.status(upstream.status).json({
        ok: false,
        error: data?.message || data?.error || 'Supabase trả lỗi.',
        details: data
      });
    }

    // Nếu có Bearer token riêng tư -> chỉ cache private ở trình duyệt, tránh lộ chéo tài khoản trên CDN
    if (req.headers?.authorization) {
      res.setHeader('Cache-Control', 'private, max-age=15, stale-while-revalidate=30');
    } else {
      // Dữ liệu công khai -> Vercel Edge CDN cache 30s, trả tức thì cho hàng trăm học sinh cùng lúc
      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    }

    return res.status(200).json({
      ok: true,
      cachedAt: new Date().toISOString(),
      data
    });
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({
      ok: false,
      error: 'Không kết nối được tới Supabase.',
      message: err?.message || String(err)
    });
  }
}

