## Context

La captura del ERP externo muestra un riel estrecho de iconos y una vista expandida con cheurones. PeopleNet toma la organización de esos dos estados y la expresa con sus componentes, textos, fotografía, tokens e iconos propios. Playwright MCP confirmó que la navegación actual presenta tres listas estáticas y que los dos botones del formulario de acceso tienen cursor `default`.

## Goals / Non-Goals

Mejorar la orientación del usuario, facilitar la navegación y agilizar el acceso. El cambio cubre la presentación y las interacciones del frontend sobre las rutas y permisos existentes.

## Decisions

- Sidebar blanco con borde sutil en tema claro y superficie de alto contraste en tema oscuro. Conservar el lugar del control de colapso y distinguir la ruta activa con el azul PeopleNet. En riel compacto, usar nombres accesibles y ayudas visibles al enfocar. Un grupo del riel permite acceder a sus destinos desde un panel anclado con soporte de teclado.
- Vista expandida con grupos Administración y Cuenta según permisos. Usar controles semánticos con `aria-expanded`, abrir el grupo que contiene la ruta activa y conservar el foco. En móvil, presentar la navegación en un panel que cierra al elegir destino, pulsar Escape o tocar el fondo, y devuelve el foco al disparador cuando corresponde.
- Portada con una acción primaria clara para iniciar sesión, solicitud de acceso secundaria y una composición PeopleNet que explica el propósito de la plataforma. Login con formulario visible como primera tarea, fotografía de marca y textos de apoyo breves. Conservar mostrar contraseña, recuperación y solicitud de acceso.
- Aplicar cursor `pointer` y estados de interacción a controles habilitados y enlaces. Mantener el cursor de texto en campos editables. Usar transiciones breves de color y opacidad para controles y del panel en desplazamiento. Respetar `prefers-reduced-motion`.
- Inspeccionar el indicador de errores de Next en las rutas afectadas. Una sesión nueva de Playwright tuvo cero errores de consola en inicio, login y dashboard. Si aparece un aviso, corregir su causa comprobada.
- Referencias del owner para Claude en `C:/Users/Luis/Pictures/Screenshots/` con nombres `Screenshot 2026-11-23 153915.png`, `Screenshot 2026-11-23 154054.png`, `Screenshot 2026-11-23 154103.png`, `Screenshot 2026-11-24 085202.png` y `Screenshot 2026-11-24 085223.png`.

## Risks / Trade-offs

El riel compacto necesita una ruta de acceso por teclado a los destinos de cada grupo. La selección y el foco se comprueban al navegar, al cerrar un menú y al cambiar de ancho.
