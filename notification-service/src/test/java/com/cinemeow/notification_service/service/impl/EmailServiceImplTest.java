package com.cinemeow.notification_service.service.impl;

import com.cinemeow.notification_service.dto.model.RenderedEmailPayload;
import com.cinemeow.notification_service.dto.request.SendMailRequest;
import com.cinemeow.notification_service.dto.response.EmailResponse;
import com.cinemeow.notification_service.entity.Recipient;
import com.cinemeow.notification_service.service.TemplateService;
import com.cinemeow.notification_service.strategy.EmailProviderDispatcher;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmailServiceImplTest {

    @Mock
    private TemplateService templateService;

    @Mock
    private EmailProviderDispatcher emailProviderDispatcher;

    @InjectMocks
    private EmailServiceImpl emailService;

    @Test
    void sendMail_rendersTemplateAndDispatchesProviderAgnosticPayload() {
        ReflectionTestUtils.setField(emailService, "senderName", "CineMeow");
        ReflectionTestUtils.setField(emailService, "senderEmail", "no-reply@cinemeow.vn");

        when(templateService.resolveSubject("confirm-booking", null))
                .thenReturn("Vé điện tử CineMeow - Đặt vé thành công");
        when(templateService.buildEmailTemplate(eq("confirm-booking"), anyMap()))
                .thenReturn("<html>rendered</html>");
        when(emailProviderDispatcher.dispatch(any(RenderedEmailPayload.class)))
                .thenReturn(EmailResponse.builder().messageResponse("ok").build());

        SendMailRequest request = SendMailRequest.builder()
                .to(Recipient.builder().name("Tuan").email("tuan@cinemeow.vn").build())
                .templateName("confirm-booking")
                .data(Map.of("bookingCode", "BK-001"))
                .build();

        EmailResponse response = emailService.sendMail(request);

        assertEquals("ok", response.getMessageResponse());
        ArgumentCaptor<RenderedEmailPayload> captor = ArgumentCaptor.forClass(RenderedEmailPayload.class);
        verify(emailProviderDispatcher).dispatch(captor.capture());

        RenderedEmailPayload payload = captor.getValue();
        assertEquals("CineMeow", payload.senderName());
        assertEquals("no-reply@cinemeow.vn", payload.senderEmail());
        assertEquals("Tuan", payload.recipientName());
        assertEquals("tuan@cinemeow.vn", payload.recipientEmail());
        assertEquals("Vé điện tử CineMeow - Đặt vé thành công", payload.subject());
        assertEquals("<html>rendered</html>", payload.htmlContent());
    }
}
