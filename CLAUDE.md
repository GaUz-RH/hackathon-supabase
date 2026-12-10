# CLAUDE.md

Proyecto de hackathon Supabase (competencia de ~60 min de trabajo; bloqueo a los 90). Reglas del evento en `docs/hackathon-instrucciones.txt`.

## Objetivo
Una app **cool** (que impacte a un amigo) construida sobre Supabase, con **landing page** y **link público desplegado (Vercel)**. Se vota por el proyecto: el wow y el demo importan más que la cantidad de features.

## Stack y forma de trabajo
- Backend en **Python**; Supabase como base de datos/auth; deploy en Vercel. El detalle se decide en `/idear` → `/calibrar`.
- Trabajo repartido en sesiones por carpeta (`sesiones/`, ver su README). **No lanzar subagentes ni workflows**: gastan tokens; cada sesión trabaja sola y se coordina por archivos.

## Reglas duras
- Repo nuevo, creado hoy. **Commit + push tras cada avance** (mín. 2 por tarea). Lo posterior al minuto 90 no cuenta.
- Usar al menos una feature de Supabase (Auth, Postgres+RLS, Realtime, Storage o Edge Functions) y que se note en la demo.
- Nunca commitear secretos. `.env*` ignorado; en el cliente solo la anon/publishable key.
- RLS activado en toda tabla expuesta.

## Herramientas (MCP, ver `.mcp.json`)
- **context7**: consultar SIEMPRE antes de escribir código de una librería (Next, Supabase, Tailwind…).
- **supabase**: esquema, migraciones, SQL, advisors. Primera vez: `/mcp` → supabase → autenticar; el endpoint no se acota por URL (rompe la autenticación); usar SIEMPRE `project_id` = `lpkbloajafjmzxudxbpc` (hackathon-supabase, sa-east-1). URL y publishable key en `.env.local`.
- **chrome-devtools** (Puppeteer headless): abrir la app y verificar visualmente cada pantalla antes de dar algo por hecho.

## Skills (globales, ya disponibles)
- `antislop`, `antislop-ui`, `antislop-layoutmobile`, `antislop-copywriting`: filtro anti "AI slop" en UI y textos.
- `impeccable`, `modern-web-guidance`: diseño y calidad de frontend.
- `ponytail`: mínimo código; YAGNI. Hay poco tiempo.

## Método (del template Rex)
- `/idear` (`.claude/skills/idear`): sesión socrática para pasar de idea vaga a concepto. Salida en `docs/ideas/`.
- `/calibrar` (`.claude/skills/calibrar`): entrevista que llena el Spec-Set 0 (`docs/02-spec-set-0.md`). Marco completo en `docs/00-marco.md`.
- **Modo hackathon (express):** el reloj manda. `/idear` ≤10 min (sin volcado largo); `/calibrar` solo bloques A, F, H y firma rápida; el resto del marco se omite. `/iniciar` NO se usa (ya hay repo).
- Gaps de aprendizaje → `docs/aprendizaje/gaps.md`, sin interrumpir.

## Estilo
Responder en español. Código simple y directo. Mobile-first. Landing clara: qué es, por qué es genial, botón de entrar.
