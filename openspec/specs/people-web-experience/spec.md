# people-web-experience Specification

## Purpose

Inicio, acceso y navegación lateral de PeopleNet (PN-15): sidebar adaptable sobre rutas y permisos vigentes, portada y login con acción principal clara, estados interactivos y movimiento reducido.

## Requirements

### Requirement: Navegación lateral adaptable

La navegación SHALL presentar un sidebar blanco en tema claro, con riel de iconos en modo compacto y grupos desplegables en modo expandido. Los destinos SHALL respetar los permisos actuales y la ruta activa SHALL identificarse visual y semánticamente.

#### Scenario: Desplegar un grupo con teclado

- **WHEN** un usuario enfoca Administración y pulsa Enter
- **THEN** puede enfocar sus destinos autorizados y el disparador refleja el estado expandido

#### Scenario: Acceder a un grupo desde el riel

- **WHEN** un usuario activa un icono de grupo en el riel compacto
- **THEN** accede a sus destinos con teclado o puntero y puede cerrar el panel con Escape

#### Scenario: Abrir navegación móvil

- **WHEN** un usuario abre la navegación en un teléfono y elige un destino
- **THEN** el panel se cierra y la ruta correspondiente se muestra sin desborde horizontal

### Requirement: Acceso claro y estados interactivos

Inicio y login SHALL destacar la acción principal y conservar el acceso a recuperación y solicitud de cuenta. Los enlaces y botones habilitados SHALL mostrar cursor de puntero, y las transiciones SHALL respetar la preferencia de movimiento reducido.

#### Scenario: Iniciar sesión desde la portada

- **WHEN** el usuario elige Iniciar sesión y envía credenciales válidas
- **THEN** ingresa al dashboard y el formulario dispone de recuperación y revelado de contraseña

#### Scenario: Preferir movimiento reducido

- **WHEN** el navegador emula `prefers-reduced-motion: reduce`
- **THEN** el menú y el formulario conservan todos sus controles y estados sin animaciones de desplazamiento
