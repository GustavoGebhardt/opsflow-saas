-- Login finds the user by e-mail alone, so the e-mail must be unique across tenants, not only inside one.
-- upper() matches the expression Spring Data generates for the IgnoreCase finders.
CREATE UNIQUE INDEX uq_users_email ON users (upper(email));
DROP INDEX idx_users_email;

-- Order list, dashboard and monthly plan usage filter by period without filtering by status.
CREATE INDEX idx_orders_tenant_created ON orders (tenant_id, created_at DESC);

CREATE INDEX idx_checkout_sessions_tenant_created ON checkout_sessions (tenant_id, created_at DESC);
CREATE INDEX idx_checkout_sessions_provider_session ON checkout_sessions (provider_session_id);
