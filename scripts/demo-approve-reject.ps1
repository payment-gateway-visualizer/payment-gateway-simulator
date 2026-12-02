# Demo: approve and reject a payment request, end to end.
$root = Split-Path -Parent $PSScriptRoot
$secret = ((Get-Content "$root\.env" | Where-Object { $_ -match '^WEB_CLIENT_SECRET=' }) -replace '^WEB_CLIENT_SECRET=','').Trim()
$basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("pesapay-web:$secret"))
$auth = "http://localhost:8081"
$wallet = "http://localhost:8082/api/v1"

function Get-Session($label) {
    $email = Read-Host "$label email"
    $pw = Read-Host "$label password" -AsSecureString
    $plain = [System.Net.NetworkCredential]::new("", $pw).Password
    $r = Invoke-RestMethod -Uri "$auth/oauth2/token" -Method Post -Headers @{Authorization="Basic $basic"} -ContentType 'application/x-www-form-urlencoded' -Body @{grant_type='password'; username=$email; password=$plain; scope='openid'}
    @{ email = $email; token = $r.access_token }
}

function Call($who, $method, $path, $body) {
    $p = @{ Uri = "$wallet$path"; Method = $method; Headers = @{ Authorization = "Bearer $($who.token)" } }
    if ($body) { $p.ContentType = 'application/json'; $p.Body = ($body | ConvertTo-Json) }
    try { Invoke-RestMethod @p }
    catch { "HTTP $([int]$_.Exception.Response.StatusCode) $($_.ErrorDetails.Message)" }
}

function Show($title, $value) {
    Write-Host "`n== $title" -ForegroundColor Cyan
    Write-Host ($value | ConvertTo-Json -Compress)
}

$merchant = Get-Session "MERCHANT"
$customer = Get-Session "CUSTOMER"

$cBefore = Call $customer GET "/wallets/me"
$mBefore = Call $merchant GET "/wallets/me"
Show "Before: customer wallet" $cBefore
Show "Before: merchant wallet" $mBefore
if ($null -eq $cBefore.availableCents -or $null -eq $mBefore.pendingCents) { Write-Host "Could not read the wallets. Stopping."; return }

# A is KES 50 more than the customer has, so the first approve must fail. B is a small one to reject.
$need = $cBefore.availableCents + 5000
$a = Call $merchant POST "/payment-requests" @{ customer = $customer.email; amountCents = $need; reason = "Demo A" }
$b = Call $merchant POST "/payment-requests" @{ customer = $customer.email; amountCents = 2000; reason = "Demo B" }
Show "Created A (expect PENDING)" $a
Show "Created B (expect PENDING)" $b
if (-not $a.id -or -not $b.id) { Write-Host "Could not create the requests. Stopping."; return }

Show "Reject B (expect FAILED)" (Call $customer POST "/payment-requests/$($b.id)/reject")
Show "Reject B again (expect FAILED, same answer)" (Call $customer POST "/payment-requests/$($b.id)/reject")
Show "Approve B after reject (expect HTTP 409 REQUEST_NOT_PENDING)" (Call $customer POST "/payment-requests/$($b.id)/approve")

Show "Approve A with too little money (expect HTTP 409 INSUFFICIENT_FUNDS)" (Call $customer POST "/payment-requests/$($a.id)/approve")
Show "Customer's pending list (A must still be PENDING)" (Call $customer GET "/payment-requests?status=PENDING")

Show "Top up KES 50" (Call $customer POST "/wallets/me/top-up" @{ amountCents = 5000 })
Show "Approve A (expect PAID with a paidAt)" (Call $customer POST "/payment-requests/$($a.id)/approve")
Show "Approve A again (expect PAID, no second payment)" (Call $customer POST "/payment-requests/$($a.id)/approve")
Show "Reject A after paying (expect HTTP 409 REQUEST_NOT_PENDING)" (Call $customer POST "/payment-requests/$($a.id)/reject")

Show "Merchant tries to approve (expect HTTP 403)" (Call $merchant POST "/payment-requests/$($a.id)/approve")
Show "Unknown request id (expect HTTP 404 PAYMENT_REQUEST_NOT_FOUND)" (Call $customer POST "/payment-requests/$([guid]::NewGuid())/approve")

$cAfter = Call $customer GET "/wallets/me"
$mAfter = Call $merchant GET "/wallets/me"
Show "After: customer wallet (expect availableCents 0)" $cAfter
Show "After: merchant wallet" $mAfter
Write-Host "`nMerchant pending went from $($mBefore.pendingCents) to $($mAfter.pendingCents). Expected: +$need" -ForegroundColor Yellow