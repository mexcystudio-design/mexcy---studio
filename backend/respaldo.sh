#!/usr/bin/env bash
# Respaldo de las tablas de MEXCY (ejecutar semanalmente desde un equipo de confianza).
# Requiere: pg_dump y la cadena de conexión de Supabase en SUPABASE_DB_URL (Project Settings > Database).
set -euo pipefail
: "${SUPABASE_DB_URL:?Define SUPABASE_DB_URL}"
f="mexcy-respaldo-$(date +%Y%m%d).sql"
pg_dump "$SUPABASE_DB_URL" --table=public.solicitudes --table=public.aceptaciones --table=public.bitacora --data-only --column-inserts > "$f"
gzip "$f" && echo "Respaldo creado: $f.gz  (guárdalo cifrado; contiene datos personales)"
