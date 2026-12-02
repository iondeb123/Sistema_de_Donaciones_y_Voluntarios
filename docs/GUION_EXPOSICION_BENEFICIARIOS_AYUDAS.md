# Guion de exposición: Gestión de beneficiarios y ayudas

> Guion preparado para presentar el módulo desde la interfaz, explicar su objetivo, describir cada endpoint y demostrar el flujo con los datos visibles en pantalla. Los totales son dinámicos y pueden cambiar si se agregan o actualizan registros.

## 1. Introducción

Buenos días. Voy a presentar el módulo de **Gestión de beneficiarios y ayudas**. El objetivo es administrar el proceso desde que una persona, familia o institución registra una necesidad hasta que la organización revisa la solicitud y, si corresponde, prepara y registra la entrega de un apoyo.

El módulo reúne tres áreas principales: **fichas de beneficiarios, solicitudes de ayuda y apoyos o entregas**. Cada área tiene permisos, validaciones y registros históricos que permiten mantener la información organizada y dar seguimiento a cada decisión.

El flujo general es:

> Ficha del beneficiario → solicitud de ayuda → evaluación → aprobación → preparación del apoyo → entrega → evidencia y recepción.

Es importante distinguir tres conceptos. La **postulación** permite que una persona solicite ser registrada como beneficiaria. La **solicitud de ayuda** describe una necesidad concreta. El **apoyo** representa la acción organizativa para atender una solicitud aprobada. Tener una solicitud no significa que la ayuda ya haya sido entregada.

## 2. Pantalla general y permisos

Al entrar se muestran tres indicadores: beneficiarios registrados y verificados, solicitudes pendientes y ayudas entregadas. En la captura que utilizo como ejemplo, el primer indicador muestra **11 beneficiarios registrados y 7 verificados**; hay **7 solicitudes pendientes**; y se muestran **2 ayudas entregadas y 8 en preparación o pendientes**. Estos valores corresponden a los datos del entorno de demostración y pueden variar.

Debajo aparecen las pestañas **Beneficiarios**, **Solicitudes de ayuda** y **Ayudas y entregas**.

El administrador puede consultar y gestionar los registros generales. El beneficiario ve su ficha y sus solicitudes y apoyos propios. El backend vuelve a comprobar los permisos en cada operación: la seguridad no depende únicamente de ocultar botones en la interfaz.

## 3. Fichas de beneficiarios

La ficha representa a la persona, familia o institución que necesita apoyo. Incluye nombre, apellidos o razón social, correo, teléfono, tipo y número de documento, dirección, necesidad principal, descripción, ubicación y estado de verificación.

El sistema contempla tres tipos: **Persona**, **Familia** e **Institución**. La ficha puede estar **Pendiente**, **Verificada**, **Rechazada** o requerir **Corrección**. La verificación la realiza un administrador; un beneficiario no puede aprobarse a sí mismo.

Desde la lista se puede buscar por nombre, documento o correo, y filtrar por tipo y estado. Cuando hay coordenadas registradas, el enlace **Ver en Google Maps** facilita localizar el domicilio.

En cada ficha verificada hay acciones rápidas para **Ver solicitudes** y **Ver ayudas recibidas**. La primera abre la lista filtrada a esa persona. La segunda solo muestra apoyos en estado **Entregada**; un apoyo Pendiente o Preparada todavía no cuenta como recibido. La opción **Mostrar todas** quita el filtro contextual.

### Endpoints principales de fichas

Todos los endpoints `/api/ayudas` requieren autenticación JWT.

| Método y ruta | Función y comportamiento |
|---|---|
| `GET /api/ayudas/acceso` | Comprueba que la cuenta esté activa y devuelve si el actor tiene capacidades de administrador o beneficiario. La página usa el resultado para decidir qué mostrar. |
| `GET /api/ayudas/catalogos` | Devuelve los tipos de ayuda y, según permisos, actividades, campañas, responsables, usuarios disponibles y asignaciones para formularios administrativos. |
| `GET /api/ayudas/beneficiarios` | Lista las fichas visibles. El administrador obtiene el conjunto general; el beneficiario solo su ficha. |
| `POST /api/ayudas/beneficiarios` | Crea una ficha. El administrador puede generar una cuenta nueva o vincular una cuenta existente sin ficha. Puede aceptar `id_solicitud_asociar` como parámetro opcional. |
| `PUT /api/ayudas/beneficiarios/:id` | Actualiza una ficha. El backend verifica titularidad y permisos; el beneficiario no puede cambiar su estado de verificación. También puede asociar una solicitud con `id_solicitud_asociar`. |

La ficha está asociada a una cuenta de usuario. Para aprobar una solicitud se requiere que la cuenta esté activa y que la ficha del beneficiario esté verificada.

## 4. Solicitudes de ayuda

Una solicitud representa una necesidad concreta. Registra el beneficiario, tipo de ayuda, descripción, prioridad, fecha y estado. Los tipos incluyen ayuda alimentaria, materiales, apoyo económico, salud, vivienda, educación u otra necesidad. La prioridad puede ser baja, media o alta.

Un beneficiario puede crear solicitudes para sí mismo, pero no para otra persona. El administrador puede seleccionar a un beneficiario. El backend valida que exista, que su cuenta esté activa y que su ficha no esté rechazada.

En la captura de ejemplo aparece **Adrian Joel Apaza Conde**, beneficiario `BEN-000019`, con la solicitud **SOL-000014**. La solicitud está Pendiente, es de tipo Educación y describe la necesidad de útiles escolares, internet y apoyo para la matrícula universitaria.

Al estar Pendiente, todavía no representa una ayuda recibida. Por ello, al abrir las ayudas recibidas de Adrian se muestra una lista vacía. Esta es la conducta esperada hasta que la solicitud sea evaluada, aprobada, vinculada a un apoyo y entregada.

### Endpoints principales de solicitudes

| Método y ruta | Función y comportamiento |
|---|---|
| `GET /api/ayudas/solicitudes` | Lista las solicitudes visibles. El administrador ve las generales; el beneficiario solo las propias. |
| `POST /api/ayudas/solicitudes` | Registra una nueva solicitud. Las solicitudes nuevas comienzan Pendientes. |
| `GET /api/ayudas/solicitudes/:id` | Devuelve el detalle, las evaluaciones registradas y los metadatos de los adjuntos. |
| `PUT /api/ayudas/solicitudes/:id` | Actualiza una solicitud que aún puede editarse. Valida propiedad, estado Pendiente y versión para detectar cambios concurrentes. |
| `POST /api/ayudas/solicitudes/:id/evaluaciones` | Registra una evaluación administrativa: resolución, observaciones y confirmaciones de revisión. Comprueba ficha, cuenta, documentos y versión. |

Los estados de solicitud son **Pendiente**, **Aprobada** y **Rechazada**. El administrador debe confirmar que revisó y evaluó la solicitud, registrar observaciones y establecer la resolución. Para aprobar, el beneficiario debe estar activo y verificado, y los documentos requeridos deben estar aceptados. No se permite que el administrador evalúe su propia solicitud.

## 5. Documentos adjuntos

Los documentos sirven como respaldo para la evaluación. Se pueden adjuntar hasta cinco archivos por operación, en formato PDF, JPG o PNG, con un máximo de 10 MB por archivo. Cada documento puede tener estado Pendiente, Aceptado, Corregir o Rechazado.

Los archivos son privados: no se publican como URLs abiertas. El backend verifica la identidad y los permisos para adjuntarlos o descargarlos.

| Método y ruta | Función y comportamiento |
|---|---|
| `POST /api/ayudas/solicitudes/:id/adjuntos` | Recibe archivos multipart bajo el campo `archivos`; admite hasta cinco PDF/JPG/PNG de hasta 10 MB cada uno. |
| `GET /api/ayudas/adjuntos/:id` | Descarga un adjunto con autorización de administrador o del beneficiario titular. |

La revisión por documento permite pedir correcciones sin perder el contexto de la solicitud. Para aprobar una solicitud normal, el sistema exige que los documentos requeridos hayan sido aceptados.

## 6. Apoyos y entregas

Una solicitud aprobada puede convertirse en un apoyo. En esta sección se registra qué ayuda se organizará, quién será responsable, cuándo y dónde se entregará, y si se relaciona con una campaña, actividad o asignación de donación.

Los estados del apoyo son **Pendiente**, **Preparada** y **Entregada**. La secuencia representa el avance operativo: se registra el apoyo, se prepara y finalmente se confirma la entrega.

El backend solo permite crear un apoyo a partir de una solicitud aprobada y de un beneficiario activo y verificado. Antes de pasar de Pendiente a Entregada, el apoyo debe pasar por Preparada. Al confirmar la entrega se guarda la fecha real y puede registrarse una firma de recepción. Una entrega confirmada no se puede volver a modificar como si siguiera pendiente.

| Método y ruta | Función y comportamiento |
|---|---|
| `GET /api/ayudas/apoyos` | Lista los apoyos visibles. El administrador ve los generales; el beneficiario solo los propios. |
| `POST /api/ayudas/apoyos` | Crea el vínculo entre una solicitud aprobada y un apoyo. Comprueba beneficiario, actividad, responsable y datos de entrega. |
| `GET /api/ayudas/apoyos/:id` | Devuelve el detalle de un apoyo, su historial y sus evidencias, sujeto a permisos. |
| `PUT /api/ayudas/apoyos/:id` | Actualiza el apoyo. Permite, según el estado, marcarlo Preparado o confirmar la Entrega con fecha, firma opcional y versión vigente. |

La lista de **Ayudas recibidas** aplica un filtro por beneficiario y estado Entregada. Así se presenta por separado el avance operativo y la ayuda realmente recibida.

## 7. Evidencias de entrega

Las evidencias permiten documentar que el apoyo se entregó. El administrador puede cargar una fotografía o documento con descripción. Se admite un archivo de hasta 5 MB en formato JPEG, PNG, WebP o PDF; la descripción tiene un máximo de 500 caracteres.

El beneficiario puede consultar las evidencias de sus propios apoyos, pero no puede subir evidencia administrativa.

| Método y ruta | Función y comportamiento |
|---|---|
| `POST /api/ayudas/apoyos/:id/evidencias` | Carga una evidencia multipart con los campos `foto` y `descripcion`. Solo un administrador puede adjuntar evidencia. |
| `GET /api/ayudas/evidencias/:id` | Obtiene la evidencia tras verificar permisos. La respuesta se envía como privada y sin caché pública. |

El historial del apoyo registra los cambios de estado y los eventos relevantes, lo que permite reconstruir cuándo se creó, preparó y entregó.

## 8. Endpoints relacionados: postulación de beneficiarios

Además del flujo principal de `/api/ayudas`, `/api/usuarios` gestiona la etapa previa: la postulación de una cuenta para ser beneficiaria. Una postulación no equivale a una solicitud de ayuda.

| Método y ruta | Función y permisos |
|---|---|
| `POST /api/usuarios/postular/beneficiario` | Usuario autenticado presenta su postulación y documentos. |
| `GET /api/usuarios/solicitudes/beneficiarios` | Administrador consulta las postulaciones de beneficiarios; admite filtro por estado. |
| `PATCH /api/usuarios/solicitudes/beneficiarios/:id` | Administrador revisa una postulación. Para rechazar o solicitar correcciones se requiere un motivo. |
| `GET /api/usuarios/solicitudes/beneficiarios/documentos/:id` | Administrador descarga un documento privado de postulación. |

La postulación se realiza antes de que exista una ficha de beneficiario plenamente habilitada. La solicitud de ayuda, en cambio, pide una ayuda específica una vez que la persona tiene una ficha apta para ese flujo.

## 9. Endpoints relacionados: donaciones e inventario

La coordinación con recursos de donaciones se realiza mediante rutas de `/api/donaciones`, que pertenecen al módulo de donaciones y no a la API principal `/api/ayudas`.

| Método y ruta | Función y permisos |
|---|---|
| `GET /api/donaciones/beneficiarios-asignables` | Admin obtiene beneficiarios que pueden seleccionarse en el flujo de asignaciones. |
| `GET /api/donaciones/asignables` | Admin consulta donaciones o recursos que pueden asignarse. |
| `GET /api/donaciones/asignaciones` | Admin consulta las asignaciones existentes. |
| `POST /api/donaciones/asignaciones/:idAsignacion/cancelar` | Admin cancela una asignación conservando el flujo y sus controles. |
| `GET /api/donaciones/entregas/pendientes` | Admin consulta entregas de donaciones pendientes. También aporta opciones para la gestión de ayudas. |
| `GET /api/donaciones/entregas` | Admin consulta el historial de entregas de donaciones. |
| `POST /api/donaciones/entregas` | Admin registra una entrega en el flujo de donaciones. |

Estas rutas permiten coordinar recursos del inventario y entregas físicas. Conviene explicar que el apoyo de `/api/ayudas` documenta el vínculo con la necesidad y el beneficiario; los movimientos de inventario se registran en el módulo de donaciones.

## 10. Endpoint relacionado: reportes

El módulo Sprint 6 expone reportes bajo `/api/sprint6`. Para el reporte de solicitudes se puede usar:

- **`GET /api/sprint6/reportes`**, con `tipo=solicitudes`, fechas `desde` y `hasta`, y filtros opcionales como `estado`, `tipoAyuda` y `prioridad`.

Administración y coordinación pueden consultar el conjunto permitido por su rol. Un beneficiario solo obtiene sus solicitudes. Este endpoint sirve para informes por periodo y no reemplaza la pantalla operativa de `/api/ayudas/solicitudes`.

## 11. Qué hace el filtro de la interfaz

Los botones **Ver solicitudes** y **Ver ayudas recibidas** son navegación contextual del frontend. Las rutas de listado del módulo no reciben un parámetro de beneficiario en el endpoint; la página carga los datos autorizados y los componentes filtran la colección localmente para mostrar el beneficiario seleccionado.

Por ese motivo, los botones nuevos no agregan endpoints. Reutilizan las listas ya cargadas, mantienen el filtro visible y ofrecen **Mostrar todas** para volver al listado global.

## 12. Arquitectura técnica

El flujo de una operación es:

```text
Componente React
    ↓
frontend/src/api/ayuda.api.ts
    ↓
Ruta Express /api/ayudas
    ↓
Controlador
    ↓
Servicio: reglas de negocio y permisos
    ↓
Repositorio: consultas SQL parametrizadas
    ↓
PostgreSQL
```

En el backend, las rutas reciben la petición y verifican autenticación y archivos; el controlador conecta Express con la lógica; el servicio decide si la acción es válida; y el repositorio consulta o modifica la base de datos. Las operaciones que afectan varias tablas utilizan transacciones.

Las tablas principales son `beneficiario`, `beneficiario_ayuda_ficha`, `solicitud_ayuda`, `evaluacion_ayuda`, `solicitud_ayuda_adjunto`, `apoya_a`, `apoyo_historial` y `apoyo_evidencia`. Se relacionan con usuarios, campañas, actividades, asignaciones y donaciones.

## 13. Seguridad y respuestas HTTP

Todas las rutas de `/api/ayudas` requieren JWT. El backend comprueba la cuenta, el rol, la titularidad de los registros y las reglas del flujo. Los documentos y evidencias se sirven como archivos privados.

Como referencia, una lectura correcta normalmente responde `200`; una creación, `201`; datos inválidos, `400`; permisos insuficientes, `403`; y conflictos de estado o versión, `409`. Si se intenta acceder a un registro que no corresponde al usuario, el servicio puede responder como no encontrado para evitar exponer información ajena.

Las solicitudes y los apoyos usan una versión para detectar que otro usuario haya actualizado el registro mientras se estaba editando. Esto protege la consistencia de los datos.

## 14. Demostración recomendada con los datos visibles

Voy a utilizar como ejemplo a **Adrian Joel Apaza Conde**, código de beneficiario `BEN-000019`.

Primero, en la pestaña **Beneficiarios**, mostraré su tipo de ficha Persona, documento CI `7001006`, necesidad de apoyo educativo y estado Verificado. La ficha muestra también su dirección, contacto y documento complementario.

Después presionaré **Ver solicitudes**. La interfaz abre la pestaña de solicitudes filtrada para Adrian y presenta `SOL-000014`, pendiente, de tipo Educación. Leeré la descripción: necesita útiles escolares, internet y apoyo para la matrícula universitaria.

Finalmente seleccionaré **Ver ayudas recibidas**. La interfaz muestra el filtro de Adrian, pero no hay entregas completadas para este beneficiario. Esto es correcto: la solicitud continúa Pendiente, por lo tanto todavía no puede convertirse en un apoyo entregado.

Como segundo ejemplo, en la ficha de Ana Torrez Vidal se observan varias solicitudes y apoyos. Allí puedo comparar una solicitud Pendiente, otra Rechazada y otra Aprobada, además de distinguir un apoyo Preparado de una ayuda que aparece como Recibida porque su estado es Entregada.

La demostración permite explicar la diferencia entre necesidad registrada, decisión administrativa y entrega concluida.

## 15. Cierre

En conclusión, el módulo organiza la atención desde el registro del beneficiario hasta el seguimiento del apoyo. La ficha indica a quién se atiende; la solicitud explica qué necesita; la evaluación documenta la decisión; y el apoyo, su historial y sus evidencias registran cómo avanzó la entrega.

Los endpoints separan estas responsabilidades y verifican permisos en el backend. Además, las rutas relacionadas de Usuarios, Donaciones y Reportes completan el ciclo: desde postular como beneficiario, hasta coordinar recursos y analizar solicitudes por periodo.

Así, el sistema distingue claramente lo solicitado, lo aprobado, lo preparado y lo que realmente fue entregado, manteniendo un proceso más ordenado y verificable.
