BEGIN;

CREATE TABLE IF NOT EXISTS beneficiario_incidencia (
  id_incidencia SERIAL PRIMARY KEY,
  beneficiario_usuario_id INTEGER NOT NULL REFERENCES beneficiario(id_usuario) ON DELETE RESTRICT,
  categoria VARCHAR(40) NOT NULL CHECK (categoria IN ('Datos inconsistentes','Posible fraude','Conducta conflictiva','Otro')),
  descripcion TEXT NOT NULL CHECK (length(trim(descripcion)) BETWEEN 10 AND 3000),
  referencia TEXT CHECK (referencia IS NULL OR length(referencia) <= 1000),
  estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente'
    CHECK (estado IN ('Pendiente','Observacion','Descartada','Restringida','Levantada')),
  creada_por INTEGER NOT NULL REFERENCES administrador(id_usuario) ON DELETE RESTRICT,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  revisada_por INTEGER REFERENCES administrador(id_usuario) ON DELETE RESTRICT,
  revisada_en TIMESTAMPTZ,
  resolucion TEXT CHECK (resolucion IS NULL OR length(resolucion) <= 3000),
  levantada_por INTEGER REFERENCES administrador(id_usuario) ON DELETE RESTRICT,
  levantada_en TIMESTAMPTZ,
  motivo_levantamiento TEXT CHECK (motivo_levantamiento IS NULL OR length(motivo_levantamiento) <= 2000)
);

CREATE INDEX IF NOT EXISTS idx_beneficiario_incidencia_usuario_fecha
  ON beneficiario_incidencia(beneficiario_usuario_id, creada_en DESC);
CREATE INDEX IF NOT EXISTS idx_beneficiario_incidencia_estado_fecha
  ON beneficiario_incidencia(estado, creada_en DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_beneficiario_incidencia_restriccion_activa
  ON beneficiario_incidencia(beneficiario_usuario_id) WHERE estado='Restringida';

CREATE TABLE IF NOT EXISTS beneficiario_incidencia_historial (
  id_evento SERIAL PRIMARY KEY,
  id_incidencia INTEGER NOT NULL REFERENCES beneficiario_incidencia(id_incidencia) ON DELETE RESTRICT,
  actor_id INTEGER NOT NULL REFERENCES administrador(id_usuario) ON DELETE RESTRICT,
  accion VARCHAR(24) NOT NULL CHECK (accion IN ('Registrada','Observacion','Descartada','Restringida','Levantada')),
  detalle TEXT NOT NULL CHECK (length(trim(detalle)) BETWEEN 1 AND 3000),
  fecha TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_beneficiario_incidencia_historial
  ON beneficiario_incidencia_historial(id_incidencia, fecha DESC, id_evento DESC);

COMMIT;
