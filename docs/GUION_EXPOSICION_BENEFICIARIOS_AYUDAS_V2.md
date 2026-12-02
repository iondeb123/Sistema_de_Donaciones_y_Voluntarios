# Guion breve: Gestión de beneficiarios y ayudas

**Duración aproximada:** 3 minutos, más el tiempo de demostración.

## Guion para leer

Buenos días. Voy a presentar el módulo de **Gestión de beneficiarios y ayudas**. Su objetivo es organizar el proceso desde el registro de una necesidad hasta la entrega y seguimiento del apoyo.

El flujo tiene cuatro etapas: **ficha, solicitud, evaluación y entrega**. La ficha identifica a una persona, familia o institución. La solicitud explica qué necesita. El administrador revisa la información y decide si la aprueba. Si se aprueba, se registra el apoyo, se prepara y finalmente se confirma la entrega.

En la pantalla hay tres secciones: **Beneficiarios**, **Solicitudes de ayuda** y **Ayudas y entregas**. El administrador gestiona los registros generales; cada beneficiario ve únicamente su propia ficha, sus solicitudes y sus apoyos. Los permisos se verifican en el backend.

En la sección de beneficiarios podemos buscar por nombre, documento o correo, y filtrar por tipo y estado. En las fichas verificadas, los botones **Ver solicitudes** y **Ver ayudas recibidas** abren las listas filtradas para esa persona. “Ayudas recibidas” muestra solo entregas confirmadas; una solicitud pendiente o un apoyo preparado todavía no cuentan como recibido.

El beneficiario sí puede llenar el formulario para **crear su propia solicitud de ayuda** y adjuntar documentos. No puede elegir a otra persona. En cambio, la evaluación, asignación de recursos y confirmación de entrega son tareas administrativas.

Para explicar los endpoints principales, todos los del módulo comienzan con `/api/ayudas` y requieren autenticación. `GET /acceso` identifica las capacidades del usuario; `GET /catalogos` carga opciones para los formularios; y las rutas `/beneficiarios` permiten listar, crear y actualizar fichas.

Las rutas `/solicitudes` permiten listar, crear, consultar y actualizar solicitudes. `POST /solicitudes/:id/evaluaciones` registra la decisión administrativa. `POST /solicitudes/:id/adjuntos` y `GET /adjuntos/:id` permiten cargar y descargar documentos privados.

Las rutas `/apoyos` permiten consultar, crear y actualizar apoyos. `GET /apoyos/:id` devuelve el detalle con historial y evidencias. `POST /apoyos/:id/evidencias` carga una evidencia administrativa y `GET /evidencias/:id` la consulta con autorización.

Hay dos grupos relacionados. En `/api/usuarios` se postula como beneficiario y el administrador revisa esa postulación; esto es distinto de pedir una ayuda concreta. En `/api/donaciones` se consultan asignaciones y entregas de inventario que pueden apoyar la atención. Además, `/api/sprint6/reportes` permite consultar solicitudes por fechas y filtros.

Como ejemplo, aquí vemos a Adrian Joel Apaza Conde, `BEN-000019`. Su ficha está verificada y tiene la solicitud `SOL-000014`, de tipo Educación, todavía pendiente. Al abrir sus ayudas recibidas no aparece ninguna entrega. Es correcto: primero debe evaluarse y aprobarse la solicitud, luego registrarse y prepararse un apoyo y finalmente confirmarse la entrega.

En conclusión, este módulo permite saber **quién necesita ayuda, qué solicita, quién tomó la decisión y si el apoyo llegó efectivamente**. Separa la solicitud de la entrega y conserva historial y evidencias para dar seguimiento al proceso.

## Referencia rápida de endpoints

### API principal: `/api/ayudas`

| Método y ruta | Uso resumido |
|---|---|
| `GET /acceso` | Comprueba capacidades del usuario activo. |
| `GET /catalogos` | Carga opciones de formularios según permisos. |
| `GET /beneficiarios` | Lista fichas visibles al actor. |
| `POST /beneficiarios` | Crea ficha; solo admin. |
| `PUT /beneficiarios/:id` | Actualiza ficha propia o administrada. |
| `GET /solicitudes` | Lista solicitudes visibles al actor. |
| `POST /solicitudes` | Crea solicitud propia o administrativa. |
| `GET /solicitudes/:id` | Consulta detalle, evaluaciones y adjuntos. |
| `PUT /solicitudes/:id` | Actualiza solicitud pendiente y valida versión. |
| `POST /solicitudes/:id/evaluaciones` | Admin registra resolución y observaciones. |
| `POST /solicitudes/:id/adjuntos` | Adjunta hasta 5 PDF/JPG/PNG, máximo 10 MB cada uno. |
| `GET /adjuntos/:id` | Descarga adjunto privado con autorización. |
| `GET /apoyos` | Lista apoyos visibles al actor. |
| `POST /apoyos` | Admin vincula solicitud aprobada con un apoyo. |
| `GET /apoyos/:id` | Consulta apoyo, historial y evidencias. |
| `PUT /apoyos/:id` | Admin actualiza, prepara o confirma entrega. |
| `POST /apoyos/:id/evidencias` | Admin adjunta evidencia privada. |
| `GET /evidencias/:id` | Consulta evidencia con autorización. |

### Rutas relacionadas

| Prefijo | Endpoints relevantes | Propósito |
|---|---|---|
| `/api/usuarios` | `POST /postular/beneficiario`, `GET /solicitudes/beneficiarios`, `PATCH /solicitudes/beneficiarios/:id`, `GET /solicitudes/beneficiarios/documentos/:id` | Postulación y revisión inicial de beneficiarios. |
| `/api/donaciones` | `GET /beneficiarios-asignables`, `GET /asignables`, `GET /asignaciones`, `POST /asignaciones/:idAsignacion/cancelar`, `GET /entregas/pendientes`, `GET /entregas`, `POST /entregas` | Coordinación de inventario, asignaciones y entregas de donaciones. |
| `/api/sprint6` | `GET /reportes?tipo=solicitudes&desde=AAAA-MM-DD&hasta=AAAA-MM-DD` | Reporte de solicitudes por periodo, estado, tipo y prioridad. |

## Demostración express

1. Mostrar la ficha verificada de Adrian y explicar sus datos principales.
2. Pulsar **Ver solicitudes** y señalar `SOL-000014`, su tipo y estado Pendiente.
3. Pulsar **Ver ayudas recibidas** y explicar que está vacío porque aún no hay entrega confirmada.
4. Cerrar recordando el orden: solicitud, evaluación, aprobación, preparación y entrega.
