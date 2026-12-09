-- MEXCY STUDIO · Esquema de Supabase (PostgreSQL) para solicitudes y registro de aceptaciones
-- Ejecutar en Supabase > SQL Editor. Las tablas NO son accesibles desde el navegador (RLS sin políticas);
-- solo la función del servidor, con la clave service_role guardada en variables de entorno, puede insertar.
create extension if not exists pgcrypto;

create table if not exists public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null,
  form_id text not null,
  recibido_en timestamptz not null default now(),
  nombre text not null, correo text not null, whatsapp text, marca text, ubicacion text,
  servicios text[] not null, descripcion text not null, objetivos text, presupuesto text, inicio text, referencias text,
  marketing boolean not null default false,
  ip_hash text, user_agent text, origen text,
  estado_correo text not null default 'pendiente' check (estado_correo in ('pendiente','enviado','fallido'))
);
create index if not exists solicitudes_ip_reciente on public.solicitudes (ip_hash, recibido_en);

-- Evidencia de aceptación: una fila por envío, inmutable. Conserva quién, cuándo, qué texto exacto y qué versión.
create table if not exists public.aceptaciones (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null,
  form_id text not null,
  registrado_en timestamptz not null default now(),       -- hora del servidor (fuente confiable)
  cliente_fecha timestamptz, cliente_zona text,            -- hora y zona horaria reportadas por el navegador
  titular_nombre text not null, titular_correo text not null,
  terminos_version text not null, terminos_aceptado boolean not null, terminos_texto text not null,
  privacidad_version text not null, privacidad_aceptado boolean not null, privacidad_texto text not null,
  comunicaciones_aceptado boolean not null, comunicaciones_texto text not null,
  documentos_mostrados jsonb not null,
  origen text, ip_hash text, user_agent text
);

create table if not exists public.bitacora (
  id bigserial primary key,
  ocurrido_en timestamptz not null default now(),
  evento text not null, request_id uuid, detalle jsonb
);

alter table public.solicitudes enable row level security;
alter table public.aceptaciones enable row level security;
alter table public.bitacora enable row level security;
revoke all on public.solicitudes, public.aceptaciones, public.bitacora from anon, authenticated;

-- Inmutabilidad: nadie puede editar aceptaciones ni bitácora. El borrado solo se permite al vencer el plazo de conservación.
-- AJUSTAR el plazo con asesoría jurídica (PENDIENTE DE VALIDACIÓN). Valor provisional: 10 años.
create or replace function public.proteger_registro() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then raise exception 'Registro inmutable: % no se puede modificar', tg_table_name; end if;
  if tg_op = 'DELETE' then
    if coalesce(to_jsonb(old)->>'registrado_en', to_jsonb(old)->>'ocurrido_en')::timestamptz < now() - interval '10 years' then return old; end if;
    raise exception 'Registro inmutable: % no se puede borrar antes del plazo de conservación', tg_table_name;
  end if;
  return null;
end $$;
drop trigger if exists aceptaciones_inmutables on public.aceptaciones;
create trigger aceptaciones_inmutables before update or delete on public.aceptaciones for each row execute function public.proteger_registro();
drop trigger if exists bitacora_inmutable on public.bitacora;
create trigger bitacora_inmutable before update or delete on public.bitacora for each row execute function public.proteger_registro();

-- En solicitudes solo puede cambiar el estado del correo.
create or replace function public.solo_estado_correo() returns trigger language plpgsql as $$
begin
  if (to_jsonb(new) - 'estado_correo') is distinct from (to_jsonb(old) - 'estado_correo') then
    raise exception 'Solo se puede actualizar estado_correo';
  end if; return new;
end $$;
drop trigger if exists solicitudes_estado on public.solicitudes;
create trigger solicitudes_estado before update on public.solicitudes for each row execute function public.solo_estado_correo();

-- Conservación de solicitudes no convertidas (12 meses, PENDIENTE DE VALIDACIÓN). Ejecutar periódicamente:
--   delete from public.solicitudes where recibido_en < now() - interval '12 months';
-- La evidencia de aceptación se conserva aparte (no depende de esta tabla).

-- Consulta de evidencia: ¿quién aceptó qué versión y cuándo?
--   select registrado_en, cliente_zona, titular_nombre, titular_correo, terminos_version, privacidad_version, comunicaciones_aceptado
--   from public.aceptaciones where titular_correo = 'persona@correo.com' order by registrado_en desc;
