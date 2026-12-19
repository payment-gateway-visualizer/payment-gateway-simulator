package com.paymentgateway.wallet_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// Switches on @Scheduled methods. Without this, a scheduled method is just a method that never runs.
@Configuration
@EnableScheduling
public class SchedulingConfig {
}