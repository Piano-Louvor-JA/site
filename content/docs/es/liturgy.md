---
title: 'Orden del culto (Liturgia)'
description: 'Arma el orden del culto en la Liturgia de PIANO LouvorJA: categorías, elementos, horarios, notas, proyección, programados, importación y recuperación.'
nav_order: 15
platform: windows
reviewed_at: 2026-12-31
toc: true
translation_review: pending-native
---

# Orden del culto (Liturgia)

La pantalla **Liturgia** organiza el orden del culto y ejecuta cada momento a su hora. Todo se guarda automáticamente en la computadora.

## ¿Cómo armar el orden del culto?

1. Elige el día en las pestañas, o **Personalizada** para un culto especial (créalo con **Nueva liturgia personalizada**).
2. Haz clic en **Añadir Categoría/Separador** para crear los bloques del culto, en el orden en que ocurren.
3. Dentro de cada bloque, usa **Añadir sub-elemento**.
4. Arrastra por el asa para reordenar.

Si el día está vacío y otro día tiene elementos, **Clonar Liturgia** copia esa programación.

<img src="/img/docs-liturgy/liturgy-visao-geral.png" alt="Liturgia del Culto" width="1280" height="800" loading="lazy">

### Nueva Categoría/Separador

<img src="/img/docs-liturgy/liturgy-categoria.png" alt="Nueva Categoría/Separador" width="1280" height="800" loading="lazy">

## ¿Qué elementos puedo agregar?

| Grupo             | Tipos                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Básicos           | **Categoría/Separador**, **Música**, **Playlist**, **Elementos Programados**, **Anotaciones** |
| Medios internos   | **Audio**, **Videos**, **Imágenes**, **PDFs**, **Presentaciones PPT**, **Otros**              |
| Enlaces           | **YouTube/Vimeo/Otros**, **Sitios/Redes Sociales**                                            |
| Recursos internos | **Fondo Musical**, **Temporizadores**, **Escuela Sabática**, **Anuncios y Presentaciones**    |

Al añadir o editar un elemento de **Música**, el botón **Importar .slja** de la ventana del elemento importa un archivo `.slja`. En la app de escritorio también puedes arrastrar archivos de la computadora a la pantalla.

<img src="/img/docs-liturgy/liturgy-itens.png" alt="Añadir Sub-elemento" width="1280" height="800" loading="lazy">

## ¿Cómo controlar los horarios?

- Cada categoría puede tener **Hora de Inicio** y **Hora de finalización**.
- En el panel **Resumen del Evento**, define **Inicio Real** y **Hora Final**; la app muestra **Fin Estimado**.
- Usa **Iniciar cuenta regresiva** y **Detener cuenta** para la cuenta regresiva.

<img src="/img/docs-liturgy/liturgy-horarios.png" alt="Resumen del Evento" width="1280" height="800" loading="lazy">

## ¿Dónde escribir notas?

- En el elemento: el campo **Anotaciones y Detalles**.
- En el día: **Notas Generales del Día**, en el panel lateral, para el equipo.

<img src="/img/docs-liturgy/liturgy-aviso.png" alt="Notas Generales del Día" width="1280" height="800" loading="lazy">

## ¿Cómo ejecutar y proyectar?

1. Usa los botones del elemento. En músicas: **Cantado**, **Pista**, **Sin audio** y **Letra**.
2. Para mostrar videos, imágenes, PDF o sitios en las pantallas extendidas, haz clic en el botón del elemento; si la ventana de control se abre sin proyectar, haz clic en el botón naranja con una flecha. Las presentaciones se abren ya proyectadas o, si hay otro programa de presentaciones elegido, en ese programa. Con un reproductor de video externo elegido, los videos del equipo se abren en él, sin la ventana de control.
3. Un elemento concluido (por lo general, en cuanto se abre) tiene desactivados los botones de abrir. Para usarlo de nuevo, elige **Marcar como pendiente**.

Prueba pantallas, audio y archivos antes del culto. Los videos y sitios en línea necesitan internet, salvo videos ya descargados.

### Proyectar anotación

<img src="/img/docs-liturgy/liturgy-projetar.png" alt="Proyectar anotación" width="1280" height="800" loading="lazy">

### Abrir control de imágenes

<img src="/img/docs-liturgy/liturgy-controle.png" alt="Abrir control de imágenes" width="1280" height="800" loading="lazy">

### Marcar como completado

<img src="/img/docs-liturgy/liturgy-concluir.png" alt="Marcar como completado" width="1280" height="800" loading="lazy">

## ¿Cómo usar elementos programados?

1. Abre **Elementos agendados** y crea una **Nueva programación**.
2. Registra el contenido de cada fecha, o usa **Pegar trimestre**. **Provad y Ved (descargar trimestre)** descarga los videos de Probad y Ved (requiere internet).
3. En la liturgia, agrega un elemento **Elementos Programados**: el contenido de la fecha se elige automáticamente.

<img src="/img/docs-liturgy/liturgy-agendados.png" alt="Elementos agendados" width="1280" height="800" loading="lazy">

## ¿Cómo importar y exportar?

- **Exportar liturgia** guarda la semana (días, liturgias sueltas y notas) en un archivo `.json`. Los archivos multimedia de la computadora no se incluyen.
- **Importar liturgia** abre ese `.json`. Si ya hay elementos, elige **Reemplazar** o **Agregar**.
- **Importar .ja** trae la liturgia del LouvorJA antiguo (archivo `.ja`). Con elementos repetidos, elige **Sobrescribir días** o **Mantener y agregar nuevos**.
- **Importar ítems agendados** lee los archivos XML de elementos programados del LouvorJA antiguo: primero el de categorías y luego el de elementos.

<img src="/img/docs-liturgy/liturgy-importar.png" alt="Importar liturgia" width="1280" height="800" loading="lazy">

## ¿Cómo ganar espacio en la pantalla?

El panel lateral (resumen, horarios y notas) empieza oculto. Usa el botón de flecha en el lateral: **Mostrar resumen y notas** abre el panel y **Ocultar resumen y notas** lo esconde. La app recuerda tu elección.

<img src="/img/docs-liturgy/liturgy-painel.png" alt="Mostrar resumen y notas" width="1280" height="800" loading="lazy">

## Atajos de teclado

| ⌨            | Liturgia del Culto                              |
| ------------ | ----------------------------------------------- |
| `Ctrl+4`     | Liturgia del Culto                              |
| `Esc`        | ESC termina la proyección                       |
| `Ctrl+Alt+P` | Ctrl+Alt+P alterna con la pantalla del operador |

## ¿Y si algo sale mal?

- Pantalla con **Liturgia vacía**: revisa el día elegido y agrega primero una **Categoría/Separador**.
- Para evitar cambios durante el culto, usa **Bloquear edición y eliminaciones**; **Desbloquear edición y eliminaciones** lo libera.
- Quitar un elemento y **Borrar liturgia** piden confirmación y no se pueden deshacer. Exporta una copia antes de grandes cambios.
- Archivo no encontrado (liturgia de otra computadora): edita el elemento y selecciona el archivo de nuevo.

### Bloquear edición y eliminaciones

<img src="/img/docs-liturgy/liturgy-bloquear.png" alt="Bloquear edición y eliminaciones" width="1280" height="800" loading="lazy">

### Borrar liturgia

<img src="/img/docs-liturgy/liturgy-apagar.png" alt="Borrar liturgia" width="1280" height="800" loading="lazy">
