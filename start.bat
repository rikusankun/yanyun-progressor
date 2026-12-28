@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 燕云 · 实心提升器

where node >nul 2>nul
if errorlevel 1 (
  echo 没有找到 Node.js，请先安装：https://nodejs.org
  pause
  exit /b 1
)

if not exist node_modules (
  echo 首次运行，正在安装依赖，请稍等...
  call npm install --no-audit --no-fund
)

if not exist dist (
  echo 正在打包页面...
  call npm run build
)

start "" http://localhost:3001
node server/index.js
pause
