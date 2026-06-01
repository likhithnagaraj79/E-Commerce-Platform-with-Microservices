package com.ecommerce.payment.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data @Builder
public class PaymentResponse {
    private UUID id;
    private UUID orderId;
    private UUID userId;
    private BigDecimal amount;
    private String currency;
    private String status;
    private String clientSecret;  // Stripe client secret for frontend confirmation
    private String stripePaymentIntentId;
    private LocalDateTime createdAt;
}
