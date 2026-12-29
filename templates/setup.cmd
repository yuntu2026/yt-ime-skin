@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
set "ps=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "state=%LOCALAPPDATA%\YuntuIME\@@id@@"
set "sgbase=%USERPROFILE%\AppData\LocalLow\SogouPY"
set "winbg=%CD%\Win11-文本输入.png"
set "dynamic=@@name@@·动态.ssf"
set "still=@@name@@·静态.ssf"
set "quiet=1"
set "incomplete="
set "skipped="
set "continueMS="
set "op=inspect"
if /i "%~1"=="check" goto check
if /i "%~1"=="dynamic" goto dynamic
if /i "%~1"=="static" goto static
if /i "%~1"=="microsoft" goto ms
if /i "%~1"=="restore" goto restore
if /i "%~1"=="both" goto both
if /i "%~1"=="help" goto help
if not "%~1"=="" goto failure
set "quiet="
echo.
echo   @@name@@   /   Windows 输入法皮肤
echo   安装前记住原皮肤和当前文本输入主题。可随时跳过。
echo.
echo   1   搜狗拼音 · 动态
echo   2   搜狗拼音 · 静态
echo   3   微软拼音与 Win11 背景
echo   4   两者都处理
echo   5   恢复搜狗并查看系统主题恢复说明
echo   6   仅检查
echo   0   退出
choice /c 1234560 /n /m "请选择  "
if errorlevel 7 goto done
if errorlevel 6 goto check
if errorlevel 5 goto restore
if errorlevel 4 goto both
if errorlevel 3 goto ms
if errorlevel 2 goto static
if errorlevel 1 goto dynamic
goto done

:help
echo check / dynamic / static / microsoft / both / restore
goto done
:check
call :probeSG
if errorlevel 2 (echo SOGOU_ASSOCIATION_UNAVAILABLE) else if errorlevel 1 (echo SOGOU_MISSING) else (echo SOGOU_READY)
call :probeMS
if errorlevel 2 goto failure
if errorlevel 1 (echo MS_PINYIN_MISSING) else (echo MS_PINYIN_READY)
call :win11
if errorlevel 1 goto preview
echo WIN11_TEXT_INPUT
call :themeState
if errorlevel 1 goto failure
goto done

:themeState
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$reg=Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\TabletTip\1.7' -ErrorAction SilentlyContinue;$name=$reg.SelectedThemeName;$idx=$reg.SelectedThemeIndex;$file=Join-Path $env:state 'original-theme.json';if($env:op -eq 'capture'){[IO.Directory]::CreateDirectory($env:state)|Out-Null;if(!(Test-Path -LiteralPath $file)){[IO.File]::WriteAllText($file,(@{name=$name;index=$idx;schema=$reg.ThemeDataVersion}|ConvertTo-Json -Compress))}};if(Test-Path -LiteralPath $file){$old=[IO.File]::ReadAllText($file)|ConvertFrom-Json;Write-Host 'WIN11_PREVIOUS' $old.name $old.index};if(!$name){Write-Host 'WIN11_THEME_UNKNOWN';exit 0};Write-Host 'WIN11_SELECTED' $name $idx;if($name -eq 'CustomTheme'){Write-Host 'WIN11_CUSTOM_SELECTED_IMAGE_NOT_VERIFIED'};if($old.name -and $old.name -eq $name -and $null -ne $old.index -and $idx -eq $old.index){Write-Host 'WIN11_ORIGINAL_SELECTION_MATCH'}"
exit /b %errorlevel%
:probeSG
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$k=(Get-Item 'Registry::HKEY_CLASSES_ROOT\.ssf' -ErrorAction SilentlyContinue);$pref=(Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.ssf\UserChoice' -ErrorAction SilentlyContinue).ProgId;$r=@('HKLM:\SOFTWARE\WOW6432Node','HKLM:\SOFTWARE','HKCU:\SOFTWARE')|ForEach-Object {Get-ItemProperty -LiteralPath ($_+'\Microsoft\Windows\CurrentVersion\Uninstall\Sogou Input') -ErrorAction SilentlyContinue}|Select-Object -First 1;if($k -and $k.GetValue('') -eq 'SogouSkinFile'){$key=Get-Item -LiteralPath 'Registry::HKEY_CLASSES_ROOT\SogouSkinFile\shell\open\command' -ErrorAction SilentlyContinue;if($key){$exe=$key.GetValue('').Split([char]34)[1];if((!$pref -or $pref -eq 'SogouSkinFile') -and $exe -match '\\SogouInput\\.*\\(SogouExe|SGTool)\.exe$' -and (Test-Path -LiteralPath $exe -PathType Leaf)){exit 0}}};if($r -or ($env:ProgramFiles -and (Test-Path -LiteralPath (Join-Path $env:ProgramFiles 'SogouInput\SogouExe\SogouExe.exe')))){exit 2};exit 1"
exit /b %errorlevel%
:probeMS
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';try{$list=Get-WinUserLanguageList;if(!$list){exit 2};if($list.InputMethodTips -contains '0804:{81D4E9C9-1D3B-41BC-9E6C-4B40BF79E35E}{FA550B04-5AD7-411F-A5AC-CA038EC515D7}'){exit 0};exit 1}catch{exit 2}"
exit /b %errorlevel%
:win11
"%ps%" -NoProfile -NonInteractive -Command "if([int](Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').CurrentBuild -ge 22000){exit 0};exit 1"
exit /b %errorlevel%

:both
set "continueMS=1"
:dynamic
set "file=%dynamic%"
goto sg
:static
set "file=%still%"
:sg
if not exist "%file%" goto failure
call :probeSG
if errorlevel 2 goto brokenSG
if not errorlevel 1 goto apply
if /i "%YT_AGENT%"=="1" if /i not "%YT_APPROVED%"=="sogou" (
 echo SOGOU_CONSENT_REQUIRED
 goto skipSG
)
if /i "%YT_AGENT%"=="1" goto addSG
echo 未检测到搜狗拼音。
echo 是否通过 Windows 包管理器交互安装搜狗拼音？可在安装器中检查附加选项。
choice /c YNS /n /m "Y 安装   N 跳过   S 打开搜狗官网  "
if errorlevel 4 goto failure
if errorlevel 3 goto site
if errorlevel 2 goto skipSG
if not errorlevel 1 goto skipSG
:addSG
if not exist "%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe" goto site
"%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe" install --exact --id Sogou.SogouInput --source winget --interactive
if errorlevel 1 goto wingetfail
call :probeSG
if errorlevel 1 goto wingetfail
goto apply
:brokenSG
echo SOGOU_ASSOCIATION_UNAVAILABLE
echo 检测到搜狗安装记录，但没有可用的 .ssf 关联。请用搜狗客户端导入皮肤，或修复关联。
set "incomplete=1"
goto next
:wingetfail
echo 未确认安装成功。重新运行助手，或选择 S 打开官网。
set "incomplete=1"
goto next
:site
start "" "https://pinyin.sogou.com/"
echo 完成官网安装后请重新运行助手。
:skipSG
echo SOGOU_SKIPPED
set "skipped=1"
goto next
:apply
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$p=Join-Path $env:sgbase 'env.ini';$bak=Join-Path $env:state 'previous.ssf';if((Test-Path -LiteralPath $p) -and !(Test-Path -LiteralPath $bak)){$s=Get-Content -LiteralPath $p -Encoding Unicode|Where-Object {$_ -match '^ActiveSkinName='}|Select-Object -First 1;if($s){$f=$s.Substring(15)+'.ssf';if($f -notin @($env:dynamic,$env:still) -and [IO.Path]::GetFileName($f) -eq $f){$src=Join-Path $env:sgbase ('AllSkin\'+$f);if(Test-Path -LiteralPath $src -PathType Leaf){[IO.Directory]::CreateDirectory($env:state)|Out-Null;[IO.File]::Copy($src,$bak);[IO.File]::WriteAllText((Join-Path $env:state 'name.txt'),$f);Write-Host 'BACKUP_OK' $f}}}}"
if errorlevel 1 goto failure
if not exist "%state%\previous.ssf" echo 原皮肤未找到可备份的文件，请从搜狗皮肤列表切回原主题。
:invoke
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$f=(Get-Item -LiteralPath $env:file).FullName;$name=[IO.Path]::GetFileNameWithoutExtension($f);Start-Process -FilePath $f;$dst=Join-Path $env:sgbase ('AllSkin\'+[IO.Path]::GetFileName($f));$cfg=Join-Path $env:sgbase 'env.ini';$same=$false;for($i=0;$i -lt 20;$i++){Start-Sleep -Milliseconds 400;try{$same=(Test-Path -LiteralPath $dst) -and ([Convert]::ToBase64String([IO.File]::ReadAllBytes($dst)) -ceq [Convert]::ToBase64String([IO.File]::ReadAllBytes($f)));if($same -and (Test-Path -LiteralPath $cfg)){$s=Get-Content -LiteralPath $cfg -Encoding Unicode|Where-Object {$_ -match '^ActiveSkinName='}|Select-Object -First 1;if($s -eq ('ActiveSkinName='+$name)){Write-Host 'SOGOU_ACTIVE_VERIFIED' $name;exit 0}}}catch{}};if($same){Write-Host 'SOGOU_COPY_ONLY'};Write-Host 'SOGOU_APPLY_UNCONFIRMED';exit 2"
if errorlevel 1 goto sgunverified
echo 请切到搜狗中文后输入拼音核对。跟随需要在搜狗外观里开启分窗。
goto next
:sgunverified
echo 已尝试打开皮肤，但未确认当前皮肤和安装文件一致，请检查搜狗提示。
set "incomplete=1"
:next
if defined continueMS goto ms
goto done

:ms
call :probeMS
if errorlevel 2 goto msfail
if not errorlevel 1 goto mstheme
if /i "%YT_AGENT%"=="1" if /i not "%YT_APPROVED%"=="microsoft" (
 echo MS_CONSENT_REQUIRED
 goto skipMS
)
if /i "%YT_AGENT%"=="1" goto addMS
echo 将在当前语言列表中补充简体中文微软拼音，保留原来的输入法和排序。
choice /c YN /n /m "Y 添加   N 跳过  "
if errorlevel 2 goto skipMS
if not errorlevel 1 goto skipMS
:addMS
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$id='0804:{81D4E9C9-1D3B-41BC-9E6C-4B40BF79E35E}{FA550B04-5AD7-411F-A5AC-CA038EC515D7}';$l=Get-WinUserLanguageList;if(!$l){exit 2};if($l.InputMethodTips -contains $id){exit 0};$z=$l|Where-Object {$_.LanguageTag -in @('zh-CN','zh-Hans-CN','zh-Hans')}|Select-Object -First 1;if(!$z){$z=(New-WinUserLanguageList 'zh-CN')[0];$l.Add($z)};if(!$z.InputMethodTips.Contains($id)){$z.InputMethodTips.Add($id)};Set-WinUserLanguageList -LanguageList $l -Force"
if errorlevel 1 goto msfail
call :probeMS
if errorlevel 1 goto msfail
:mstheme
echo MS_PINYIN_READY
call :win11
if errorlevel 1 goto preview
if not exist "%winbg%" goto failure
set "op=capture"
call :themeState
if errorlevel 1 goto failure
set "op=inspect"
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';[IO.Directory]::CreateDirectory($env:state)|Out-Null;$p=Join-Path $env:state 'background.png';Copy-Item -LiteralPath $env:winbg -Destination $p -Force;Write-Host $p;Start-Process explorer.exe -ArgumentList ('/select,'+[char]34+$p+[char]34);Start-Process 'ms-settings:personalization-textinput'"
if errorlevel 1 goto failure
echo WIN11_THEME_PENDING
echo 请勿覆盖需要保留的自定义主题。保存后可用选项 6 核对当前主题名称，另请实际打字检查背景。
echo 请在文本输入里编辑自定义主题，选择已定位的 background.png，保存并应用。
echo 系统可能同时改变触摸键盘等输入面板。请先记住原主题。
goto done
:preview
echo THEME_PREVIEW_ONLY
echo 此系统仅保留微软拼音和背景图预览。未修改主题。
goto done
:skipMS
echo MS_SKIPPED
set "skipped=1"
goto done
:msfail
echo 未确认微软拼音可用，请检查简体中文语言选项和基本键入组件。
start "" "ms-settings:regionlanguage"
goto failure
:restore
echo Windows 可从文本输入选回原主题。仅需移除新增键盘时，在语言选项中移除该键盘。
call :win11
if errorlevel 1 goto restoreSG
call :themeState
if errorlevel 1 goto failure
start "" "ms-settings:personalization-textinput"
:restoreSG
if not exist "%state%\previous.ssf" goto manual
call :probeSG
if errorlevel 1 goto manual
"%ps%" -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop';$n=[IO.File]::ReadAllText((Join-Path $env:state 'name.txt'));if($n -ne [IO.Path]::GetFileName($n) -or [IO.Path]::GetExtension($n) -ne '.ssf'){exit 2};$dir=[IO.Directory]::CreateDirectory((Join-Path $env:state 'restore'));$f=Join-Path $dir.FullName $n;Copy-Item -LiteralPath (Join-Path $env:state 'previous.ssf') -Destination $f -Force;$name=[IO.Path]::GetFileNameWithoutExtension($n);Start-Process -FilePath $f;$dst=Join-Path $env:sgbase ('AllSkin\'+[IO.Path]::GetFileName($f));$cfg=Join-Path $env:sgbase 'env.ini';$same=$false;for($i=0;$i -lt 20;$i++){Start-Sleep -Milliseconds 400;try{$same=(Test-Path -LiteralPath $dst) -and ([Convert]::ToBase64String([IO.File]::ReadAllBytes($dst)) -ceq [Convert]::ToBase64String([IO.File]::ReadAllBytes($f)));if($same -and (Test-Path -LiteralPath $cfg)){$s=Get-Content -LiteralPath $cfg -Encoding Unicode|Where-Object {$_ -match '^ActiveSkinName='}|Select-Object -First 1;if($s -eq ('ActiveSkinName='+$name)){Write-Host 'SOGOU_ACTIVE_VERIFIED' $name;exit 0}}}catch{}};if($same){Write-Host 'SOGOU_COPY_ONLY'};Write-Host 'SOGOU_APPLY_UNCONFIRMED';exit 2"
if errorlevel 1 goto failure
goto done
:manual
echo 请在搜狗「我的皮肤」中选回原皮肤。
set "incomplete=1"
goto done
:failure
echo 操作未完成，请保留输出信息并检查安装说明。
set "incomplete=1"
:done
if not defined quiet pause
popd
if defined incomplete exit /b 2
if defined skipped exit /b 3
exit /b 0
