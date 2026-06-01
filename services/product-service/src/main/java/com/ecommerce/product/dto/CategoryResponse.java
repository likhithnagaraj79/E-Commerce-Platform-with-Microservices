package com.ecommerce.product.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data @Builder
public class CategoryResponse {
    private UUID id;
    private String name;
    private String slug;
    private String description;
    private UUID parentId;
    private String parentName;
}
