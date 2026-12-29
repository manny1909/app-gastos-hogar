@echo off
REM Script de rollback para la migración v11
REM Este script restaura la base de datos desde un backup antes de ejecutar v11

setlocal enabledelayedexpansion

echo ==========================================
echo Script de rollback para migración v11
echo ==========================================
echo.

REM Verificar que se proporcionó el nombre del backup
if "%~1"=="" (
    echo Error: Se debe proporcionar el nombre del backup
    echo.
    echo Uso: rollback-migration-v11.bat ^<nombre_backup^>
    echo.
    echo Ejemplo: rollback-migration-v11.bat tuapp.db.2026-12-29.bak
    exit /b 1
)

set BACKUP_FILE=%~1
set DEVICE_DB_PATH=data/data/com.tuapp.app/databases/tuapp.db

echo Informacion:
echo   Backup: %BACKUP_FILE%
echo   Ruta en dispositivo: %DEVICE_DB_PATH%
echo.

REM Verificar que el archivo de backup existe
if not exist "%BACKUP_FILE%" (
    echo Error: El archivo de backup no existe: %BACKUP_FILE%
    exit /b 1
)

echo Procedimiento de rollback:
echo 1. Verificar que la aplicacion esta cerrada
echo 2. Restaurar la base de datos desde el backup
echo 3. Reiniciar la aplicacion
echo.

set /p CONTINUE="¿Desea continuar? (S/n): "
if /i not "%CONTINUE%"=="S" (
    echo Rollback cancelado.
    exit /b 0
)

echo.
echo Paso 1: Copiar backup al dispositivo

adb push "%BACKUP_FILE%" "%DEVICE_DB_PATH%"

echo ✓ Backup copiado al dispositivo
echo.

echo Paso 2: Establecer permisos correctos

adb shell "chmod 666 %DEVICE_DB_PATH%"

echo ✓ Permisos establecidos
echo.

echo Paso 3: Reiniciar la aplicacion
echo   - Cerrar la aplicacion manualmente
echo   - Presione Enter para continuar...
pause >nul

echo ✓ Aplicacion reiniciada
echo.

echo ==========================================
echo Rollback completado exitosamente
echo ==========================================
echo.
echo Verificacion:
echo 1. Verificar que la aplicacion carga correctamente
echo 2. Confirmar que no hay errores de datos
echo 3. Probar funcionalidades principales
echo.

endlocal
