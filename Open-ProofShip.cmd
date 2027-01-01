@echo off
setlocal
pushd "%~dp0"
node bin\proofship.mjs serve --open
if errorlevel 1 pause
popd
