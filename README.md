# CampusConnect

**Öğrenci:** YMAN ALSHEABE  
**Okul No:** 23080410056

Üniversite öğrenci toplulukları için geliştirilen polyglot backend platformu. NestJS ana servis olarak kullanıcı, etkinlik, GraphQL ve JWT akışlarını yönetir; Go servisi ise bildirim, webhook, analytics, API key doğrulama ve rate limiting katmanlarını sağlar.

## Teknolojiler

- NestJS 10+ with TypeScript strict mode
- Prisma ORM + PostgreSQL
- Apollo GraphQL
- JWT authentication
- Go 1.21+ with `net/http`
- Docker Compose

## Mimari Özeti

- `NestJS (:3000)`:
  - REST: `/api/v1/users`, `/api/v1/events`, `/api/v1/auth`
  - GraphQL: `/graphql`
  - Swagger: `/api-docs`
- `Go (:8080)`:
  - REST: `/api/v1/webhooks/events`, `/api/v1/notifications`, `/api/v1/analytics/*`
  - API Key middleware + token bucket rate limiting
- `PostgreSQL (:5432)`:
  - Shared schema for users, events, event participation, notifications
- Webhook flow:
  - Event created in NestJS
  - NestJS signs the raw JSON payload with HMAC-SHA256
  - Go validates `X-Webhook-Signature` and persists the notification

## Klasör Yapısı

```text
.
|-- .env.example
|-- .gitignore
|-- README.md
|-- docker-compose.yml
|-- requests.http
`-- apps
    |-- go-service
    |   |-- .env.example
    |   |-- Dockerfile
    |   |-- go.mod
    |   |-- go.sum
    |   |-- cmd/api
    |   `-- internal
    `-- nestjs
        |-- .env.example
        |-- Dockerfile
        |-- package.json
        |-- prisma
        `-- src
```

## Kurulum

### Gereksinimler

- Docker Desktop or Docker Engine
- Optional local setup: Node.js 20+, Go 1.21+, PostgreSQL 15+

### Tek Komut ile Çalıştırma

```bash
docker-compose up -d
```

Servisler:

- Swagger UI: `http://localhost:3000/api-docs`
- GraphQL: `http://localhost:3000/graphql`
- NestJS health: `http://localhost:3000/health`
- Go health: `http://localhost:8080/health`

### NestJS Servisini Ayrı Çalıştırma

```bash
cd apps/nestjs
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run build
node dist/main.js
```

### Go Servisini Ayrı Çalıştırma

```bash
cd apps/go-service
go mod download
cp .env.example .env
go run ./cmd/api
```

## Environment Variables

### Root `.env.example`

| Variable | Açıklama |
| --- | --- |
| `POSTGRES_DB` | PostgreSQL database name |
| `POSTGRES_USER` | PostgreSQL username |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `DATABASE_URL` | Shared PostgreSQL connection string |
| `PORT` | NestJS port |
| `GO_SERVICE_PORT` | Go service port |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | Token lifetime |
| `GO_SERVICE_URL` | Go service base URL |
| `GO_WEBHOOK_URL` | Full webhook URL used by NestJS |
| `GO_API_KEY` | API key expected by Go middleware |
| `WEBHOOK_SECRET` | HMAC secret used for webhook signing |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost |
| `PRISMA_LOG_QUERIES` | Enables Prisma SQL logs for N+1 inspection |

### Service `.env.example` Files

- [apps/nestjs/.env.example](C:/Users/yaman/OneDrive/Desktop/New folder (3)/apps/nestjs/.env.example)
- [apps/go-service/.env.example](C:/Users/yaman/OneDrive/Desktop/New folder (3)/apps/go-service/.env.example)

## API Endpoint Listesi

### NestJS REST

| Method | Path | Auth | Açıklama | Olası Hatalar |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | No | Yeni kullanıcı oluşturur ve JWT döner | `409`, `422` |
| POST | `/api/v1/auth/login` | No | Login ve JWT üretir | `401`, `422` |
| POST | `/api/v1/users` | No | Yeni kullanıcı oluşturur | `409`, `422` |
| GET | `/api/v1/users` | No | Kullanıcı listesi | `500` |
| GET | `/api/v1/users/:id` | No | Tekil kullanıcı getirir | `404` |
| PATCH | `/api/v1/users/:id` | No | Kullanıcı günceller | `404`, `409`, `422` |
| DELETE | `/api/v1/users/:id` | No | Kullanıcı siler | `404` |
| POST | `/api/v1/events` | Bearer JWT | Yeni etkinlik oluşturur ve webhook yollar | `401`, `422` |
| GET | `/api/v1/events` | No | Pagination/filter/sort ile event listeler | `422` |
| GET | `/api/v1/events/:id` | No | Tekil event getirir | `404` |
| PATCH | `/api/v1/events/:id` | Bearer JWT | Event günceller | `401`, `404`, `409`, `422` |
| DELETE | `/api/v1/events/:id` | Bearer JWT | Event siler | `401`, `404` |

### GraphQL

| Operation | Açıklama |
| --- | --- |
| `events` | Tüm etkinlikleri listeler |
| `event(id: Int!)` | Tekil etkinlik getirir |
| `myEvents` | JWT sahibi kullanıcının katıldığı etkinlikleri listeler |
| `joinEvent(eventId: Int!)` | Kullanıcıyı etkinliğe ekler |
| `leaveEvent(eventId: Int!)` | Kullanıcıyı etkinlikten çıkarır |

Nested fields:

- `Event.participants`
- `User.joinedEvents`

### Go REST

| Method | Path | Auth | Açıklama | Olası Hatalar |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/webhooks/events` | `X-API-Key` | Signed webhook alır, doğrular, kaydeder | `400`, `401`, `429`, `500` |
| GET | `/api/v1/notifications` | `X-API-Key` | Son notification kayıtlarını listeler | `401`, `429`, `500` |
| GET | `/api/v1/analytics/popular` | `X-API-Key` | En çok katılımlı ilk 5 etkinliği döner | `401`, `429`, `500` |
| GET | `/api/v1/analytics/categories` | `X-API-Key` | Kategori bazlı event sayılarını döner | `401`, `429`, `500` |
| GET | `/api/v1/analytics/weekly` | `X-API-Key` | Son 7 gün katılım verisini döner | `401`, `429`, `500` |

## Örnek Request / Response

### 1. Register

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name":"Ali Yilmaz",
    "email":"ali@example.com",
    "password":"StrongPassword123!"
  }'
```

```json
{
  "accessToken": "<jwt>",
  "user": {
    "id": 1,
    "email": "ali@example.com",
    "name": "Ali Yilmaz",
    "createdAt": "2026-04-06T12:00:00.000Z",
    "updatedAt": "2026-04-06T12:00:00.000Z"
  }
}
```

### 2. Duplicate user

```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "name":"Ali Yilmaz",
    "email":"ali@example.com",
    "password":"StrongPassword123!"
  }'
```

```json
{
  "type": "about:blank",
  "title": "Duplicate email",
  "status": 409,
  "detail": "A user with this email already exists.",
  "instance": "/api/v1/users"
}
```

### 3. Create event

```bash
curl -X POST http://localhost:3000/api/v1/events \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"AI Networking Night",
    "description":"Meet peers and speakers.",
    "category":"tech",
    "city":"Istanbul",
    "date":"2026-04-10T18:00:00.000Z",
    "maxParticipants":30
  }'
```

```json
{
  "id": 1,
  "title": "AI Networking Night",
  "description": "Meet peers and speakers.",
  "category": "tech",
  "city": "Istanbul",
  "date": "2026-04-10T18:00:00.000Z",
  "maxParticipants": 30,
  "createdById": 1,
  "participantCount": 0,
  "createdAt": "2026-04-06T12:05:00.000Z",
  "updatedAt": "2026-04-06T12:05:00.000Z"
}
```

### 4. GraphQL join event

```bash
curl -X POST http://localhost:3000/graphql \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{
    "query":"mutation Join($eventId:Int!){ joinEvent(eventId:$eventId){ id title participantCount participants { name } } }",
    "variables":{"eventId":1}
  }'
```

```json
{
  "data": {
    "joinEvent": {
      "id": 1,
      "title": "AI Networking Night",
      "participantCount": 1,
      "participants": [
        {
          "name": "Ali Yilmaz"
        }
      ]
    }
  }
}
```

### 5. Notifications

```bash
curl http://localhost:8080/api/v1/notifications \
  -H "X-API-Key: <api-key>"
```

```json
{
  "items": [
    {
      "id": 1,
      "eventType": "event.created",
      "payload": {
        "event": "event.created",
        "data": {
          "id": 1,
          "title": "AI Networking Night",
          "date": "2026-04-10T18:00:00.000Z"
        }
      },
      "signature": "sha256=<hex>",
      "receivedAt": "2026-04-06T12:05:01.000Z"
    }
  ]
}
```

### 6. Rate limit error

```bash
curl http://localhost:8080/api/v1/analytics/popular \
  -H "X-API-Key: <api-key>"
```

```json
{
  "type": "about:blank",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Rate limit exceeded. Try again in a minute.",
  "instance": "/api/v1/analytics/popular"
}
```

## N+1 Çözümü

- GraphQL nested relation çözümü için DataLoader kullanılır.
- `Event.participants` ve `User.joinedEvents` alanları request-scope loader ile batch edilir.
- Prisma query logs `PRISMA_LOG_QUERIES=true` olduğunda stdout'a yazılır; bu sayede tek tek nested sorgu yerine batch sorgular gözlemlenebilir.

## Mimari Kararlar

- NestJS ana servis olarak seçildi çünkü REST, GraphQL, Swagger, validation ve auth guard yapıları tek çatı altında güçlü.
- Go yardımcı servis olarak seçildi çünkü middleware, düşük seviyeli HTTP işleme ve analytics/webhook benzeri görevlerde hafif ve hızlı.
- Webhook tercih edildi çünkü event oluşturma akışını analitik ve bildirim işlerinden gevşek bağlı hale getirir.
- Rate limiting için token bucket kullanıldı:
  - 60 request / minute per IP
  - `Retry-After` header döner
  - middleware sırası: API Key -> Rate Limit -> Handler
- Prisma tüm shared schema'nın sahibi olarak tutuldu; Go servisi aynı tabloları SQL ile sorgular.

## requests.http Kullanımı

- [requests.http](C:/Users/yaman/OneDrive/Desktop/New folder (3)/requests.http) dosyası tüm zorunlu görevler için test blokları içerir.
- Her istek bloğu `### Gx.y` formatında başlar.
- GraphQL blokları `X-REQUEST-TYPE: GraphQL` kullanır.
- `409`, `404`, `401` ve `429` hata senaryoları dahildir.

## Çalışma Doğrulama

Doğrulanan noktalar:

- NestJS TypeScript build başarılı
- Go build başarılı
- `docker compose config` başarılı

Yerel ortam kısıtı:

- Docker daemon bu makinede çalışmadığı için tam `docker compose build/up` doğrulaması bu oturumda tamamlanamadı
- Docker Desktop açıldıktan sonra önerilen komut:

```bash
docker-compose up -d
```
