-- Flyway V6: Create tables for core/review-service (CM-000018)

CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::VARCHAR(36),
    movie_id VARCHAR(36) NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL,
    reviewer_name VARCHAR(150) NOT NULL,
    reviewer_avatar VARCHAR(500),
    rating NUMERIC(3, 1) NOT NULL CHECK (rating >= 1.0 AND rating <= 10.0),
    title VARCHAR(255),
    content TEXT NOT NULL,
    verified_ticket BOOLEAN NOT NULL DEFAULT FALSE,
    likes_count INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    moderation_note VARCHAR(500),
    moderated_by VARCHAR(36),
    moderated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reviews_user_movie UNIQUE (user_id, movie_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_movie_status ON reviews (movie_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews (status, created_at DESC);

CREATE TABLE IF NOT EXISTS review_tags (
    review_id VARCHAR(36) NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    PRIMARY KEY (review_id, tag)
);

CREATE TABLE IF NOT EXISTS review_likes (
    review_id VARCHAR(36) NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (review_id, user_id)
);

CREATE TABLE IF NOT EXISTS movie_rating_summaries (
    movie_id VARCHAR(36) PRIMARY KEY REFERENCES movies(id) ON DELETE CASCADE,
    average_rating NUMERIC(3, 1) NOT NULL DEFAULT 0.0,
    total_reviews INTEGER NOT NULL DEFAULT 0,
    verified_reviews_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
