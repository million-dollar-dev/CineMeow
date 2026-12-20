package com.cinemeow.notification_service.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "app.mail.brand")
public class EmailBrandProperties {
    private String name = "CineMeow";
    private String hotline = "1900 6868";
    private String supportEmail = "support@cinemeow.vn";
    private String websiteUrl = "https://cinemeow.vn";
    private String websiteLabel = "cinemeow.vn";
    private String myTicketsUrl = "https://cinemeow.vn/my-tickets";
    private String transactionsUrl = "https://cinemeow.vn/profile/transactions";
}
