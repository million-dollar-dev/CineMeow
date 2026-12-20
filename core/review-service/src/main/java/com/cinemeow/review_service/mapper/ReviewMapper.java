package com.cinemeow.review_service.mapper;

import com.cinemeow.review_service.dto.response.ReviewResponse;
import com.cinemeow.review_service.entity.Review;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface ReviewMapper {

    @Mapping(target = "movieTitle", ignore = true)
    @Mapping(target = "moviePoster", ignore = true)
    @Mapping(target = "likedByCurrentUser", ignore = true)
    ReviewResponse toResponse(Review review);
}
