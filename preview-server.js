const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

// In-memory order store (handle→{amount,items,status})
const ORDER_STORE = new Map();

const PORT = 5000;

// Asset filename mappings (clean name → actual file)
const ASSET_MAP = {
  'logo.webp':              'logo_1782983469773.webp',
  'p-prob-resin.webp':      'imgi_147_thumb_1782983434156.webp',
  'p-nabhyam.webp':         'imgi_148_thumb_1782983434159.webp',
  'p-wincardio.webp':       'imgi_146_thumb_1782983434161.webp',
  'p-combo-group.webp':     'imgi_142_thumb_1782983434162.webp',
  'p-dybfuel.webp':         'imgi_128_thumb_1782983434163.webp',
  'p-127.webp':             'imgi_127_thumb_1782983434163.webp',
  'p-124.webp':             'imgi_124_thumb_1782983434164.webp',
  'banner-wellness.png':    'ChatGPT_Image_Jul_2,_2026,_03_21_46_PM_1782985911649.png',
  'banner-protein.png':     'banner_2_1782985781122.png',
  'banner-process.png':     'banner_3_1782985781127.png',
};

const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
};

function getBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => data += c);
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

// ---------- Cashfree helpers ----------
const CF_APP_ID     = process.env.CASHFREE_APP_ID     || '';
const CF_SECRET_KEY = process.env.CASHFREE_SECRET_KEY || '';
const CF_ENV        = process.env.CASHFREE_ENV        || 'sandbox'; // sandbox | production
const CF_BASE       = CF_ENV === 'production'
  ? 'https://api.cashfree.com/pg'
  : 'https://sandbox.cashfree.com/pg';

function cfRequest(method, endpoint, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const url = new URL(CF_BASE + endpoint);
    const opts = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': CF_APP_ID,
        'x-client-secret': CF_SECRET_KEY,
        'x-api-version': '2023-08-01',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };
    const req = https.request(opts, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ---------- HTTP Server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  // ─── API: Create Cashfree Order ───
  if (req.method === 'POST' && pathname === '/api/cashfree/create-order') {
    try {
      const body = await getBody(req);
      if (!CF_APP_ID || !CF_SECRET_KEY) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Cashfree credentials not configured. Please set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Replit Secrets.' }));
      }
      // Server-side amount computation from cart items (ignore client-provided amount)
      const items = Array.isArray(body.items) ? body.items : [];
      if (!items.length) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Cart is empty' }));
      }
      // Import product prices from a trusted source (hardcoded server-side)
      const PRICES = {
        'livvra-dy-b-fuel-ras': 839, 'livvra-dy-b-fuel-combo': 1559,
        'livvra-prob-resin-juice': 799, 'livvra-wincardio-juice': 849,
        'kumkumadi-beauty-oil': 1399, 'livvra-nabhyam-amrit-oil': 550,
        'livvra-gold-shilajit-resin': 1259, 'livvra-gold-shilajit-combo': 2599,
        'livvra-yeast-protein-chocolate': 1750, 'livvra-yeast-protein-mango': 1750,
        'livvra-yeast-protein-vanilla': 1750, 'livvra-yeast-protein-combo': 4549,
      };
      let subtotal = 0;
      for (const item of items) {
        const price = PRICES[item.handle];
        if (!price) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Unknown product: ' + item.handle })); }
        subtotal += price * Math.max(1, Math.min(10, parseInt(item.qty) || 1));
      }
      const shipping = subtotal >= 500 ? 0 : 80;
      const amount = subtotal + shipping;

      // Use a cryptographically random order ID to prevent enumeration
      const orderId = 'LIV-' + crypto.randomBytes(8).toString('hex').toUpperCase();
      ORDER_STORE.set(orderId, { amount, items, status: 'pending', created: Date.now() });

      const cfBody = {
        order_id: orderId,
        order_amount: amount,
        order_currency: 'INR',
        customer_details: {
          customer_id: 'cust_' + crypto.randomBytes(4).toString('hex'),
          customer_name:  String(body.name  || 'Customer').slice(0, 80),
          customer_email: String(body.email || 'customer@livvraindia.com').slice(0, 120),
          customer_phone: String(body.phone || '9999999999').replace(/\D/g,'').slice(0,10),
        },
        order_meta: {
          return_url: `${process.env.REPLIT_DEV_DOMAIN ? 'https://'+process.env.REPLIT_DEV_DOMAIN : 'http://localhost:5000'}/#order-success?order_id=${orderId}`,
          notify_url: '',
        },
        order_note: 'LIVVRA Ayurvedic Order – ' + items.length + ' item(s)',
      };
      const cf = await cfRequest('POST', '/orders', cfBody);
      res.writeHead(cf.status, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ order_id: orderId, environment: CF_ENV, ...cf.body }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: e.message }));
    }
  }

  // ─── API: Verify Cashfree Payment ───
  if (req.method === 'GET' && pathname === '/api/cashfree/verify') {
    try {
      const orderId = url.searchParams.get('order_id');
      if (!orderId || !/^LIV-[0-9A-F]{16}$/.test(orderId)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Invalid order_id' }));
      }
      if (!CF_APP_ID || !CF_SECRET_KEY) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Cashfree not configured' }));
      }
      const cf = await cfRequest('GET', `/orders/${orderId}`, null);
      // Update local store
      if (cf.body && cf.body.order_status && ORDER_STORE.has(orderId)) {
        const stored = ORDER_STORE.get(orderId);
        stored.status = cf.body.order_status;
        ORDER_STORE.set(orderId, stored);
      }
      // Only return safe fields - no raw Cashfree payload
      const status = cf.body?.order_status || 'UNKNOWN';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ order_id: orderId, status, paid: status === 'PAID' }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: e.message }));
    }
  }

  // ─── Static Assets ───
  if (pathname.startsWith('/assets/')) {
    const assetName = pathname.replace('/assets/', '');
    const actualFile = ASSET_MAP[assetName];
    if (actualFile) {
      const filePath = path.join(__dirname, 'attached_assets', actualFile);
      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        return fs.createReadStream(filePath).pipe(res);
      }
    }
    res.writeHead(404); return res.end('Asset not found');
  }

  // ─── Serve HTML ───
  if (pathname === '/' || pathname === '/index.html') {
    const html = fs.readFileSync(path.join(__dirname, 'livvra-preview.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(html);
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🌿 LIVVRA Store running → http://0.0.0.0:${PORT}`);
});
