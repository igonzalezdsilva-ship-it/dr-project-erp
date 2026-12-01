# Guía de Despliegue: Render + GitHub + Supabase

Guía paso a paso para poner **Dr Project** en producción con actualizaciones automáticas desde tu equipo local (`git push` → Render) y persistencia en la nube con **Supabase (PostgreSQL + Storage)**.

---

## Paso 1: Configurar Supabase (Base de Datos + Storage)

1. Crea un proyecto nuevo en [supabase.com](https://supabase.com).
2. En el menú izquierdo, entra a **SQL Editor → New query**:
   - Copia y pega todo el contenido de `supabase/schema.sql` y haz clic en **Run**.
   - Esto crea las 7 tablas multi-tenant, las políticas de seguridad **RLS** y el bucket **`project-assets`** en Storage.
3. Abre una nueva consulta en **SQL Editor**:
   - Copia y pega todo el contenido de `supabase/seed.sql` y haz clic en **Run**.
   - Esto precarga tu cuenta `SuperAdmin` (**David González** — `i.gonzalez.dsilva@gmail.com`) y las 2 empresas iniciales.
4. Ve a **Project Settings → API** y copia estos 3 valores (los pegarás en Render en el Paso 3):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY`

---

## Paso 2: Subir el repositorio a GitHub

Desde tu terminal en la carpeta del proyecto:

```bash
git push -u origin main
```

- **Username:** `igonzalezdsilva-ship-it`
- **Password:** tu Personal Access Token (PAT) de GitHub con permiso `repo`.

---

## Paso 3: Desplegar en Render (Auto-Deploy desde GitHub)

Tienes 2 formas en [dashboard.render.com](https://dashboard.render.com):

### Opción rápida (usando `render.yaml`)
1. Haz clic en **New + → Blueprint**.
2. Selecciona el repositorio **`igonzalezdsilva-ship-it/dr-project-erp`** (rama `main`).
3. Render leerá automáticamente `render.yaml` (`buildCommand`, `startCommand`, `healthCheckPath: /project/login` y `autoDeploy: true`).
4. Completa las 3 variables de Supabase que pide el formulario:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Ajusta `NEXT_PUBLIC_APP_URL`:
   - Si usarás el dominio principal con proxy: `https://doctorpyme.co/project`
   - Si usarás la URL directa de Render: `https://dr-project-erp.onrender.com/project`
6. Haz clic en **Apply** y espera ~2–3 minutos a que finalice el primer build.

### Verificación en producción
1. Abre `https://tu-url/project/login` (si abres la raíz `/`, redirige automáticamente a `/project`).
2. Inicia sesión como **David González** (`david.gonzalez` o `i.gonzalez.dsilva@gmail.com` / `SuperAdmin2026*`).
3. En `/project/superadmin`, verifica que aparezca la insignia verde **`Modo: Supabase Producción`** junto al título.

---

## Paso 4: Flujo diario de actualización (Local → Render)

Cada vez que hagas cambios o mejoras en tu equipo local:

```bash
git add .
git commit -m "Descripción del cambio"
git push
```

Render detectará el `push` en la rama `main` y desplegará la nueva versión automáticamente sin perder ningún dato ni archivo (porque todo vive en Supabase).
