# Diseño: navegación de rutinas E6-05

## Intención

Conectar las vistas existentes de listado y detalle de rutinas al registro central de rutas. El entrenador debe ver exclusivamente programas para los que el backend confirma una autorización activa y poder abrir una rutina desde el listado.

## Objetivos

- `/routines` muestra el listado real y queda sujeto a rol `trainer` y capacidad global `can_generate` o `can_validate`.
- `/routines/:id` muestra detalle, queda fuera del menú y exige rol `trainer` y capacidad global `can_generate`.
- El detalle permite volver a `/routines`; identificadores inválidos y rutinas inexistentes muestran estado no encontrado.
- El backend permanece como autoridad para validar la autorización activa del entrenador en el programa concreto.

## No objetivos y restricciones

- No crear otro router o menú ni alterar entradas no relacionadas.
- No inferir rol de `can_validate`, ni tratar capacidades globales como permisos por programa.
- No consultar el catálogo global ni el endpoint administrativo de autorizaciones para poblar el selector.
- No revelar datos de programas no autorizados ni cambiar los contratos existentes de consulta de rutinas.

## Contrato nuevo aprobado

`GET /training-programs/authorized` requiere autenticación de entrenador y responde una lista de objetos `{ "id_workout_program": 12, "name": "Fuerza" }`. Solo incluye programas con una autorización activa del entrenador a la fecha actual, independientemente de si esa autorización permite generación, validación o ambas. El backend determina la lista; no se filtran programas globales en el cliente.

El backend seguirá verificando individualmente:

- Listado: actor entrenador y autorización activa en el programa solicitado.
- Detalle: autorización efectiva `can_generate` en el programa al que pertenece la rutina.

Las capacidades de la sesión son agregadas globalmente y solo se usan para la visibilidad preliminar de rutas; no sustituyen estas comprobaciones.

## Enfoques considerados

1. **Contrato específico de programas autorizados y guardas separadas (elegido):** fuente mínima y filtrada para el selector, autorización concreta en backend. Mantiene seguridad y evita enumeración.
2. **Usar `GET /training-programs`:** descartado porque devuelve catálogo global y podría exponer programas no autorizados.
3. **Dejar opciones vacías o probar programas hasta recibir 403:** descartado porque inutiliza el listado o hace enumeración masiva.

## Decisiones de implementación

- Añadir una consulta backend dedicada a programas autorizados activos, basada en la tabla de autorizaciones y el catálogo de programas.
- Añadir el contrato a la API de rutinas real y mock, con un hook TanStack Query.
- El contenedor del listado consume programas autorizados y navega al detalle mediante React Router.
- Resolver `:id` desde parámetros de ruta; el hook existente permanece deshabilitado ante IDs inválidos.
- Mantener manejo genérico de 403 y errores del detalle para no revelar información protegida.

## Verificación

Pruebas de backend cubrirán rol, autorización activa/expirada y respuesta limitada a ID/nombre. Pruebas frontend cubrirán endpoint/hook, definición centralizada y ocultación en menú, acceso de entrenador con generación/validación por separado, bloqueo de otros roles, navegación listado-detalle-retorno e ID inválido.
