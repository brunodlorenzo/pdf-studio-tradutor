$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcDir = Join-Path $Root 'src'
$VendorDir = Join-Path $Root 'vendor'
$BuildTmp = Join-Path $Root 'build_tmp'
$DistDir = Join-Path $Root 'dist'
$OutExe = Join-Path $DistDir 'PDF_Studio.exe'
$IconPath = Join-Path $SrcDir 'app_icon.ico'

$Csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $Csc)) {
    throw "Compilador C# (.NET Framework 4.x) nao encontrado em: $Csc"
}

Write-Host '== PDF Studio: Gerando executavel portatil Windows ==' -ForegroundColor Cyan

# Limpa pastas temporarias e prepara dist
if (Test-Path $BuildTmp) { Remove-Item -Recurse -Force $BuildTmp }
New-Item -ItemType Directory -Path $BuildTmp -Force | Out-Null
New-Item -ItemType Directory -Path $DistDir -Force | Out-Null

# 1. Gera icone .ico (32x32 PNG embutido em container ICO valido)
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 64, 64
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::Transparent)

$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 14
$d = $r * 2
$path.AddArc(2, 2, $d, $d, 180, 90)
$path.AddArc(62 - $d, 2, $d, $d, 270, 90)
$path.AddArc(62 - $d, 62 - $d, $d, $d, 0, 90)
$path.AddArc(2, 62 - $d, $d, $d, 90, 90)
$path.CloseFigure()

$brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(37, 99, 235))
$g.FillPath($brush, $path)

$font = New-Object System.Drawing.Font ('Segoe UI', 19, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Point)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center
$rectF = New-Object System.Drawing.RectangleF (0, 2, 64, 62)
$g.DrawString('PDF', $font, [System.Drawing.Brushes]::White, $rectF, $sf)

$pngMs = New-Object System.IO.MemoryStream
$bmp.Save($pngMs, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngMs.ToArray()

# Empacota PNG dentro de arquivo .ico padrao (suportado desde o Windows Vista)
$icoMs = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter $icoMs
$bw.Write([uint16]0)                  # reserved
$bw.Write([uint16]1)                  # type: icon
$bw.Write([uint16]1)                  # count: 1 image
$bw.Write([byte]64)                   # width
$bw.Write([byte]64)                   # height
$bw.Write([byte]0)                    # palette colors
$bw.Write([byte]0)                    # reserved
$bw.Write([uint16]1)                  # planes
$bw.Write([uint16]32)                 # bpp
$bw.Write([uint32]$pngBytes.Length)   # image bytes length
$bw.Write([uint32]22)                 # image offset (6 + 16)
$bw.Write($pngBytes)
$bw.Flush()
[System.IO.File]::WriteAllBytes($IconPath, $icoMs.ToArray())

$bw.Dispose(); $icoMs.Dispose(); $pngMs.Dispose()
$font.Dispose(); $sf.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose(); $bmp.Dispose()

# 2. Compacta recursos web com GZip para deixar o .exe leve e rapido
$assets = @(
    @{ Src = (Join-Path $Root 'index.html'); Name = 'index.html.gz' },
    @{ Src = (Join-Path $Root 'style.css'); Name = 'style.css.gz' },
    @{ Src = (Join-Path $Root 'app.js'); Name = 'app.js.gz' },
    @{ Src = (Join-Path $VendorDir 'pdf.min.js'); Name = 'pdf.min.js.gz' },
    @{ Src = (Join-Path $VendorDir 'pdf.worker.min.js'); Name = 'pdf.worker.min.js.gz' },
    @{ Src = (Join-Path $VendorDir 'pdf-lib.min.js'); Name = 'pdf-lib.min.js.gz' },
    @{ Src = (Join-Path $VendorDir 'fontkit.umd.min.js'); Name = 'fontkit.umd.min.js.gz' }
)

$resArgs = @()
foreach ($a in $assets) {
    if (-not (Test-Path $a.Src)) {
        throw "Arquivo necessario nao encontrado: $($a.Src)"
    }
    $gzPath = Join-Path $BuildTmp $a.Name
    $inBytes = [System.IO.File]::ReadAllBytes($a.Src)
    $fsOut = [System.IO.File]::Create($gzPath)
    $gz = New-Object System.IO.Compression.GZipStream ($fsOut, [System.IO.Compression.CompressionLevel]::Optimal)
    $gz.Write($inBytes, 0, $inBytes.Length)
    $gz.Dispose()
    $fsOut.Dispose()
    $resArgs += "/resource:$gzPath,$($a.Name)"
}

# 3. Compila como Windows GUI (/target:winexe -> ZERO janela de CMD/PowerShell!)
$cscArgs = @(
    '/nologo',
    '/target:winexe',
    '/optimize+',
    '/platform:anycpu',
    "/win32icon:$IconPath",
    "/out:$OutExe",
    '/reference:System.dll',
    '/reference:System.Core.dll',
    '/reference:System.Drawing.dll',
    '/reference:System.Windows.Forms.dll',
    '/reference:System.Net.Http.dll',
    '/reference:System.Web.Extensions.dll'
) + $resArgs + @((Join-Path $SrcDir 'PdfStudioHost.cs'))

& $Csc @cscArgs
if ($LASTEXITCODE -ne 0) {
    throw "Falha na compilacao C# (codigo $LASTEXITCODE)."
}

# Limpa temporarios
Remove-Item -Recurse -Force $BuildTmp

$sizeKb = [Math]::Round((Get-Item $OutExe).Length / 1KB, 1)
$sizeMb = [Math]::Round((Get-Item $OutExe).Length / 1MB, 2)
Write-Host "Sucesso! Executavel gerado: $OutExe ($sizeMb MB / $sizeKb KB)" -ForegroundColor Green
