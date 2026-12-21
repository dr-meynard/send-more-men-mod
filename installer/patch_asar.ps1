param(
  [string]$GameDir = "",
  [switch]$Uninstall
)

$ErrorActionPreference = "Stop"
if (-not $GameDir -and $env:SMM_GAMEDIR) { $GameDir = $env:SMM_GAMEDIR }

function Find-GameDir {
  param([string]$Hint)
  if ($Hint -and (Test-Path (Join-Path $Hint "resources\app.asar"))) {
    return (Resolve-Path $Hint).Path
  }

  $steamRoots = New-Object System.Collections.Generic.List[string]
  try {
    $reg = Get-ItemProperty -Path "HKCU:\Software\Valve\Steam" -ErrorAction SilentlyContinue
    if ($reg -and $reg.SteamPath) { $steamRoots.Add(($reg.SteamPath -replace '/', '\')) }
  } catch {}
  foreach ($p in @("C:\Program Files (x86)\Steam", "C:\Program Files\Steam", "D:\Steam", "E:\Steam", "F:\Steam", "D:\SteamLibrary", "E:\SteamLibrary")) {
    if ((Test-Path $p) -and -not $steamRoots.Contains($p)) { $steamRoots.Add($p) }
  }

  $libs = New-Object System.Collections.Generic.List[string]
  foreach ($root in $steamRoots) {
    if (-not $libs.Contains($root)) { $libs.Add($root) }
    $vdf = Join-Path $root "steamapps\libraryfolders.vdf"
    if (Test-Path $vdf) {
      $lines = Get-Content $vdf -ErrorAction SilentlyContinue
      foreach ($line in $lines) {
        if ($line -match '"path"\s+"([^"]+)"') {
          $lp = $matches[1] -replace '\\\\', '\'
          if ((Test-Path $lp) -and -not $libs.Contains($lp)) { $libs.Add($lp) }
        }
      }
    }
  }

  foreach ($lib in $libs) {
    $cand = Join-Path $lib "steamapps\common\SEND MORE MEN"
    if (Test-Path (Join-Path $cand "resources\app.asar")) {
      return $cand
    }
  }
  return $null
}

$resolvedGame = Find-GameDir -Hint $GameDir
if (-not $resolvedGame) {
  $inputDir = Read-Host "Could not auto-detect SEND MORE MEN. Paste full game folder path"
  $resolvedGame = Find-GameDir -Hint $inputDir.Trim('"')
}
if (-not $resolvedGame) {
  Write-Host "[ERROR] Could not find resources\app.asar in the specified folder." -ForegroundColor Red
  exit 1
}

$targetExe = Join-Path $resolvedGame "SendMoreMen.exe"
$running = Get-Process -Name "SendMoreMen" -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $targetExe }
if ($running) {
  Write-Host "[ERROR] SendMoreMen.exe is currently running! Please close the game first." -ForegroundColor Red
  exit 1
}

Write-Host "Found game at: $resolvedGame" -ForegroundColor Cyan
$resDir = Join-Path $resolvedGame "resources"
$asarPath = Join-Path $resDir "app.asar"
$bakPath = Join-Path $resDir "app.asar.bak"
$modsDst = Join-Path $resolvedGame "mods"
$repoRoot = Split-Path -Parent $PSScriptRoot
$modsSrc = Join-Path $repoRoot "mods"

$gpuPrefKey = "HKCU:\Software\Microsoft\DirectX\UserGpuPreferences"

if ($Uninstall) {
  if (Test-Path $bakPath) {
    Copy-Item $bakPath $asarPath -Force
    Write-Host "[OK] Restored original vanilla app.asar from app.asar.bak." -ForegroundColor Green
  } else {
    Write-Host "[WARN] app.asar.bak not found. In Steam: Properties -> Installed Files -> Verify integrity of game files." -ForegroundColor Yellow
  }
  if (Test-Path $modsDst) {
    Remove-Item $modsDst -Recurse -Force
    Write-Host "[OK] Removed mods/ folder." -ForegroundColor Green
  }
  try {
    if (Test-Path $gpuPrefKey) {
      Remove-ItemProperty -Path $gpuPrefKey -Name $targetExe -ErrorAction SilentlyContinue
      Write-Host "[OK] Removed Windows per-app GPU preference (High performance) for SendMoreMen.exe."
    }
  } catch {}
  exit 0
}

# Create untouched backup once
$isCurrentPatched = [System.Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes($asarPath)).Contains('window.__smmMod={')
if (-not (Test-Path $bakPath)) {
  Write-Host "Creating original backup: app.asar.bak..."
  Copy-Item -Path $asarPath -Destination $bakPath -Force
} elseif (-not $isCurrentPatched) {
  Write-Host "Detected fresh/updated vanilla app.asar - refreshing app.asar.bak..." -ForegroundColor Yellow
  Copy-Item -Path $asarPath -Destination $bakPath -Force
} else {
  Write-Host "Using existing original backup: app.asar.bak"
}

function Get-Sha256Hex {
  param([byte[]]$Bytes, [int]$Offset, [int]$Count)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $hash = $sha.ComputeHash($Bytes, $Offset, $Count)
    return ([System.BitConverter]::ToString($hash)).Replace("-", "").ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

function Get-AsarIntegrity {
  param([byte[]]$Bytes)
  $blockSize = 4194304
  $fullHash = Get-Sha256Hex -Bytes $Bytes -Offset 0 -Count $Bytes.Length
  $blocks = New-Object System.Collections.Generic.List[string]
  if ($Bytes.Length -eq 0) {
    $blocks.Add($fullHash)
  } else {
    for ($i = 0; $i -lt $Bytes.Length; $i += $blockSize) {
      $len = [Math]::Min($blockSize, $Bytes.Length - $i)
      $blocks.Add((Get-Sha256Hex -Bytes $Bytes -Offset $i -Count $len))
    }
  }
  $blocksArr = [string[]]$blocks.ToArray()
  $d = New-Object 'System.Collections.Generic.Dictionary[string,object]'
  $d["algorithm"] = "SHA256"
  $d["hash"] = $fullHash
  $d["blockSize"] = $blockSize
  $d["blocks"] = $blocksArr
  return ,$d
}

function Patch-MainJs {
  param([string]$Text)
  $targetMime = "  '.jpg': 'image/jpeg',`n};"
  $replMime = "  '.jpg': 'image/jpeg',`n  '.css': 'text/css; charset=utf-8',`n  '.json': 'application/json; charset=utf-8',`n  '.png': 'image/png',`n};`nconst MODS_DIR = path.join(path.dirname(process.execPath), 'mods');"
  if (-not $Text.Contains($targetMime)) { throw "Could not locate MIME block in main.js" }
  $Text = $Text.Replace($targetMime, $replMime)

  $targetProto = "  protocol.handle('app', req => {`n    const u = new URL(req.url),"
  $replProto = "  protocol.handle('app', req => {`n    const u = new URL(req.url);`n    if (u.host === 'game' && u.pathname.startsWith('/mods/')) {`n      const rel = decodeURIComponent(u.pathname.slice('/mods/'.length));`n      const mf = path.normalize(path.join(MODS_DIR, rel));`n      if (!mf.startsWith(MODS_DIR + path.sep) || !fs.existsSync(mf) || !fs.statSync(mf).isFile())`n        return new Response('mod file not found', { status: 404 });`n      const body = fs.readFileSync(mf);`n      return new Response(body, { headers: { 'content-type': MIME[path.extname(mf).toLowerCase()] || 'application/octet-stream', 'content-length': String(body.length) } });`n    }`n    const"
  if (-not $Text.Contains($targetProto)) { throw "Could not locate protocol.handle('app') in main.js" }
  $Text = $Text.Replace($targetProto, $replProto)

  # Perf: ask Chromium for the high-performance GPU (discrete GPU on laptops) before the app becomes ready.
  $gpuAnchor = "app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');"
  if (-not $Text.Contains($gpuAnchor)) { throw "Could not locate autoplay-policy switch in main.js" }
  $Text = $Text.Replace($gpuAnchor, $gpuAnchor + "`napp.commandLine.appendSwitch('force_high_performance_gpu');")
  return $Text
}

function Find-NearSym {
  param([string]$Text, [string]$Anchor, [int]$Pre, [int]$Post, [string]$Pattern, [string]$Label)
  $pos = 0
  while ($true) {
    $idx = $Text.IndexOf($Anchor, $pos)
    if ($idx -lt 0) { break }
    $s = [Math]::Max(0, $idx - $Pre)
    $l = [Math]::Min($Pre + $Anchor.Length + $Post, $Text.Length - $s)
    $m = [regex]::Match($Text.Substring($s, $l), $Pattern)
    if ($m.Success) { return $m }
    $pos = $idx + $Anchor.Length
  }
  throw "Could not locate $Label in app/index.html"
}

function Patch-IndexHtml {
  param([string]$Text)
  # 1. jit finally step hook (auto-detects symbol across updates)
  $mJit = Find-NearSym $Text '.on&&(' 35 10 '(\}finally\{)([A-Za-z0-9_$]+\(\),[A-Za-z0-9_$]+\.on&&\()' 'jit finally block'
  $jitOld = $mJit.Value
  $jitNew = $mJit.Groups[1].Value + 'window.__smmOnStep&&window.__smmOnStep(e);' + $mJit.Groups[2].Value
  $Text = $Text.Replace($jitOld, $jitNew)

  # 2. window.__dbg.knobs anchor + minimal mod bridge + loader import
  $mKnobs = Find-NearSym $Text 'window.__dbg.knobs={grade:' 0 80 '(window\.__dbg\.knobs=\{grade:[^}]+\};)' 'window.__dbg.knobs'
  $endTarget = $mKnobs.Groups[1].Value

  $bridge = $endTarget +
    "window.__smmMod={};" +
    "import('app://game/mods/loader.js').catch(err=>console.error('[SMM-ModLoader]',err));"
  $Text = $Text.Replace($endTarget, $bridge)

  # 3. Unit sprite atlas: only hold cells for on-screen units and recycle off-screen ones.
  #    Vanilla allocates one atlas cell per unit forever (dead bodies keep theirs until despawn).
  #    Very large battles run out of cells and units past the cap are silently skipped by the
  #    renderer (they still fight, invisible). Moving allocation after the frustum test and
  #    freeing cells when off-screen keeps the atlas bounded by visible units.
  #    Supports 1.11.x (const atlas) and 1.12.3+ (dynamic growable atlas).
  $mStackOld = [regex]::Match($Text, 'e\.gone\)\{e\.cell>=0&&\(([A-Za-z0-9_$]+)\.push\(e\.cell\),e\.cell=-1\)')
  if ($mStackOld.Success) {
    $mAtlas = [regex]::Match($Text, 'if\(e\.cell<0\)\{if\(!([A-Za-z0-9_$]+)\(e\)\)\{\(e\.v3\|\|e\.fly\)&&([A-Za-z0-9_$]+)\(e,A\);continue\}e\.dirty=!0\}if\(([A-Za-z0-9_$]+)\.center\.set\(e\.x,e\.y\+1,e\.z\),\3\.radius=2\.6\*e\.sc,!([A-Za-z0-9_$]+)\.intersectsSphere\(\3\)\)\{e\.vis=!1,\(e\.v3\|\|e\.fly\)&&\2\(e,A\);continue\}')
    if (-not $mAtlas.Success) { throw "Could not locate unit atlas allocation loop in app/index.html" }
    $sStack = $mStackOld.Groups[1].Value
    $sQh = $mAtlas.Groups[1].Value
    $sDke = $mAtlas.Groups[2].Value
    $sYl = $mAtlas.Groups[3].Value
    $sFr = $mAtlas.Groups[4].Value
    $atlasOld = $mAtlas.Value
    $atlasNew = "if(" + $sYl + ".center.set(e.x,e.y+1,e.z)," + $sYl + ".radius=2.6*e.sc,!" + $sFr + ".intersectsSphere(" + $sYl + ")){e.vis=!1,e.cell>=0&&(" + $sStack + ".push(e.cell),e.cell=-1),(e.v3||e.fly)&&" + $sDke + "(e,A);continue}if(e.cell<0){if(!" + $sQh + "(e)){(e.v3||e.fly)&&" + $sDke + "(e,A);continue}e.dirty=!0}"
    $Text = $Text.Replace($atlasOld, $atlasNew)

    # Double atlas width (2048 -> 4096, 21 -> 42 cells per row) so the cell cap rises
    # from 3570 to 7140 on 16K-texture GPUs (and 1785 -> 3570 on 8K GPUs).
    $mAtlasConst = [regex]::Match($Text, 'const ([A-Za-z0-9_$]+)=2048,([A-Za-z0-9_$]+)=21,([A-Za-z0-9_$]+)=96;')
    if (-not $mAtlasConst.Success) { throw "Could not locate unit atlas constants in app/index.html" }
    $atlasConstOld = $mAtlasConst.Value
    $atlasConstNew = "const " + $mAtlasConst.Groups[1].Value + "=4096," + $mAtlasConst.Groups[2].Value + "=42," + $mAtlasConst.Groups[3].Value + "=96;"
    $Text = $Text.Replace($atlasConstOld, $atlasConstNew)
  } else {
    # 1.12.3+: atlas cells come from a dynamic pool that grows by doubling rows up to a cap.
    # Let rows grow to the GPU texture height limit (e.g. 49 cols x 170 rows on 16K GPUs)
    # and free cells of units that leave the frustum.
    $mStackNew = [regex]::Match($Text, 'if\(([A-Za-z0-9_$]+)\.gone\)\{\1\.cell>=0&&\(([A-Za-z0-9_$]+)\.push\(\1\.cell\),\1\.cell=-1\)')
    $mAtlasNew = [regex]::Match($Text, 'if\(([A-Za-z0-9_$]+)\.cell<0\)\{if\(!([A-Za-z0-9_$]+)\(\1\)\)\{([^{}]*?);continue\}\1\.dirty=!0\}if\(([A-Za-z0-9_$]+)\.center\.set\(\1\.x,\1\.y\+1,\1\.z\),\4\.radius=2\.6\*\1\.sc,!([A-Za-z0-9_$]+)\.intersectsSphere\(\4\)\)\{\1\.vis=!1,([^{}]*?);continue\}')
    if (-not $mStackNew.Success -or -not $mAtlasNew.Success) { throw "Could not locate unit atlas allocation loop in app/index.html" }
    $sU = $mAtlasNew.Groups[1].Value
    $sAlloc = $mAtlasNew.Groups[2].Value
    $sPre = $mAtlasNew.Groups[3].Value
    $sCen = $mAtlasNew.Groups[4].Value
    $sFru = $mAtlasNew.Groups[5].Value
    $sPost = $mAtlasNew.Groups[6].Value
    $sFree = $mStackNew.Groups[2].Value
    $atlasNew2 = 'if(' + $sCen + '.center.set(' + $sU + '.x,' + $sU + '.y+1,' + $sU + '.z),' + $sCen + '.radius=2.6*' + $sU + '.sc,!' + $sFru + '.intersectsSphere(' + $sCen + ')){' + $sU + '.vis=!1,' + $sU + '.cell>=0&&(' + $sFree + '.push(' + $sU + '.cell),' + $sU + '.cell=-1),' + $sPost + ';continue}if(' + $sU + '.cell<0){if(!' + $sAlloc + '(' + $sU + ')){' + $sPre + ';continue}' + $sU + '.dirty=!0}'
    $Text = $Text.Replace($mAtlasNew.Value, $atlasNew2)
    $mRowCap = [regex]::Match($Text, 'IR=n\?85:t')
    if (-not $mRowCap.Success) { throw "Could not locate unit atlas row cap in app/index.html" }
    $Text = $Text.Replace($mRowCap.Value, 'IR=t')
  }

  # 4. Perf: inline the hover/glide predicates in the per-unit altitude/alien loop
  #    (same math, saves two function calls per unit per sim tick).
  $mPred = [regex]::Match($Text, 'if\(([A-Za-z0-9_$]+)\(t\)\)t\.alive\?([A-Za-z0-9_$]+)\(t,e\):t\.ab&&([A-Za-z0-9_$]+)\(t,!0\);else if\(!([A-Za-z0-9_$]+)\(t\)\)continue;')
  if (-not $mPred.Success) {
    throw "Could not locate hover/glide predicate loop in app/index.html"
  }
  $predOld = $mPred.Value
  $predNew = "if(t.T&&t.T.hover)t.alive?" + $mPred.Groups[2].Value + "(t,e):t.ab&&" + $mPred.Groups[3].Value + "(t,!0);else if(!(t.T&&t.T.glide))continue;"
  $Text = $Text.Replace($predOld, $predNew)

  # 5. Perf: optional replay-recording skip (the perf mod toggles window.__smmPerf.noreplay).
  #    The replay keyframe loop is skipped entirely; nothing else depends on it.
  #    Match the loop structurally: the array/state variable names are minifier output and
  #    change between game updates (1.11.3: Db/UL/Ca, 1.11.5: bb/BL/Ca). Only the unit
  #    properties rUp/rt1 are stable. Best effort: if no loop is found, warn and continue.
  $mReplay = [regex]::Match($Text, 'function\(\)\{for\(const ([A-Za-z0-9_$]+) of [A-Za-z0-9_$]+\)\1\.gone\|\|\1\.rUp!==[A-Za-z0-9_$]+\|\|\(\1\.alive&&!\1\.down&&[A-Za-z0-9_$]+>\1\.rt1')
  if ($mReplay.Success) {
    $replayOld = $mReplay.Value
    $replayNew = 'function(){if(window.__smmPerf&&window.__smmPerf.noreplay)return;' + $replayOld.Substring('function(){'.Length)
    $Text = $Text.Replace($replayOld, $replayNew)
  } else {
    Write-Host "[WARN] Replay keyframe loop not found in app/index.html; skipping the optional replay-recording patch. (The installer may be older than your game version.)" -ForegroundColor Yellow
  }

  # 6. Perf: morale update (runs for every alive unit every N ticks).
  #    1.11.x: leader query within 15 (xke) + neighbours within 10 (VL).
  #    1.12.3: leader check via the candidate array / gWe(e,15) (HB query) + neighbours HB(e.x,e.z,10).
  #    Reuse one HB(15) query for the leader and the neighbourhood (filter to +-10).
  $mPkeNew = [regex]::Match($Text, 'function ([A-Za-z0-9_$]+)\(([A-Za-z0-9_$]+),([A-Za-z0-9_$]+),([A-Za-z0-9_$]+)\)\{let ([A-Za-z0-9_$]+)=1\.2;(\4)\?\.length&&([A-Za-z0-9_$]+)\(\2,\4,15\)\?\5\+=2\.2\*([A-Za-z0-9_$]+)\.recoveryScale:([A-Za-z0-9_$]+)\(\2,15\)&&\(\5\+=2\.2\);let ([A-Za-z0-9_$]+)=0,([A-Za-z0-9_$]+)=0,([A-Za-z0-9_$]+)=0;for\(const ([A-Za-z0-9_$]+) of ([A-Za-z0-9_$]+)\(\2\.x,\2\.z,10\)\)\13===\2\|\|!\13\.active\(\)\|\|Math\.abs\(\13\.x-\2\.x\)>10\|\|Math\.abs\(\13\.z-\2\.z\)>10\|\|\(\13\.team===\2\.team\?\10\+\+:"broken"===\13\.morS\|\|\13\.fly\|\|\(\11\+\+,\13\.T\.fear>\12&&\(\12=\13\.T\.fear\)\)\);\5\+=\.25\*Math\.min\(\10,6\)')
  if ($mPkeNew.Success) {
    $fnP = $mPkeNew.Groups[1].Value
    $uP = $mPkeNew.Groups[2].Value
    $dtP = $mPkeNew.Groups[3].Value
    $aP = $mPkeNew.Groups[4].Value
    $nP = $mPkeNew.Groups[5].Value
    $mweP = $mPkeNew.Groups[7].Value
    $lweP = $mPkeNew.Groups[8].Value
    $gweP = $mPkeNew.Groups[9].Value
    $nAP = $mPkeNew.Groups[10].Value
    $nOP = $mPkeNew.Groups[11].Value
    $nSP = $mPkeNew.Groups[12].Value
    $lvP = $mPkeNew.Groups[13].Value
    $hbP = $mPkeNew.Groups[14].Value
    $pkeNew = 'function ' + $fnP + '(' + $uP + ',' + $dtP + ',' + $aP + '){let ' + $nP + '=1.2;const $smmQ=' + $hbP + '(' + $uP + '.x,' + $uP + '.z,15);if(' + $aP + '?.length&&' + $mweP + '(' + $uP + ',' + $aP + ',15))' + $nP + '+=2.2*' + $lweP + '.recoveryScale;else for(const $smmU of $smmQ)if($smmU!==' + $uP + '&&$smmU.team===' + $uP + '.team&&$smmU.active()&&"broken"!==$smmU.morS&&($smmU.G.officer||$smmU.banner||"standard"===$smmU.T.rank)&&Math.hypot($smmU.x-' + $uP + '.x,$smmU.z-' + $uP + '.z)<15){' + $nP + '+=2.2;break}let ' + $nAP + '=0,' + $nOP + '=0,' + $nSP + '=0;for(const ' + $lvP + ' of $smmQ)' + $lvP + '===' + $uP + '||!' + $lvP + '.active()||Math.abs(' + $lvP + '.x-' + $uP + '.x)>10||Math.abs(' + $lvP + '.z-' + $uP + '.z)>10||(' + $lvP + '.team===' + $uP + '.team?' + $nAP + '++:"broken"===' + $lvP + '.morS||' + $lvP + '.fly||(' + $nOP + '++,' + $lvP + '.T.fear>' + $nSP + '&&(' + $nSP + '=' + $lvP + '.T.fear)));' + $nP + '+=.25*Math.min(' + $nAP + ',6)'
    $Text = $Text.Replace($mPkeNew.Value, $pkeNew)
  } else {
  $mPke = [regex]::Match($Text, 'function ([A-Za-z0-9_$]+)\(([A-Za-z0-9_$]+),([A-Za-z0-9_$]+)\)\{let ([A-Za-z0-9_$]+)=1\.2;([A-Za-z0-9_$]+)\(\2,15\)&&\(\4\+=2\.2\);let ([A-Za-z0-9_$]+)=0,([A-Za-z0-9_$]+)=0,([A-Za-z0-9_$]+)=0;for\(const ([A-Za-z0-9_$]+) of ([A-Za-z0-9_$]+)\(\2\.x,\2\.z,10\)\)\9===\2\|\|!\9\.active\(\)\|\|Math\.abs\(\9\.x-\2\.x\)>10\|\|Math\.abs\(\9\.z-\2\.z\)>10\|\|\(\9\.team===\2\.team\?\6\+\+:"broken"===\9\.morS\|\|\9\.fly\|\|\(\7\+\+,\9\.T\.fear>\8&&\(\8=\9\.T\.fear\)\)\);')
  if (-not $mPke.Success) {
    throw "Could not locate morale update function in app/index.html"
  }
  $pkeOld = $mPke.Value
  $sPkeFn = $mPke.Groups[1].Value
  $sPkeUnit = $mPke.Groups[2].Value
  $sPkeDt = $mPke.Groups[3].Value
  $sPkeAcc = $mPke.Groups[4].Value
  $sPkeLeader = $mPke.Groups[5].Value
  $sPkeN = $mPke.Groups[6].Value
  $sPkeA = $mPke.Groups[7].Value
  $sPkeO = $mPke.Groups[8].Value
  $sPkeLv = $mPke.Groups[9].Value
  $sPkeVl = $mPke.Groups[10].Value
  $pkeNew = "function $sPkeFn($sPkeUnit,$sPkeDt){let $sPkeAcc=1.2,$sPkeN=0,$sPkeA=0,$sPkeO=0;const `$smmQ=$sPkeVl($sPkeUnit.x,$sPkeUnit.z,15);for(const `$smmU of `$smmQ)if(`$smmU!==$sPkeUnit&&`$smmU.team===$sPkeUnit.team&&`$smmU.active()&&`"broken`"!==`$smmU.morS&&(`$smmU.G.officer||`$smmU.banner||`"standard`"===`$smmU.T.rank)&&Math.hypot(`$smmU.x-$sPkeUnit.x,`$smmU.z-$sPkeUnit.z)<15){$sPkeAcc+=2.2;break}for(const `$smmU of `$smmQ)`$smmU===$sPkeUnit||!`$smmU.active()||Math.abs(`$smmU.x-$sPkeUnit.x)>10||Math.abs(`$smmU.z-$sPkeUnit.z)>10||(`$smmU.team===$sPkeUnit.team?$sPkeN++:`"broken`"===`$smmU.morS||`$smmU.fly||($sPkeA++,`$smmU.T.fear>$sPkeO&&($sPkeO=`$smmU.T.fear)));"
  $Text = $Text.Replace($pkeOld, $pkeNew)
  }

  # 7. Cleanup helpers for the cleanup mod: ground (blood) reset, obstacle removal,
  #     dropped-part kill, plus a base-ground snapshot for single-buffer maps.
  $mGround = [regex]::Match($Text, 'function ([A-Za-z0-9_$]+)\(\)\{([A-Za-z0-9_$]+)\.length=0,([A-Za-z0-9_$]+)!==([A-Za-z0-9_$]+)&&\3\.set\(\4\),([A-Za-z0-9_$]+)\.fill\(0\),([A-Za-z0-9_$]+)=0,([A-Za-z0-9_$]+)\.needsUpdate=!0\}')
  if (-not $mGround.Success) { throw "Could not locate ground-reset function in app/index.html" }
  $sQd = $mGround.Groups[1].Value
  $sUd = $mGround.Groups[3].Value
  $sBd = $mGround.Groups[4].Value
  $sGt = $mGround.Groups[7].Value

  $mDirty = [regex]::Match($Text, 'const ([A-Za-z0-9_$]+)=64;let ([A-Za-z0-9_$]+)=([A-Za-z0-9_$]+)/\1,([A-Za-z0-9_$]+)=new Uint8Array\(\2\*\2\),([A-Za-z0-9_$]+)=0;')
  if (-not $mDirty.Success) { throw "Could not locate ground dirty-tile state in app/index.html" }
  $sWd = $mDirty.Groups[2].Value
  $sXd = $mDirty.Groups[4].Value
  $sPd = $mDirty.Groups[5].Value

  $mGs = [regex]::Match($Text, 'const ([A-Za-z0-9_$]+)=\{on:!1,ovA:1,CT:320,E:new Map')
  if (-not $mGs.Success) { throw "Could not locate big-map ground overlay in app/index.html" }
  $sGs = $mGs.Groups[1].Value

  $mObst = [regex]::Match($Text, 'function ([A-Za-z0-9_$]+)\(e\)\{const t=([A-Za-z0-9_$]+)\.indexOf\(e\);t>=0&&\2\.splice\(t,1\);for\(const t of ([A-Za-z0-9_$]+)\)if\(t\)\{const A=t\.indexOf\(e\);A>=0&&t\.splice\(A,1\)\}')
  if (-not $mObst.Success) { throw "Could not locate obstacle-removal function in app/index.html" }
  $sXw = $mObst.Groups[1].Value

  $mParts = [regex]::Match($Text, 'let ([A-Za-z0-9_$]+)=\[\];const ([A-Za-z0-9_$]+)=\[\];let ([A-Za-z0-9_$]+)=220,([A-Za-z0-9_$]+)=0;')
  if (-not $mParts.Success) { throw "Could not locate dropped-part pool in app/index.html" }
  $sHx = $mParts.Groups[1].Value
  $sRx = $mParts.Groups[4].Value

  $mMapBase = [regex]::Match($Text, 'yield\*([A-Za-z0-9_$]+)\(\),([A-Za-z0-9_$]+)\.magFilter=e\.LinearFilter')
  if (-not $mMapBase.Success) { throw "Could not locate map base generator call in app/index.html" }
  $Text = $Text.Replace($mMapBase.Value, "yield*" + $mMapBase.Groups[1].Value + "(),window.__smmCleanBase=(" + $sBd + "===" + $sUd + "?" + $sUd + ".slice():null)," + $mMapBase.Groups[2].Value + ".magFilter=e.LinearFilter")

  $help = "window.__smmClean={" +
    "resetGround(){try{" +
      "if($sUd===$sBd){if(!window.__smmCleanBase)return !1;$sUd.set(window.__smmCleanBase);$sXd.fill(1);$sPd=$sWd*$sWd;$sGt.needsUpdate=!0;}" +
      "else{$sQd();}" +
      "if($sGs.on&&$sGs.E){for(const e of $sGs.E.values()){e.h=null;e.row=0;e.done=!1;e.ops.length=0;if(e.dirty){e.dirty.fill(1);e.dn=e.dirty.length;}}}" +
      "return !0}catch(e){return !1}}," +
    "removeObst(o){try{if(!o)return !1;$sXw(o);return !0}catch(e){return !1}}," +
    "killPart(p){try{if(!p||p.dying)return !1;p.dying=!0;p.fade=0;$sRx--;return !0}catch(e){return !1}}," +
    "get groundMode(){return($sGs.on?'big':(${sUd}===${sBd}?'one':'std'))}," +
    "get parts(){return $sHx}" +
    "};"
  $loaderAnchor = "import('app://game/mods/loader.js').catch(err=>console.error('[SMM-ModLoader]',err));"
  if (-not $Text.Contains($loaderAnchor)) { throw "Could not locate mod loader import anchor in app/index.html" }
  $Text = $Text.Replace($loaderAnchor, $help + $loaderAnchor)

  # 8. Menu key hook: the game installs window keydown capture listeners that swallow
  #     keys like F9/Escape before late mod listeners run. Install a small early capture
  #     listener in <head> that forwards to window.__smmEarlyKey (set by the toolbox mod).
  if (-not $Text.Contains('window.__smmKeyHook')) {
    if (-not $Text.Contains('</head>')) { throw "Could not locate </head> in app/index.html" }
    $earlyHook = '<script>window.__smmKeyHook=!0;window.addEventListener("keydown",function(e){try{window.__smmEarlyKey&&window.__smmEarlyKey(e)}catch(o){}},!0);</script>'
    $Text = $Text.Replace('</head>', $earlyHook + '</head>')
  }


  # 9. SEAF/Krieg armor gear (custom helm/body): 30% protection for all damage types.
  #    The two gear-list helper functions are located structurally by the exclusion
  #    filter text in their tails (zhead => head list, endo => body list); the first
  #    Object.keys table inside each helper is its armor data table. Symbol names get
  #    renamed between game builds (1.11.5: vt/Wt/I4/N4/Jt, 1.11.7: Vt/vt/W4/v4/Zt).
  if (-not $Text.Contains('krieghelm')) {
    $sHeadListFn = ''; $sBodyListFn = ''; $sHeadTable = ''; $sBodyTable = ''
    foreach ($mList in [regex]::Matches($Text, 'function ([A-Za-z0-9_$]+)\(\)\{return \1\.L\|\|\(\1\.L=\[\.\.\.new Set\(\[([^\]]+)\]\)')) {
      $inner = $mList.Groups[2].Value
      $tail = $Text.Substring($mList.Index, [Math]::Min(260, $Text.Length - $mList.Index))
      $mk = [regex]::Match($inner, 'Object\.keys\(([A-Za-z0-9_$]+)\)')
      if (-not $mk.Success) { continue }
      if ($tail -match 'zhead' -and -not $sHeadListFn) { $sHeadListFn = $mList.Groups[1].Value; $sHeadTable = $mk.Groups[1].Value }
      elseif ($tail -match 'endo' -and -not $sBodyListFn) { $sBodyListFn = $mList.Groups[1].Value; $sBodyTable = $mk.Groups[1].Value }
    }
    $mWeight = [regex]::Match($Text, '([A-Za-z0-9_$]+)=\{skirm:1\.2,light:1\.1,great:')
    if (-not $sHeadListFn -or -not $sBodyListFn -or -not $mWeight.Success) {
      throw "Could not locate gear list helpers / armor weight table in app/index.html (unsupported game version; installer expects 1.11.3-1.12.3)"
    }
    $sWeightVar = $mWeight.Groups[1].Value
    $armorAnchor = "function $sHeadListFn(){return $sHeadListFn.L||($sHeadListFn.L=[...new Set([..."
    $armorNew = 'Object.assign(' + $sHeadTable + ',{seafhelm:{cut:.3,pierce:.3,blunt:.3,arrow:.3,ball:.3,bullet:.3},krieghelm:{cut:.3,pierce:.3,blunt:.3,arrow:.3,ball:.3,bullet:.3}}),Object.assign(' + $sBodyTable + ',{seafarmor:{cut:.3,pierce:.3,blunt:.3,arrow:.3,ball:.3,bullet:.3,limbs:1},kriegarmor:{cut:.3,pierce:.3,blunt:.3,arrow:.3,ball:.3,bullet:.3,limbs:1}}),' + $sWeightVar + '.armour.seafarmor=2,' + $sWeightVar + '.armour.kriegarmor=2;' + $sHeadListFn + '.L=null;' + $sBodyListFn + '.L=null;'
    $Text = $Text.Replace($armorAnchor, $armorNew + $armorAnchor)
  }
  return $Text
}

Write-Host "Patching app.asar from app.asar.bak..."
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$tmpAsar = "$asarPath.tmp"

$fsIn = [System.IO.File]::OpenRead($bakPath)
try {
  $br = New-Object System.IO.BinaryReader($fsIn)
  $p1Size = $br.ReadUInt32()
  $hdrSize = $br.ReadUInt32()
  $p2Size = $br.ReadUInt32()
  $jsonLen = $br.ReadUInt32()
  $hdrBytes = $br.ReadBytes([int]$jsonLen)
  $dataOffset = [int64](8 + $hdrSize)
  $hdrJson = $utf8NoBom.GetString($hdrBytes)

  Add-Type -AssemblyName System.Web.Extensions
  $jsSer = New-Object System.Web.Script.Serialization.JavaScriptSerializer
  $jsSer.MaxJsonLength = 67108864
  $header = $jsSer.DeserializeObject($hdrJson)

  $chunks = New-Object System.Collections.Generic.List[byte[]]
  $script:curOffset = [int64]0

  function Rebuild-Node {
    param($Node, [string]$RelPath)
    $outFiles = New-Object 'System.Collections.Generic.Dictionary[string,object]'
    foreach ($key in $Node["files"].Keys) {
      $entry = $Node["files"][$key]
      $childRel = if ($RelPath) { "$RelPath/$key" } else { $key }
      if ($entry.ContainsKey("files")) {
        $outFiles[$key] = Rebuild-Node -Node $entry -RelPath $childRel
      } elseif ($entry.ContainsKey("unpacked") -and $entry["unpacked"]) {
        $outFiles[$key] = $entry
      } else {
        $origOff = [int64]$entry["offset"]
        $origSize = [int]$entry["size"]
        $fsIn.Position = $dataOffset + $origOff
        $raw = $br.ReadBytes($origSize)

        if ($childRel -eq "main.js") {
          $patched = Patch-MainJs -Text ($utf8NoBom.GetString($raw) -replace "`r`n", "`n")
          $raw = $utf8NoBom.GetBytes($patched)
          $integ = Get-AsarIntegrity -Bytes $raw
        } elseif ($childRel -eq "app/index.html") {
          $patched = Patch-IndexHtml -Text ($utf8NoBom.GetString($raw) -replace "`r`n", "`n")
          $raw = $utf8NoBom.GetBytes($patched)
          $integ = Get-AsarIntegrity -Bytes $raw
        } else {
          $integ = $entry["integrity"]
        }

        $chunks.Add($raw)
        $newEntry = New-Object 'System.Collections.Generic.Dictionary[string,object]'
        $newEntry["size"] = $raw.Length
        $newEntry["offset"] = [string]$script:curOffset
        $newEntry["integrity"] = $integ
        $outFiles[$key] = $newEntry
        $script:curOffset += $raw.Length
      }
    }
    $res = New-Object 'System.Collections.Generic.Dictionary[string,object]'
    $res["files"] = $outFiles
    return ,$res
  }

  $newHeader = Rebuild-Node -Node $header -RelPath ""
  $newJsonStr = ConvertTo-Json -InputObject $newHeader -Depth 100 -Compress
  $newJsonBytes = $utf8NoBom.GetBytes($newJsonStr)
  $jLen = $newJsonBytes.Length
  $paddedLen = ($jLen + 3) -band (-bnot 3)
  $padCount = $paddedLen - $jLen

  $fsOut = [System.IO.File]::Create($tmpAsar)
  try {
    $bw = New-Object System.IO.BinaryWriter($fsOut)
    $bw.Write([uint32]4)
    $bw.Write([uint32](4 + 4 + $paddedLen))
    $bw.Write([uint32](4 + $paddedLen))
    $bw.Write([uint32]$jLen)
    $bw.Write($newJsonBytes)
    if ($padCount -gt 0) {
      $bw.Write((New-Object byte[] $padCount))
    }
    foreach ($c in $chunks) {
      $bw.Write($c)
    }
    $bw.Flush()
  } finally {
    $fsOut.Dispose()
  }
} finally {
  $fsIn.Dispose()
}

Move-Item $tmpAsar $asarPath -Force
Write-Host "[OK] Patched app.asar successfully!" -ForegroundColor Green

# Perf: Windows graphics preference -> High performance (discrete GPU) for this exact exe.
try {
  if (-not (Test-Path $gpuPrefKey)) { New-Item -Path $gpuPrefKey -Force | Out-Null }
  Set-ItemProperty -Path $gpuPrefKey -Name $targetExe -Value "GpuPreference=2;" -Type String
  Write-Host "[OK] Set Windows 'High performance' GPU preference for SendMoreMen.exe." -ForegroundColor Green
} catch {
  Write-Host "[WARN] Could not set Windows GPU preference: $($_.Exception.Message)" -ForegroundColor Yellow
}

if (Test-Path $modsDst) { Remove-Item $modsDst -Recurse -Force }
Copy-Item $modsSrc $modsDst -Recurse -Force
Write-Host "[OK] Installed mods/ to $modsDst" -ForegroundColor Green
Write-Host "Done! Launch SEND MORE MEN from Steam. Press F9 (or Alt+P) for the performance + cleanup menu." -ForegroundColor Cyan
