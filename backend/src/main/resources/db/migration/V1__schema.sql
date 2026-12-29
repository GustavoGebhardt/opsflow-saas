CREATE TABLE tenants (
    id              UUID PRIMARY KEY,
    name            VARCHAR(160) NOT NULL,
    slug            VARCHAR(80)  NOT NULL UNIQUE,
    document        VARCHAR(32),
    plan_code       VARCHAR(32)  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL
);

CREATE TABLE users (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    name            VARCHAR(160) NOT NULL,
    email           VARCHAR(180) NOT NULL,
    password_hash   VARCHAR(120) NOT NULL,
    role            VARCHAR(20)  NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL,
    UNIQUE (tenant_id, email)
);

CREATE INDEX idx_users_email ON users (email);

CREATE TABLE products (
    id                  UUID PRIMARY KEY,
    tenant_id           UUID           NOT NULL REFERENCES tenants (id),
    sku                 VARCHAR(64)    NOT NULL,
    name                VARCHAR(180)   NOT NULL,
    description         VARCHAR(1000),
    unit                VARCHAR(20)    NOT NULL,
    price_cents         BIGINT         NOT NULL,
    cost_cents          BIGINT         NOT NULL DEFAULT 0,
    stock_quantity      INTEGER        NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER        NOT NULL DEFAULT 0,
    image_key           VARCHAR(255),
    active              BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ    NOT NULL,
    updated_at          TIMESTAMPTZ    NOT NULL,
    UNIQUE (tenant_id, sku)
);

CREATE INDEX idx_products_tenant_name ON products (tenant_id, name);

CREATE TABLE stock_movements (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    product_id      UUID         NOT NULL REFERENCES products (id),
    type            VARCHAR(20)  NOT NULL,
    quantity        INTEGER      NOT NULL,
    balance_after   INTEGER      NOT NULL,
    reason          VARCHAR(240),
    reference_type  VARCHAR(40),
    reference_id    UUID,
    created_by      UUID         REFERENCES users (id),
    created_at      TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_stock_movements_product ON stock_movements (tenant_id, product_id, created_at DESC);

CREATE TABLE customers (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    name            VARCHAR(180) NOT NULL,
    email           VARCHAR(180),
    phone           VARCHAR(40),
    document        VARCHAR(32),
    city            VARCHAR(80),
    state           VARCHAR(2),
    notes           VARCHAR(1000),
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_customers_tenant_name ON customers (tenant_id, name);

CREATE TABLE orders (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    customer_id     UUID         NOT NULL REFERENCES customers (id),
    number          VARCHAR(32)  NOT NULL,
    status          VARCHAR(20)  NOT NULL,
    notes           VARCHAR(1000),
    total_cents     BIGINT       NOT NULL DEFAULT 0,
    created_by      UUID         REFERENCES users (id),
    created_at      TIMESTAMPTZ  NOT NULL,
    updated_at      TIMESTAMPTZ  NOT NULL,
    confirmed_at    TIMESTAMPTZ,
    UNIQUE (tenant_id, number)
);

CREATE INDEX idx_orders_tenant_status ON orders (tenant_id, status, created_at DESC);

CREATE TABLE order_items (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    order_id        UUID         NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id      UUID         NOT NULL REFERENCES products (id),
    product_name    VARCHAR(180) NOT NULL,
    sku             VARCHAR(64)  NOT NULL,
    quantity        INTEGER      NOT NULL,
    unit_price_cents BIGINT      NOT NULL,
    line_total_cents BIGINT      NOT NULL
);

CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE subscriptions (
    id                      UUID PRIMARY KEY,
    tenant_id               UUID         NOT NULL UNIQUE REFERENCES tenants (id),
    plan_code               VARCHAR(32)  NOT NULL,
    status                  VARCHAR(20)  NOT NULL,
    provider                VARCHAR(32)  NOT NULL,
    provider_customer_id    VARCHAR(120),
    provider_subscription_id VARCHAR(120),
    current_period_end      TIMESTAMPTZ,
    updated_at              TIMESTAMPTZ  NOT NULL
);

CREATE TABLE checkout_sessions (
    id                  UUID PRIMARY KEY,
    tenant_id           UUID         NOT NULL REFERENCES tenants (id),
    plan_code           VARCHAR(32)  NOT NULL,
    method              VARCHAR(16)  NOT NULL,
    status              VARCHAR(20)  NOT NULL,
    amount_cents        BIGINT       NOT NULL,
    provider            VARCHAR(32)  NOT NULL,
    provider_session_id VARCHAR(160),
    pix_copy_paste      VARCHAR(512),
    checkout_url        VARCHAR(512),
    created_at          TIMESTAMPTZ  NOT NULL,
    completed_at        TIMESTAMPTZ
);

CREATE TABLE webhook_events (
    id              UUID PRIMARY KEY,
    provider        VARCHAR(32)  NOT NULL,
    event_id        VARCHAR(160) NOT NULL,
    event_type      VARCHAR(80)  NOT NULL,
    payload         TEXT         NOT NULL,
    processed_at    TIMESTAMPTZ  NOT NULL,
    UNIQUE (provider, event_id)
);

CREATE TABLE stored_files (
    id              UUID PRIMARY KEY,
    tenant_id       UUID         NOT NULL REFERENCES tenants (id),
    object_key      VARCHAR(255) NOT NULL,
    content_type    VARCHAR(120) NOT NULL,
    size_bytes      BIGINT       NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL,
    UNIQUE (tenant_id, object_key)
);
