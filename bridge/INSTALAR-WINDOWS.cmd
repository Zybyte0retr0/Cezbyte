@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Instale Node.js 18 ou superior. & pause & exit /b 1)
node "%~dp0server.cjs" --setup || (pause & exit /b 1)
where claude >nul 2>&1 || (echo Claude Code CLI nao encontrado. Instale o CLI antes de registrar o MCP. & pause & exit /b 1)
call claude mcp add --transport stdio cezbyte -- node "%~dp0server.cjs"
if errorlevel 1 echo Nao foi possivel registrar. Confira claude mcp list. Se ja existir, remova o registro antigo e tente novamente.
echo Abra uma nova sessao do Claude Code e conecte o painel Cezbyte usando o token acima.
pause
