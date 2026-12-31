-- PropFlow AI Phase 2 — Initial PostgreSQL 16 Schema
-- Matches docs/01-prd/propflow-ai-phase2.md (v2.0.0) & docs/02-openapi.yaml (v2.0.0)

CREATE TABLE IF NOT EXISTS users (
    id            VARCHAR(64)  PRIMARY KEY,
    email         VARCHAR(160) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_email_lowercase CHECK (email = LOWER(email)),
    CONSTRAINT chk_users_role CHECK (role IN ('ROLE_BUYER', 'ROLE_AGENT', 'ROLE_ADMIN'))
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

CREATE TABLE IF NOT EXISTS listings (
    id                        VARCHAR(64)      PRIMARY KEY,
    title                     VARCHAR(180)     NOT NULL,
    address                   VARCHAR(200)     NOT NULL,
    city                      VARCHAR(80)      NOT NULL,
    state                     CHAR(2)          NOT NULL,
    zip_code                  CHAR(5)          NOT NULL,
    price                     NUMERIC(12, 2)   NOT NULL,
    beds                      INTEGER          NOT NULL,
    baths                     NUMERIC(4, 1)    NOT NULL,
    sqft                      INTEGER          NOT NULL,
    lot_size_sqft             INTEGER          NULL,
    year_built                INTEGER          NOT NULL,
    property_type             VARCHAR(24)      NOT NULL,
    status                    VARCHAR(24)      NOT NULL,
    hoa_fee_monthly           NUMERIC(10, 2)   NOT NULL DEFAULT 0,
    annual_property_tax       NUMERIC(10, 2)   NOT NULL DEFAULT 0,
    annual_insurance_estimate NUMERIC(10, 2)   NOT NULL DEFAULT 0,
    description               TEXT             NOT NULL,
    amenities                 JSONB            NOT NULL DEFAULT '[]'::jsonb,
    images                    JSONB            NOT NULL DEFAULT '[]'::jsonb,
    lat                       DOUBLE PRECISION NOT NULL,
    lng                       DOUBLE PRECISION NOT NULL,
    map_x_percent             DOUBLE PRECISION NOT NULL,
    map_y_percent             DOUBLE PRECISION NOT NULL,
    agent_name                VARCHAR(100)     NOT NULL,
    agent_title               VARCHAR(120)     NOT NULL,
    agent_email               VARCHAR(160)     NOT NULL,
    agent_phone               VARCHAR(40)      NOT NULL,
    listed_at                 TIMESTAMPTZ      NOT NULL,
    created_at                TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_listings_state_format CHECK (state ~ '^[A-Z]{2}$'),
    CONSTRAINT chk_listings_zip_format CHECK (zip_code ~ '^[0-9]{5}$'),
    CONSTRAINT chk_listings_price CHECK (price >= 0),
    CONSTRAINT chk_listings_beds CHECK (beds >= 0),
    CONSTRAINT chk_listings_baths CHECK (baths >= 0),
    CONSTRAINT chk_listings_sqft CHECK (sqft >= 0),
    CONSTRAINT chk_listings_lot_size CHECK (lot_size_sqft IS NULL OR lot_size_sqft >= 0),
    CONSTRAINT chk_listings_year_built CHECK (year_built BETWEEN 1800 AND 2100),
    CONSTRAINT chk_listings_property_type CHECK (property_type IN ('SINGLE_FAMILY', 'CONDO', 'TOWNHOUSE', 'MULTI_FAMILY')),
    CONSTRAINT chk_listings_status CHECK (status IN ('FOR_SALE', 'PENDING', 'PRICE_REDUCED', 'NEW_LISTING')),
    CONSTRAINT chk_listings_hoa CHECK (hoa_fee_monthly >= 0),
    CONSTRAINT chk_listings_tax CHECK (annual_property_tax >= 0),
    CONSTRAINT chk_listings_insurance CHECK (annual_insurance_estimate >= 0),
    CONSTRAINT chk_listings_lat CHECK (lat BETWEEN -90 AND 90),
    CONSTRAINT chk_listings_lng CHECK (lng BETWEEN -180 AND 180),
    CONSTRAINT chk_listings_map_x CHECK (map_x_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_listings_map_y CHECK (map_y_percent BETWEEN 0 AND 100)
);

CREATE INDEX IF NOT EXISTS idx_listings_city ON listings (LOWER(city));
CREATE INDEX IF NOT EXISTS idx_listings_price ON listings (price);
CREATE INDEX IF NOT EXISTS idx_listings_beds_baths ON listings (beds, baths);
CREATE INDEX IF NOT EXISTS idx_listings_type_status ON listings (property_type, status);
CREATE INDEX IF NOT EXISTS idx_listings_listed_at ON listings (listed_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_amenities_gin ON listings USING GIN (amenities);

CREATE TABLE IF NOT EXISTS leads (
    id                  VARCHAR(64)  PRIMARY KEY,
    listing_id          VARCHAR(64)  NOT NULL,
    buyer_name          VARCHAR(100) NOT NULL,
    buyer_email         VARCHAR(160) NOT NULL,
    buyer_phone         VARCHAR(30)  NULL,
    preferred_date      DATE         NOT NULL,
    preferred_time_slot VARCHAR(16)  NOT NULL,
    message             TEXT         NULL,
    status              VARCHAR(16)  NOT NULL DEFAULT 'NEW',
    source              VARCHAR(24)  NOT NULL,
    ai_query_used       VARCHAR(300) NULL,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_leads_listing FOREIGN KEY (listing_id) REFERENCES listings (id) ON DELETE RESTRICT,
    CONSTRAINT chk_leads_time_slot CHECK (preferred_time_slot IN ('MORNING', 'AFTERNOON', 'EVENING')),
    CONSTRAINT chk_leads_status CHECK (status IN ('NEW', 'CONTACTED', 'SCHEDULED', 'CLOSED')),
    CONSTRAINT chk_leads_source CHECK (source IN ('AI_SEARCH', 'AI_CHATBOT', 'ORGANIC_SEARCH', 'MAP_PIN', 'REFERRAL'))
);

CREATE INDEX IF NOT EXISTS idx_leads_listing_id ON leads (listing_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads (status);
CREATE INDEX IF NOT EXISTS idx_leads_source ON leads (source);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at DESC);

CREATE TABLE IF NOT EXISTS search_audit_logs (
    id            BIGSERIAL     PRIMARY KEY,
    endpoint      VARCHAR(24)   NOT NULL,
    raw_query     VARCHAR(300)  NOT NULL,
    intent        VARCHAR(24)   NULL,
    parser_mode   VARCHAR(20)   NOT NULL,
    fallback_used BOOLEAN       NOT NULL DEFAULT FALSE,
    confidence    NUMERIC(4, 3) NULL,
    result_count  INTEGER       NULL,
    user_id       VARCHAR(64)   NULL,
    latency_ms    INTEGER       NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_audit_endpoint CHECK (endpoint IN ('AI_SEARCH', 'AI_CHATBOT')),
    CONSTRAINT chk_audit_parser_mode CHECK (parser_mode IN ('RULE_BASED', 'LLM_API')),
    CONSTRAINT chk_audit_intent CHECK (intent IS NULL OR intent IN ('SEARCH', 'ADVISE_LISTING', 'SCHEDULE_TOUR', 'FALLBACK'))
);

CREATE INDEX IF NOT EXISTS idx_audit_endpoint_created ON search_audit_logs (endpoint, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_parser_mode ON search_audit_logs (parser_mode);
