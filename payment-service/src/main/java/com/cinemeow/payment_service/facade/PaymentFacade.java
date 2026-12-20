package com.cinemeow.payment_service.facade;

import com.cinemeow.payment_service.client.BookingClient;
import com.cinemeow.payment_service.dto.request.InitPaymentRequest;
import com.cinemeow.payment_service.dto.request.PaymentCallbackRequest;
import com.cinemeow.payment_service.dto.response.InitPaymentResponse;
import com.cinemeow.payment_service.dto.response.PaymentCallbackResponse;
import com.cinemeow.payment_service.entity.Payment;
import com.cinemeow.payment_service.enums.BookingStatus;
import com.cinemeow.payment_service.enums.PaymentMethod;
import com.cinemeow.payment_service.factory.PaymentServiceFactory;
import com.cinemeow.payment_service.repository.PaymentRepository;
import com.cinemeow.payment_service.service.PaymentService;
import com.cinemeow.payment_service.service.TxService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.lang.reflect.Method;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentFacade {

    PaymentServiceFactory factory;
    PaymentRepository paymentRepository;
    BookingClient bookingClient;
    TxService txService;

    public InitPaymentResponse createPayment(InitPaymentRequest request) {
        PaymentService service = factory.getService(request.getPaymentMethod());
        InitPaymentResponse response = service.createPayment(request);

        Payment savedPayment = txService.execute(() -> {
            Payment payment = Payment.builder()
                    .bookingId(request.getBookingId())
                    .amount(request.getAmount())
                    .method(request.getPaymentMethod())
                    .status("PENDING")
                    .build();
            return paymentRepository.save(payment);
        });

        bookingClient.updatePayment(request.getBookingId(), savedPayment.getId());

        return response;
    }

    public PaymentCallbackResponse handleCallback(Map<String, String> params) {
        PaymentMethod method = factory.identifyGateway(params);
        PaymentService service = factory.getService(method);
        PaymentCallbackResponse response = service.handleCallback(params);

        txService.run(() -> paymentRepository.updateStatusByBookingId(
                response.getBookingId(),
                response.isSuccess() ? "SUCCESS" : "FAILED"
        ));
        // update booking status
        log.info("[Booking confirm]: {}", response.getBookingId());

        if (response.isSuccess())
            bookingClient.confirmBooking(response.getBookingId());

        return response;
    }
}
