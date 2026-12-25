# Ghi CPU (% của một nhân) và RAM (MB) của tiến trình đang nghe cổng API, mỗi 2 giây, ra CSV.
param([Parameter(Mandatory)][string]$Out, [int]$Port = 4000)
$conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -First 1
$proc = Get-Process -Id $conn.OwningProcess
"cpuPercent,rssMB" | Set-Content -Path $Out -Encoding ascii
$last = $proc.TotalProcessorTime.TotalMilliseconds
$watch = [Diagnostics.Stopwatch]::StartNew()
while ($true) {
  Start-Sleep -Seconds 2
  $proc.Refresh()
  if ($proc.HasExited) { break }
  $now = $proc.TotalProcessorTime.TotalMilliseconds
  $cpu = [math]::Round(100 * ($now - $last) / $watch.Elapsed.TotalMilliseconds)
  $last = $now
  $watch.Restart()
  "$cpu,$([math]::Round($proc.WorkingSet64 / 1MB))" | Add-Content -Path $Out -Encoding ascii
}
