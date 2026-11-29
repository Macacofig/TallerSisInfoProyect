
# ==========================================
# 1. INICIAR SERVIDOR
# ==========================================

docker compose up -d --build scraper


# ==========================================
# 2. CREAR SESION
# ==========================================

$respuesta = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:3001/api/scraper/login"

$idSesion = $respuesta.idSesion
$token = $respuesta.vncToken

$url = "http://localhost:6080/vnc.html?host=localhost&port=6080&path=websockify%3Ftoken%3D$token&autoconnect=true"

Start-Process $url

remoto

$respuesta = Invoke-RestMethod `
    -Method Post `
    -Uri "http://localhost:10000/api/scraper/login"

$idSesion = $respuesta.idSesion
$token = $respuesta.vncToken

Write-Host "ID SESION: $idSesion"

$url = "http://localhost:10000/vnc.html?host=localhost&port=10000&path=websockify%3Ftoken%3D$token&autoconnect=true"

Start-Process $url

# ==========================================
# 3. Ver estado
# ==========================================

    $estado = Invoke-RestMethod `
        -Method Get `
        -Uri "http://localhost:3001/api/scraper/login/$idSesion/estado"
    $estado

    remoto

    $estado = Invoke-RestMethod `
        -Method Get `
        -Uri "http://localhost:10000/api/scraper/login/$idSesion/estado"

    $estado

# ==========================================
# 4. OBTENER PROGRAMAS Y PERIODOS
# ==========================================

    $filtrosIniciales = Invoke-RestMethod `
        -Method Get `
        -Uri "http://localhost:3001/api/scraper/sesiones/$idSesion/filtros"

    $filtrosIniciales | Format-List *

    remoto

    $filtrosIniciales = Invoke-RestMethod `
        -Method Get `
        -Uri "http://localhost:10000/api/scraper/sesiones/$idSesion/filtros"

    $filtrosIniciales | Format-List *

# ==========================================
# 5. OBTENER CARRERAS
# ==========================================

    $seleccion = @{
        programa = "ACADEMICO"
        periodo = "[2-2026-FEES] SEMESTRE SEGUNDO DEL 2026 FEES"
    } | ConvertTo-Json

    $carreras = Invoke-RestMethod `
        -Method Post `
        -Uri "http://localhost:3001/api/scraper/sesiones/$idSesion/filtros/carreras" `
        -ContentType "application/json" `
        -Body $seleccion

    $carreras.carreras

    remoto

    $seleccion = @{
        programa = "ACADEMICO"
        periodo = "[2-2026-FEES] SEMESTRE SEGUNDO DEL 2026 FEES"
    } | ConvertTo-Json

    $carreras = Invoke-RestMethod `
        -Method Post `
        -Uri "http://localhost:10000/api/scraper/sesiones/$idSesion/filtros/carreras" `
        -ContentType "application/json" `
        -Body $seleccion

    $carreras.carreras

# ==========================================
# 6. EXTRAER MATERIAS
# ==========================================

    $filtros = @{
        programa = "ACADEMICO"
        periodo = "[2-2026-FEES] SEMESTRE SEGUNDO DEL 2026 FEES"
        carrera = "[IDI] IDIOMAS (FEES)"
    } | ConvertTo-Json

    $resultado = Invoke-RestMethod `
        -Method Post `
        -Uri "http://localhost:3001/api/scraper/sesiones/$idSesion/extraer" `
        -ContentType "application/json" `
        -Body $filtros

    remoto

    $filtros = @{
        programa = "ACADEMICO"
        periodo = "[2-2026-FEES] SEMESTRE SEGUNDO DEL 2026 FEES"
        carrera = "[IDI] IDIOMAS (FEES)"
    } | ConvertTo-Json

    $resultado = Invoke-RestMethod `
        -Method Post `
        -Uri "http://localhost:10000/api/scraper/sesiones/$idSesion/extraer" `
        -ContentType "application/json" `
        -Body $filtros

    $resultado