package com.paymentgateway.settlement_service.settlement;

// Thrown when someone starts a run while another one is still going.
public class RunInProgressException extends RuntimeException {

    public RunInProgressException() {
        super("A settlement run is already in progress.");
    }
}