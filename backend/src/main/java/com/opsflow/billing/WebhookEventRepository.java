package com.opsflow.billing;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.UUID;

public interface WebhookEventRepository extends JpaRepository<WebhookEvent, UUID> {

    /**
     * Claims the event for the current transaction. Returns 0 when it was already processed; a simultaneous
     * delivery of the same event waits here until the first one commits or rolls back.
     */
    @Modifying
    @Query(value = """
            insert into webhook_events (id, provider, event_id, event_type, payload, processed_at)
            values (:id, :provider, :eventId, :eventType, :payload, :processedAt)
            on conflict do nothing
            """, nativeQuery = true)
    int claim(
            @Param("id") UUID id,
            @Param("provider") String provider,
            @Param("eventId") String eventId,
            @Param("eventType") String eventType,
            @Param("payload") String payload,
            @Param("processedAt") Instant processedAt
    );
}
