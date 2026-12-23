$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$DistDir = Join-Path $Root 'dist'
$OutHtml = Join-Path $DistDir 'PDF_Studio.html'
$Utf8NoBom = New-Object System.Text.UTF8Encoding ($false)

function Read-Utf8([string]$Path) {
    if (-not (Test-Path $Path)) {
        throw "Arquivo necessario nao encontrado: $Path"
    }
    return [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
}

function Escape-ScriptClose([string]$Js) {
    return [System.Text.RegularExpressions.Regex]::Replace(
        $Js,
        '</script',
        '<\/script',
        [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
    )
}

Write-Host '== PDF Studio: Gerando arquivo unico portatil PDF_Studio.html ==' -ForegroundColor Cyan
New-Item -ItemType Directory -Path $DistDir -Force | Out-Null

$html = Read-Utf8 (Join-Path $Root 'index.html')
$css = Read-Utf8 (Join-Path $Root 'style.css')
$iconSvg = Read-Utf8 (Join-Path $Root 'icon.svg')
$pdfJs = Escape-ScriptClose (Read-Utf8 (Join-Path $Root 'vendor\pdf.min.js'))
$pdfWorkerJs = Escape-ScriptClose (Read-Utf8 (Join-Path $Root 'vendor\pdf.worker.min.js'))
$pdfLibJs = Escape-ScriptClose (Read-Utf8 (Join-Path $Root 'vendor\pdf-lib.min.js'))
$appJs = Escape-ScriptClose (Read-Utf8 (Join-Path $Root 'app.js'))

$iconB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($iconSvg))
$iconTag = "<link rel=`"icon`" type=`"image/svg+xml`" href=`"data:image/svg+xml;base64,$iconB64`">"

# Substitui links externos por conteudo inline (100% autonomo em file://)
$html = $html -replace '<link\s+rel="icon"\s+type="image/svg\+xml"\s+href="\./icon\.svg"\s*/?>', $iconTag
$html = $html -replace '\s*<link\s+rel="manifest"\s+href="\./manifest\.json"\s*/?>', ''
$styleTag = "<style>`n$css`n</style>"
$html = [System.Text.RegularExpressions.Regex]::Replace(
    $html,
    '<link\s+rel="stylesheet"\s+href="\./style\.css"\s*/?>',
    [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $styleTag }
)

$inlineScripts = @"
<script>window.__PDF_STUDIO_SINGLE_FILE__ = true;</script>
<script>
$pdfJs
</script>
<script>
$pdfWorkerJs
</script>
<script>
$pdfLibJs
</script>
<script>
$appJs
</script>
"@

$scriptBlockPattern = '<script\s+src="\./vendor/pdf\.min\.js"></script>\s*<script\s+src="\./vendor/pdf\.worker\.min\.js"></script>\s*<script\s+src="\./vendor/pdf-lib\.min\.js"></script>\s*<script\s+src="\./app\.js"></script>'
if (-not [System.Text.RegularExpressions.Regex]::IsMatch($html, $scriptBlockPattern)) {
    throw 'Bloco de scripts esperado nao encontrado em index.html.'
}

$html = [System.Text.RegularExpressions.Regex]::Replace(
    $html,
    $scriptBlockPattern,
    [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $inlineScripts }
)

[System.IO.File]::WriteAllText($OutHtml, $html, $Utf8NoBom)

$sizeMb = [Math]::Round((Get-Item $OutHtml).Length / 1MB, 2)
$sizeKb = [Math]::Round((Get-Item $OutHtml).Length / 1KB, 1)
Write-Host "Sucesso! Arquivo portatil gerado: $OutHtml ($sizeMb MB / $sizeKb KB)" -ForegroundColor Green
