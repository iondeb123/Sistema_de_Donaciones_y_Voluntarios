# Guía de demostración: Beneficiarios y ayudas

**Duración sugerida:** 8–12 minutos.  
**Ruta:** `/beneficios`  
**Objetivo:** comprobar en una sola demostración que funcionan el registro de ficha, la solicitud, los adjuntos, la evaluación, el apoyo, la entrega y sus evidencias.

## Preparación

1. Inicia los servicios desde la raíz del proyecto:

   ```bash
   docker compose up -d
   ```

2. Abre `http://localhost:5173/beneficios` e inicia sesión como administrador. Para la instalación de prueba del proyecto se puede usar `carla.admin@donacionesbo.org`; la contraseña de prueba documentada es `Passw123`.
3. Ten preparados tres archivos pequeños y válidos: una foto JPG/PNG de perfil, una imagen JPG/PNG de documento complementario y un PDF/JPG/PNG de respaldo para la solicitud.
4. Para no sobrescribir datos reales, inventa un sufijo único, por ejemplo `D2602-01`, para el documento y el correo. Usa datos ficticios y coordenadas de demostración.
5. Conviene mantener una sesión de administrador y abrir una ventana privada para iniciar sesión como el beneficiario de prueba.

> Los archivos de imagen deben pesar como máximo 5 MB. Los adjuntos de una solicitud aceptan PDF/JPG/PNG de hasta 10 MB cada uno. La fecha de solicitud y la fecha real de entrega no pueden ser futuras.

## Demostración paso a paso

### 1. Comprobar acceso y catálogos

Entra al módulo como administrador y pulsa **Actualizar** si la página ya estaba abierta.

Comprueba que aparecen las pestañas **Beneficiarios**, **Solicitudes de ayuda** y **Ayudas y entregas**, y que cargan los catálogos y las listas.

Endpoints:

- `GET /api/ayudas/acceso` → `200`, indica `admin: true`.
- `GET /api/ayudas/catalogos` → `200`, devuelve tipos de ayuda, actividades disponibles, responsables y opciones administrativas.
- `GET /api/ayudas/beneficiarios` → `200`, devuelve las fichas visibles al administrador.

### 2. Registrar un beneficiario nuevo

En **Beneficiarios**, pulsa **Registrar beneficiario** y elige **Crear una cuenta nueva**.

Completa un caso ficticio:

- Nombre: `Demo Beneficiario`.
- Correo: `demo.beneficiario+<sufijo>@ejemplo.test`.
- Contraseña inicial: por ejemplo `DemoAyuda2026` (mínimo 8 caracteres, mayúscula, minúscula y número).
- Tipo de beneficiario: Persona.
- Documento: `D2602-01` más el sufijo elegido; debe ser único.
- Dirección: domicilio ficticio para la demostración.
- Necesidad: `Apoyo alimentario de demostración`.
- Marca una ubicación en el mapa para reutilizarla como punto de entrega.
- Sube una foto de perfil JPG o PNG; es obligatoria para una cuenta nueva.
- En tipo de documento complementario, selecciona `Carnet`.
- Escribe un número complementario y carga la foto JPG/PNG del documento. Debe aparecer la vista previa.
- Como administrador, deja la ficha **Verificada** para poder aprobar la solicitud en los pasos posteriores.

Guarda y comprueba que la ficha aparece con el código `BEN-…`, estado Verificado y miniatura del documento complementario.

Endpoints esperados:

- `POST /api/ayudas/beneficiarios` → `201`, devuelve la ficha y el `id_usuario` creado.
- `GET /api/ayudas/beneficiarios` → `200`, la ficha nueva aparece en el listado.
- Si abres la ficha y guardas un cambio, `PUT /api/ayudas/beneficiarios/:id` → `200` y conserva las imágenes que no reemplazaste.

**Comprobación de error útil:** intenta guardar una cuenta nueva sin foto de perfil o repite el documento. La interfaz debe mostrar el error de validación y no crear una ficha duplicada.

### 3. Iniciar sesión como beneficiario y crear una solicitud

En una ventana privada, inicia sesión con el correo y la contraseña que acabas de registrar. Abre `/beneficios`.

Comprueba que las pestañas se llaman **Mi ficha**, **Mis solicitudes** y **Mis ayudas**. El beneficiario no debe ver controles de administración.

En **Mis solicitudes**, pulsa **Nueva solicitud** y registra:

- Tipo: Alimentaria.
- Descripción: explica una necesidad ficticia con al menos 10 caracteres.
- Prioridad: Media o Alta.
- Fecha: hoy o una fecha pasada válida.

Guarda. La solicitud debe aparecer con código `SOL-…` y estado **Pendiente**.

Endpoints esperados:

- `GET /api/ayudas/acceso` → `200`, indica `beneficiario: true`.
- `GET /api/ayudas/beneficiarios` → `200`, contiene solo su ficha.
- `GET /api/ayudas/solicitudes` → `200`, contiene solo sus solicitudes.
- `POST /api/ayudas/solicitudes` → `201`, devuelve la solicitud nueva.
- `GET /api/ayudas/solicitudes/:id` → `200`, muestra el detalle y la versión actual.

**Comprobación de permisos:** el selector no permite escoger otro beneficiario; en el backend la identidad autenticada determina el titular de la nueva solicitud.

### 4. Adjuntar y revisar documentos

Desde el detalle de la solicitud, selecciona un PDF, JPG o PNG pequeño y pulsa **Adjuntar archivos**. La lista debe mostrar nombre, tamaño y estado Pendiente.

Cierra la sesión del beneficiario o vuelve a la ventana del administrador. Busca la solicitud nueva y abre el detalle. Descarga el archivo para comprobar que es privado y accesible con autorización.

Endpoints esperados:

- `POST /api/ayudas/solicitudes/:id/adjuntos` → `201`, acepta multipart con el campo `archivos`.
- `GET /api/ayudas/solicitudes/:id` → `200`, incluye el metadato del adjunto.
- `GET /api/ayudas/adjuntos/:id` → `200`, descarga el archivo como contenido binario.

**Comprobación de validación:** el backend limita cada solicitud a cinco adjuntos; acepta PDF/JPG/PNG válidos de hasta 10 MB. No es necesario cargar deliberadamente un archivo enorme durante la presentación.

### 5. Evaluar y aprobar la solicitud

Como administrador, abre la solicitud Pendiente. Revisa y descarga el documento, cambia su revisión a **Aceptado**, marca las confirmaciones de revisión y evaluación, escribe observaciones y selecciona **Aprobar**.

Guarda la evaluación. La solicitud debe quedar **Aprobada** y mostrar el nombre del administrador, fecha y observaciones.

Endpoint esperado:

- `POST /api/ayudas/solicitudes/:id/evaluaciones` → `200`, devuelve la solicitud actualizada con su evaluación.

Para aprobar, la ficha debe estar Verificada, la cuenta Activa y cada documento adjunto debe estar Aceptado. La evaluación requiere las confirmaciones `revisada` y `evaluada`, observaciones y la versión actual de la solicitud.

**Comprobación de permisos:** desde una sesión de beneficiario no debe aparecer el formulario de evaluación; si intenta llamar la ruta directamente, debe recibir `403`.

### 6. Crear el apoyo

En la solicitud aprobada, pulsa **Asignar ayuda a una actividad**. Selecciona una actividad disponible para la solicitud y completa:

- Tipo de apoyo: `Canasta alimentaria de demostración`.
- Descripción del apoyo.
- Cantidad positiva, por ejemplo `1`.
- Unidad, por ejemplo `kit`.
- Dirección y punto de entrega en el mapa.
- Responsable activo que aparezca en el catálogo.
- Fecha programada, opcional.
- Asignación de donación: déjala vacía en esta demo para no descontar inventario.

Guarda el vínculo. Debe aparecer un apoyo `AYU-…` en estado **Pendiente**.

Endpoints esperados:

- `GET /api/ayudas/catalogos` → `200`, ofrece actividad y responsable activos.
- `POST /api/ayudas/apoyos` → `201`, crea el vínculo con la solicitud aprobada.
- `GET /api/ayudas/apoyos` → `200`, incluye el nuevo apoyo.
- `GET /api/ayudas/apoyos/:id` → `200`, incluye el detalle e historial inicial.

El backend requiere solicitud aprobada, beneficiario activo y verificado, actividad válida, responsable válido, cantidad positiva y coordenadas del lugar de entrega.

### 7. Preparar y confirmar la entrega

En el detalle del apoyo, pulsa **Preparar entrega**. El estado debe cambiar de Pendiente a **Preparada** y aparecer un evento nuevo en el historial.

Después completa la fecha real (hoy o una fecha pasada válida), marca la confirmación de entrega y, si corresponde, escribe el nombre de quien recibe. Pulsa **Confirmar entrega**. El estado debe ser **Entregada** y quedar registrada la fecha.

Endpoint esperado para cada transición:

- `PUT /api/ayudas/apoyos/:id` → `200`; usa la versión que devolvió la operación anterior.
- Primera actualización: estado `Preparada`.
- Segunda actualización: estado `Entregada`, fecha real y confirmación; la firma es opcional.

No se puede pasar directamente de Pendiente a Entregada. Una entrega confirmada no debe poder editarse ni confirmarse otra vez.

### 8. Cargar y consultar evidencia

Después de confirmar la entrega, en **Evidencias de entrega** sube una foto JPG/PNG/WebP o un PDF permitido y añade una descripción breve. La evidencia debe aparecer con autor y fecha.

Endpoints esperados:

- `POST /api/ayudas/apoyos/:id/evidencias` → `201`, multipart con `foto` y `descripcion`; solo administrador y apoyo ya Entregado.
- `GET /api/ayudas/evidencias/:id` → `200`, devuelve el archivo privado con autorización.

Como beneficiario, vuelve a iniciar sesión y abre **Mis ayudas**. Debe poder consultar el detalle, historial y evidencia de su entrega, pero no gestionar el apoyo ni cargar evidencias.

### 9. Verificación final desde la ficha

Vuelve a **Beneficiarios** como administrador y busca el beneficiario de prueba. Abre **Solicitudes y beneficios recibidos** o pulsa **Ver ayudas recibidas**.

Debe aparecer la solicitud y el apoyo como **Recibido/Entregada**. Las ayudas Pendientes o Preparadas no cuentan como recibidas.

## Matriz rápida de endpoints principales

Todas estas rutas requieren `Authorization: Bearer <token>`.

| Método y ruta | Prueba en la demo | Resultado habitual |
|---|---|---|
| `GET /api/ayudas/acceso` | Acceso admin y beneficiario | `200` |
| `GET /api/ayudas/catalogos` | Cargar opciones de los formularios | `200` |
| `GET /api/ayudas/beneficiarios` | Listar fichas según actor | `200` |
| `POST /api/ayudas/beneficiarios` | Registrar ficha y cuenta nueva | `201` |
| `PUT /api/ayudas/beneficiarios/:id` | Editar ficha | `200` |
| `GET /api/ayudas/solicitudes` | Listar solicitudes según actor | `200` |
| `POST /api/ayudas/solicitudes` | Crear solicitud propia | `201` |
| `GET /api/ayudas/solicitudes/:id` | Consultar detalle | `200` |
| `PUT /api/ayudas/solicitudes/:id` | Editar solicitud Pendiente | `200` |
| `POST /api/ayudas/solicitudes/:id/evaluaciones` | Evaluar como administrador | `200` |
| `POST /api/ayudas/solicitudes/:id/adjuntos` | Adjuntar archivos multipart | `201` |
| `GET /api/ayudas/adjuntos/:id` | Descargar documento privado | `200` |
| `GET /api/ayudas/apoyos` | Listar apoyos según actor | `200` |
| `POST /api/ayudas/apoyos` | Crear apoyo desde solicitud aprobada | `201` |
| `GET /api/ayudas/apoyos/:id` | Consultar detalle e historial | `200` |
| `PUT /api/ayudas/apoyos/:id` | Preparar o confirmar entrega | `200` |
| `POST /api/ayudas/apoyos/:id/evidencias` | Cargar evidencia tras la entrega | `201` |
| `GET /api/ayudas/evidencias/:id` | Consultar evidencia privada | `200` |

## Si algo falla

- **No aparece una actividad:** verifica que haya una actividad en estado Planificada o En curso y que no esté vinculada a otra solicitud.
- **No aparece un responsable:** el catálogo incluye administradores activos y voluntarios aprobados.
- **No permite aprobar:** comprueba que la ficha esté Verificada, la cuenta Activa y los documentos Aceptados.
- **No permite preparar o entregar:** revisa cantidad, unidad, responsable, lugar, coordenadas y versión vigente. Entrega solo después de Preparada.
- **Error al cargar imagen:** usa JPG/PNG en la ficha; máximo 5 MB. La ficha nueva requiere foto de perfil. El documento complementario es opcional, pero si se selecciona tipo y número, ambos deben completarse.
- **El beneficiario ve controles administrativos:** vuelve a cargar sesión y revisa que `/api/ayudas/acceso` devuelva `beneficiario: true` y `admin: false` para esa cuenta.

## Cierre de la demo

Puedes cerrar diciendo: “La demostración recorrió el ciclo completo. El sistema distingue una necesidad solicitada de una ayuda aprobada y de una entrega efectivamente realizada, y deja historial y evidencia para comprobar cada etapa.”
