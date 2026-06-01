package com.ecommerce.product.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
public class ProductRequest {
    @NotBlank
    private String sku;

    @NotBlank @Size(max = 255)
    private String name;

    private String description;

    @NotNull @DecimalMin("0.01")
    private BigDecimal price;

    private UUID categoryId;
    private String brand;
    private List<String> imageUrls;
    private Map<String, String> attributes;

    @Min(0)
    private int initialQuantity;
}
