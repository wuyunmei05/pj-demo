const crypto = require('crypto');
let codes = global.__codes_map__ || (global.__codes_map__ = new Map());

// If Tencent SMS config provided, try to use qcloudsms_js, otherwise use test mode
let smsClient = null;
try {
  const qcloud = require('qcloudsms_js');
  const appid = process.env.TENCENT_SMS_APPID;
  const appkey = process.env.TENCENT_SMS_APPKEY; // optional depending on SDK
  if (process.env.TENCENT_SMS_APPID && process.env.TENCENT_SMS_APPKEY) {
    smsClient = { qcloud, appid, appkey };
  }
} catch (e) {
  // ignore
}

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  try {
    const { phone } = JSON.parse(event.body || '{}');
    if (!phone || !/^1\d{10}$/.test(phone)) return { statusCode: 400, body: JSON.stringify({ error: '手机号格式错误' }) };

    // 生成 6 位验证码
    const code = ('' + Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 5 * 60 * 1000;
    codes.set(phone, { code, expiresAt });

    if (smsClient) {
      try {
        const qcloud = smsClient.qcloud;
        const SmsSender = qcloud.SmsSingleSender;
        const ssender = new SmsSender(smsClient.appid, process.env.TENCENT_SECRET_KEY || smsClient.appkey);
        const params = [code, '5'];
        await new Promise((resolve, reject) => {
          ssender.sendWithParam('86', phone, process.env.TENCENT_SMS_TEMPLATE || process.env.TENCENT_SMS_TEMPLATE_ID || '7878', params, process.env.TENCENT_SMS_SIGN || 'MySign', '', '', (err, res, resData) => {
            if (err) return reject(err);
            resolve(resData);
          });
        });
      } catch (e) {
        // fallback to test-mode response
        console.error('sms send error, fallback to debug code:', e);
        return { statusCode: 200, body: JSON.stringify({ ok: true, debug: true, code }) };
      }
    } else {
      // test mode: return code to caller (useful for local dev)
      return { statusCode: 200, body: JSON.stringify({ ok: true, debug: true, code }) };
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: '服务器错误' }) };
  }
};
