package com.cinemeow.review_service.dto.request;

import com.cinemeow.review_service.enums.ModerationAction;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ModerateReviewRequest {

    @NotNull(message = "Moderation action is required")
    ModerationAction action;

    @Size(max = 500, message = "Moderation note must not exceed 500 characters")
    String moderationNote;

    @Size(max = 36, message = "ModeratedBy must not exceed 36 characters")
    String moderatedBy;
}
