export const KAFKA_DOMAINS = {
    booking: {
        producerName: "booking-service",
        topic: "booking.confirmed",
        keyPrefix: "BK-",
        fixedKey: "MOVIE-DUNE2",
        sampleEvent: "BookingConfirmed",
    },
    payment: {
        producerName: "payment-service",
        topic: "payment.succeeded",
        keyPrefix: "PAY-",
        fixedKey: "VNPAY-GATEWAY",
        sampleEvent: "PaymentSucceeded",
    },
};

export const SPEED_OPTIONS = [0.1, 0.25, 0.5, 1, 2];

export const PRESET_GROUPS = [
    {
        label: "Luồng cơ bản & Mở rộng (Fan-out)",
        items: [
            {
                id: "local",
                label: "1. Local Baseline (Booking → Notify)",
                hint: "Local Baseline: booking-service gửi booking.confirmed (3P) tới riêng email-notification-group.",
                tab: "producer",
            },
            {
                id: "multiFanout",
                label: "2. Multi-Group Fan-Out (Notify + BI + Txn)",
                hint: "Multi-Group Fan-Out: 1 event từ booking.confirmed được phát song song cho Notification, Analytics BI và Transaction Ledger.",
                tab: "consumer",
            },
            {
                id: "paymentFlow",
                label: "3. Payment Domain (payment.succeeded)",
                hint: "Payment Domain: chuyển Producer sang payment-service bắn payment.succeeded (mô hình Choreography CM-000014).",
                tab: "producer",
            },
        ],
    },
    {
        label: "Cluster, Broker & Độ tin cậy",
        items: [
            {
                id: "clusterHa",
                label: "4. Cluster HA (3 Brokers / RF=3 / acks=all)",
                hint: "Cluster HA: 3 Brokers, RF=3, min.isr=2, acks=all — mỗi Partition giữ 1 Leader và 2 bản sao đồng bộ.",
                tab: "broker",
            },
            {
                id: "killOneBroker",
                label: "5. Kill 1 Broker (Leader Failover OK)",
                hint: "Kill 1 Broker (B0): Partition tự bầu Leader mới sang B1/B2, ISR còn 2/3 >= min.isr=2 nên hệ thống vẫn chạy ổn định.",
                tab: "broker",
            },
            {
                id: "quorumBroken",
                label: "6. Quorum Mất (2 Brokers Down → Reject)",
                hint: "Quorum Mất (B0 & B1 down): ISR còn 1/3 < min.isr=2 với acks=all → Broker từ chối ghi (Rejected tăng) để bảo toàn dữ liệu.",
                tab: "broker",
            },
            {
                id: "acksZero",
                label: "7. acks=0 Siêu nhanh (Fire & Forget)",
                hint: "acks=0 (Fire & Forget): Producer không chờ Broker xác nhận, tốc độ rất cao nhưng dễ mất message khi broker lỗi.",
                tab: "producer",
            },
        ],
    },
    {
        label: "Partition, Concurrency & Lỗi",
        items: [
            {
                id: "hotPartition",
                label: "8. Hot Partition (Fixed Key dồn vào P1)",
                hint: "Hot Partition: dùng chung Message Key (MOVIE-DUNE2) nên 100% message dồn vào P1 trong khi P0 & P2 trống.",
                tab: "producer",
            },
            {
                id: "notifyLagFanout",
                label: "9. Notify Pause (BI & Txn vẫn chạy mượt)",
                hint: "Cô lập Consumer Group: Notification tạm dừng khiến LAG tăng riêng ở Group này, còn Analytics BI & Txn vẫn đọc bình thường.",
                tab: "consumer",
            },
            {
                id: "idleThread",
                label: "10. 4 Consumers / 3 Partitions (1 Thread Idle)",
                hint: "Idle Thread: 4 Consumer Threads đọc Topic 3 Partitions → Consumer #3 không có partition nào để đọc (IDLE).",
                tab: "consumer",
            },
            {
                id: "scaleSix",
                label: "11. Scale 6 Partitions + 6 Consumers",
                hint: "Scale 6P + 6 Consumers: nâng Topic lên 6 Partitions & 6 Threads để tăng tối đa thông lượng xử lý song song.",
                tab: "broker",
            },
            {
                id: "poisonNoDlt",
                label: "12. Poison Pill (Kẹt Partition - Chưa DLT)",
                hint: "Poison Pill (Chưa có DLT): 1 message lỗi làm kẹt cả Partition 3s (retry loop), trong khi Analytics Group không bị ảnh hưởng.",
                tab: "consumer",
            },
            {
                id: "poisonWithDlt",
                label: "13. Poison Pill + DLT Guard (CM-000013)",
                hint: "Poison Pill + DLT Guard (CM-000013): message lỗi được đẩy sang DLT ngay, không làm kẹt các booking phía sau.",
                tab: "consumer",
            },
        ],
    },
];

export const PRESET_LIST = PRESET_GROUPS.flatMap((group) => group.items);
export const PRESET_BY_ID = Object.fromEntries(PRESET_LIST.map((item) => [item.id, item]));
