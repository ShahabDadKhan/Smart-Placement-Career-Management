Add-Type -AssemblyName System.Drawing

$out = "c:\Users\Admin\Desktop\Last Sem\Dissertation\figures"
New-Item -ItemType Directory -Force -Path $out | Out-Null

$paper = [System.Drawing.Color]::FromArgb(244, 240, 230)
$ink = [System.Drawing.Color]::FromArgb(28, 36, 31)
$pine = [System.Drawing.Color]::FromArgb(29, 101, 88)
$white = [System.Drawing.Color]::White
$line = [System.Drawing.Color]::FromArgb(180, 168, 148)

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
  $g.Clear($paper)
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Save-Canvas($canvas, [string]$name) {
  $canvas.Graphics.Dispose()
  $canvas.Bitmap.Save((Join-Path $out $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $canvas.Bitmap.Dispose()
}

function Draw-Box($g, [int]$x, [int]$y, [int]$w, [int]$h, [string]$text, [string]$sub) {
  $brush = New-Object System.Drawing.SolidBrush $white
  $pen = New-Object System.Drawing.Pen $pine, 2
  $g.FillRectangle($brush, $x, $y, $w, $h)
  $g.DrawRectangle($pen, $x, $y, $w, $h)
  $font = New-Object System.Drawing.Font "Times New Roman", 16, ([System.Drawing.FontStyle]::Bold)
  $small = New-Object System.Drawing.Font "Times New Roman", 12
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF ($x + 8), ($y + 8), ($w - 16), ($(if ($sub) { $h / 2 } else { $h - 16 }))
  $g.DrawString($text, $font, (New-Object System.Drawing.SolidBrush $ink), $rect, $sf)
  if ($sub) {
    $rect2 = New-Object System.Drawing.RectangleF ($x + 8), ($y + $h / 2 - 4), ($w - 16), ($h / 2 - 8)
    $g.DrawString($sub, $small, (New-Object System.Drawing.SolidBrush $pine), $rect2, $sf)
  }
  $font.Dispose(); $small.Dispose(); $brush.Dispose(); $pen.Dispose(); $sf.Dispose()
}

function Draw-Arrow($g, [int]$x1, [int]$y1, [int]$x2, [int]$y2) {
  $pen = New-Object System.Drawing.Pen $ink, 2
  $pen.CustomEndCap = New-Object System.Drawing.Drawing2D.AdjustableArrowCap 5, 5
  $g.DrawLine($pen, $x1, $y1, $x2, $y2)
  $pen.Dispose()
}

function Draw-Title($g, [string]$text) {
  $font = New-Object System.Drawing.Font "Times New Roman", 18, ([System.Drawing.FontStyle]::Bold)
  $g.DrawString($text, $font, (New-Object System.Drawing.SolidBrush $ink), 24, 16)
  $font.Dispose()
}

# Architecture
$c = New-Canvas 1400 760
Draw-Title $c.Graphics "System architecture"
Draw-Box $c.Graphics 80 180 280 120 "Student" "Browser"
Draw-Box $c.Graphics 80 360 280 120 "Placement officer" "Browser"
Draw-Box $c.Graphics 80 540 280 120 "Recruiter" "Browser"
Draw-Box $c.Graphics 520 300 320 160 "React client" "Vite, TypeScript, Tailwind"
Draw-Box $c.Graphics 960 220 340 140 "Express API" "JWT and role checks"
Draw-Box $c.Graphics 960 420 340 140 "PostgreSQL 16" "Profiles, jobs, applications"
Draw-Arrow $c.Graphics 360 240 520 360
Draw-Arrow $c.Graphics 360 420 520 390
Draw-Arrow $c.Graphics 360 580 520 430
Draw-Arrow $c.Graphics 840 360 960 280
Draw-Arrow $c.Graphics 1130 360 1130 420
Save-Canvas $c "architecture.png"

# Workflow
$c = New-Canvas 1500 420
Draw-Title $c.Graphics "Placement lifecycle"
$steps = @(
  @("1", "Profile"),
  @("2", "Opportunity"),
  @("3", "Match"),
  @("4", "Apply"),
  @("5", "Recruit"),
  @("6", "Place"),
  @("7", "Analyse")
)
for ($i = 0; $i -lt $steps.Count; $i++) {
  $x = 40 + ($i * 205)
  Draw-Box $c.Graphics $x 160 170 110 $steps[$i][0] $steps[$i][1]
  if ($i -lt $steps.Count - 1) { Draw-Arrow $c.Graphics ($x + 170) 215 ($x + 205) 215 }
}
Save-Canvas $c "workflow.png"

# Use cases
$c = New-Canvas 1400 820
Draw-Title $c.Graphics "Use-case summary"
$pen = New-Object System.Drawing.Pen $pine, 2
$font = New-Object System.Drawing.Font "Times New Roman", 13
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center
$cases = @(
  @(430, 80, "Maintain career profile"),
  @(760, 80, "View match and skill gaps"),
  @(430, 200, "Apply to an opening"),
  @(760, 200, "Track application stage"),
  @(430, 340, "Manage drives and jobs"),
  @(760, 340, "Update recruitment stage"),
  @(430, 480, "Review candidates"),
  @(760, 480, "Read placement analytics")
)
foreach ($item in $cases) {
  $c.Graphics.FillEllipse((New-Object System.Drawing.SolidBrush $white), $item[0], $item[1], 280, 80)
  $c.Graphics.DrawEllipse($pen, $item[0], $item[1], 280, 80)
  $rect = New-Object System.Drawing.RectangleF $item[0], ($item[1] + 20), 280, 40
  $c.Graphics.DrawString($item[2], $font, (New-Object System.Drawing.SolidBrush $ink), $rect, $sf)
}
Draw-Box $c.Graphics 40 180 220 80 "Student" ""
Draw-Box $c.Graphics 40 360 220 80 "Officer" ""
Draw-Box $c.Graphics 1120 300 220 80 "Recruiter" ""
$pen.Dispose(); $font.Dispose(); $sf.Dispose()
Save-Canvas $c "usecase.png"

# Context DFD
$c = New-Canvas 1400 700
Draw-Title $c.Graphics "Context diagram"
Draw-Box $c.Graphics 500 260 400 140 "Smart Placement`nand Career`nManagement System" ""
Draw-Box $c.Graphics 60 80 240 90 "Student" ""
Draw-Box $c.Graphics 60 500 240 90 "Officer" ""
Draw-Box $c.Graphics 1080 280 240 90 "Recruiter" ""
Draw-Arrow $c.Graphics 300 125 500 300
Draw-Arrow $c.Graphics 500 340 300 160
Draw-Arrow $c.Graphics 300 530 500 380
Draw-Arrow $c.Graphics 900 330 1080 325
Draw-Arrow $c.Graphics 1080 350 900 360
Save-Canvas $c "dfd0.png"

# Level 1 DFD
$c = New-Canvas 1500 860
Draw-Title $c.Graphics "Level 1 data flow"
Draw-Box $c.Graphics 40 80 200 70 "Student" ""
Draw-Box $c.Graphics 40 250 200 70 "Officer" ""
Draw-Box $c.Graphics 40 420 200 70 "Recruiter" ""
Draw-Box $c.Graphics 360 70 250 80 "1.0 Profile" ""
Draw-Box $c.Graphics 360 190 250 80 "2.0 Openings" ""
Draw-Box $c.Graphics 360 310 250 80 "3.0 Match" ""
Draw-Box $c.Graphics 360 430 250 80 "4.0 Applications" ""
Draw-Box $c.Graphics 360 550 250 80 "5.0 Analytics" ""
Draw-Box $c.Graphics 820 280 280 120 "D1 PostgreSQL" "users, jobs, applications"
Draw-Arrow $c.Graphics 240 110 360 110
Draw-Arrow $c.Graphics 240 285 360 230
Draw-Arrow $c.Graphics 240 455 360 470
Draw-Arrow $c.Graphics 610 110 820 300
Draw-Arrow $c.Graphics 610 230 820 320
Draw-Arrow $c.Graphics 820 360 610 350
Draw-Arrow $c.Graphics 610 470 820 380
Draw-Arrow $c.Graphics 820 400 610 590
Save-Canvas $c "dfd1.png"

# ERD
$c = New-Canvas 1500 900
Draw-Title $c.Graphics "Principal entities"
$entities = @(
  @(40, 80, "users"),
  @(280, 80, "student_profiles"),
  @(560, 80, "student_skills"),
  @(820, 80, "skills"),
  @(1080, 80, "projects"),
  @(40, 280, "certifications"),
  @(280, 280, "companies"),
  @(560, 280, "placement_drives"),
  @(820, 280, "jobs"),
  @(1080, 280, "job_skills"),
  @(280, 500, "applications"),
  @(560, 500, "interviews"),
  @(820, 500, "placements")
)
foreach ($entity in $entities) { Draw-Box $c.Graphics $entity[0] $entity[1] 200 80 $entity[2] "" }
Save-Canvas $c "erd.png"

# Matching
$c = New-Canvas 1400 780
Draw-Title $c.Graphics "Explainable matching pipeline"
Draw-Box $c.Graphics 80 160 280 90 "Student profile" "skills, CGPA, projects"
Draw-Box $c.Graphics 80 340 280 90 "Job rules" "programme, CGPA, skills"
Draw-Box $c.Graphics 500 240 300 110 "Eligibility gate" "fail closed rules first"
Draw-Box $c.Graphics 940 120 360 90 "Five weighted factors" "50 + 20 + 15 + 10 + 5"
Draw-Box $c.Graphics 940 280 360 90 "Score 0 to 100" "sum of displayed factors"
Draw-Box $c.Graphics 940 440 360 90 "Skill-gap list" "below employer threshold"
Draw-Arrow $c.Graphics 360 205 500 270
Draw-Arrow $c.Graphics 360 385 500 320
Draw-Arrow $c.Graphics 800 280 940 165
Draw-Arrow $c.Graphics 800 310 940 325
Draw-Arrow $c.Graphics 800 330 940 485
Save-Canvas $c "matching.png"

Write-Output "figures written"
