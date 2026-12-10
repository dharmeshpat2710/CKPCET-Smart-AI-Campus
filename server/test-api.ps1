[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "CKPCET Smart Campus - API Execution Testing" -ForegroundColor Yellow
Write-Host "Endpoint: POST http://localhost:5000/api/auth/send-otp" -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Cyan

# Check if server is running, if not start it
try {
    $null = Invoke-RestMethod -Uri "http://localhost:5000/api/health" -Method Get -TimeoutSec 1
} catch {
    Write-Host "Starting Express server on port 5000..." -ForegroundColor Gray
    Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory "C:\Users\Admin\Desktop\CKPCET-Smart-AI-Campus\server" -WindowStyle Hidden
    Start-Sleep -Seconds 2
}

$body = @{
    identifier = "240090116038"
    password = "student123"
    role = "student"
} | ConvertTo-Json

Write-Host "`nRequest Payload (JSON):" -ForegroundColor Magenta
Write-Host $body

try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/send-otp" -Method Post -Body $body -ContentType "application/json"
    Write-Host "`nResponse (Status: 200 OK):" -ForegroundColor Green
    Write-Host ($response | ConvertTo-Json -Depth 4) -ForegroundColor White
} catch {
    Write-Host "Error executing API request: $_" -ForegroundColor Red
}
