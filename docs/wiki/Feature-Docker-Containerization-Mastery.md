# Feature: Đóng Gói & Điều Phối Hệ Sinh Thái CineMeow Bằng Docker (Từ Cơ Bản Đến Nâng Cao)

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000016 |
| **Category** | DevOps / Containerization / Infrastructure |
| **Target Services** | `api-gateway`, `auth-service`, `core/core-app`, `booking-service`, `payment-service`, `notification-service`, `frontend/client-frontend`, `frontend/admin-frontend` |
| **Status** | 🔵 Planned |
| **Priority** | P1 - High |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng bộ **Dockerfile**, **`.dockerignore`**, cấu hình **Nginx** và hệ thống điều phối **`docker-compose.yml`** hoàn chỉnh cho toàn bộ kiến trúc Hybrid Microservices của **CineMeow**, được thiết kế theo **4 Cấp độ thực hành tăng dần** giúp người mới bắt đầu học Docker nắm vững từ lệnh cơ bản đến kỹ thuật tối ưu hóa chuẩn Production.

### 1.2 Background & Current System Pain Points
Hiện tại khi phát triển hoặc demo dự án CineMeow trên máy cá nhân:
1. **Cài đặt thủ công phân mảnh:** Phải bật rời rạc 6 tiến trình Java 23 (`api-gateway`, `auth-service`, `core-app`, `booking-service`, `payment-service`, `notification-service`), 2 tiến trình Node/Vite (`client-frontend`, `admin-frontend`) cùng PostgreSQL, Redis, RabbitMQ/Kafka.
2. **Lỗi "Works on my machine":** Khác biệt phiên bản JDK 23, Node.js, biến môi trường (`BREVO_API_KEY`, `VNPAY_*`, `PAYPAL_*`), hoặc thiếu 4 database PostgreSQL (`cinemeow_core`, `cinemeow_auth`, `cinemeow_booking`, `cinemeow_payment`).
3. **Hardcode `localhost`:** Các file `application.yaml` hiện tại đang trỏ trực tiếp tới `localhost:5432`, `localhost:6379`, `localhost:8090`, `localhost:8085` — khi đưa vào container sẽ gây lỗi `Connection refused` nếu không hiểu rõ Docker Bridge Network và cơ chế ghi đè Environment Variable.

---

## 2. Goals & Learning Objectives (Mục Tiêu Học Tập Docker)

- **Cấp độ 1 (Cơ bản):** Hiểu kiến trúc Image/Container, viết Single-Stage `Dockerfile`, `.dockerignore`, kiểm soát Build Context và các lệnh CLI thiết yếu (`build`, `run`, `logs`, `exec`, `ps`, `inspect`).
- **Cấp độ 2 (Trung cấp):** Làm chủ **Multi-Stage Build** & **Layer Caching** cho cả Spring Boot (Maven Wrapper + JDK 23 $\rightarrow$ JRE 23 Alpine) và React/Vite (`node:alpine` $\rightarrow$ `nginx:alpine` với SPA routing).
- **Cấp độ 3 (Nâng cao):** Áp dụng chuẩn Production: **Non-root User**, **Spring Boot Layered JAR (`layertools`)**, **BuildKit Cache Mount (`--mount=type=cache`)**, **Container-Aware JVM Flags**, và **`HEALTHCHECK`**.
- **Cấp độ 4 (Hệ thống):** Điều phối toàn bộ microservices + DB + Cache + Broker bằng **`docker-compose.yml`**, quản lý Dependency Health (`condition: service_healthy`), Named Volumes, Docker Networking (Service Discovery bằng tên service thay cho `localhost`) và `.env`.

---

## 3. Scope & Service Inventory

### Danh sách các thành phần cần Container hóa trong CineMeow

| Thành phần | Công nghệ / Runtime | Port | Database / Dependency |
| :--- | :--- | :---: | :--- |
| `api-gateway` | Java 23 / Spring Cloud Gateway | `8888` | Các backend services |
| `auth-service` | Java 23 / Spring Boot 3.5.3 | `8080` | PostgreSQL (`cinemeow_auth`), `notification`, `profile` |
| `core/core-app` | Java 23 / Modular Monolith + Flyway | `8090` | PostgreSQL (`cinemeow_core`), Redis (`6379`) |
| `booking-service` | Java 23 / Spring Boot 3.5.3 | `8085` | PostgreSQL (`cinemeow_booking`), RabbitMQ/Kafka, `core-app`, `payment`, `notification` |
| `payment-service` | Java 23 / Spring Boot 3.5.3 | `8086` | PostgreSQL (`cinemeow_payment`), `booking-service` |
| `notification-service` | Java 23 / Spring Boot 3.5.3 + Thymeleaf | `8087` | RabbitMQ/Kafka, Brevo API |
| `frontend/client-frontend` | React 19 + Vite 7 + Tailwind | `80` (host `5174`) | `api-gateway` |
| `frontend/admin-frontend` | React 19 + Vite 7 + MUI | `80` (host `5173`) | `api-gateway` |

---

## 4. Architecture & Progressive Labs (Từ Cơ Bản Đến Nâng Cao)

---

### LEVEL 1: Cơ Bản — Single-Stage Dockerfile & `.dockerignore`

#### Mục tiêu bài học
Hiểu cách Docker đóng gói một ứng dụng thành Image theo từng lớp (Image Layer), ý nghĩa của `WORKDIR`, `COPY`, `RUN`, `EXPOSE`, `ENTRYPOINT` (Exec form `["java", "-jar", "app.jar"]` vs Shell form) và tầm quan trọng của `.dockerignore`.

#### Thực hành 1.1: Tạo `.dockerignore` chuẩn cho Java & Frontend
Tại thư mục gốc (hoặc từng service), loại bỏ thư mục nặng và file nhạy cảm khỏi Build Context để tránh Docker copy hàng trăm MB rác trước khi build:
```dockerignore
**/target/
**/node_modules/
**/dist/
**/.git/
**/.idea/
**/.vscode/
**/.env
*.log
```

#### Thực hành 1.2: Single-Stage `Dockerfile` đầu tiên (Ví dụ với `api-gateway`)
> File thực hành: `api-gateway/Dockerfile` (giai đoạn đầu học)
```dockerfile
FROM eclipse-temurin:23-jdk-alpine

WORKDIR /app

# Copy Maven wrapper & source code vào container
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
COPY src ./src

RUN chmod +x mvnw && ./mvnw clean package -DskipTests

EXPOSE 8888

ENTRYPOINT ["java", "-jar", "target/api-gateway-0.0.1-SNAPSHOT.jar"]
```

#### Điểm yếu cần nhận ra ở Level 1 (Động lực lên Level 2)
1. Image kết quả nặng **~650–800 MB** vì chứa cả bộ biên dịch JDK, Maven cache (`.m2`), và mã nguồn `.java` dù lúc chạy chỉ cần file `.jar` và JRE!
2. Chỉ cần sửa 1 dòng comment trong `GatewayRoutesConfig.java`, Docker phải chạy lại toàn bộ `mvnw package` và tải lại dependencies từ đầu vì `COPY src` làm hỏng cache tầng trước hoặc không tách lớp `pom.xml`.

---

### LEVEL 2: Trung Cấp — Multi-Stage Build & Dependency Caching

#### Mục tiêu bài học
Giảm kích thước Image xuống còn **~1/3 (~200 MB)** và tận dụng cơ chế **Layer Caching** của Docker để tiết kiệm thời gian build.

#### Thực hành 2.1: Multi-Stage Dockerfile cho Backend Microservice (ví dụ `booking-service`)
```dockerfile
# --- STAGE 1: Build Stage (chứa JDK + Maven) ---
FROM eclipse-temurin:23-jdk-alpine AS builder
WORKDIR /build

# Bước 1: Copy riêng file định nghĩa thư viện trước để tận dụng Docker Layer Cache
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

# Bước 2: Copy source code và build (nếu pom.xml không đổi, Bước 1 được cache hoàn toàn)
COPY src ./src
RUN ./mvnw clean package -DskipTests -B

# --- STAGE 2: Runtime Stage (chỉ dùng JRE siêu nhẹ) ---
FROM eclipse-temurin:23-jre-alpine AS runtime
WORKDIR /app

# Copy duy nhất file JAR từ Stage 1 sang Stage 2 (không mang theo source code & JDK)
COPY --from=builder /build/target/*.jar app.jar

EXPOSE 8085
ENTRYPOINT ["java", "-jar", "app.jar"]
```

> [!IMPORTANT]
> **Lưu ý kiến trúc Multi-Module riêng cho `core/`:**
> Thư mục `core/` là một multi-module Maven project (`common`, `cinema-service`, `movie-service`, `profile-service`, `promotion-service`, `showtime-service`, `core-app`).
> Khi viết `core/Dockerfile`, **Build Context phải đặt ở `core/`** (`COPY pom.xml`, `COPY */pom.xml`, build `-pl core-app -am`) để `core-app` đóng gói đầy đủ các module con!

#### Thực hành 2.2: Multi-Stage Dockerfile + Nginx cho Frontend (`client-frontend` & `admin-frontend`)
Ở môi trường production, React + Vite **không chạy bằng `npm run dev`**, mà được biên dịch thành file tĩnh (`dist/`) rồi phục vụ qua **Nginx** (~45 MB):
```dockerfile
# --- STAGE 1: Build React Static Assets ---
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Truyền biến build-time cho Vite (vì Vite nhúng biến VITE_* vào bundle JS lúc build)
ARG VITE_API_BASE_URL=http://localhost:8888
ARG VITE_API_PREFIX=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_API_PREFIX=$VITE_API_PREFIX

RUN npm run build

# --- STAGE 2: Serve bằng Nginx ---
FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Kèm theo `nginx.conf` xử lý **SPA Fallback** (tránh lỗi `404 Not Found` khi F5 tại `/movies/123` hoặc `/showtimes/booking/1`):
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|otf|woff2)$ {
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

---

### LEVEL 3: Nâng Cao — Production Hardening, Layered JAR & BuildKit Cache

#### Mục tiêu bài học
Đưa Dockerfile lên tiêu chuẩn công ty (Enterprise Production): tăng tốc độ CI/CD Build, bảo mật container (không chạy bằng `root`), tối ưu RAM JVM trong container, và bổ sung `HEALTHCHECK`.

#### Thực hành 3.1: Dockerfile Chuẩn Production cho Spring Boot (`Layered JAR` + `BuildKit` + `Non-Root` + `JVM Tuning`)
```dockerfile
# syntax=docker/dockerfile:1

# --- STAGE 1: Build & Extract Spring Boot Layers ---
FROM eclipse-temurin:23-jdk-alpine AS builder
WORKDIR /build

COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw

# BuildKit Cache Mount: Giữ nguyên cache ~/.m2 giữa các lần docker build!
RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw dependency:go-offline -B

COPY src ./src
RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw clean package -DskipTests -B

# Giải nén Fat JAR thành 4 layers chuẩn của Spring Boot
RUN java -Djarmode=tools -jar target/*.jar extract --layers --destination extracted

# --- STAGE 2: Hardened Runtime Image ---
FROM eclipse-temurin:23-jre-alpine AS runtime

# Cài curl/wget phục vụ HEALTHCHECK và tạo user không phải root
RUN apk add --no-cache curl \
    && addgroup -S spring \
    && adduser -S spring -G spring

WORKDIR /app

# Copy theo thứ tự ít thay đổi -> hay thay đổi để tối đa hóa layer reuse khi deploy
COPY --from=builder --chown=spring:spring /build/extracted/dependencies/ ./
COPY --from=builder --chown=spring:spring /build/extracted/spring-boot-loader/ ./
COPY --from=builder --chown=spring:spring /build/extracted/snapshot-dependencies/ ./
COPY --from=builder --chown=spring:spring /build/extracted/application/ ./

USER spring:spring

# Tối ưu JVM nhận diện đúng giới hạn cgroups RAM của Container (tránh OOMKilled 137)
ENV JAVA_TOOL_OPTIONS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8085

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD curl -fsS http://localhost:8085/booking/v1/api-docs || exit 1

ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
```

#### Kiến thức nâng cao rút ra ở Level 3:
1. **Tại sao phải dùng `-XX:MaxRAMPercentage=75.0`?** Nếu chạy container giới hạn `512MB RAM` mà không set, JVM có thể cấp phát vượt giới hạn dẫn tới Linux Kernel giết chết container (`Exit Code 137 - OOMKilled`).
2. **Tại sao tách `extracted/dependencies` trước `extracted/application`?** Thư viện (Spring, Hibernate, PostgreSQL driver ~60MB) rất ít đổi, trong khi code nghiệp vụ của bạn chỉ vài trăm KB. Khi push image lên Docker Hub / Registry, chỉ cần push layer `application` siêu nhanh.
3. **Tại sao cần `USER spring:spring`?** Phòng trường hợp ứng dụng có lỗ hổng RCE, attacker chỉ có quyền user thường thay vì `root` bên trong container.

---

### LEVEL 4: Hệ Sinh Thái Hoàn Chỉnh — Docker Compose, Multi-DB Init & Service Discovery

#### Mục tiêu bài học
Kết nối toàn bộ 8 ứng dụng + Infrastructure chạy đồng bộ chỉ bằng 1 câu lệnh `docker compose up -d`.

#### Kiến trúc Docker Compose Topology

```mermaid
flowchart LR
    subgraph Net ["Docker Bridge Network: cinemeow-net"]
        ClientFE["client-frontend\n:5174 -> :80"]
        AdminFE["admin-frontend\n:5173 -> :80"]
        GW["api-gateway\n:8888"]
        Auth["auth-service\n:8080"]
        Core["core-app\n:8090"]
        Booking["booking-service\n:8085"]
        Payment["payment-service\n:8086"]
        Notif["notification-service\n:8087"]

        PG[("PostgreSQL 16\n:5432\n(4 DBs)")]
        Redis[("Redis 7\n:6379")]
        MQ[("RabbitMQ / Kafka")]
    end

    ClientFE --> GW
    AdminFE --> GW
    GW --> Auth & Core & Booking & Payment & Notif
    Auth --> PG
    Core --> PG & Redis
    Booking --> PG & Core & Payment & Notif & MQ
    Payment --> PG & Booking
    Notif --> MQ
```

#### Giải quyết 2 bài toán thực tế khi viết `docker-compose.yml` cho CineMeow:
1. **Multi-Database Initialization Script (`docker/postgres/init-databases.sql`):**
   Một container PostgreSQL duy nhất cần khởi tạo sẵn 4 databases (`cinemeow_core`, `cinemeow_auth`, `cinemeow_booking`, `cinemeow_payment`) thông qua volume mount vào `/docker-entrypoint-initdb.d/`.
2. **Service Discovery qua DNS nội bộ (Ghi đè `localhost` bằng ENV):**
   Trong `docker-compose.yml`, mỗi service giao tiếp với nhau qua **tên service** thay vì `localhost`:
   - `SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/cinemeow_booking`
   - `SPRING_DATA_REDIS_HOST: redis`
   - `APP_SERVICES_CORE_APP` / `APP_SERVICES_SHOWTIME_SERVICE: http://core-app:8090`
   - `APP_SERVICES_AUTHENTICATION_SERVICE: http://auth-service:8080`
   - `APP_SERVICES_BOOKING_SERVICE: http://booking-service:8085`
   - `APP_SERVICES_PAYMENT_SERVICE: http://payment-service:8086`
   - `APP_SERVICES_NOTIFICATION_SERVICE: http://notification-service:8087`

#### Cấu trúc thư mục mục tiêu
```text
CineMeow/
├── .dockerignore
├── .env.example
├── docker-compose.yml
├── docker/
│   └── postgres/
│       └── init-databases.sql
├── api-gateway/Dockerfile
├── auth-service/Dockerfile
├── booking-service/Dockerfile
├── payment-service/Dockerfile
├── notification-service/Dockerfile
├── core/Dockerfile
└── frontend/
    ├── client-frontend/
    │   ├── Dockerfile
    │   └── nginx.conf
    └── admin-frontend/
        ├── Dockerfile
        └── nginx.conf
```

---

## 5. Implementation Roadmap (Lộ Trình Thực Hành Từng Bước)

### Phase 1: Cơ Bản — Dựng Hạ Tầng & Service Đầu Tiên
- [ ] Tạo `.dockerignore` ở thư mục gốc và `.env.example` chứa các biến môi trường cần thiết (`POSTGRES_PASSWORD`, `BREVO_API_KEY`, `VNPAY_*`, `PAYPAL_*`).
- [ ] Tạo `docker/postgres/init-databases.sql` tự động tạo 4 databases khi PostgreSQL khởi động lần đầu.
- [ ] Viết Single-Stage `Dockerfile` cho `api-gateway`, chạy `docker build` và kiểm tra kích thước image bằng `docker images`.

### Phase 2: Trung Cấp — Multi-Stage Build Cho Toàn Bộ Backend & Frontend
- [ ] Nâng cấp `api-gateway/Dockerfile` lên Multi-Stage Build + Layer Caching, so sánh kích thước image trước và sau khi tối ưu.
- [ ] Viết Multi-Stage `Dockerfile` cho `auth-service`, `booking-service`, `payment-service`, `notification-service`.
- [ ] Viết Multi-Stage `Dockerfile` cho multi-module `core/Dockerfile` (Build Context ở `core/`, package `core-app`).
- [ ] Viết Multi-Stage `Dockerfile` + `nginx.conf` cho `client-frontend` và `admin-frontend`, kiểm tra F5 trên route con React Router hoạt động bình thường.

### Phase 3: Nâng Cao — Production Hardening & Optimization
- [ ] Áp dụng Spring Boot Layered JAR (`jarmode=tools extract --layers`) cho các backend Dockerfiles.
- [ ] Bật BuildKit Cache Mount (`--mount=type=cache,target=/root/.m2`) và đo thời gian rebuild khi chỉ sửa 1 file Java.
- [ ] Thêm `non-root user` (`spring:spring`), `JAVA_TOOL_OPTIONS` (`MaxRAMPercentage=75.0`), và `HEALTHCHECK` cho từng service.

### Phase 4: Điều Phối Toàn Hệ Thống Với Docker Compose
- [ ] Viết `docker-compose.yml` định nghĩa `cinemeow-net`, `postgres` (kèm healthcheck & volume), `redis`, message broker, 6 backend services và 2 frontend containers.
- [ ] Cấu hình đầy đủ ENV ghi đè các URL `localhost` sang tên service trong Docker Network (`http://core-app:8090`, `jdbc:postgresql://postgres:5432/...`).
- [ ] Chạy `docker compose up -d --build`, kiểm tra toàn bộ containers đạt trạng thái `healthy` và test luồng đặt vé End-to-End trên trình duyệt (`http://localhost:5174`).

---

## 6. Risks & Mitigation

| Risk Description | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| Backend service khởi động nhanh hơn PostgreSQL dẫn đến crash khi khởi động (`Connection refused`) | High | Dùng `depends_on` kết hợp `condition: service_healthy` với `pg_isready` healthcheck trên container PostgreSQL. |
| Lỗi CORS hoặc sai API URL khi truy cập từ trình duyệt vào Frontend trong Docker | High | Hiểu rõ trình duyệt chạy trên **Host Machine** chứ không nằm trong Docker network: `VITE_API_BASE_URL` phải trỏ `http://localhost:8888`, còn các service Backend gọi nội bộ qua `http://<service-name>:<port>`. |
| Lộ thông tin nhạy cảm (`BREVO_API_KEY`, `VNPAY_SECRET_KEY`, mật khẩu DB) vào Docker Image hoặc Git | High | Không bao giờ `COPY .env` vào image; truyền runtime ENV qua `docker-compose.yml` / `.env` và chỉ commit `.env.example`. |
| Build Multi-module `core/` chậm hoặc báo lỗi thiếu module `common` | Medium | Luôn chạy Maven từ thư mục cha `core/` (`./mvnw -pl core-app -am package`) để Maven tự build `common`, `cinema-service`, `movie-service`, `showtime-service`, `profile-service`, `promotion-service`. |

---

## 7. Definition of Done (DoD)

- [ ] Toàn bộ 6 backend services và 2 frontend apps đều có `Dockerfile` Multi-Stage chuẩn (JRE Alpine / Nginx Alpine), chạy dưới non-root user (backend) và có `HEALTHCHECK`.
- [ ] Không có image backend nào vượt quá `350 MB` và frontend Nginx image không quá `80 MB`.
- [ ] Tái tạo lại toàn bộ môi trường CineMeow từ con số 0 trên máy mới chỉ bằng `.env` + `docker compose up -d --build`.
- [ ] Kiểm tra được giao tiếp liên service trong Docker network và xác nhận luồng đặt vé + Flyway migration của `core-app` chạy thành công.
- [ ] Cập nhật trạng thái `CM-000016` trong `docs/wiki/Feature-Index.md` sang `🟢 Live`.
