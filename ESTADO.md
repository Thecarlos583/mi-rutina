# ESTADO de mi-rutina
Actualizado: 13-nov-2026. Contexto: `%USERPROFILE%\agencia-carlos\AGENTS.md` y `contexto\personal.md`.

## Qué es
**Mi Rutina**, la app personal (PWA) de Carlos para seguir la rutina del gym desde el iPhone. Publicada en https://thecarlos583.github.io/mi-rutina/

## Cómo está hecho y cómo se publica
- HTML, CSS y JS puro, sin build. Funciona sin internet y los datos quedan solo en el teléfono (localStorage).
- La rutina vive en `js/data.js` (ejercicios, alternativas, plan A/B, sábado). Estructura completa en `README.md`.
- Publicar: subir `VERSION` en `sw.js` y hacer `git push`.

## Terminado
- Rutinas A y B con el equipo del gimnasio, registro por serie con progresión doble, abdomen el sábado, trote guiado, progreso, y organizar la semana (20-oct).

## Pendientes
1. Ajustes de uso diario que vaya pidiendo Carlos.
2. Idea de negocio: vendérsela a monitores de gimnasio (sin empezar).

## Archivos de referencia
Prompts en `agencia-carlos\claude\`: `prompt_app_rutina.md`, `prompt_correcciones_mi_rutina.md`, `prompt_semana_b_*.md`, `prompt_rutinas_completas_AB.md` y `prompt_registro_y_pierna_b.md`.

- 9-dic (seguridad 71): .gitignore ampliado. Informe: Paginas_webs/docs/seguridad.md.
