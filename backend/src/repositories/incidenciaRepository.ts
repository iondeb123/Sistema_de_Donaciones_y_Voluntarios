import { pool } from '../config/database';

export type DecisionIncidencia = 'Observacion' | 'Descartada' | 'Restringida';

export const incidenciaRepository = {
  async tieneRestriccionActiva(idUsuario: number): Promise<boolean> {
    const { rows } = await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM beneficiario_incidencia
        WHERE beneficiario_usuario_id=$1 AND estado='Restringida'
      ) AS restringido`,
      [idUsuario],
    );
    return rows[0]?.restringido === true;
  },
  async listar() {
    const { rows } = await pool.query(
      `SELECT i.id_incidencia,i.beneficiario_usuario_id,
        b.tipo_beneficiario,u.nombre || ' ' || u.apellido AS beneficiario_nombre,
        b.documento,i.categoria,i.descripcion,i.referencia,i.estado,
        i.creada_en,i.creada_por,creador.nombre || ' ' || creador.apellido AS creador_nombre,
        i.revisada_en,i.revisada_por,revisor.nombre || ' ' || revisor.apellido AS revisor_nombre,
        i.resolucion,i.levantada_en,i.levantada_por,levantador.nombre || ' ' || levantador.apellido AS levantador_nombre,
        i.motivo_levantamiento
       FROM beneficiario_incidencia i
       JOIN beneficiario b ON b.id_usuario=i.beneficiario_usuario_id
       JOIN usuario u ON u.id_usuario=b.id_usuario
       JOIN usuario creador ON creador.id_usuario=i.creada_por
       LEFT JOIN usuario revisor ON revisor.id_usuario=i.revisada_por
       LEFT JOIN usuario levantador ON levantador.id_usuario=i.levantada_por
       ORDER BY CASE i.estado WHEN 'Pendiente' THEN 0 WHEN 'Restringida' THEN 1 ELSE 2 END,
         i.creada_en DESC,i.id_incidencia DESC`,
    );
    return Promise.all(rows.map(async (row) => ({
      ...row,
      historial: await this.eventos(Number(row.id_incidencia)),
    })));
  },
  async crear(p: {
    beneficiarioId: number;
    categoria: string;
    descripcion: string;
    referencia: string | null;
    adminId: number;
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows: beneficiary } = await client.query(
        'SELECT id_usuario FROM beneficiario WHERE id_usuario=$1 FOR SHARE',
        [p.beneficiarioId],
      );
      if (!beneficiary.length) {
        await client.query('ROLLBACK');
        return null;
      }
      const { rows } = await client.query(
        `INSERT INTO beneficiario_incidencia
          (beneficiario_usuario_id,categoria,descripcion,referencia,creada_por)
         VALUES($1,$2,$3,$4,$5) RETURNING id_incidencia`,
        [p.beneficiarioId,p.categoria,p.descripcion,p.referencia,p.adminId],
      );
      const id = Number(rows[0].id_incidencia);
      await client.query(
        `INSERT INTO beneficiario_incidencia_historial(id_incidencia,actor_id,accion,detalle)
         VALUES($1,$2,'Registrada',$3)`,
        [id,p.adminId,`Incidencia registrada: ${p.categoria}.`],
      );
      await client.query('COMMIT');
      return id;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
  async resolver(id: number, actorId: number, decision: DecisionIncidencia, resolucion: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `SELECT id_incidencia,beneficiario_usuario_id,creada_por,estado
         FROM beneficiario_incidencia WHERE id_incidencia=$1 FOR UPDATE`,
        [id],
      );
      const incidencia = rows[0];
      if (!incidencia) {
        await client.query('ROLLBACK');
        return { encontrada: false, ok: false, conflicto: false, conflictoInteres: false, cuentaInactiva: false, yaRestringido: false };
      }
      if (incidencia.estado !== 'Pendiente') {
        await client.query('ROLLBACK');
        return { encontrada: true, ok: false, conflicto: true, conflictoInteres: false, cuentaInactiva: false, yaRestringido: false };
      }
      if (decision === 'Restringida' && Number(incidencia.creada_por) === actorId) {
        await client.query('ROLLBACK');
        return { encontrada: true, ok: false, conflicto: false, conflictoInteres: true, cuentaInactiva: false, yaRestringido: false };
      }
      if (decision === 'Restringida') {
        if (Number(incidencia.beneficiario_usuario_id) === actorId) {
          await client.query('ROLLBACK');
          return { encontrada: true, ok: false, conflicto: false, conflictoInteres: true, cuentaInactiva: false, yaRestringido: false };
        }
        const { rows: beneficiary } = await client.query(
          'SELECT estado FROM usuario WHERE id_usuario=$1 FOR UPDATE',
          [incidencia.beneficiario_usuario_id],
        );
        if (!beneficiary.length || beneficiary[0].estado !== 'Activo') {
          await client.query('ROLLBACK');
          return { encontrada: true, ok: false, conflicto: false, conflictoInteres: false, cuentaInactiva: true, yaRestringido: false };
        }
        const { rowCount: activeRestriction } = await client.query(
          `SELECT 1 FROM beneficiario_incidencia
           WHERE beneficiario_usuario_id=$1 AND estado='Restringida' FOR UPDATE`,
          [incidencia.beneficiario_usuario_id],
        );
        if (activeRestriction) {
          await client.query('ROLLBACK');
          return { encontrada: true, ok: false, conflicto: false, conflictoInteres: false, cuentaInactiva: false, yaRestringido: true };
        }
      }
      await client.query(
        `UPDATE beneficiario_incidencia SET estado=$2,revisada_por=$3,revisada_en=now(),resolucion=$4
         WHERE id_incidencia=$1`,
        [id,decision,actorId,resolucion],
      );
      await client.query(
        `INSERT INTO beneficiario_incidencia_historial(id_incidencia,actor_id,accion,detalle)
         VALUES($1,$2,$3,$4)`,
        [id,actorId,decision,resolucion],
      );
      await client.query('COMMIT');
      return { encontrada: true, ok: true, conflicto: false, conflictoInteres: false, cuentaInactiva: false, yaRestringido: false, beneficiarioId: Number(incidencia.beneficiario_usuario_id) };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
  async levantar(id: number, actorId: number, motivo: string) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `SELECT beneficiario_usuario_id,estado FROM beneficiario_incidencia
         WHERE id_incidencia=$1 FOR UPDATE`,
        [id],
      );
      if (!rows.length) {
        await client.query('ROLLBACK');
        return { encontrada: false, ok: false, conflicto: false };
      }
      if (rows[0].estado !== 'Restringida') {
        await client.query('ROLLBACK');
        return { encontrada: true, ok: false, conflicto: true };
      }
      await client.query(
        `UPDATE beneficiario_incidencia SET estado='Levantada',levantada_por=$2,
         levantada_en=now(),motivo_levantamiento=$3 WHERE id_incidencia=$1`,
        [id,actorId,motivo],
      );
      await client.query(
        `INSERT INTO beneficiario_incidencia_historial(id_incidencia,actor_id,accion,detalle)
         VALUES($1,$2,'Levantada',$3)`,
        [id,actorId,motivo],
      );
      await client.query('COMMIT');
      return { encontrada: true, ok: true, conflicto: false, beneficiarioId: Number(rows[0].beneficiario_usuario_id) };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
  async eventos(id: number) {
    const { rows } = await pool.query(
      `SELECT h.id_evento,h.accion,h.detalle,h.fecha,
        u.nombre || ' ' || u.apellido AS actor_nombre
       FROM beneficiario_incidencia_historial h
       JOIN usuario u ON u.id_usuario=h.actor_id
       WHERE h.id_incidencia=$1 ORDER BY h.fecha,h.id_evento`,
      [id],
    );
    return rows;
  },
};
