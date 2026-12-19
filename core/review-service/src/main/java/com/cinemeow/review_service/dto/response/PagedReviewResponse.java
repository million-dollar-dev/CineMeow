package com.cinemeow.review_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PagedReviewResponse<T> {
    T content;
    int pageNo;
    int pageSize;
    long totalElements;
    int totalPages;
    boolean last;
}
