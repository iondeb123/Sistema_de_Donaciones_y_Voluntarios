# Revisión detallada de `/beneficios`

**Objetivo:** revisar las pestañas, tarjetas, formularios, permisos y endpoints del módulo de Beneficiarios y Ayudas.  
**Duración sugerida:** 12–18 minutos.  
**URL de la interfaz:** `http://localhost:5173/beneficios`  
**API del módulo:** `/api/ayudas`.

## Alcance de la revisión

La interfaz contiene cinco pestañas para Administración:

1. **Beneficiarios**: fichas, búsqueda, filtros y acciones por persona.
2. **Solicitudes de ayuda**: creación, adjuntos, evaluación y asignación posterior.
3. **Ayudas y entregas**: recursos, actividad, preparación, confirmación y evidencia.
4. **Historial**: eventos de fichas, solicitudes, adjuntos, evaluaciones y apoyos.
5. **Incidencias**: registro confidencial, revisión y restricción administrativa.

El beneficiario ve cuatro pestañas: **Mi ficha**, **Mis solicitudes**, **Mis ayudas** e **Historial**. No ve **Incidencias** ni las acciones administrativas de evaluación, asignación o entrega.

El recorrido recomendado usa lecturas y apertura de formularios sin guardarlos. Las acciones de guardar, evaluar, preparar, entregar, adjuntar evidencia o aplicar restricciones modifican datos y solo deben ejecutarse con autorización. Para probar esas mutaciones, es preferible una base efímera como la utilizada por `backend/tests/ayudas.integration.cjs`.

## Preparación

1. Inicia los servicios:

	```bash
	docker compose up -d
	```

2. Abre `http://localhost:5173/beneficios`.
3. Para inspección administrativa usa la cuenta de demostración habilitada en el entorno. En el fixture del proyecto es `carla.admin@donacionesbo.org`.
4. Usa una segunda sesión o ventana privada para revisar lo que ve un beneficiario. No alternes cuentas si el navegador comparte el almacenamiento local; volver a iniciar sesión puede reemplazar la sesión de las otras páginas.
5. No expongas documentos reales durante una presentación pública. Usa casos ficticios o archivos preparados para la demo.

## 1. Entrada, resumen y permisos

**En pantalla:** observa las tarjetas de resumen y el grupo de pestañas.

**Comprueba:**

- Administración ve conteo de beneficiarios y verificados, solicitudes pendientes y ayudas entregadas/en proceso.
- Beneficiario ve “Mi ficha” y sus propios conteos.
- Los números son datos vivos; no deben presentarse como estadísticas históricas sin indicar la fecha.
- Al cambiar la cuenta autenticada, la página vuelve a cargar sus fichas, solicitudes y apoyos.

**Endpoints:**

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `GET /api/ayudas/acceso` | Comprueba cuenta activa y capacidades `admin`/`beneficiario`. | `200`; define qué secciones puede usar el actor. |
| `GET /api/ayudas/catalogos` | Carga tipos de ayuda y opciones administrativas. | `200`; catálogos privados solo llegan a Administración. |

## 2. Beneficiarios: lista y tarjetas

### Lista y filtros

**En pantalla:** busca por nombre, documento o correo. Cambia tipo y estado; limpia filtros y revisa la paginación.

**Comprueba:**

- Administración puede navegar las fichas disponibles.
- Beneficiario solo recibe y ve su propia ficha.
- La tarjeta distingue Persona, Familia e Institución, documento, necesidad, dirección, contacto, estado y ubicación.
- Si existe documento complementario, la ficha enseña tipo, número y miniatura de imagen cuando está disponible.
- El enlace de mapa abre las coordenadas guardadas.

### Acciones por tarjeta

- **Ver / editar ficha** abre datos existentes. En edición de beneficiario no se permite cambiar su verificación.
- **Ver solicitudes** aparece a Administración en fichas verificadas y filtra las solicitudes de esa persona.
- **Ver ayudas recibidas** aparece a Administración en fichas verificadas y filtra solo apoyos `Entregada`.
- **Solicitar ayuda** abre el formulario propio de solicitud. Si la cuenta está inactiva o la ficha rechazada, aparece deshabilitado.

**Endpoints:**

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `GET /api/ayudas/beneficiarios` | Lista las fichas autorizadas. | Admin: conjunto general; beneficiario: propia ficha; otro rol: `403`. |
| `POST /api/ayudas/beneficiarios` | Crea una ficha y opcionalmente una cuenta o la vincula con una cuenta elegible. | `201`; documento único; cuenta creada en transacción. |
| `PUT /api/ayudas/beneficiarios/:id` | Actualiza ficha propia o gestionada por admin. | `200`; el beneficiario no cambia verificación; cambios de identidad documental pueden volverla Pendiente. |

### Formulario de nueva ficha

Abre **Registrar beneficiario**, pero no guardes durante una revisión de datos reales.

- **Crear una cuenta nueva**: nombre, apellido/razón social, correo, contraseña inicial y foto de perfil son necesarios.
- **Usar una cuenta existente**: muestra solo cuentas disponibles para vincular; no debería borrar otros roles de esa cuenta.
- Tipo: Persona, Familia o Institución.
- Documento principal: CI, NIT, pasaporte o personería jurídica; número único.
- Documento complementario: tipo y número opcionales, pero si se empieza a completar deben ir juntos. JPG/PNG opcional de hasta 5 MB.
- Dirección y mapa: coordenadas necesarias para facilitar entregas.
- Necesidad principal y descripción de situación.
- Estado de verificación: Administración puede asignarlo; el beneficiario no.
- Asociación opcional con una solicitud existente sin apoyo.

**Validaciones verificadas:** documento duplicado no crea una cuenta parcial; la contraseña inicial requiere mayúscula, minúscula y número; fotos se limitan a JPG/PNG de hasta 5 MB.

## 3. Solicitudes de ayuda

### Lista

**En pantalla:** busca por código, nombre o necesidad; filtra por estado y prioridad; limpia filtros y pagina.

Una solicitud puede estar Pendiente, Aprobada o Rechazada. El beneficiario solo ve sus solicitudes. Administración puede revisar todas.

### Formulario de solicitud

Abre **Nueva solicitud** o **Solicitar ayuda** desde una ficha.

- Administración selecciona una ficha activa; beneficiario ve su titular fijado por la sesión.
- Tipo de ayuda: alimentaria, material, económica, salud, vivienda, educación u otra.
- Descripción obligatoria de 10 a 4000 caracteres.
- Prioridad Baja, Media o Alta.
- Fecha de solicitud no futura.
- Al guardar, la solicitud queda Pendiente y recibe un código `SOL-…`.

**Endpoints:**

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `GET /api/ayudas/solicitudes` | Lista solicitudes según actor. | Admin: general; beneficiario: propias. |
| `POST /api/ayudas/solicitudes` | Crea una solicitud. | `201`; beneficiario no puede elegir otra persona, aunque manipule el formulario. |
| `GET /api/ayudas/solicitudes/:id` | Devuelve detalle, evaluaciones y metadatos de documentos. | `200` al titular/admin; `404` para otro beneficiario. |
| `PUT /api/ayudas/solicitudes/:id` | Edita solicitud Pendiente. | Requiere versión vigente; después de resolverse devuelve conflicto. |

### Adjuntos

En el detalle, revisa la lista de documentos, estado de revisión y botón Descargar. Para evitar una mutación, no cargues un archivo en la demo de solo lectura.

- Hasta 5 PDF/JPG/PNG por solicitud.
- Máximo 10 MB por archivo.
- Archivos privados; descarga solo por ruta autenticada.
- Administración revisa cada documento como Pendiente, Aceptado, Corregir o Rechazado.

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `POST /api/ayudas/solicitudes/:id/adjuntos` | Adjunta archivos multipart en `archivos`. | `201`; valida firma/MIME, cantidad, tamaño y titularidad. |
| `GET /api/ayudas/adjuntos/:id` | Descarga documento privado. | `200` al titular/admin; deniega otras cuentas. |

### Evaluación administrativa

En una solicitud Pendiente se muestra el panel **Evaluación administrativa**.

1. Inspecciona o descarga adjuntos.
2. Marca **Revisé los datos y documentos**.
3. Marca **Evalué la necesidad y pertinencia**.
4. Escribe observaciones de al menos 5 caracteres.
5. Selecciona Aprobar, Rechazar o Mantener pendiente.
6. No pulses Guardar si solo estás recorriendo la demo.

Para aprobar se requiere cuenta activa, ficha Verificada y documentos aceptados. No se puede evaluar una solicitud propia. La decisión deja fecha, administrador y observaciones.

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `POST /api/ayudas/solicitudes/:id/evaluaciones` | Admin registra la resolución. | `200`; solo solicitud Pendiente, versión vigente y dos confirmaciones requeridas. |

## 4. Ayudas y entregas

### Lista y filtros

Busca por beneficiario, documento o apoyo; filtra por actividad y estado. El administrador puede iniciar **Registrar vínculo** cuando existe al menos una solicitud aprobada. El beneficiario solo ve sus apoyos y no tiene controles de asignación o confirmación.

### Formulario de vínculo

Abre el formulario desde una solicitud aprobada. No guardes durante la revisión sin cambios.

- Solicitud aprobada y beneficiario verificado/activo.
- Actividad disponible compatible con la solicitud.
- Asignación de donación opcional, solo si corresponde a ese beneficiario y solicitud.
- Cantidad positiva y unidad.
- Tipo y descripción del apoyo.
- Dirección, coordenadas y responsable activo.
- Fecha programada opcional.
- Al registrar, queda Pendiente y se añade al historial.

El selector de asignación puede quedar vacío si el caso no tiene inventario. Si se elige una, muestra cantidad libre; la cantidad no puede superar el saldo disponible. Para una demo segura usa una asignación de prueba vinculada al beneficiario, y no confirmes la salida de inventario.

### Preparación y confirmación

- Pendiente → **Preparada**: prepara la entrega y añade un evento al historial.
- Preparada → **Entregada**: requiere fecha real no futura, confirmación explícita y firma opcional.
- No se permite pasar directamente de Pendiente a Entregada.
- Una entrega confirmada queda inmutable; la evidencia se agrega por separado.

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `GET /api/ayudas/apoyos` | Lista apoyos según rol. | Admin: general; beneficiario: propios. |
| `POST /api/ayudas/apoyos` | Crea vínculo desde solicitud aprobada. | `201`; valida actividad, responsable, cantidad y ubicación. |
| `GET /api/ayudas/apoyos/:id` | Detalle, historial y evidencias. | Titular/admin; otro usuario recibe `404`. |
| `PUT /api/ayudas/apoyos/:id` | Actualiza, prepara o confirma. | `200`; controla transición y versión concurrente. |

### Evidencias

En el detalle hay galería, autor y fecha. El PDF se permite durante la preparación; la fotografía de entrega se adjunta una vez confirmada. Hay límites de 5 archivos por tipo y 5 MB por archivo.

| Método y ruta | Función | Comprobación esperada |
|---|---|---|
| `POST /api/ayudas/apoyos/:id/evidencias` | Admin adjunta PDF/foto con descripción. | `201`; comprueba tipo real, tamaño, estado y duplicado. |
| `GET /api/ayudas/evidencias/:id` | Muestra/descarga archivo privado. | Titular/admin; respuesta sin caché pública. |

## 5. Historial

Abre **Historial**. Prueba la búsqueda y el selector por Fichas, Solicitudes, Evaluaciones, Documentos o Apoyos y entregas. Revisa fecha, código, beneficiario, actor y descripción.

- Administración obtiene el historial global.
- Beneficiario recibe solo eventos asociados a su identificador.
- `GET /api/ayudas/historial` reúne los eventos y aplica el alcance en backend.

## 6. Incidencias y restricciones (solo Administración)

Abre **Incidencias**. El beneficiario no tiene esta pestaña.

- Formulario: beneficiario, categoría, descripción objetiva y referencia opcional.
- Registrar crea una incidencia Pendiente; no bloquea la cuenta.
- Revisión permite dejar Observación, Descartar reporte o Restringir.
- Para aplicar restricción se requiere un segundo administrador distinto de quien registró el caso.
- La restricción bloquea login y peticiones autenticadas, incluso con un token anterior.
- Para levantarla se requiere motivo y queda otro evento de auditoría.

| Método y ruta | Función |
|---|---|
| `GET /api/ayudas/incidencias` | Admin consulta todos los casos y su historial. |
| `POST /api/ayudas/incidencias` | Admin registra un caso en estado Pendiente. |
| `POST /api/ayudas/incidencias/:id/revisar` | Admin decide Observacion, Descartada o Restringida. |
| `POST /api/ayudas/incidencias/:id/levantar` | Admin levanta restricción activa con motivo. |

La incidencia `INC-000001` que aparece en esta base es un registro de demostración y está **Levantada**; no hay bloqueo activo. No la presentes como caso real.

## 7. Vista del beneficiario

En una sesión distinta, el menú del módulo debe mostrar únicamente:

- **Mi ficha**: ficha propia y posibilidad de revisar datos permitidos.
- **Mis solicitudes**: lista propia y botón Nueva solicitud. El titular queda fijado a la cuenta autenticada.
- **Mis ayudas**: detalle de apoyos, estados, historial y evidencias propias; sin controles administrativos.
- **Historial**: eventos propios.

No aparece **Incidencias**, revisión administrativa, asignación ni botones para confirmar entrega. La API y el middleware aplican los permisos además de la interfaz.

## 8. Resultado de pruebas y observaciones

La suite automatizada de integración se ejecutó en una base efímera y pasó **25 pruebas**, incluidos persistencia, aislamiento, transición de entrega, evidencias e incidencias. La prueba de incidencias comprueba que Pendiente no bloquea, que otro administrador puede restringir, que el login responde `403` durante la restricción y que al levantarla vuelve a permitir login.

Durante la revisión visual se encontraron registros de demostración con textos sin sentido o errores tipográficos, por ejemplo una descripción de `SOL-000020` y observaciones breves en varias solicitudes. Evita usarlos en una presentación a clientes; usa fichas con descripciones legibles. También se observaron algunas peticiones de fotos de perfil bloqueadas por el navegador (`ERR_BLOCKED_BY_ORB`), aunque las fichas y la API cargaron.

## Secuencia sugerida para exponer

1. Resumen y Beneficiarios: una tarjeta y sus acciones.
2. Formulario de alta: repasar campos y cerrar con Cancelar.
3. Solicitudes: filtros, detalle, adjunto y evaluación; no guardar.
4. Ayudas: solicitud aprobada, asignación de inventario, preparación y entrega; inspeccionar sin confirmar.
5. Evidencias e historial de un apoyo Entregado.
6. Historial global y sus filtros.
7. Incidencias: mostrar el registro levantado y explicar revisión en dos pasos.
8. Cambiar a beneficiario y comparar alcance y controles.

**Criterio para mostrar datos:** no editar solicitudes o apoyos de la base real durante la exposición. Para enseñar guardados y transiciones, usar la suite con base temporal o preparar registros descartables autorizados.
