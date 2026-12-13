package com.paymentgateway.settlement_service.common;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.paymentgateway.settlement_service.settlement.RunInProgressException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RunInProgressException.class)
    ResponseEntity<Map<String, String>> handleRunInProgress(RunInProgressException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "RUN_IN_PROGRESS"));
    }
}