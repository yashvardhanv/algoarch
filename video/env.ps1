# Sets up the video tools for the current PowerShell session. Run once per session:   . .\video\env.ps1
# (the leading dot matters). Paths are the ones documented in docs/video/benchmark-results.md; change them if you moved a tool.
$env:PATH = "C:\node22;C:\ffmpeg-n9.1-latest-win64-gpl-shared-9.1\bin;$env:PATH"             # Node 22 for HyperFrames, ffmpeg and ffprobe
$env:HYPERFRAMES_PYTHON = (Join-Path $PSScriptRoot '.venv-tts\Scripts\python.exe')           # Kokoro text-to-speech (kokoro-onnx, soundfile)
$env:HYPERFRAMES_WHISPER_PATH = 'C:\whisper-cpp\Release\whisper-cli.exe'                      # prebuilt whisper.cpp (v1.9.2 whisper-bin-x64.zip)
Write-Host "video environment ready: node $(node --version)"
