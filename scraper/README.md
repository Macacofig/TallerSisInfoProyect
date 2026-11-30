
# ==========================================
# 1. INICIAR SERVIDOR
# ==========================================

docker compose up -d --build scraper


# ==========================================
# 2. CREAR SESION
# ==========================================

$respuesta = Invoke-RestMethod `
     -Method Post `
     -Uri "https://unihub-scraper.onrender.com/api/scraper/login"
$respuesta
$idSesion = $respuesta.idSesion
$token = $respuesta.vncToken
$url = "https://unihub-scraper.onrender.com/vnc.html?host=unihub-scraper.onrender.com&port=443&encrypt=1&path=websockify%3Ftoken%3D$token&autoconnect=true"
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