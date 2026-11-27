param([string]$Source='quiet-plates.svg',[string]$Target='quiet-plates.png')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$taskFolder = $PSScriptRoot
[xml]$drawing = Get-Content -LiteralPath (Join-Path $taskFolder $Source) -Raw
$bitmap = [Drawing.Bitmap]::new([int]$drawing.DocumentElement.width,[int]$drawing.DocumentElement.height)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$paper = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#102e35'))
$noteBrush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#9ab8b1'))
$noteFont = [Drawing.Font]::new('Georgia',16,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
try {
  $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([Drawing.ColorTranslator]::FromHtml('#071b23'))
  $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  foreach ($textNode in $drawing.SelectNodes("//*[local-name()='text'][not(ancestor::*[local-name()='g' and @transform])]")) {
    $textSize = [float]$textNode.'font-size'
    $textFont = [Drawing.Font]::new('Georgia',$textSize,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
    $textBrush = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($textNode.fill))
    try { $graphics.DrawString($textNode.InnerText,$textFont,$textBrush,[float]$textNode.x,([float]$textNode.y-$textSize*.95)) }
    finally { $textFont.Dispose(); $textBrush.Dispose() }
  }
  $groups = $drawing.SelectNodes("//*[local-name()='g'][@transform]")
  foreach ($group in $groups) {
    $translation = [regex]::Match($group.transform,'translate\((\d+) (\d+)\)')
    $ox = [float]$translation.Groups[1].Value
    $oy = [float]$translation.Groups[2].Value
    $rect = $group.SelectSingleNode("*[local-name()='rect']")
    $graphics.FillRectangle($paper,$ox,$oy,[float]$rect.width,[float]$rect.height)
    foreach ($pathNode in $group.SelectNodes("*[local-name()='path']")) {
      $pathPen = [Drawing.Pen]::new([Drawing.ColorTranslator]::FromHtml($pathNode.stroke),[float]$pathNode.'stroke-width')
      try {
        $pointMatches = [regex]::Matches($pathNode.d,'([ML])([\d.]+),([\d.]+)')
        $lastPoint = $null
        foreach ($point in $pointMatches) {
          $nextPoint = [Drawing.PointF]::new($ox+[float]::Parse($point.Groups[2].Value,[Globalization.CultureInfo]::InvariantCulture),$oy+[float]::Parse($point.Groups[3].Value,[Globalization.CultureInfo]::InvariantCulture))
          if ($point.Groups[1].Value -eq 'L' -and $null -ne $lastPoint) { $graphics.DrawLine($pathPen,$lastPoint,$nextPoint) }
          $lastPoint = $nextPoint
        }
      } finally { $pathPen.Dispose() }
    }
    $label = $group.SelectSingleNode("*[local-name()='text']").InnerText
    $graphics.DrawString($label,$noteFont,$noteBrush,$ox,($oy+[float]$rect.height+13))
  }
  $bitmap.Save((Join-Path $taskFolder $Target),[Drawing.Imaging.ImageFormat]::Png)
} finally {
  $graphics.Dispose(); $bitmap.Dispose(); $paper.Dispose()
  $noteBrush.Dispose(); $noteFont.Dispose()
}
