# Feature: Observability Stack with Spring Boot Actuator, Prometheus & Grafana

| Metadata | Details |
| :--- | :--- |
| **Feature ID** | CM-000027 |
| **Category** | Observability / Monitoring / Metrics & Alerting |
| **Target Modules / Services** | `api-gateway`, `auth-service`, `core/core-app`, `booking-service`, `payment-service`, `notification-service`, `monitoring/` (Docker Profile) |
| **Status** | 🔵 Planned |
| **Priority** | P2 - Medium |
| **Prerequisites** | `CM-000016` (Phase 2 — Docker Compose orchestration) |
| **Related Features** | `CM-000024` (Kafka Control Room), `CM-000010` (Concurrency Load Test), `CM-000012` (Kafka Infra), `CM-000017` (Email Failover) |
| **Author / Tech Lead** | Core Engineering Team |

---

## 1. Overview

### 1.1 Purpose
Xây dựng hệ thống quan sát tập trung (**Metrics Observability & Alerting**) cho toàn bộ kiến trúc Hybrid Microservices của **CineMeow** dựa trên **Spring Boot Actuator + Micrometer + Prometheus + Grafana**, đi kèm cơ chế **`profiles: ["monitoring"]`** trong Docker Compose để nhà phát triển chủ động bật khi cần stress test hoặc vận hành thực tế mà không làm nặng máy lúc dev thường ngày.

### 1.2 Role Separation: Prometheus + Grafana vs. Admin Kafka Control Room (`CM-000024`)
Hai hệ thống **bổ trợ cho nhau**, tuyệt đối không thay thế hay vẽ chồng chéo:

| Khía cạnh | Prometheus + Grafana (`CM-000027`) | Admin Kafka Control Room (`CM-000024`) |
| :--- | :--- | :--- |
| **Mục tiêu** | Lưu trữ chuỗi thời gian (**Time-Series**), theo dõi sức khỏe hạ tầng & cảnh báo ngưỡng (**Alerting**). | Trực quan hóa luồng domain CineMeow & **thao tác điều khiển runtime** ngay trong Admin Portal. |
| **Phạm vi dữ liệu** | JVM Heap/GC, CPU/RAM, HTTP rate & p95/p99 latency, HikariCP DB Pool, Redis, Kafka Consumer Lag lịch sử, Business Counters. | Topology 4 vùng (`booking` / `payment` $\rightarrow$ `Topic` $\rightarrow$ `Notify/Analytics/Txn`), Offset/LAG tức thời. |
| **Khả năng tác động** | **Read-only + Alerting** (bắn cảnh báo Discord/Slack/Email khi bất thường). | **Active Control** (`Pause/Resume` consumer, đổi `concurrency`, đổi `EmailProviderStrategy`, `Burst` test). |

### 1.3 Background & Current System Gaps
Khi rà soát mã nguồn hiện tại của 6 backend services:
1. **Chưa có instrumentation:** Toàn bộ các file `pom.xml` (`api-gateway`, `auth-service`, `core/core-app`, `booking-service`, `payment-service`, `notification-service`) chưa khai báo `spring-boot-starter-actuator` và `micrometer-registry-prometheus`.
2. **Healthcheck Frontend bị thiếu endpoint:** Trong [`ServiceUnavailablePage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/ServiceUnavailablePage.jsx#L19), Admin Portal gọi `GET http://localhost:8888/actuator/health` để kiểm tra Gateway khôi phục, nhưng `api-gateway` hiện chưa có Actuator nên luôn trả `404` khi gateway bật lại.
3. **Bảo mật Spring Security tại `auth-service`:** [`SecurityConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/auth-service/src/main/java/com/cinemeow/auth_service/config/SecurityConfig.java#L27-L48) yêu cầu JWT cho mọi endpoint ngoài `PUBLIC_ENDPOINT`, nên Prometheus scraper gọi `/actuator/prometheus` vào `:8080` sẽ bị chặn `401 Unauthorized` nếu không tách cổng quản trị hoặc cấu hình access control hợp lý.
4. **Mù thông số khi chạy Load Test (`CM-000010`, `CM-000012`):** Khi bắn đồng thời hàng trăm request đặt vé / giữ ghế hoặc gửi mail Kafka, không đo được chính xác độ bão hòa HikariCP pool, GC pause hay p99 latency của từng service.

---

## 2. Goals & Success Metrics

- **Full-Stack Visibility (6/6 Services):** Mọi backend service (`8888`, `8080`, `8090`, `8085`, `8086`, `8087`) đều xuất chuẩn metric OpenMetrics/Prometheus tại `/actuator/prometheus` và health probe tại `/actuator/health`.
- **Zero Overhead Khi Dev Thường Ngày:** Prometheus, Grafana và `kafka-exporter` được tách vào Docker Compose profile `monitoring`, chỉ chạy khi gọi `docker compose --profile monitoring up -d`.
- **Code-As-Config Dashboards & Alerts:** Toàn bộ cấu hình `prometheus.yml`, Grafana Datasource, 3 bộ Dashboard JSON và Alert Rules được version-control trực tiếp trong thư mục `monitoring/`, mở lên là có sẵn biểu đồ mà không cần click tay cấu hình lại.
- **Bảo vệ Endpoint Metrics:** Không route `/actuator/prometheus` ra internet qua `api-gateway`; chỉ cho phép truy cập qua mạng nội bộ Docker (hoặc internal management port).

---

## 3. Scope (Chia theo 3 Phase)

| Phase | In Scope | Out of Scope |
| :--- | :--- | :--- |
| **Phase 1: Spring Boot Instrumentation & Business Metrics** | • Thêm `spring-boot-starter-actuator` và `micrometer-registry-prometheus` vào cả 6 backend services.<br>• Cấu hình expose `/actuator/health`, `/actuator/prometheus`, `/actuator/metrics` và HTTP histogram (`p50/p95/p99`).<br>• Mở `/actuator/health` trên `api-gateway:8888` cho [`ServiceUnavailablePage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/ServiceUnavailablePage.jsx) và xử lý quyền truy cập `/actuator/**` ở [`SecurityConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/auth-service/src/main/java/com/cinemeow/auth_service/config/SecurityConfig.java).<br>• Bổ sung Custom Business Metrics bằng `MeterRegistry` cho `booking-service`, `payment-service`, `notification-service`. | • Dựng container Prometheus/Grafana (làm ở Phase 2). |
| **Phase 2: Prometheus + Grafana + Kafka Exporter Stack** | • Tạo thư mục `monitoring/` chứa `prometheus.yml`, `alert-rules.yml`, và Grafana provisioning (`datasources`, `dashboards`).<br>• Tích hợp các service `prometheus`, `grafana`, `kafka-exporter` vào `docker-compose.yml` (`profiles: ["monitoring"]`), hỗ trợ scrape cả container Docker lẫn local JAR via `host.docker.internal`.<br>• 3 Dashboard chuẩn: **System & JVM Overview**, **Booking & Payment Funnel**, **Kafka & Notification Performance**. | • Alerting gửi về Webhook bên ngoài (Slack/Telegram) ở production thật (chỉ cấu hình rule chuẩn trong Prometheus/Grafana trước). |
| **Phase 3 (Extension): Tracing & Centralized Logs** | • Tích hợp `micrometer-tracing-bridge-otel` + **Grafana Tempo** và **Grafana Loki** để ghép đủ 3 trụ cột (Metrics – Logs – Traces) theo `traceId` xuyên suốt `gateway -> booking -> payment -> core`. | • Triển khai Kubernetes / Prometheus Operator (ngoài phạm vi hiện tại). |

---

## 4. Architecture & Technical Design

### 4.1 Kiến trúc thu thập Metrics & Hiển thị

```mermaid
flowchart LR
    subgraph App["CineMeow Spring Boot Services (/actuator/prometheus)"]
        GW["api-gateway :8888\n(WebFlux / Gateway Metrics)"]
        AUTH["auth-service :8080\n(JVM + Spring Security)"]
        CORE["core-app :8090\n(JPA + HikariCP + Redis)"]
        BOOK["booking-service :8085\n(Booking + Feign + Kafka Producer)"]
        PAY["payment-service :8086\n(VNPay / PayPal Timers)"]
        NOTIF["notification-service :8087\n(Kafka Consumer + Email Strategy)"]
    end

    subgraph Infra["Infrastructure Exporters (Profile: monitoring)"]
        KE["kafka-exporter :9308\n(Consumer Group Lag / Offsets)"]
    end

    Prom["Prometheus :9090\n(Scrape interval: 15s\n+ Alert Rules)"]

    App -->|"HTTP Pull /actuator/prometheus"| Prom
    KE -->|"HTTP Pull /metrics"| Prom
    Prom -->|"PromQL Data Source"| Graf["Grafana :3000\n(3 Provisioned Dashboards\n+ Alert Rules)"]
```

### 4.2 Ma trận Target Scrape & Bảo mật Endpoint

| Service | Port | Stack | Metric trọng tâm | Bảo mật `/actuator/**` |
| :--- | :---: | :--- | :--- | :--- |
| `api-gateway` | `8888` | WebFlux / Reactor Netty | `spring_cloud_gateway_requests_seconds`, HTTP 4xx/5xx, Reactor threads | Cho phép `/actuator/health` public cho Admin `503` recovery; tách `/actuator/prometheus` ra `management.server.port: 8889` hoặc chặn trên external ingress. |
| `auth-service` | `8080` | Servlet + Spring Security | Login success/fail rate, JVM, HikariCP | Chạy Actuator trên `management.server.port: 9880` (hoặc permit `/actuator/health`, `/actuator/prometheus` chỉ trên internal Docker network) để tránh bypass JWT public port. |
| `core/core-app` | `8090` | Servlet + JPA + Redis | `hikaricp_connections_*`, Redis Lettuce command latency, Showtime queries | Không forward `/actuator/**` qua `GatewayRoutesConfig`. |
| `booking-service` | `8085` | Servlet + JPA + Kafka | Hold/Confirm funnel, Lock contention duration, Feign latency, `kafka_producer_*` | Không forward `/actuator/**` qua `GatewayRoutesConfig`. |
| `payment-service` | `8086` | Servlet + JPA | `cinemeow_payment_gateway_requests_total{gateway,status}`, Callback verify rate | Không forward `/actuator/**` qua `GatewayRoutesConfig`. |
| `notification-service` | `8087` | Servlet + Kafka + Mail | `spring_kafka_listener_seconds`, `cinemeow_email_send_total{provider,status}` | Không forward `/actuator/**` qua `GatewayRoutesConfig`. |

> [!IMPORTANT]
> **Vì sao ưu tiên tách `management.server.port` (hoặc không expose qua `api-gateway`)?**
> [`GatewayRoutesConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/api-gateway/src/main/java/com/cinemeow/api_gateway/config/GatewayRoutesConfig.java) chỉ định tuyến các prefix nghiệp vụ (`/authentication/**`, `/booking/**`, `/payment/**`, `/notification/**`, `/core/**`), nên mặc định người ngoài không gọi được `/actuator/prometheus` qua cổng `8888`. Tuy nhiên với `auth-service`, tách `management.server.port: 9880` (không map ra host ngoài trong Production) giúp giữ nguyên `PUBLIC_ENDPOINT` chặt chẽ trong [`SecurityConfig.java`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/auth-service/src/main/java/com/cinemeow/auth_service/config/SecurityConfig.java) mà Prometheus nội bộ vẫn scrape được trơn tru.

---

## 5. Configuration Blueprints

### 5.1 Maven Dependencies (Áp dụng cho cả 6 backend `pom.xml`)

```xml
<!-- Spring Boot Actuator & Prometheus Micrometer Registry -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```

> [!NOTE]
> Cả 6 service đều dùng `spring-boot-starter-parent` `3.5.3` (hoặc kế thừa từ `core/pom.xml`), nên **không cần khai báo `<version>` thủ công** cho 2 artifact trên — Maven BOM tự đồng bộ phiên bản tương thích.

### 5.2 Common Actuator YAML (`application.yaml` của từng service)

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,prometheus,metrics
  endpoint:
    health:
      show-details: when-authorized
      probes:
        enabled: true # Mở /actuator/health/liveness và /actuator/health/readiness cho Docker/K8s
  metrics:
    tags:
      application: ${spring.application.name}
    distribution:
      percentiles-histogram:
        http.server.requests: true # Hỗ trợ tính p95 / p99 trên Grafana bằng histogram_quantile()
```

### 5.3 Custom Business Metrics (Micrometer `MeterRegistry`)

Bên cạnh metrics kỹ thuật có sẵn (JVM, Tomcat/Netty, HikariCP, Spring Kafka Listener), bổ sung bộ counter/timer nghiệp vụ gọn nhẹ:

| Metric Name | Service | Tags | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `cinemeow_booking_events_total` | `booking-service` | `stage` (`hold` \| `confirm` \| `cancel` \| `expired`), `status` (`success` \| `failed`) | Theo dõi tỷ lệ chuyển đổi từ giữ ghế $\rightarrow$ xác nhận vé & tỷ lệ rớt do hết hạn/lỗi khóa. |
| `cinemeow_seat_lock_duration_seconds` | `booking-service` | `outcome` (`acquired` \| `conflict`) | Đo thời gian tranh chấp lock khi nhiều user đặt cùng 1 ghế/sweetbox (`CM-000010`/`CM-000011`). |
| `cinemeow_payment_gateway_requests_total` | `payment-service` | `gateway` (`vnpay` \| `paypal`), `action` (`create` \| `callback`), `status` (`success` \| `failed`) | Theo dõi tỷ lệ thành công/lỗi ký checksum của từng cổng thanh toán (`CM-000026`). |
| `cinemeow_email_send_total` | `notification-service` | `provider` (`mock` \| `smtp` \| `brevo`), `status` (`success` \| `failover` \| `failed`) | Giám sát hiệu quả chiến lược Strategy & Failover (`CM-000017`). |

### 5.4 Cấu trúc thư mục `monitoring/` & Docker Profile (`CM-000016`)

```text
CineMeow/
├── docker-compose.yml                (Bổ sung profile: ["monitoring"])
└── monitoring/
    ├── prometheus/
    │   ├── prometheus.yml            (Scrape targets: 6 services + kafka-exporter)
    │   └── alert-rules.yml           (ServiceDown, HighHttp5xx, KafkaConsumerLagHigh)
    └── grafana/
        └── provisioning/
            ├── datasources/
            │   └── datasource.yml    (Auto-connect tới http://prometheus:9090)
            └── dashboards/
                ├── dashboard.yml
                ├── cinemeow-jvm-http-overview.json
                ├── cinemeow-booking-payment-funnel.json
                └── cinemeow-kafka-notification.json
```

#### Snippet `monitoring/prometheus/prometheus.yml` (Hỗ trợ cả Docker & Local Dev)
```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - /etc/prometheus/alert-rules.yml

scrape_configs:
  - job_name: 'cinemeow-services'
    metrics_path: '/actuator/prometheus'
    static_configs:
      # Khi chạy full Docker Compose: dùng tên service (api-gateway:8888, booking-service:8085...)
      # Khi chạy Java trên host Windows/Mac + Prometheus trong Docker: dùng host.docker.internal:<port>
      - targets:
          - 'host.docker.internal:8888' # api-gateway
          - 'host.docker.internal:8080' # auth-service (hoặc 9880 nếu tách management port)
          - 'host.docker.internal:8090' # core-app
          - 'host.docker.internal:8085' # booking-service
          - 'host.docker.internal:8086' # payment-service
          - 'host.docker.internal:8087' # notification-service
        labels:
          env: 'local'

  - job_name: 'kafka-exporter'
    static_configs:
      - targets: ['kafka-exporter:9308']
```

#### Snippet `docker-compose.yml` (`profiles: ["monitoring"]`)
```yaml
services:
  prometheus:
    image: prom/prometheus:v2.55.1
    container_name: cinemeow-prometheus
    profiles: ["monitoring"]
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus:/etc/prometheus:ro
      - prometheus_data:/prometheus
    command:
      - "--config.file=/etc/prometheus/prometheus.yml"
      - "--storage.tsdb.retention.time=7d"
    extra_hosts:
      - "host.docker.internal:host-gateway"

  grafana:
    image: grafana/grafana:11.3.0
    container_name: cinemeow-grafana
    profiles: ["monitoring"]
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_USER=${GRAFANA_ADMIN_USER:-admin}
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD:-admin123}
    volumes:
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning:ro
      - grafana_data:/var/lib/grafana
    depends_on:
      - prometheus

  kafka-exporter:
    image: danielqsj/kafka-exporter:v1.8.0
    container_name: cinemeow-kafka-exporter
    profiles: ["monitoring"]
    command:
      - "--kafka.server=host.docker.internal:9092"
    ports:
      - "9308:9308"
    extra_hosts:
      - "host.docker.internal:host-gateway"

volumes:
  prometheus_data:
  grafana_data:
```

---

## 6. Alerting Rules mẫu (`monitoring/prometheus/alert-rules.yml`)

| Alert Name | Điều kiện PromQL (`for` duration) | Mức độ | Ý nghĩa vận hành |
| :--- | :--- | :---: | :--- |
| `CineMeowServiceDown` | `up{job="cinemeow-services"} == 0` (`for: 1m`) | Critical | Một microservice bị crash hoặc treo không trả `/actuator/prometheus`. |
| `HighHttp5xxErrorRate` | `sum(rate(http_server_requests_seconds_count{status=~"5.."}[5m])) by (application) / sum(rate(http_server_requests_seconds_count[5m])) by (application) > 0.05` (`for: 2m`) | Warning | Tỷ lệ lỗi `5xx` vượt 5% trên tổng request (ví dụ mất Redis hoặc DB). |
| `KafkaConsumerLagHigh` | `sum(kafka_consumergroup_lag{consumergroup="email-notification-group"}) > 100` (`for: 2m`) | Warning | Consumer gửi email xác nhận vé bị nghẽn hoặc provider phản hồi chậm. |
| `HikariConnectionPoolSaturated` | `hikaricp_connections_active / hikaricp_connections_max > 0.85` (`for: 2m`) | Warning | Connection pool tới PostgreSQL sắp cạn kiệt dưới tải cao. |

---

## 7. Implementation Roadmap & Verification Plan

### Phase 1: Bật Actuator & Micrometer trên 6 Backend Services
- [ ] Thêm `spring-boot-starter-actuator` và `micrometer-registry-prometheus` vào `pom.xml` của `api-gateway`, `auth-service`, `core/core-app`, `booking-service`, `payment-service`, `notification-service`.
- [ ] Bổ sung block `management.*` (kèm `probes.enabled: true` và histogram) vào `application.yaml` các service.
- [ ] Cấu hình `management.server.port` (hoặc `PUBLIC_ENDPOINT` nội bộ) cho `auth-service`, và bật `/actuator/health` trên `api-gateway` để [`ServiceUnavailablePage.jsx`](file:///e:/Workspace/LEARN/springboot_projects/CineMeow/frontend/admin-frontend/src/pages/ServiceUnavailablePage.jsx) hoạt động đúng.
- [ ] Thêm Custom Business Metrics (`MeterRegistry`) trong `booking-service`, `payment-service`, `notification-service`.

### Phase 2: Stack Prometheus + Grafana + Kafka Exporter (Docker Profile)
- [ ] Khởi tạo `monitoring/prometheus/prometheus.yml`, `alert-rules.yml`, và `monitoring/grafana/provisioning/*`.
- [ ] Cập nhật `docker-compose.yml` (`CM-000016`) với `profiles: ["monitoring"]` cho `prometheus`, `grafana`, `kafka-exporter`.
- [ ] Xuất & lưu 3 Dashboard JSON chuẩn vào `monitoring/grafana/provisioning/dashboards/`.
- [ ] **Verification:**
  - Chạy `curl http://localhost:8085/actuator/prometheus` kiểm tra xuất đủ `jvm_`, `http_server_requests_`, `hikaricp_`, `cinemeow_booking_`.
  - Chạy `docker compose --profile monitoring up -d`, mở `http://localhost:9090/targets` xác nhận toàn bộ target ở trạng thái **`UP`**.
  - Mở Grafana `http://localhost:3000`, bắn thử Burst Event từ Kafka Control Room (`CM-000024`) và quan sát biểu đồ HTTP latency / Kafka LAG cập nhật theo thời gian thực.

### Phase 3: Tracing & Centralized Logs (Mở rộng sau)
- [ ] Tích hợp OpenTelemetry Tracing (`Grafana Tempo`) và Log Aggregation (`Grafana Loki`) khi hệ thống triển khai đẩy ra Staging/Production.
