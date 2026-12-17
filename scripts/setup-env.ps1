# .env에 앱 실행에 필요한 키 이름을 채워 넣는 준비 스크립트.
# - 이미 있는 줄은 건드리지 않고, 없는 키만 맨 아래에 추가한다.
# - 키 값은 화면에 출력하지 않는다. 추가한 키 이름만 보여 준다.
# 실행: my-app 폴더에서  powershell -ExecutionPolicy Bypass -File scripts\setup-env.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $root ".env"
$projectRef = "unviubsipiovvxxzenvs"

if (-not (Test-Path $envPath)) { throw ".env 파일이 없습니다: $envPath" }
$text = [IO.File]::ReadAllText($envPath)
$existing = @{}
foreach ($l in ($text -split "`r?`n")) {
  if ($l -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') { $existing[$matches[1]] = $matches[2].Trim().Trim('"') }
}

function New-RandomSecret {
  $bytes = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  return -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

$toAdd = [ordered]@{}

# Supabase 주소와 서버용 비밀 키 (SUPABASE_ACCESS_TOKEN으로 받아 온다)
if (-not $existing.ContainsKey("SUPABASE_URL")) { $toAdd["SUPABASE_URL"] = "https://$projectRef.supabase.co" }
if (-not $existing.ContainsKey("SUPABASE_SECRET_KEY")) {
  if (-not $existing["SUPABASE_ACCESS_TOKEN"]) { throw ".env에 SUPABASE_ACCESS_TOKEN이 없습니다." }
  $env:SUPABASE_ACCESS_TOKEN = $existing["SUPABASE_ACCESS_TOKEN"]
  # Supabase 도구가 경고 문구를 내도 멈추지 않게, 이 명령 동안만 오류 멈춤을 끈다
  $ErrorActionPreference = "Continue"
  $raw = cmd /c "npx --yes supabase@latest projects api-keys --remote=$projectRef -o json 2>nul"
  $ErrorActionPreference = "Stop"
  $jsonText = ($raw -join "`n")
  $start = $jsonText.IndexOf("[")
  if ($start -lt 0) { throw "Supabase 키 목록을 받아 오지 못했습니다." }
  $keys = $jsonText.Substring($start) | ConvertFrom-Json
  $service = $keys | Where-Object { $_.name -eq "service_role" } | Select-Object -First 1
  if (-not $service -or -not $service.api_key) { throw "Supabase 서버용 키를 받아 오지 못했습니다." }
  $toAdd["SUPABASE_SECRET_KEY"] = [string]$service.api_key
}

# 로그인 쿠키 서명용, 알림 주소 보호용 임의 값
if (-not $existing.ContainsKey("SESSION_SECRET")) { $toAdd["SESSION_SECRET"] = New-RandomSecret }
if (-not $existing.ContainsKey("CRON_SECRET")) { $toAdd["CRON_SECRET"] = New-RandomSecret }

# 앱 잠금 비밀번호: 개발 중 임시 값. Vercel 배포 직전에 반드시 새 비밀번호로 바꾼다
if (-not $existing.ContainsKey("APP_PASSWORD")) { $toAdd["APP_PASSWORD"] = "1234" }

# 직접 값을 넣어야 하는 칸 (빈 값으로 이름만 추가): 알림 메일용 네이버 메일 주소와 비밀번호
foreach ($name in @("NAVER_MAIL_USER", "NAVER_MAIL_PASSWORD")) {
  if (-not $existing.ContainsKey($name)) { $toAdd[$name] = "" }
}

if ($toAdd.Count -eq 0) { Write-Host "추가할 키가 없습니다. .env가 이미 준비돼 있어요."; exit 0 }

$lines = @()
if ($text.Length -gt 0 -and -not $text.EndsWith("`n")) { $lines += "" }
foreach ($k in $toAdd.Keys) { $lines += "$k=$($toAdd[$k])" }
[IO.File]::AppendAllText($envPath, (($lines -join "`n") + "`n"), (New-Object Text.UTF8Encoding $false))

Write-Host "다음 키를 .env에 추가했어요 (값은 표시하지 않음):"
foreach ($k in $toAdd.Keys) {
  $state = if ($toAdd[$k]) { "값 채움" } else { "비어 있음 - 직접 넣어 주세요" }
  Write-Host " - $k : $state"
}
