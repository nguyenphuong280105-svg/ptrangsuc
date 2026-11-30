const fs = require('fs');
const path = require('path');

const baseUrl = process.env.STORE_FRONT_URL || 'http://localhost:3088';
const apiUrl = process.env.API_URL || 'http://localhost:4188/api/v1';
const routes = [
  '/',
  '/nhan',
  '/vongtay',
  '/daychuyen',
  '/bongtai',
  '/lactay',
  '/qua-tang',
  '/bo-suu-tap',
  '/chon-theo-menh',
  '/thiet-ke-3d',
  '/checkout',
  '/don-hang',
];

async function fetchText(url) {
  const res = await fetch(url, { redirect: 'follow' });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function main() {
  const apiChecks = [
    `${apiUrl}/health`,
    `${apiUrl}/products?category=nhan&limit=2`,
    `${apiUrl}/categories/nhan`,
    `${apiUrl}/site`,
    `${apiUrl}/admin/dashboard`,
    `${apiUrl}/admin/orders`,
    `${apiUrl}/admin/inventory`,
  ];

  console.log('Checking API endpoints...');
  for (const url of apiChecks) {
    const res = await fetchText(url);
    console.log(`${url} => ${res.status} ${res.ok ? 'OK' : 'FAIL'}`);
    if (!res.ok) {
      console.log(res.text.slice(0, 300));
      process.exitCode = 1;
    }
  }

  console.log('Checking storefront routes...');
  for (const route of routes) {
    const url = `${baseUrl}${route}`;
    const res = await fetchText(url);
    console.log(`${route} => ${res.status} ${res.ok ? 'OK' : 'FAIL'}`);
    if (!res.ok) {
      console.log(res.text.slice(0, 300));
      process.exitCode = 1;
    }
  }

  if (!process.exitCode) {
    console.log('Smoke test passed.');
  }
}

main().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
