package com.paymentgateway.wallet_service.wallet;

import java.util.List;

public record TransactionListResponse(List<TransactionResponse> items) {
}
