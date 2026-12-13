package com.paymentgateway.settlement_service.settlement;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "settlement_runs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SettlementRun {

    public enum Trigger { SCHEDULED, MANUAL }

    public enum Status { PENDING, COMPLETED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "trigger_type", nullable = false)
    private Trigger triggerType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "merchants_total", nullable = false)
    private int merchantsTotal;

    @Column(name = "merchants_settled", nullable = false)
    private int merchantsSettled;

    @Column(name = "amount_cents", nullable = false)
    private long amountCents;

    public SettlementRun(Trigger triggerType) {
        this.triggerType = triggerType;
        this.status = Status.PENDING;
        this.startedAt = Instant.now();
    }

    // Called once, after every merchant has been tried.
    public void finish(int total, int settled, long amountCents) {
        this.merchantsTotal = total;
        this.merchantsSettled = settled;
        this.amountCents = amountCents;
        this.status = (settled == total) ? Status.COMPLETED : Status.FAILED;
        this.finishedAt = Instant.now();
    }
        // The run could not start at all, for example the wallet was unreachable.
    public void fail() {
        this.status = Status.FAILED;
        this.finishedAt = Instant.now();
    }
}
