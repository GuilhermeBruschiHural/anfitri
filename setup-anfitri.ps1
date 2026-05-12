# Anfitri - Setup de estrutura de pastas e organização de arquivos
# Roda na raiz da pasta Anfitri (onde estão os arquivos soltos)
# 
# COMO USAR:
# 1. Abra PowerShell
# 2. Navegue até a pasta Anfitri: cd C:\Users\SEU_USER\Desktop\Anfitri
# 3. Execute: .\setup-anfitri.ps1
# 
# Se der erro de execução, rode primeiro:
# Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "  Anfitri - Setup de Estrutura" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Verifica se está na pasta certa
if (-not (Test-Path "CLAUDE.md")) {
    Write-Host "ERRO: CLAUDE.md não encontrado nesta pasta." -ForegroundColor Red
    Write-Host "Rode este script de dentro da pasta Anfitri." -ForegroundColor Red
    exit 1
}

Write-Host "Criando estrutura de pastas..." -ForegroundColor Yellow

# ============================================================
# APPS - aplicações principais
# ============================================================
$appsWebDirs = @(
    "apps\web\src\app\api",
    "apps\web\src\app\(public)",
    "apps\web\src\app\(auth)",
    "apps\web\src\app\(app)",
    "apps\web\src\components",
    "apps\web\src\lib",
    "apps\web\src\hooks",
    "apps\web\src\types",
    "apps\web\src\styles",
    "apps\web\public",
    "apps\web\test"
)

$appsApiDirs = @(
    "apps\api\src\modules\auth",
    "apps\api\src\modules\organization",
    "apps\api\src\modules\user",
    "apps\api\src\modules\broker",
    "apps\api\src\modules\property",
    "apps\api\src\modules\lead",
    "apps\api\src\modules\conversation",
    "apps\api\src\modules\whatsapp",
    "apps\api\src\modules\ai",
    "apps\api\src\modules\calendar",
    "apps\api\src\modules\visit",
    "apps\api\src\modules\import",
    "apps\api\src\modules\billing",
    "apps\api\src\modules\lgpd",
    "apps\api\src\modules\notification",
    "apps\api\src\common\guards",
    "apps\api\src\common\interceptors",
    "apps\api\src\common\filters",
    "apps\api\src\common\decorators",
    "apps\api\src\common\pipes",
    "apps\api\src\common\utils",
    "apps\api\src\config",
    "apps\api\src\types",
    "apps\api\test"
)

# ============================================================
# PACKAGES - bibliotecas compartilhadas
# ============================================================
$packagesDirs = @(
    "packages\database\prisma\migrations",
    "packages\database\src",
    "packages\database\seed",
    "packages\shared\src\types",
    "packages\shared\src\validators",
    "packages\shared\src\constants",
    "packages\shared\src\utils",
    "packages\ai\src\agent",
    "packages\ai\src\prompts",
    "packages\ai\src\tools",
    "packages\ai\src\memory",
    "packages\ai\src\guardrails",
    "packages\ai\test-cases",
    "packages\ai\evaluations",
    "packages\whatsapp\src\client",
    "packages\whatsapp\src\webhook",
    "packages\whatsapp\src\templates",
    "packages\whatsapp\src\types",
    "packages\whatsapp\test"
)

# ============================================================
# INFRA
# ============================================================
$infraDirs = @(
    "infra\docker",
    "infra\scripts\deploy",
    "infra\scripts\backup",
    "infra\scripts\maintenance",
    "infra\terraform",
    "infra\monitoring"
)

# ============================================================
# DOCS
# ============================================================
$docsDirs = @(
    "docs\pending-validation",
    "docs\validated",
    "docs\handoffs",
    "docs\decisions",
    "docs\qa-reports",
    "docs\security-reports",
    "docs\ai-validation-reports",
    "docs\runbooks",
    "docs\legal",
    "docs\assets"
)

# ============================================================
# GITHUB
# ============================================================
$githubDirs = @(
    ".github\workflows",
    ".github\ISSUE_TEMPLATE",
    ".github\PULL_REQUEST_TEMPLATE"
)

# ============================================================
# VSCODE
# ============================================================
$vscodeDirs = @(
    ".vscode"
)

# Criar todas as pastas
$allDirs = $appsWebDirs + $appsApiDirs + $packagesDirs + $infraDirs + $docsDirs + $githubDirs + $vscodeDirs

foreach ($dir in $allDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        Write-Host "  Criada: $dir" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "Renomeando arquivos sem extensão..." -ForegroundColor Yellow

# Renomear package -> package.json
if ((Test-Path "package") -and (-not (Test-Path "package.json"))) {
    Rename-Item -Path "package" -NewName "package.json"
    Write-Host "  Renomeado: package -> package.json" -ForegroundColor Gray
}

# Renomear turbo -> turbo.json
if ((Test-Path "turbo") -and (-not (Test-Path "turbo.json"))) {
    Rename-Item -Path "turbo" -NewName "turbo.json"
    Write-Host "  Renomeado: turbo -> turbo.json" -ForegroundColor Gray
}

# Renomear .gitignore se vier como .gitignore.txt
if ((Test-Path ".gitignore.txt") -and (-not (Test-Path ".gitignore"))) {
    Rename-Item -Path ".gitignore.txt" -NewName ".gitignore"
    Write-Host "  Renomeado: .gitignore.txt -> .gitignore" -ForegroundColor Gray
}

# Renomear .env.example se vier como .env.example.txt
if ((Test-Path ".env.example.txt") -and (-not (Test-Path ".env.example"))) {
    Rename-Item -Path ".env.example.txt" -NewName ".env.example"
    Write-Host "  Renomeado: .env.example.txt -> .env.example" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Movendo arquivos para os locais corretos..." -ForegroundColor Yellow

# Mover docker-compose.dev.yml -> infra\docker\
if (Test-Path "docker-compose.dev.yml") {
    Move-Item -Path "docker-compose.dev.yml" -Destination "infra\docker\docker-compose.dev.yml" -Force
    Write-Host "  Movido: docker-compose.dev.yml -> infra\docker\" -ForegroundColor Gray
}

# Mover init-extensions.sql -> infra\docker\
if (Test-Path "init-extensions.sql") {
    Move-Item -Path "init-extensions.sql" -Destination "infra\docker\init-extensions.sql" -Force
    Write-Host "  Movido: init-extensions.sql -> infra\docker\" -ForegroundColor Gray
}

# Mover ci.yml -> .github\workflows\
if (Test-Path "ci.yml") {
    Move-Item -Path "ci.yml" -Destination ".github\workflows\ci.yml" -Force
    Write-Host "  Movido: ci.yml -> .github\workflows\" -ForegroundColor Gray
}

# Mover deploy.yml -> .github\workflows\
if (Test-Path "deploy.yml") {
    Move-Item -Path "deploy.yml" -Destination ".github\workflows\deploy.yml" -Force
    Write-Host "  Movido: deploy.yml -> .github\workflows\" -ForegroundColor Gray
}

# Mover schema.prisma -> packages\database\prisma\
if (Test-Path "schema.prisma") {
    Move-Item -Path "schema.prisma" -Destination "packages\database\prisma\schema.prisma" -Force
    Write-Host "  Movido: schema.prisma -> packages\database\prisma\" -ForegroundColor Gray
}

# Mover escopo-completo.md -> docs\
if (Test-Path "escopo-completo.md") {
    Move-Item -Path "escopo-completo.md" -Destination "docs\escopo-completo.md" -Force
    Write-Host "  Movido: escopo-completo.md -> docs\" -ForegroundColor Gray
}

# Mover architecture.md -> docs\
if (Test-Path "architecture.md") {
    Move-Item -Path "architecture.md" -Destination "docs\architecture.md" -Force
    Write-Host "  Movido: architecture.md -> docs\" -ForegroundColor Gray
}

# Mover plano-execucao-mes1.md -> docs\
if (Test-Path "plano-execucao-mes1.md") {
    Move-Item -Path "plano-execucao-mes1.md" -Destination "docs\plano-execucao-mes1.md" -Force
    Write-Host "  Movido: plano-execucao-mes1.md -> docs\" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Criando arquivos de docs vazios..." -ForegroundColor Yellow

$emptyDocs = @(
    "docs\INBOX.md",
    "docs\STATUS.md",
    "docs\METRICS.md",
    "docs\backlog-tecnico.md",
    "docs\runbook.md",
    "docs\legal\lgpd.md",
    "docs\legal\dpa-template.md",
    "docs\legal\termos-uso.md",
    "docs\legal\politica-privacidade.md"
)

foreach ($file in $emptyDocs) {
    if (-not (Test-Path $file)) {
        New-Item -ItemType File -Path $file -Force | Out-Null
        Write-Host "  Criado: $file" -ForegroundColor Gray
    }
}

# Criar .nvmrc com versão do Node
if (-not (Test-Path ".nvmrc")) {
    "22" | Out-File -FilePath ".nvmrc" -Encoding utf8 -NoNewline
    Write-Host "  Criado: .nvmrc (Node 22)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "==================================" -ForegroundColor Green
Write-Host "  Setup concluido com sucesso!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Green
Write-Host ""
Write-Host "Estrutura final criada. Proximos passos:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  1. Inicializar git:" -ForegroundColor White
Write-Host "     git init" -ForegroundColor Gray
Write-Host "     git add -A" -ForegroundColor Gray
Write-Host "     git commit -m `"chore: estrutura inicial do projeto`"" -ForegroundColor Gray
Write-Host ""
Write-Host "  2. Copiar .env.example para .env e preencher chaves" -ForegroundColor White
Write-Host "     Copy-Item .env.example .env" -ForegroundColor Gray
Write-Host ""
Write-Host "  3. Abrir o Claude Code na pasta e deixar ele continuar" -ForegroundColor White
Write-Host "     Ele vai ler o CLAUDE.md e seguir o plano-execucao-mes1.md" -ForegroundColor Gray
Write-Host ""
