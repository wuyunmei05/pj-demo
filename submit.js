const crypto = require('crypto');
let loginCounts = global.__login_counts__ || (global.__login_counts__ = new Map());

const SERVER_SECRET = process.env.NETLIFY_SERVER_SECRET || 'dev-secret';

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
    const { token, phone, products } = JSON.parse(event.body || '{}');
    if (!token || !phone || !products) return { statusCode: 400, body: JSON.stringify({ error: '参数缺失' }) };

    const payload = verifyToken(token);
    if (!payload || payload.phone !== phone) return { statusCode: 403, body: JSON.stringify({ error: '无效会话' }) };

    const sum = Number(products.s1 || 0) + Number(products.s2 || 0) + Number(products.s3 || 0);
    if (sum === 0) return { statusCode: 400, body: JSON.stringify({ error: '至少选择一个产品' }) };

    // 注意：当前实现不持久化提交记录，仅返回成功。若需记录，请使用 Edge KV 或外部 DB。
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: '服务器错误' }) };
  }
};
