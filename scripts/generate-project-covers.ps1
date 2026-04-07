Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

function New-Color {
  param([string]$Hex, [int]$Alpha = 255)
  $hexValue = $Hex.TrimStart("#")
  return [System.Drawing.Color]::FromArgb(
    $Alpha,
    [Convert]::ToInt32($hexValue.Substring(0, 2), 16),
    [Convert]::ToInt32($hexValue.Substring(2, 2), 16),
    [Convert]::ToInt32($hexValue.Substring(4, 2), 16)
  )
}

function New-RoundedPath {
  param(
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )

  $diameter = $Radius * 2
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc($X, $Y, $diameter, $diameter, 180, 90)
  $path.AddArc($X + $Width - $diameter, $Y, $diameter, $diameter, 270, 90)
  $path.AddArc($X + $Width - $diameter, $Y + $Height - $diameter, $diameter, $diameter, 0, 90)
  $path.AddArc($X, $Y + $Height - $diameter, $diameter, $diameter, 90, 90)
  $path.CloseFigure()
  return $path
}

function Fill-RoundedRect {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Brush]$Brush,
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )

  $path = New-RoundedPath -X $X -Y $Y -Width $Width -Height $Height -Radius $Radius
  $Graphics.FillPath($Brush, $path)
  $path.Dispose()
}

function Draw-RoundedRect {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Pen]$Pen,
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [float]$Radius
  )

  $path = New-RoundedPath -X $X -Y $Y -Width $Width -Height $Height -Radius $Radius
  $Graphics.DrawPath($Pen, $path)
  $path.Dispose()
}

function Get-TextLines {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Text,
    [System.Drawing.Font]$Font,
    [float]$MaxWidth,
    [int]$MaxLines = 2
  )

  $words = $Text -split "\s+"
  $lines = New-Object System.Collections.Generic.List[string]
  $current = ""

  foreach ($word in $words) {
    $candidate = if ([string]::IsNullOrWhiteSpace($current)) { $word } else { "$current $word" }
    $size = $Graphics.MeasureString($candidate, $Font)

    if ($size.Width -le $MaxWidth -or [string]::IsNullOrWhiteSpace($current)) {
      $current = $candidate
      continue
    }

    $lines.Add($current)
    $current = $word

    if ($lines.Count -eq ($MaxLines - 1)) {
      break
    }
  }

  if (-not [string]::IsNullOrWhiteSpace($current)) {
    $lines.Add($current)
  }

  if ($lines.Count -gt $MaxLines) {
    return $lines.GetRange(0, $MaxLines)
  }

  return $lines
}

function Draw-ImagePanel {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$ImagePath,
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [System.Drawing.Color]$PanelColor,
    [System.Drawing.Color]$OutlineColor
  )

  $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(45, 7, 10, 24))
  Fill-RoundedRect -Graphics $Graphics -Brush $shadowBrush -X ($X + 10) -Y ($Y + 14) -Width $Width -Height $Height -Radius 28
  $shadowBrush.Dispose()

  $panelBrush = New-Object System.Drawing.SolidBrush $PanelColor
  Fill-RoundedRect -Graphics $Graphics -Brush $panelBrush -X $X -Y $Y -Width $Width -Height $Height -Radius 28
  $panelBrush.Dispose()

  $outlinePen = New-Object System.Drawing.Pen $OutlineColor, 2
  Draw-RoundedRect -Graphics $Graphics -Pen $outlinePen -X $X -Y $Y -Width $Width -Height $Height -Radius 28
  $outlinePen.Dispose()

  if (-not (Test-Path -LiteralPath $ImagePath)) {
    return
  }

  $img = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $ImagePath))
  try {
    $scale = [Math]::Min($Width / $img.Width, $Height / $img.Height)
    $drawWidth = [int]($img.Width * $scale)
    $drawHeight = [int]($img.Height * $scale)
    $drawX = [int]($X + (($Width - $drawWidth) / 2))
    $drawY = [int]($Y + (($Height - $drawHeight) / 2))
    $Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $Graphics.DrawImage($img, $drawX, $drawY, $drawWidth, $drawHeight)
  } finally {
    $img.Dispose()
  }
}

function Draw-RouteDots {
  param(
    [System.Drawing.Graphics]$Graphics,
    [System.Drawing.Pen]$Pen,
    [System.Drawing.Brush]$Brush,
    [float]$StartX,
    [float]$StartY,
    [float]$EndX,
    [float]$EndY
  )

  $Graphics.DrawBezier($Pen, $StartX, $StartY, $StartX + 80, $StartY - 80, $EndX - 90, $EndY + 40, $EndX, $EndY)
  $Graphics.FillEllipse($Brush, $StartX - 8, $StartY - 8, 16, 16)
  $Graphics.FillEllipse($Brush, $EndX - 8, $EndY - 8, 16, 16)
}

function Draw-Icon {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Kind,
    [float]$X,
    [float]$Y,
    [float]$Width,
    [float]$Height,
    [System.Drawing.Color]$Accent,
    [System.Drawing.Color]$SoftAccent
  )

  $pen = New-Object System.Drawing.Pen $Accent, 10
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $softBrush = New-Object System.Drawing.SolidBrush $SoftAccent
  $accentBrush = New-Object System.Drawing.SolidBrush $Accent

  switch ($Kind) {
    "booking" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 80) -Y ($Y + 120) -Width 190 -Height 240 -Radius 28
      $Graphics.DrawRectangle($pen, $X + 120, $Y + 150, 110, 170)
      for ($row = 0; $row -lt 3; $row++) {
        for ($col = 0; $col -lt 2; $col++) {
          $Graphics.FillRectangle($accentBrush, $X + 142 + ($col * 38), $Y + 175 + ($row * 42), 18, 22)
        }
      }
      Draw-RouteDots -Graphics $Graphics -Pen $pen -Brush $accentBrush -StartX ($X + 290) -StartY ($Y + 130) -EndX ($X + 410) -EndY ($Y + 255)
      $planePoints = [System.Drawing.PointF[]]@(
        ([System.Drawing.PointF]::new([float]($X + 340), [float]($Y + 190))),
        ([System.Drawing.PointF]::new([float]($X + 395), [float]($Y + 205))),
        ([System.Drawing.PointF]::new([float]($X + 345), [float]($Y + 225)))
      )
      $Graphics.FillPolygon($accentBrush, $planePoints)
    }
    "education" {
      $cap = [System.Drawing.PointF[]]@(
        ([System.Drawing.PointF]::new([float]($X + 150), [float]($Y + 150))),
        ([System.Drawing.PointF]::new([float]($X + 300), [float]($Y + 95))),
        ([System.Drawing.PointF]::new([float]($X + 450), [float]($Y + 150))),
        ([System.Drawing.PointF]::new([float]($X + 300), [float]($Y + 205)))
      )
      $Graphics.FillPolygon($accentBrush, $cap)
      $Graphics.DrawLine($pen, $X + 300, $Y + 205, $X + 300, $Y + 280)
      $Graphics.FillEllipse($accentBrush, $X + 288, $Y + 272, 24, 24)
      for ($i = 0; $i -lt 3; $i++) {
        Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 135 + ($i * 36)) -Y ($Y + 270 + ($i * 26)) -Width 250 -Height 32 -Radius 14
      }
    }
    "dashboard" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 90) -Y ($Y + 125) -Width 330 -Height 230 -Radius 26
      Fill-RoundedRect -Graphics $Graphics -Brush $accentBrush -X ($X + 118) -Y ($Y + 162) -Width 120 -Height 26 -Radius 13
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 118) -Y ($Y + 210) -Width 268 -Height 18 -Radius 9
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 118) -Y ($Y + 244) -Width 220 -Height 18 -Radius 9
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 118) -Y ($Y + 278) -Width 250 -Height 18 -Radius 9
      $Graphics.DrawLine($pen, $X + 148, $Y + 340, $X + 208, $Y + 276)
      $Graphics.DrawLine($pen, $X + 208, $Y + 276, $X + 274, $Y + 308)
      $Graphics.DrawLine($pen, $X + 274, $Y + 308, $X + 352, $Y + 228)
      $Graphics.FillEllipse($accentBrush, $X + 135, $Y + 327, 26, 26)
      $Graphics.FillEllipse($accentBrush, $X + 195, $Y + 263, 26, 26)
      $Graphics.FillEllipse($accentBrush, $X + 261, $Y + 295, 26, 26)
      $Graphics.FillEllipse($accentBrush, $X + 339, $Y + 215, 26, 26)
    }
    "restaurant" {
      $Graphics.DrawArc($pen, $X + 120, $Y + 160, 250, 170, 180, 180)
      $Graphics.DrawLine($pen, $X + 110, $Y + 246, $X + 382, $Y + 246)
      $Graphics.FillEllipse($accentBrush, $X + 232, $Y + 132, 28, 28)
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 270) -Y ($Y + 110) -Width 150 -Height 170 -Radius 22
      for ($i = 0; $i -lt 3; $i++) {
        $Graphics.FillEllipse($accentBrush, $X + 305 + ($i * 32), $Y + 138, 16, 16)
      }
      $Graphics.DrawLine($pen, $X + 298, $Y + 188, $X + 392, $Y + 188)
      $Graphics.DrawLine($pen, $X + 298, $Y + 222, $X + 360, $Y + 222)
    }
    "flight" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 104) -Y ($Y + 160) -Width 290 -Height 170 -Radius 28
      $Graphics.DrawLine($pen, $X + 154, $Y + 245, $X + 344, $Y + 245)
      $Graphics.DrawLine($pen, $X + 170, $Y + 225, $X + 236, $Y + 178)
      $Graphics.DrawLine($pen, $X + 235, $Y + 245, $X + 184, $Y + 294)
      $Graphics.DrawLine($pen, $X + 235, $Y + 245, $X + 330, $Y + 190)
      $Graphics.FillEllipse($accentBrush, $X + 330, $Y + 234, 24, 24)
      Draw-RouteDots -Graphics $Graphics -Pen $pen -Brush $accentBrush -StartX ($X + 102) -StartY ($Y + 150) -EndX ($X + 392) -EndY ($Y + 345)
    }
    "inventory" {
      for ($i = 0; $i -lt 3; $i++) {
        $offset = $i * 46
        Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 110 + $offset) -Y ($Y + 150 + $offset) -Width 180 -Height 120 -Radius 20
        $Graphics.DrawLine($pen, $X + 110 + $offset, $Y + 205 + $offset, $X + 290 + $offset, $Y + 205 + $offset)
        $Graphics.DrawLine($pen, $X + 200 + $offset, $Y + 150 + $offset, $X + 200 + $offset, $Y + 270 + $offset)
      }
      for ($i = 0; $i -lt 6; $i++) {
        $barHeight = 50 + (($i % 3) * 28)
        $Graphics.FillRectangle($accentBrush, $X + 360 + ($i * 16), $Y + 280 - $barHeight, 8, $barHeight)
      }
    }
    "portfolio" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 100) -Y ($Y + 130) -Width 320 -Height 220 -Radius 26
      Fill-RoundedRect -Graphics $Graphics -Brush $accentBrush -X ($X + 126) -Y ($Y + 158) -Width 270 -Height 24 -Radius 12
      $Graphics.FillEllipse($accentBrush, $X + 136, $Y + 164, 10, 10)
      $Graphics.FillEllipse($accentBrush, $X + 154, $Y + 164, 10, 10)
      $Graphics.FillEllipse($accentBrush, $X + 172, $Y + 164, 10, 10)
      $Graphics.DrawLine($pen, $X + 184, $Y + 256, $X + 222, $Y + 222)
      $Graphics.DrawLine($pen, $X + 184, $Y + 256, $X + 222, $Y + 290)
      $Graphics.DrawLine($pen, $X + 336, $Y + 222, $X + 298, $Y + 256)
      $Graphics.DrawLine($pen, $X + 336, $Y + 290, $X + 298, $Y + 256)
      $Graphics.DrawLine($pen, $X + 244, $Y + 302, $X + 276, $Y + 210)
    }
    "sofa" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 118) -Y ($Y + 220) -Width 240 -Height 86 -Radius 28
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 142) -Y ($Y + 164) -Width 88 -Height 72 -Radius 22
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 246) -Y ($Y + 164) -Width 88 -Height 72 -Radius 22
      $Graphics.DrawLine($pen, $X + 152, $Y + 308, $X + 138, $Y + 340)
      $Graphics.DrawLine($pen, $X + 338, $Y + 308, $X + 352, $Y + 340)
      $Graphics.DrawLine($pen, $X + 172, $Y + 220, $X + 172, $Y + 170)
      $Graphics.DrawLine($pen, $X + 306, $Y + 220, $X + 306, $Y + 170)
    }
    "task" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 118) -Y ($Y + 120) -Width 280 -Height 260 -Radius 26
      Fill-RoundedRect -Graphics $Graphics -Brush $accentBrush -X ($X + 188) -Y ($Y + 94) -Width 140 -Height 40 -Radius 16
      for ($i = 0; $i -lt 3; $i++) {
        $lineY = $Y + 176 + ($i * 58)
        $Graphics.DrawEllipse($pen, $X + 152, $lineY, 30, 30)
        $Graphics.DrawLine($pen, $X + 158, $lineY + 15, $X + 166, $lineY + 24)
        $Graphics.DrawLine($pen, $X + 166, $lineY + 24, $X + 178, $lineY + 8)
        $Graphics.DrawLine($pen, $X + 208, $lineY + 15, $X + 340, $lineY + 15)
      }
    }
    "snake" {
      $snakePen = New-Object System.Drawing.Pen $Accent, 24
      $snakePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $snakePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $Graphics.DrawBezier($snakePen, $X + 110, $Y + 300, $X + 160, $Y + 130, $X + 320, $Y + 390, $X + 400, $Y + 180)
      $Graphics.FillEllipse($accentBrush, $X + 394, $Y + 164, 34, 34)
      $Graphics.FillEllipse([System.Drawing.Brushes]::White, $X + 404, $Y + 172, 7, 7)
      $Graphics.FillEllipse([System.Drawing.Brushes]::White, $X + 418, $Y + 172, 7, 7)
      $Graphics.FillEllipse($accentBrush, $X + 128, $Y + 122, 22, 22)
    }
    "incubator" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 120) -Y ($Y + 140) -Width 260 -Height 130 -Radius 30
      $Graphics.DrawLine($pen, $X + 160, $Y + 270, $X + 142, $Y + 336)
      $Graphics.DrawLine($pen, $X + 340, $Y + 270, $X + 358, $Y + 336)
      $Graphics.DrawLine($pen, $X + 186, $Y + 170, $X + 304, $Y + 170)
      $Graphics.DrawLine($pen, $X + 186, $Y + 202, $X + 286, $Y + 202)
      $Graphics.DrawLine($pen, $X + 186, $Y + 234, $X + 250, $Y + 234)
      $Graphics.DrawLine($pen, $X + 418, $Y + 176, $X + 458, $Y + 176)
      $Graphics.DrawLine($pen, $X + 438, $Y + 156, $X + 438, $Y + 196)
      $Graphics.DrawLine($pen, $X + 446, $Y + 176, $X + 470, $Y + 176)
      $Graphics.DrawLine($pen, $X + 470, $Y + 176, $X + 488, $Y + 146)
      $Graphics.DrawLine($pen, $X + 488, $Y + 146, $X + 508, $Y + 214)
      $Graphics.DrawLine($pen, $X + 508, $Y + 214, $X + 526, $Y + 188)
    }
    "mobile-game" {
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 150) -Y ($Y + 116) -Width 200 -Height 316 -Radius 34
      Fill-RoundedRect -Graphics $Graphics -Brush $accentBrush -X ($X + 174) -Y ($Y + 158) -Width 152 -Height 224 -Radius 18
      $Graphics.FillEllipse([System.Drawing.Brushes]::White, $X + 236, $Y + 134, 26, 26)
      $Graphics.DrawLine($pen, $X + 382, $Y + 264, $X + 438, $Y + 264)
      $Graphics.DrawLine($pen, $X + 410, $Y + 236, $X + 410, $Y + 292)
      $Graphics.FillEllipse($accentBrush, $X + 474, $Y + 238, 22, 22)
      $Graphics.FillEllipse($accentBrush, $X + 504, $Y + 270, 22, 22)
      $Graphics.FillEllipse($accentBrush, $X + 444, $Y + 270, 22, 22)
      $Graphics.FillEllipse($accentBrush, $X + 474, $Y + 302, 22, 22)
    }
    "classification" {
      $nodes = @(
        @{ x = $X + 140; y = $Y + 160 },
        @{ x = $X + 140; y = $Y + 250 },
        @{ x = $X + 140; y = $Y + 340 },
        @{ x = $X + 270; y = $Y + 205 },
        @{ x = $X + 270; y = $Y + 295 },
        @{ x = $X + 390; y = $Y + 175 },
        @{ x = $X + 390; y = $Y + 320 }
      )
      $Graphics.DrawLine($pen, $nodes[0].x, $nodes[0].y, $nodes[3].x, $nodes[3].y)
      $Graphics.DrawLine($pen, $nodes[1].x, $nodes[1].y, $nodes[3].x, $nodes[3].y)
      $Graphics.DrawLine($pen, $nodes[1].x, $nodes[1].y, $nodes[4].x, $nodes[4].y)
      $Graphics.DrawLine($pen, $nodes[2].x, $nodes[2].y, $nodes[4].x, $nodes[4].y)
      $Graphics.DrawLine($pen, $nodes[3].x, $nodes[3].y, $nodes[5].x, $nodes[5].y)
      $Graphics.DrawLine($pen, $nodes[4].x, $nodes[4].y, $nodes[6].x, $nodes[6].y)
      foreach ($node in $nodes) {
        $Graphics.FillEllipse($accentBrush, $node.x - 16, $node.y - 16, 32, 32)
      }
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 440) -Y ($Y + 150) -Width 140 -Height 54 -Radius 18
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 440) -Y ($Y + 236) -Width 140 -Height 54 -Radius 18
      Fill-RoundedRect -Graphics $Graphics -Brush $softBrush -X ($X + 440) -Y ($Y + 322) -Width 140 -Height 54 -Radius 18
    }
  }

  $pen.Dispose()
  $softBrush.Dispose()
  $accentBrush.Dispose()
}

$outputDir = Join-Path $PSScriptRoot "..\\assets\\img\\projects\\covers"
if (!(Test-Path -LiteralPath $outputDir)) {
  New-Item -ItemType Directory -Path $outputDir | Out-Null
}

$covers = @(
  @{ file = "travel-and-accommodation-booking-platform.png"; title = "Travel and Accommodation Booking Platform"; badge = "Backend"; start = "#0F274F"; end = "#178CA4"; accent = "#D8F3FF"; kind = "booking"; source = $null },
  @{ file = "university-management-system.png"; title = "University Management System"; badge = "Backend"; start = "#36245A"; end = "#7B5CFA"; accent = "#EFE8FF"; kind = "education"; source = $null },
  @{ file = "user-order-management-system.png"; title = "User Order Management System"; badge = "Full Stack"; start = "#132446"; end = "#3567F1"; accent = "#DDE8FF"; kind = "dashboard"; source = "..\\assets\\img\\projects\\user-order-management-system.png" },
  @{ file = "restaurant-reservation-api.png"; title = "Restaurant Reservation API"; badge = "Backend"; start = "#5B1F1C"; end = "#E26D5A"; accent = "#FFE8E1"; kind = "restaurant"; source = $null },
  @{ file = "airport-ticket-booking.png"; title = "Airport Ticket Booking"; badge = "Backend"; start = "#11243C"; end = "#2792C3"; accent = "#E4F5FF"; kind = "flight"; source = $null },
  @{ file = "inventory-system.png"; title = "Inventory System"; badge = "Desktop"; start = "#173629"; end = "#2DB47A"; accent = "#DDF8EC"; kind = "inventory"; source = $null },
  @{ file = "my-portfolio.png"; title = "My Portfolio"; badge = "Frontend"; start = "#1B2433"; end = "#219EBC"; accent = "#E2F7FF"; kind = "portfolio"; source = $null },
  @{ file = "modern-house-react-gsg.png"; title = "Modern House React GSG"; badge = "Frontend"; start = "#463527"; end = "#C89B6D"; accent = "#FFF4E8"; kind = "sofa"; source = "..\\assets\\img\\projects\\modern-house-react-gsg.png" },
  @{ file = "about-page-react-training.png"; title = "About Page React Training"; badge = "Frontend"; start = "#6D294D"; end = "#E86AA2"; accent = "#FFE5F1"; kind = "dashboard"; source = "..\\assets\\img\\projects\\about-page-react-training.png" },
  @{ file = "task-react.png"; title = "Task React"; badge = "Frontend"; start = "#112C4A"; end = "#2DD4BF"; accent = "#DCFDF7"; kind = "task"; source = $null },
  @{ file = "snake-game.png"; title = "Snake Game"; badge = "Frontend"; start = "#0F2916"; end = "#3AA655"; accent = "#E5FFE7"; kind = "snake"; source = $null },
  @{ file = "smart-child-incubator.png"; title = "Smart Child Incubator"; badge = "Mobile"; start = "#12303D"; end = "#58B09C"; accent = "#E3FFF8"; kind = "incubator"; source = "..\\assets\\img\\projects\\smart-child-incubator.png" },
  @{ file = "game-flutter.png"; title = "Game Flutter"; badge = "Mobile"; start = "#2B1B58"; end = "#5C7CFA"; accent = "#ECE8FF"; kind = "mobile-game"; source = $null },
  @{ file = "ai-classification.png"; title = "AI Classification"; badge = "Desktop"; start = "#211B3A"; end = "#6E56CF"; accent = "#ECE6FF"; kind = "classification"; source = $null }
)

foreach ($cover in $covers) {
  $width = 1200
  $height = 900
  $bitmap = New-Object System.Drawing.Bitmap $width, $height
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)

  try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $bgRect = New-Object System.Drawing.Rectangle 0, 0, $width, $height
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $bgRect,
      (New-Color $cover.start),
      (New-Color $cover.end),
      35
    )
    $graphics.FillRectangle($bgBrush, $bgRect)
    $bgBrush.Dispose()

    $bubbleBrush1 = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(32, 255, 255, 255))
    $bubbleBrush2 = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(18, 255, 255, 255))
    $graphics.FillEllipse($bubbleBrush1, 700, -40, 380, 380)
    $graphics.FillEllipse($bubbleBrush2, 880, 470, 260, 260)
    $graphics.FillEllipse($bubbleBrush2, -80, 560, 300, 300)
    $bubbleBrush1.Dispose()
    $bubbleBrush2.Dispose()

    $badgeFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Bold)
    $titleFont = New-Object System.Drawing.Font("Segoe UI", 38, [System.Drawing.FontStyle]::Bold)
    $subtitleFont = New-Object System.Drawing.Font("Segoe UI", 18, [System.Drawing.FontStyle]::Regular)

    $badgeBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(38, 255, 255, 255))
    Fill-RoundedRect -Graphics $graphics -Brush $badgeBrush -X 72 -Y 68 -Width 164 -Height 44 -Radius 18
    $badgeBrush.Dispose()

    $textBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
    $mutedBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(210, 235, 244, 255))
    $graphics.DrawString($cover.badge.ToUpperInvariant(), $badgeFont, $textBrush, 92, 76)

    $lines = Get-TextLines -Graphics $graphics -Text $cover.title -Font $titleFont -MaxWidth 470 -MaxLines 2
    $lineY = 590
    foreach ($line in $lines) {
      $graphics.DrawString($line, $titleFont, $textBrush, 72, $lineY)
      $lineY += 48
    }

    $graphics.DrawString("Project cover for the Remarkable Works section", $subtitleFont, $mutedBrush, 76, 710)

    $panelX = 560
    $panelY = 120
    $panelWidth = 570
    $panelHeight = 660
    $panelColor = [System.Drawing.Color]::FromArgb(34, 255, 255, 255)
    $outlineColor = [System.Drawing.Color]::FromArgb(70, 255, 255, 255)
    $accent = New-Color $cover.accent
    $softAccent = [System.Drawing.Color]::FromArgb(50, $accent.R, $accent.G, $accent.B)

    if ($cover.source) {
      $sourcePath = Join-Path $PSScriptRoot $cover.source
      Draw-ImagePanel -Graphics $graphics -ImagePath $sourcePath -X $panelX -Y $panelY -Width $panelWidth -Height $panelHeight -PanelColor $panelColor -OutlineColor $outlineColor
    } else {
      $panelBrush = New-Object System.Drawing.SolidBrush $panelColor
      Fill-RoundedRect -Graphics $graphics -Brush $panelBrush -X $panelX -Y $panelY -Width $panelWidth -Height $panelHeight -Radius 32
      $panelBrush.Dispose()
      $outlinePen = New-Object System.Drawing.Pen $outlineColor, 2
      Draw-RoundedRect -Graphics $graphics -Pen $outlinePen -X $panelX -Y $panelY -Width $panelWidth -Height $panelHeight -Radius 32
      $outlinePen.Dispose()
      Draw-Icon -Graphics $graphics -Kind $cover.kind -X 560 -Y 120 -Width 570 -Height 660 -Accent $accent -SoftAccent $softAccent
    }

    $outputPath = Join-Path $outputDir $cover.file
    $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $badgeFont.Dispose()
    $titleFont.Dispose()
    $subtitleFont.Dispose()
    $textBrush.Dispose()
    $mutedBrush.Dispose()
  } finally {
    $graphics.Dispose()
    $bitmap.Dispose()
  }
}
