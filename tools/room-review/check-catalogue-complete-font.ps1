param([string]$OutputPath = 'tmp/u48-font-bounds.json')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$taskRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$layoutDirectory = Join-Path $taskRoot 'docs/ui/room-review/catalogue-report-complete-v1/layouts'
$layouts = Get-ChildItem -LiteralPath $layoutDirectory -File -Filter 'form-*.json' | Sort-Object Name | ForEach-Object { Get-Content -Raw -LiteralPath $_.FullName | ConvertFrom-Json }
$destination = [IO.Path]::GetFullPath((Join-Path $taskRoot $OutputPath))
$temporaryRoot = [IO.Path]::GetFullPath((Join-Path $taskRoot 'tmp'))
if (-not $destination.StartsWith($temporaryRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Output must be task-local tmp.' }
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination)) | Out-Null
$family = [Drawing.FontFamily]::new('Verdana')
$format = [Drawing.StringFormat]::GenericTypographic
$observations = [Collections.Generic.List[object]]::new()
$checks = 0
try {
 if ($family.Name -ne 'Verdana') { throw 'Required installed font unavailable.' }
 foreach ($plan in $layouts.plans) {
  $local = [Collections.Generic.List[object]]::new()
  foreach ($text in $plan.texts) {
   $style = if ($text.weight -eq 700) { [Drawing.FontStyle]::Bold } else { [Drawing.FontStyle]::Regular }
   $ascent = $family.GetCellAscent($style) / $family.GetEmHeight($style) * $text.fontPx
   $path = [Drawing.Drawing2D.GraphicsPath]::new()
   try {
    $path.AddString($text.text, $family, [int]$style, [single]$text.fontPx, [Drawing.PointF]::new($text.x, $text.baselineY - $ascent), $format)
    $b = $path.GetBounds()
    $actual = @{x=[double]$b.X; y=[double]$b.Y; width=[double]$b.Width; height=[double]$b.Height}
    $extent = $text.extent
    if ($b.Left -lt $extent.x -or $b.Top -lt $extent.y -or $b.Right -gt ($extent.x+$extent.width) -or $b.Bottom -gt ($extent.y+$extent.height)) { throw "Installed font exceeds declared extent: $($text.id)" }
    if ($b.Left -lt 0 -or $b.Top -lt 0 -or $b.Right -gt $plan.canvas.width -or $b.Bottom -gt $plan.canvas.height) { throw "Clipped installed glyph: $($text.id)" }
    $checks += 2
    $row = @{id=$text.id; text=$text.text; fontFamily=$family.Name; fontPx=$text.fontPx; weight=$text.weight; outlineBounds=$actual}
    $local.Add($row); $observations.Add($row)
   } finally { $path.Dispose() }
  }
  for ($i=0; $i -lt $local.Count; $i++) { for ($j=$i+1; $j -lt $local.Count; $j++) {
   $a=$local[$i].outlineBounds; $b=$local[$j].outlineBounds
   if ($a.x -lt $b.x+$b.width -and $b.x -lt $a.x+$a.width -and $a.y -lt $b.y+$b.height -and $b.y -lt $a.y+$a.height) { throw "Installed glyph bounds overlap: $($local[$i].id), $($local[$j].id)" }
   $checks++
  }}
 }
 $fontReferences = @('verdana.ttf','verdanab.ttf') | ForEach-Object {
  $file = Join-Path $env:WINDIR "Fonts/$_"
  @{fileName=$_; sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant()}
 }
 $result = @{ok=$true; scope='Installed System.Drawing/Verdana outline bounds only; not browser glyph/layout/readability conformance. No font bytes imported.'; layoutFiles=@(Get-ChildItem -LiteralPath $layoutDirectory -File -Filter 'form-*.json' | Sort-Object Name | ForEach-Object { @{fileName=$_.Name; sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash.ToLowerInvariant()} }); texts=$observations.Count; checks=$checks; referenceFontFiles=$fontReferences; observations=$observations}
 $json = ($result | ConvertTo-Json -Depth 12) + "`n"
 # Avoid formatting-order promises; preserve a prior receipt rather than silently replacing it.
 if (Test-Path -LiteralPath $destination) { throw 'Receipt already exists; choose a fresh task-local output path.' }
 [IO.File]::WriteAllText($destination, $json, [Text.UTF8Encoding]::new($false))
 Write-Output "Verified $($observations.Count) installed-font outlines; $checks checks. Receipt: $destination"
} finally { $format.Dispose(); $family.Dispose() }
