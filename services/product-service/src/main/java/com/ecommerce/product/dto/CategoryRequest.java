package com.ecommerce.product.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.UUID;

@Data
public class CategoryRequest {
    @NotBlank @Size(max = 100)
    private String name;

    @NotBlank @Size(max = 100)
    private String slug;

    private String description;
    private UUID parentId;
}
