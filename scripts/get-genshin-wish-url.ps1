[CmdletBinding()]
param(
    [ValidateSet('auto', 'global', 'china')]
    [string]$Region = 'auto'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$globalLog = Join-Path $env:USERPROFILE 'AppData\LocalLow\miHoYo\Genshin Impact\output_log.txt'
$chinaFolder = 'miHoYo\' + [string]([char]0x539f) + [string]([char]0x795e)
$chinaLog = Join-Path $env:USERPROFILE ('AppData\LocalLow\' + $chinaFolder + '\output_log.txt')

$logCandidates = @(
    [pscustomobject]@{ Region = 'global'; Path = $globalLog; ApiHost = 'public-operation-hk4e-sg.hoyoverse.com' },
    [pscustomobject]@{ Region = 'china'; Path = $chinaLog; ApiHost = 'public-operation-hk4e.mihoyo.com' }
)

if ($Region -ne 'auto') {
    $logCandidates = @($logCandidates | Where-Object { $_.Region -eq $Region })
}

$selectedLog = $logCandidates |
    Where-Object { Test-Path -LiteralPath $_.Path -PathType Leaf } |
    Sort-Object { (Get-Item -LiteralPath $_.Path).LastWriteTime } -Descending |
    Select-Object -First 1

if (-not $selectedLog) {
    Write-Host 'Не найден лог игры. Запусти Genshin Impact, открой меню молитв → История и повтори команду.' -ForegroundColor Yellow
    Write-Host 'Скрипт не требует прав администратора и не меняет файлы игры.'
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

try {
    $logText = Get-Content -LiteralPath $selectedLog.Path -Raw -ErrorAction Stop
} catch {
    Write-Host ('Не удалось прочитать лог игры: ' + $_.Exception.Message) -ForegroundColor Red
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

$gameDataMatch = [regex]::Match(
    $logText,
    '(?<path>[A-Za-z]:[\\/].{2,}?(?:GenshinImpact_Data|YuanShen_Data))',
    [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
)

if (-not $gameDataMatch.Success) {
    Write-Host 'В логе не найден путь к данным игры. Сначала открой историю молитв в игре.' -ForegroundColor Yellow
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

$gameDataPath = $gameDataMatch.Groups['path'].Value.Trim('"', "'")
$webCachesPath = Join-Path $gameDataPath 'webCaches'

if (-not (Test-Path -LiteralPath $webCachesPath -PathType Container)) {
    Write-Host 'Не найдена папка webCaches. Обнови историю молитв в игре и повтори команду.' -ForegroundColor Yellow
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

$cacheFile = Get-ChildItem -LiteralPath $webCachesPath -Directory -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    ForEach-Object {
        $candidate = Join-Path $_.FullName 'Cache\Cache_Data\data_2'
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { Get-Item -LiteralPath $candidate }
    } |
    Select-Object -First 1

if (-not $cacheFile) {
    Write-Host 'Кеш истории молитв не найден. Открой вкладку «История» и дождись её загрузки.' -ForegroundColor Yellow
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

$tempFile = Join-Path $env:TEMP ('AurumAscend-Wish-Cache-' + [guid]::NewGuid().ToString('N') + '.bin')
$wishUrl = $null
$cacheStream = $null
$cacheReader = $null

try {
    try {
        # Copying the Chromium cache first avoids holding the live game cache open
        # while scanning it and works with the sharing mode used by older builds.
        Copy-Item -LiteralPath $cacheFile.FullName -Destination $tempFile -ErrorAction Stop
        $cacheText = Get-Content -LiteralPath $tempFile -Raw -Encoding UTF8 -ErrorAction Stop
    } catch {
        $copyError = $_.Exception.Message
        try {
            # Some Chromium versions deny a normal copy while updating data_2.
            # Retry a read-only open while permitting all common sharing modes.
            $cacheStream = [System.IO.File]::Open(
                $cacheFile.FullName,
                [System.IO.FileMode]::Open,
                [System.IO.FileAccess]::Read,
                ([System.IO.FileShare]([int][System.IO.FileShare]::ReadWrite -bor [int][System.IO.FileShare]::Delete))
            )
            $cacheReader = [System.IO.StreamReader]::new($cacheStream, [System.Text.Encoding]::UTF8, $true)
            $cacheText = $cacheReader.ReadToEnd()
        } catch {
            throw ('Кеш игры сейчас занят Genshin Impact. Полностью закрой игру и повтори команду. Детали: ' + $_.Exception.Message + ' (копирование: ' + $copyError + ')')
        } finally {
            if ($cacheReader) { $cacheReader.Dispose() }
            elseif ($cacheStream) { $cacheStream.Dispose() }
            $cacheReader = $null
            $cacheStream = $null
        }
    }

    $segments = $cacheText -split '1/0/'
    $urlPattern = '(?<url>https?://[^\s''"<>]*?game_biz=)'

    for ($index = $segments.Length - 1; $index -ge 0; $index--) {
        $segment = $segments[$index]
        if ($segment -notmatch 'webview_gacha') { continue }

        $match = [regex]::Match($segment, $urlPattern, [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
        if (-not $match.Success) { continue }

        $candidateUrl = $match.Groups['url'].Value
        try {
            $uri = [System.UriBuilder]::new($candidateUrl)
            $uri.Host = $selectedLog.ApiHost
            $uri.Path = '/gacha_info/api/getGachaLog'
            $uri.Fragment = ''

            $queryParts = @($uri.Query.TrimStart('?').Split('&') | Where-Object { $_ -and $_ -notmatch '^(lang|gacha_type|size)=' })
            $queryParts += @('lang=en', 'gacha_type=301', 'size=5')
            $uri.Query = ($queryParts -join '&')

            $response = Invoke-RestMethod -Uri $uri.Uri.AbsoluteUri -Method Get -TimeoutSec 10
            if ($response.retcode -eq 0) {
                $wishUrl = $candidateUrl
                break
            }
        } catch {
            # An expired cache URL is skipped; the next candidate is checked.
        }
    }
} catch {
    Write-Host ('Не удалось прочитать кеш игры: ' + $_.Exception.Message) -ForegroundColor Red
} finally {
    if ($cacheReader) { $cacheReader.Dispose() }
    elseif ($cacheStream) { $cacheStream.Dispose() }
    if (Test-Path -LiteralPath $tempFile) {
        Remove-Item -LiteralPath $tempFile -Force -ErrorAction SilentlyContinue
    }
}

if (-not $wishUrl) {
    Write-Host 'Рабочая ссылка не найдена. Вернись в игру, открой «Молитвы → История», дождись загрузки и повтори команду.' -ForegroundColor Yellow
    Read-Host 'Нажми Enter, чтобы закрыть окно'
    return
}

try {
    Set-Clipboard -Value $wishUrl
    Write-Host 'Готово: временная ссылка истории скопирована в буфер обмена.' -ForegroundColor Green
    Write-Host 'Вставь её в поле «Временная ссылка истории молитв» на AurumAscend.'
    Write-Host 'Ссылка содержит временный ключ доступа. Не публикуй её и не отправляй другим людям.'
} catch {
    Write-Host 'Ссылка найдена, но не удалось записать её в буфер обмена.' -ForegroundColor Yellow
    Write-Host $wishUrl
}
Read-Host 'Нажми Enter, чтобы закрыть окно'
