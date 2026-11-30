# ZENORA SQLite API Server

## Quick start

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm start
```

The API listens on port `4088` by default and exposes the storefront-compatible catalog endpoints under `/api/v1`.
If `4088` is already occupied by another local app, run `PORT=4188 npm start` and point `NEXT_PUBLIC_API_URL` to `http://localhost:4188/api/v1`.

## Catalog + admin endpoints

- `GET /api/v1/health`
- `GET /api/v1/categories`
- `GET /api/v1/categories/:idOrSlug`
- `GET /api/v1/collections`
- `GET /api/v1/collections/:idOrSlug`
- `GET /api/v1/products`
- `GET /api/v1/products/:idOrSlug`
- `GET /api/v1/products/:idOrSlug/related`
- `GET /api/v1/gifts`
- `GET /api/v1/support`
- `GET /api/v1/site`
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/orders`
- `PATCH /api/v1/admin/orders/:id/status`
- `GET /api/v1/admin/inventory`

## Example curl requests

```bash
curl http://localhost:4088/api/v1/health
curl "http://localhost:4088/api/v1/products?category=nhan&limit=6"
curl http://localhost:4088/api/v1/products/nhan-nguyet-quang-vang-18k-ruby
curl http://localhost:4088/api/v1/categories/nhan
```

## Database

The database is stored in `server/data/zenora.sqlite` and is initialized from `server/schema.sql`.
The static storefront JSON from `apps/storefront/public/data` is imported into SQLite via `server/seed.js`.
