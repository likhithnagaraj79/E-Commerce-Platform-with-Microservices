package com.ecommerce.payment.service;

import com.ecommerce.payment.dto.*;
import com.ecommerce.payment.event.PaymentEvent;
import com.ecommerce.payment.exception.PaymentException;
import com.ecommerce.payment.model.Payment;
import com.ecommerce.payment.model.PaymentStatus;
import com.ecommerce.payment.repository.PaymentRepository;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.param.RefundCreateParams;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${stripe.secret-key}")
    private String stripeSecretKey;

    @PostConstruct
    void init() {
        Stripe.apiKey = stripeSecretKey;
    }

    @Transactional
    public PaymentResponse processPayment(ProcessPaymentRequest request) {
        UUID orderId = UUID.fromString(request.getOrderId());

        if (paymentRepository.findByOrderId(orderId).isPresent()) {
            throw new PaymentException("Payment already exists for order: " + orderId);
        }

        try {
            // Convert to cents for Stripe
            long amountInCents = request.getAmount()
                    .multiply(BigDecimal.valueOf(100))
                    .longValue();

            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountInCents)
                    .setCurrency(request.getCurrency().toLowerCase())
                    .setConfirm(false)
                    .putMetadata("orderId", request.getOrderId())
                    .putMetadata("userId", request.getUserId())
                    .build();

            PaymentIntent intent = PaymentIntent.create(params);

            Payment payment = Payment.builder()
                    .orderId(orderId)
                    .userId(UUID.fromString(request.getUserId()))
                    .amount(request.getAmount())
                    .currency(request.getCurrency())
                    .status(PaymentStatus.PROCESSING)
                    .stripePaymentIntentId(intent.getId())
                    .build();

            payment = paymentRepository.save(payment);

            return PaymentResponse.builder()
                    .id(payment.getId())
                    .orderId(orderId)
                    .userId(payment.getUserId())
                    .amount(payment.getAmount())
                    .currency(payment.getCurrency())
                    .status(payment.getStatus().name())
                    .clientSecret(intent.getClientSecret())
                    .stripePaymentIntentId(intent.getId())
                    .createdAt(payment.getCreatedAt())
                    .build();

        } catch (StripeException e) {
            log.error("Stripe error for order {}: {}", orderId, e.getMessage());
            kafkaTemplate.send("payment-failed", orderId.toString(),
                    new PaymentEvent("PAYMENT_FAILED", orderId, null, null, e.getMessage()));
            throw new PaymentException("Payment processing failed: " + e.getMessage());
        }
    }

    @Transactional
    public void handlePaymentSucceeded(String paymentIntentId) {
        paymentRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.SUCCEEDED);
            paymentRepository.save(payment);

            kafkaTemplate.send("payment-done", payment.getOrderId().toString(),
                    new PaymentEvent("PAYMENT_DONE", payment.getOrderId(),
                            payment.getId(), paymentIntentId, null));

            log.info("Payment succeeded for order: {}", payment.getOrderId());
        });
    }

    @Transactional
    public void handlePaymentFailed(String paymentIntentId, String reason) {
        paymentRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason(reason);
            paymentRepository.save(payment);

            kafkaTemplate.send("payment-failed", payment.getOrderId().toString(),
                    new PaymentEvent("PAYMENT_FAILED", payment.getOrderId(), null, null, reason));

            log.warn("Payment failed for order: {} — {}", payment.getOrderId(), reason);
        });
    }

    @Transactional
    public PaymentResponse refund(UUID orderId, BigDecimal amount) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new PaymentException("Payment not found for order: " + orderId));

        if (payment.getStatus() != PaymentStatus.SUCCEEDED) {
            throw new PaymentException("Cannot refund payment in status: " + payment.getStatus());
        }

        try {
            long amountInCents = amount.multiply(BigDecimal.valueOf(100)).longValue();

            RefundCreateParams params = RefundCreateParams.builder()
                    .setPaymentIntent(payment.getStripePaymentIntentId())
                    .setAmount(amountInCents)
                    .build();

            Refund refund = Refund.create(params);

            payment.setRefundId(refund.getId());
            payment.setRefundedAmount(amount);
            payment.setStatus(amount.compareTo(payment.getAmount()) >= 0
                    ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED);
            paymentRepository.save(payment);

            kafkaTemplate.send("payment-refunded", orderId.toString(),
                    new PaymentEvent("PAYMENT_REFUNDED", orderId, payment.getId(),
                            payment.getStripePaymentIntentId(), null));

            return toResponse(payment, null);
        } catch (StripeException e) {
            throw new PaymentException("Refund failed: " + e.getMessage());
        }
    }

    public PaymentResponse getPayment(UUID orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new PaymentException("Payment not found for order: " + orderId));
        return toResponse(payment, null);
    }

    private PaymentResponse toResponse(Payment p, String clientSecret) {
        return PaymentResponse.builder()
                .id(p.getId())
                .orderId(p.getOrderId())
                .userId(p.getUserId())
                .amount(p.getAmount())
                .currency(p.getCurrency())
                .status(p.getStatus().name())
                .clientSecret(clientSecret)
                .stripePaymentIntentId(p.getStripePaymentIntentId())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
