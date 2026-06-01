# E-Commerce Platform with Microservices

A production-grade, Amazon-scale e-commerce system built with Spring Boot 3 microservices, React 18, Apache Kafka, and a full observability stack. All services run locally via a single `docker-compose up` command.

---

## Architecture Overview

```
                          ┌─────────────────────────────────────────────┐
                          │              React Frontend (3000)           │
                          └──────────────────────┬──────────────────────┘
                                                 │ HTTP
                          ┌──────────────────────▼──────────────────────┐
                          │         API Gateway  :8080                   │
                          │  JWT AuthFilter · Rate Limiting · Circuit    │
                          │  Breakers · Request Routing                  │
                          └──┬──────────┬──────────┬──────────┬─────────┘
                             │          │          │          │
               ┌─────────────▼──┐ ┌────▼────┐ ┌──▼──────┐ ┌▼──────────────┐
               │ user-service   │ │product  │ │ order   │ │ payment       │
               │ :8081          │ │service  │ │ service │ │ service       │
               │                │ │:8082    │ │ :8083   │ │ :8084         │
               └────────────────┘ └────┬────┘ └────┬────┘ └───────────────┘
                                       │            │               │
                          ┌────────────▼────────────▼───────────────▼──┐
                          │              Apache Kafka  :9092            │
                          │  order-placed · order-confirmed ·           │
                          │  order-cancelled · payment-done ·           │
                          │  payment-failed · stock-reserved            │
                          └──────────────────────┬──────────────────────┘
                                                 │
                          ┌──────────────────────▼──────────────────────┐
                          │        notification-service  :8085           │
                          └─────────────────────────────────────────────┘

  Storage: PostgreSQL :5432 · Redis :6379 · Elasticsearch :9200
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Spring Boot 3.x, Spring Cloud Gateway, Spring Security, Spring Data JPA |
| Messaging | Apache Kafka (Confluent 7.6), Zookeeper |
| Databases | PostgreSQL 16 (one instance, 5 DBs), Redis 7.2, Elasticsearch 8.14 |
| Payments | Stripe (checkout + webhook handler) |
| Frontend | React 18, TypeScript, Redux Toolkit, Tailwind CSS, React Router v6 |
| Observability | Prometheus, Grafana, Zipkin (distributed tracing) |
| Dev Tools | Kafka UI, Redis Insight, Kibana, MailHog |
| Container | Docker, Docker Compose |
| Kubernetes | K8s manifests + Helm chart (`infrastructure/`) |
| DB Migrations | Flyway (V1__ for all 5 services) |
| Resilience | Resilience4j (circuit breakers on all inter-service calls) |

---

## Microservices

| Service | Port | Description |
|---|---|---|
| **api-gateway** | 8080 | Spring Cloud Gateway — JWT validation, Redis rate limiting, circuit breakers, route fallbacks |
| **user-service** | 8081 | Registration, login, JWT issuance, profile management, Redis session cache |
| **product-service** | 8082 | Product CRUD, category management, inventory with pessimistic locking, Elasticsearch full-text search, Redis cache |
| **order-service** | 8083 | Order placement, Outbox pattern, Saga choreography (stock → payment → confirm/cancel) |
| **payment-service** | 8084 | Stripe payment intent creation, webhook handler, Kafka payment events |
| **notification-service** | 8085 | Kafka consumer for all events; sends email via MailHog (dev) or SMTP (prod) |

---

## FAANG-Level Design Patterns

### Outbox Pattern (`order-service`)
Guarantees at-least-once Kafka delivery. `OrderService` writes to both the `orders` table and an `outbox_events` table in the same transaction. `OutboxPublisher` polls the outbox and publishes to Kafka, then marks events as sent — eliminating dual-write inconsistency.

### Saga Pattern — Choreography (`order-service/OrderSaga.java`)
Distributed transaction across order, product, and payment services without a central orchestrator:

```
OrderPlaced → [product-service] reserves stock → StockReserved
           → [payment-service] charges card   → PaymentDone / PaymentFailed
           → [order-service]   confirms or cancels order + releases stock
```

### Pessimistic Locking (`product-service`)
`InventoryRepository.findByProductIdForUpdate()` uses `SELECT ... FOR UPDATE` to prevent overselling under concurrent load.

### Circuit Breakers
Resilience4j wraps all inter-service HTTP calls. The API gateway exposes `/fallback` endpoints that return graceful degraded responses when a downstream service is unhealthy.

---

## Kafka Topics

| Topic | Producer | Consumers |
|---|---|---|
| `order-placed` | order-service | product-service, notification-service |
| `stock-reserved` | product-service | order-service |
| `order-confirmed` | order-service | notification-service |
| `order-cancelled` | order-service | notification-service |
| `payment-done` | payment-service | order-service, notification-service |
| `payment-failed` | payment-service | order-service, notification-service |

---

## Frontend Pages

| Page | Route |
|---|---|
| Home | `/` |
| Products (search, filter, pagination) | `/products` |
| Product Detail | `/products/:id` |
| Cart | `/cart` |
| Checkout (2-step) | `/checkout` |
| Orders | `/orders` |
| Order Detail | `/orders/:id` |
| Login | `/login` |
| Register | `/register` |
| Profile | `/profile` |
| Admin Dashboard | `/admin` |

All API calls go through an Axios instance with a JWT interceptor and auto-refresh logic (`frontend/src/services/api.ts`).

---

## Getting Started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with at least **6 GB RAM** allocated
- A free [Stripe account](https://stripe.com) for test keys

### 1. Clone and configure environment

```bash
git clone <repo-url>
cd "E-Commerce Platform with Microservices"

cp .env.example .env
```

Edit `.env` and fill in your Stripe keys:

```env
JWT_SECRET=your-256-bit-secret-minimum-32-chars
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
MAIL_HOST=mailhog
MAIL_PORT=1025
```

### 2. Start everything

```bash
docker-compose up --build
```

On first run, Docker pulls images and builds all services. Subsequent starts are faster. Wait ~60 seconds for all services to become healthy.

### 3. Open the app

| URL | Description |
|---|---|
| http://localhost:3000 | React frontend |
| http://localhost:8080 | API Gateway (REST entry point) |

---

## Developer Tools

| Tool | URL | Credentials |
|---|---|---|
| Kafka UI | http://localhost:8090 | — |
| Redis Insight | http://localhost:8001 | — |
| Kibana | http://localhost:5601 | — |
| Grafana | http://localhost:3001 | admin / admin |
| Prometheus | http://localhost:9090 | — |
| Zipkin | http://localhost:9411 | — |
| MailHog (email) | http://localhost:8025 | — |

---

## Service Ports Reference

| Component | Port |
|---|---|
| React Frontend | 3000 |
| API Gateway | 8080 |
| user-service | 8081 |
| product-service | 8082 |
| order-service | 8083 |
| payment-service | 8084 |
| notification-service | 8085 |
| Kafka UI | 8090 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| Kafka | 9092 |
| Zookeeper | 2181 |
| Elasticsearch | 9200 |
| Kibana | 5601 |
| Prometheus | 9090 |
| Grafana | 3001 |
| Zipkin | 9411 |
| MailHog SMTP | 1025 |
| MailHog UI | 8025 |
| Redis Insight | 8001 |

---

## Project Structure

```
.
├── api-gateway/                 # Spring Cloud Gateway
│   └── src/main/java/.../
│       ├── filter/AuthFilter.java
│       ├── filter/FallbackController.java
│       └── security/JwtUtil.java
│
├── services/
│   ├── user-service/
│   ├── product-service/         # + Elasticsearch search, Redis cache
│   ├── order-service/           # + Outbox pattern, Saga
│   ├── payment-service/         # + Stripe integration
│   └── notification-service/    # + Kafka consumer, email
│
├── frontend/                    # React 18 + TypeScript + Redux Toolkit
│   └── src/
│       ├── pages/               # 11 pages
│       ├── components/          # Cart, Product, Order, Layout
│       ├── services/            # Axios wrappers per domain
│       └── store/slices/        # Redux slices
│
├── infrastructure/
│   ├── docker/                  # Prometheus config, Grafana provisioning
│   ├── k8s/base/                # Kubernetes manifests
│   ├── helm/ecommerce/          # Helm chart
│   ├── postgres/init.sql        # Creates all 5 databases
│   └── kafka/                   # Topic configuration
│
├── docker-compose.yml           # Full local stack (18 containers)
├── pom.xml                      # Root Maven POM
└── .env.example                 # Environment variable template
```

---

## Database Layout

One PostgreSQL instance serves all services via separate databases, initialized by `infrastructure/postgres/init.sql`:

| Database | Owned by |
|---|---|
| `user_db` | user-service |
| `product_db` | product-service |
| `order_db` | order-service |
| `payment_db` | payment-service |
| `notification_db` | notification-service |

Each service manages its own schema via Flyway (`db/migration/V1__create_*.sql`).

---

## Kubernetes Deployment

Manifests are in `infrastructure/k8s/base/` and a Helm chart is in `infrastructure/helm/ecommerce/`.

```bash
# Apply base manifests
kubectl apply -f infrastructure/k8s/base/

# Or use Helm
helm install ecommerce infrastructure/helm/ecommerce/ -n ecommerce --create-namespace
```

---

## Stopping the Stack

```bash
# Stop containers but keep volumes (data preserved)
docker-compose down

# Stop and remove all data volumes (full reset)
docker-compose down -v
```
