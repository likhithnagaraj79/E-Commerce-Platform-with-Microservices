package com.ecommerce.payment.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data @NoArgsConstructor @AllArgsConstructor
public class PaymentEvent {
    private String eventType;
    private UUID orderId;
    private UUID paymentId;
    private String stripePaymentIntentId;
    private String failureReason;
}
