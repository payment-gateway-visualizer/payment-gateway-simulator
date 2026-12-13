package com.paymentgateway.settlement_service.settlement;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SettlementRunRepository extends JpaRepository<SettlementRun, UUID> {

    List<SettlementRun> findAllByOrderByStartedAtDesc();
}