package com.cinemeow.booking_service.service.impl;

import com.cinemeow.booking_service.client.CinemaClient;
import com.cinemeow.booking_service.client.ShowtimeClient;
import com.cinemeow.booking_service.config.KafkaConfig;
import com.cinemeow.booking_service.dto.request.BookingRequest;
import com.cinemeow.booking_service.dto.request.FnbOrderRequest;
import com.cinemeow.booking_service.dto.request.SendMailRequest;
import com.cinemeow.booking_service.dto.response.*;
import com.cinemeow.booking_service.entity.BookedFnbItem;
import com.cinemeow.booking_service.entity.BookedSeat;
import com.cinemeow.booking_service.entity.Booking;
import com.cinemeow.booking_service.entity.Recipient;
import com.cinemeow.booking_service.enums.BookingStatus;
import com.cinemeow.booking_service.enums.SeatStatus;
import com.cinemeow.booking_service.enums.SeatType;
import com.cinemeow.booking_service.enums.ShowtimeStatus;
import com.cinemeow.booking_service.event.BookingConfirmedEvent;
import com.cinemeow.booking_service.exception.AppException;
import com.cinemeow.booking_service.exception.ErrorCode;
import com.cinemeow.booking_service.util.GuardUtils;
import com.cinemeow.booking_service.mapper.BookingMapper;
import com.cinemeow.booking_service.repository.BookedSeatRepository;
import com.cinemeow.booking_service.repository.BookingRepository;
import com.cinemeow.booking_service.repository.specification.BookingSpecificationBuilder;
import com.cinemeow.booking_service.service.BookingService;
import com.cinemeow.booking_service.service.QrService;
import com.cinemeow.booking_service.service.TxService;
import com.cinemeow.booking_service.validator.CoupleSeatValidator;
import com.cinemeow.booking_service.validator.SeatGapValidator;
import com.cinemeow.booking_service.validator.SeatPosition;
import jakarta.transaction.Transactional;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class BookingServiceImpl implements BookingService {
    BookingRepository bookingRepository;

    BookedSeatRepository bookedSeatRepository;

    BookingMapper bookingMapper;

    ShowtimeClient showtimeClient;

    CinemaClient cinemaClient;
    
    SeatGapValidator seatGapValidator;
    
    CoupleSeatValidator coupleSeatValidator;

    QrService qrService;

    KafkaTemplate<String, Object> kafkaTemplate;

    TxService txService;

    @Override
    public List<ShowtimeSeatResponse> getShowtimeSeats(String showtimeId) {
        LocalDateTime expireThreshold = LocalDateTime.now().minusMinutes(10);
        List<BookedSeat> activeBookedSeats = bookedSeatRepository.findActiveBookedSeatsByShowtime(showtimeId, expireThreshold);

        Map<Long, ShowtimeSeatResponse> responseMap = new HashMap<>();
        for (BookedSeat bs : activeBookedSeats) {
            Booking booking = bs.getBooking();
            SeatStatus status = (booking.getStatus() == BookingStatus.PAID)
                    ? SeatStatus.BOOKED
                    : SeatStatus.LOCKED;

            LocalDateTime reservedUntil = (status == SeatStatus.LOCKED && booking.getCreatedAt() != null)
                    ? booking.getCreatedAt().plusMinutes(10)
                    : null;

            ShowtimeSeatResponse existing = responseMap.get(bs.getSeatId());
            if (existing == null || existing.getStatus() != SeatStatus.BOOKED) {
                responseMap.put(bs.getSeatId(), ShowtimeSeatResponse.builder()
                        .seatId(bs.getSeatId())
                        .label(bs.getSeatLabel())
                        .status(status)
                        .reservedUntil(reservedUntil)
                        .build());
            }
        }
        return new ArrayList<>(responseMap.values());
    }

    @Override
    public BookingResponse create(BookingRequest request) {
        ShowtimeResponse showtime = showtimeClient.getById(request.getShowtimeId()).getData();

        GuardUtils.checkConditionAndRaise(
                showtime == null || showtime.getStatus() != ShowtimeStatus.AVAILABLE,
                ErrorCode.SHOWTIME_NOT_AVAILABLE
        );

        BaseResponse<SeatMapResponse> seatMapResponse = cinemaClient.getSeatMap(showtime.getRoomId());
        GuardUtils.checkConditionAndRaise(
                seatMapResponse == null || seatMapResponse.getData() == null || seatMapResponse.getData().getSeats() == null,
                ErrorCode.ROOM_NOT_EXISTED
        );

        List<SeatResponse> roomSeats = seatMapResponse.getData().getSeats();
        Map<Long, SeatResponse> physicalSeatMap = roomSeats.stream()
                .collect(Collectors.toMap(SeatResponse::getId, s -> s));

        for (Long seatId : request.getSeatIds()) {
            SeatResponse seat = physicalSeatMap.get(seatId);
            GuardUtils.checkConditionAndRaise(
                    seat == null || seat.getType() == SeatType.EMPTY,
                    ErrorCode.INVALID_SEAT
            );
        }

        coupleSeatValidator.validateCoupleSeats(request.getSeatIds(), physicalSeatMap);

        return txService.execute(() -> {
            LocalDateTime expireThreshold = LocalDateTime.now().minusMinutes(10);
            List<BookedSeat> activeBookedSeats = bookedSeatRepository.findActiveBookedSeatsByShowtime(request.getShowtimeId(), expireThreshold);
            Map<Long, SeatStatus> occupiedSeatMap = new HashMap<>();
            for (BookedSeat bs : activeBookedSeats) {
                SeatStatus status = (bs.getBooking().getStatus() == BookingStatus.PAID)
                        ? SeatStatus.BOOKED
                        : SeatStatus.LOCKED;
                occupiedSeatMap.put(bs.getSeatId(), status);
            }

            for (Long seatId : request.getSeatIds()) {
                GuardUtils.checkConditionAndRaise(
                        occupiedSeatMap.containsKey(seatId),
                        ErrorCode.SEAT_NOT_AVAILABLE,
                        () -> "Seat " + seatId + " is already reserved or booked"
                );
            }

            List<SeatPosition> roomPositions = roomSeats.stream()
                    .map(s -> SeatPosition.builder()
                            .seatId(s.getId())
                            .label(s.getLabel())
                            .rowIndex(s.getRowIndex())
                            .colIndex(s.getColIndex())
                            .type(s.getType())
                            .status(occupiedSeatMap.getOrDefault(s.getId(), SeatStatus.AVAILABLE))
                            .build())
                    .toList();

            seatGapValidator.validate(roomPositions, new HashSet<>(request.getSeatIds()));

            Booking booking = bookingMapper.toBooking(request);
            booking.setStatus(BookingStatus.PENDING_PAYMENT);

            for (Long seatId : request.getSeatIds()) {
                SeatResponse seat = physicalSeatMap.get(seatId);
                BookedSeat bookedSeat = BookedSeat.builder()
                        .booking(booking)
                        .seatId(seat.getId())
                        .seatLabel(seat.getLabel())
                        .seatType(seat.getType())
                        .build();

                booking.getSeats().add(bookedSeat);
            }

            List<FnbOrderRequest> fnbItems = request.getFnbItems();
            if (fnbItems != null) {
                fnbItems.forEach(item -> {
                    BookedFnbItem bookedFnbItem = BookedFnbItem.builder()
                            .booking(booking)
                            .fnbItemId(item.getFnbItemId())
                            .fnbName(item.getName())
                            .quantity(item.getQuantity())
                            .unitPrice(item.getUnitPrice())
                            .totalPrice(item.getUnitPrice()
                                    .multiply(BigDecimal.valueOf(item.getQuantity())))
                            .build();
                    booking.getFnbItems().add(bookedFnbItem);
                });
            }

            bookingRepository.save(booking);

            return bookingMapper.toBookingResponse(booking);
        });
    }

    @Override
    public List<BookingResponse> getAll() {
        return List.of();
    }

    @Override
    public BookingDetailResponse getById(String id) {
        var booking = bookingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_EXISTED));
        return toDetailResponse(booking);
    }

    @Override
    public PagedResponse<List<BookingDetailResponse>> searchBookings(Pageable pageable, String[] filters) {
        Page<Booking> bookingPage;
        log.info("Search params: {}", Arrays.toString(filters));
        if (filters != null && filters.length > 0) {
            BookingSpecificationBuilder builder = new BookingSpecificationBuilder();

            Pattern pattern = Pattern.compile("(\\w+?)([:<>~!])(\\p{Punct})(.*)(\\p{Punct})");
            for (String filter : filters) {
                Matcher matcher = pattern.matcher(filter);

                if (matcher.find()) {
                    String key = matcher.group(1);
                    String operation = matcher.group(2);
                    String prefix = matcher.group(3);
                    String value = matcher.group(4);
                    String suffix = matcher.group(5);
                    if (value.isEmpty()) {
                        log.warn("Empty value in filter: {}", filter);
                        continue;
                    }
                    builder.with(null, key, operation, value, prefix, suffix);
                } else {
                    log.warn("Invalid filter format: {}", filter);
                }
            }
            Specification<Booking> spec = builder.build();
            bookingPage = bookingRepository.findAll(spec, pageable);
        } else {
            bookingPage = bookingRepository.findAll(pageable);
        }

        List<BookingDetailResponse> bookingResponses = bookingPage.stream()
                .map(this::toDetailResponse)
                .toList();

        return PagedResponse.<List<BookingDetailResponse>>builder()
                .pageNo(pageable.getPageNumber())
                .pageSize(pageable.getPageSize())
                .totalPages(bookingPage.getTotalPages())
                .content(bookingResponses)
                .build();
    }

    @Override
    public BookingResponse update(String id, BookingRequest bookingRequest) {
        return null;
    }

    @Override
    public void delete(String id) {

    }

    @Override
    public void updateStatus(String id, BookingStatus status) {
        var booking = bookingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_EXISTED));
        booking.setStatus(status);
        bookingRepository.save(booking);
    }

    @Override
    public void updatePaymentId(String bookingId, String paymentId) {
        var booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_EXISTED));
        booking.setPaymentId(paymentId);
        bookingRepository.save(booking);
    }

    @Override
    public void confirmBooking(String bookingId) {
        // 1. Cập nhật PAID + Sinh QR trong DB transaction ngắn gọn, tránh giữ DB connection khi gọi Feign/Kafka
        record ConfirmedSnapshot(Booking booking, List<String> seatLabels) {}

        ConfirmedSnapshot snapshot = txService.execute(() -> {
            var booking = bookingRepository.findById(bookingId)
                    .orElseThrow(() -> new AppException(ErrorCode.BOOKING_NOT_EXISTED));

            booking.setStatus(BookingStatus.PAID);
            String qrToken = qrService.generateQRCode(booking.getId());
            String qrCodeUrl = qrService.generateQrImage(qrToken);
            booking.setQrToken(qrToken);
            booking.setQrCodeUrl(qrCodeUrl);
            bookingRepository.save(booking);

            List<String> seatLabels = booking.getSeats().stream()
                    .map(BookedSeat::getSeatLabel)
                    .toList();
            return new ConfirmedSnapshot(booking, seatLabels);
        });

        Booking booking = snapshot.booking();

        // 2. Lấy thông tin suất chiếu và đóng gói Domain Event ngoài transaction DB
        ShowtimeResponse showtime = showtimeClient.getById(booking.getShowtimeId()).getData();

        BookingConfirmedEvent event = BookingConfirmedEvent.builder()
                .eventId(UUID.randomUUID().toString())
                .bookingId(booking.getId())
                .recipientEmail(booking.getGuestInfo() != null ? booking.getGuestInfo().getEmail() : null)
                .recipientName(booking.getGuestInfo() != null ? booking.getGuestInfo().getName() : null)
                .movieTitle(showtime.getMovieTitle())
                .cinemaName(showtime.getCinemaName())
                .roomName(showtime.getRoomName())
                .posterPath(showtime.getPosterPath())
                .startTime(showtime.getStartTime())
                .seatLabels(snapshot.seatLabels())
                .finalPrice(booking.getFinalPrice() != null ? booking.getFinalPrice().doubleValue() : 0.0)
                .qrCodeUrl(booking.getQrCodeUrl())
                .occurredAt(LocalDateTime.now())
                .build();

        // 3. Publish lên Kafka với key = bookingId (đảm bảo ordering theo booking)
        kafkaTemplate.send(KafkaConfig.TOPIC_BOOKING_CONFIRMED, booking.getId(), event);
        log.info("[Kafka] Published BookingConfirmedEvent for bookingId={}", booking.getId());
    }

    @Override
    public boolean hasWatchedMovie(String userId, String movieId) {
        if (userId == null || userId.isBlank() || movieId == null || movieId.isBlank()) {
            return false;
        }
        List<Booking> paidBookings = bookingRepository.findByUserIdAndStatus(userId, BookingStatus.PAID);
        for (Booking booking : paidBookings) {
            try {
                BaseResponse<ShowtimeResponse> showtimeRes = showtimeClient.getById(booking.getShowtimeId());
                ShowtimeResponse showtime = showtimeRes != null ? showtimeRes.getData() : null;
                if (showtime != null && movieId.equals(showtime.getMovieId())) {
                    return true;
                }
            } catch (Exception ex) {
                log.warn("Failed to resolve showtime {} while verifying watched movie: {}",
                        booking.getShowtimeId(), ex.getMessage());
            }
        }
        return false;
    }

    private BookingDetailResponse toDetailResponse(Booking booking) {
        String showtimeId = booking.getShowtimeId();
        ShowtimeResponse showtime = showtimeClient.getById(showtimeId).getData();
        var response = bookingMapper.toBookingDetailResponse(booking);
        response.setMovieTitle(showtime.getMovieTitle());
        response.setPosterPath(showtime.getPosterPath());
        response.setRoomName(showtime.getRoomName());
        response.setCinemaName(showtime.getCinemaName());
        response.setRoomType(showtime.getRoomType());
        response.setStartTime(showtime.getStartTime());
        response.setEndTime(showtime.getEndTime());
        return response;
    }
}
