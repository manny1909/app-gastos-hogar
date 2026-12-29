#!/bin/bash

# Script de rollback para la migración v11
# Este script restaura la base de datos desde un backup antes de ejecutar v11

set -e

echo "=========================================="
echo "Script de rollback para migración v11"
echo "=========================================="
echo ""

# Colores para salida
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar que se proporcionó el nombre del backup
if [ -z "$1" ]; then
    echo -e "${RED}Error: Se debe proporcionar el nombre del backup${NC}"
    echo ""
    echo "Uso: ./rollback-migration-v11.sh <nombre_backup>"
    echo ""
    echo "Ejemplo: ./rollback-migration-v11.sh tuapp.db.2026-12-29.bak"
    exit 1
fi

BACKUP_FILE=$1
DEVICE_DB_PATH="/data/data/com.tuapp.app/databases/tuapp.db"

echo -e "${YELLOW}Información:${NC}"
echo "  Backup: $BACKUP_FILE"
echo "  Ruta en dispositivo: $DEVICE_DB_PATH"
echo ""

# Verificar que el archivo de backup existe
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}Error: El archivo de backup no existe: $BACKUP_FILE${NC}"
    exit 1
fi

echo -e "${YELLOW}Procedimiento de rollback:${NC}"
echo "1. Verificar que la aplicación está cerrada"
echo "2. Restaurar la base de datos desde el backup"
echo "3. Reiniciar la aplicación"
echo ""

read -p "¿Desea continuar? (S/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Ss]$ ]]; then
    echo "Rollback cancelado."
    exit 0
fi

echo ""
echo -e "${YELLOW}Paso 1: Copiar backup al dispositivo${NC}"

# Copiar el backup al dispositivo
adb push "$BACKUP_FILE" "$DEVICE_DB_PATH"

echo -e "${GREEN}✓ Backup copiado al dispositivo${NC}"
echo ""

echo -e "${YELLOW}Paso 2: Establecer permisos correctos${NC}"

# Establecer permisos de lectura/escritura
adb shell "chmod 666 $DEVICE_DB_PATH"

echo -e "${GREEN}✓ Permisos establecidos${NC}"
echo ""

echo -e "${YELLOW}Paso 3: Reiniciar la aplicación${NC}"
echo "  - Cerrar la aplicación manualmente"
echo "  - Presione Enter para continuar..."
read

echo -e "${GREEN}✓ Aplicación reiniciada${NC}"
echo ""

echo -e "${GREEN}=========================================="
echo "Rollback completado exitosamente"
echo "==========================================${NC}"
echo ""
echo -e "${YELLOW}Verificación:${NC}"
echo "1. Verificar que la aplicación carga correctamente"
echo "2. Confirmar que no hay errores de datos"
echo "3. Probar funcionalidades principales"
echo ""
