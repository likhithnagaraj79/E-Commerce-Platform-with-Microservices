package com.ecommerce.payment.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ProcessPaymentRequest {
    @NotNull private String orderId;
    @NotNull private String userId;
    @NotNull @DecimalMin("0.01") private BigDecimal amount;
    private String currency = "USD";
    private String paymentMethodId;  // Stripe PM ID from frontend
}
