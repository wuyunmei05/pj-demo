const crypto = require('crypto');
let codes = global.__codes_map__ || (global.__codes_map__ = new Map());
let loginCounts = global.__login_counts__ || (global.__login_counts__ = new Map());

const SERVER_SECRET = process.env.NETLIFY_SERVER_SECRET || 'dev-secret';

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_SECRET).update(header + '.' + body).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  try {
    const [h, b, s] = token.split('.');
    const expected = crypto.createHmac('sha256', SERVER_SECRET).update(h + '.' + b).digest('base64url');
    if (expected !== s) return null;
    return JSON.parse(Buffer.from(b, 'base64url').toString());
  } catch (e) { return null; }
}

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  try {
    const { phone, code } = JSON.parse(event.body || '{}');
    if (!phone || !code) return { statusCode: 400, body: JSON.stringify({ error: '参数缺失' }) };

    const rec = codes.get(phone);
    if (!rec) return { statusCode: 400, body: JSON.stringify({ error: '请先获取验证码' }) };
    if (Date.now() > rec.expiresAt) { codes.delete(phone); return { statusCode: 400, body: JSON.stringify({ error: '验证码已过期' }) }; }
    if (rec.code !== code) return { statusCode: 400, body: JSON.stringify({ error: '验证码错误' }) };

    // 登录计数限制：同一手机号最多登录 5 次
    const cnt = loginCounts.get(phone) || 0;
    if (cnt >= 5) return { statusCode: 403, body: JSON.stringify({ error: '该手机号已达最大登录次数（5 次）' }) };
    loginCounts.set(phone, cnt + 1);

    // 签发 session token
    const payload = { phone, iat: Date.now(), count: cnt + 1 };
    const token = signToken(payload);
    codes.delete(phone);
    return { statusCode: 200, body: JSON.stringify({ ok: true, token }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: '服务器错误' }) };
  }
};
