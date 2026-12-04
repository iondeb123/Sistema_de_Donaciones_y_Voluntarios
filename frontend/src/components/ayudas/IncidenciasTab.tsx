import { useState, type FormEvent } from 'react';
import { ayudaApi } from '../../api/ayuda.api';
import { useToast } from '../../context/ToastContext';
import type { FichaBeneficiario, IncidenciaBeneficiario } from '../../types/ayuda.types';
import { Aviso, Campo, Estado, Panel, Vacio, btnPrimario, btnSecundario, claseInput, fechaCorta, mensajeError } from './Compartidos';

const categorias = ['Datos inconsistentes', 'Posible fraude', 'Conducta conflictiva', 'Otro'];

export default function IncidenciasTab({
  incidencias,
  fichas,
  adminId,
  onActualizar,
}: {
  incidencias: IncidenciaBeneficiario[];
  fichas: FichaBeneficiario[];
  adminId: number;
  onActualizar: () => Promise<void>;
}) {
  const [beneficiarioId, setBeneficiarioId] = useState('');
  const [categoria, setCategoria] = useState(categorias[0]);
  const [descripcion, setDescripcion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [resoluciones, setResoluciones] = useState<Record<number, string>>({});
  const [motivosLevantamiento, setMotivosLevantamiento] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  async function registrar(event: FormEvent) {
    event.preventDefault();
    if (!beneficiarioId) {
      setError('Selecciona un beneficiario.');
      return;
    }
    setOcupado(true);
    setError('');
    try {
      const incidencia = await ayudaApi.crearIncidencia({
        beneficiario_usuario_id: Number(beneficiarioId),
        categoria,
        descripcion,
        referencia: referencia.trim() || undefined,
      });
      setDescripcion('');
      setReferencia('');
      toast.exito(`Incidencia INC-${String(incidencia.id_incidencia).padStart(6, '0')} registrada para revisión.`);
      await onActualizar();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  }

  async function resolver(incidencia: IncidenciaBeneficiario, decision: string) {
    const resolucion = resoluciones[incidencia.id_incidencia]?.trim() ?? '';
    if (resolucion.length < 10) {
      setError('Escribe una resolución de al menos 10 caracteres antes de cerrar la revisión.');
      return;
    }
    if (decision === 'Restringida') {
      if (incidencia.creada_por === adminId) {
        setError('La restricción debe aprobarla un administrador distinto de quien registró la incidencia.');
        return;
      }
      const confirmado = window.confirm(
        `Se bloqueará el acceso completo de ${incidencia.beneficiario_nombre}. La cuenta no podrá iniciar sesión ni usar ningún módulo. La acción quedará auditada y otro administrador podrá levantarla. ¿Deseas continuar?`,
      );
      if (!confirmado) return;
    }
    setOcupado(true);
    setError('');
    try {
      await ayudaApi.revisarIncidencia(incidencia.id_incidencia, { decision, resolucion });
      toast.exito(decision === 'Restringida' ? 'Restricción aplicada y registrada.' : 'Revisión registrada.');
      await onActualizar();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  }

  async function levantar(incidencia: IncidenciaBeneficiario) {
    const motivo = motivosLevantamiento[incidencia.id_incidencia]?.trim() ?? '';
    if (motivo.length < 10) {
      setError('Escribe un motivo de al menos 10 caracteres para levantar el bloqueo.');
      return;
    }
    if (!window.confirm(`Se restablecerá el acceso de ${incidencia.beneficiario_nombre}. ¿Confirmas el levantamiento?`)) return;
    setOcupado(true);
    setError('');
    try {
      await ayudaApi.levantarRestriccion(incidencia.id_incidencia, motivo);
      toast.exito('Restricción levantada; la cuenta puede volver a iniciar sesión.');
      await onActualizar();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h2 className="font-display text-2xl font-bold text-text">Incidencias y observaciones</h2>
        <p className="mt-1 text-sm text-text-muted">Registro interno y confidencial para revisión administrativa.</p>
      </header>
      <Aviso>
        Registrar una incidencia no bloquea la cuenta ni confirma una acusación. Solo un administrador que no haya creado el reporte puede aplicar una restricción; esa acción bloquea el acceso completo y queda auditada.
      </Aviso>
      {error && <Aviso error>{error}</Aviso>}
      <Panel titulo="Registrar incidencia" descripcion="Describe hechos observables y adjunta una referencia de respaldo. Evita conclusiones no verificadas.">
        <form className="space-y-4" onSubmit={registrar}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo titulo="Beneficiario *">
              <select className={claseInput} required value={beneficiarioId} onChange={(event) => setBeneficiarioId(event.target.value)}>
                <option value="">Selecciona una ficha</option>
                {fichas.map((ficha) => (
                  <option key={ficha.id_usuario} value={ficha.id_usuario}>
                    {ficha.nombre} {ficha.apellido} · BEN-{String(ficha.id_usuario).padStart(6, '0')}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo titulo="Categoría *">
              <select className={claseInput} value={categoria} onChange={(event) => setCategoria(event.target.value)}>
                {categorias.map((item) => <option key={item}>{item}</option>)}
              </select>
            </Campo>
          </div>
          <Campo titulo="Observación de hechos *" ayuda="10–3000 caracteres. Este registro queda visible solo para administradores.">
            <textarea className={claseInput} required minLength={10} maxLength={3000} rows={4} value={descripcion} onChange={(event) => setDescripcion(event.target.value)} placeholder="Describe qué ocurrió, cuándo y qué información verificable lo respalda." />
          </Campo>
          <Campo titulo="Referencia de respaldo" ayuda="Opcional: número de caso, documento o referencia interna. No pegues contraseñas ni datos bancarios.">
            <input className={claseInput} maxLength={1000} value={referencia} onChange={(event) => setReferencia(event.target.value)} />
          </Campo>
          <div className="flex justify-end">
            <button className={btnPrimario} disabled={ocupado || !fichas.length}>
              {ocupado ? 'Guardando…' : 'Registrar para revisión'}
            </button>
          </div>
        </form>
      </Panel>

      <section className="space-y-3" aria-label="Incidencias registradas">
        <h3 className="font-display text-xl font-bold text-text">Casos registrados</h3>
        {!incidencias.length ? (
          <Vacio titulo="No hay incidencias registradas" detalle="Los reportes aparecerán aquí para su revisión administrativa." />
        ) : incidencias.map((incidencia) => (
          <article key={incidencia.id_incidencia} className="rounded-xl border border-border bg-surface-elevated p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wide text-primary">INC-{String(incidencia.id_incidencia).padStart(6, '0')} · {incidencia.categoria}</p>
                <h4 className="mt-1 font-display text-lg font-bold text-text">{incidencia.beneficiario_nombre}</h4>
                <p className="text-xs text-text-muted">Documento {incidencia.documento} · Registrada {fechaCorta(incidencia.creada_en)} por {incidencia.creador_nombre}</p>
              </div>
              <Estado valor={incidencia.estado === 'Observacion' ? 'Observación' : incidencia.estado} />
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm text-text">{incidencia.descripcion}</p>
            {incidencia.referencia && <p className="mt-2 break-words text-xs text-text-subtle">Referencia: {incidencia.referencia}</p>}
            {incidencia.resolucion && (
              <div className="mt-3 rounded-lg border border-border bg-surface p-3 text-sm">
                <span className="font-semibold">Resolución de {incidencia.revisor_nombre}:</span> {incidencia.resolucion}
              </div>
            )}
            {incidencia.estado === 'Pendiente' && (
              <div className="mt-4 space-y-3 border-t border-border pt-4">
                <Campo titulo="Resolución *">
                  <textarea className={claseInput} minLength={10} maxLength={3000} rows={2} value={resoluciones[incidencia.id_incidencia] ?? ''} onChange={(event) => setResoluciones((current) => ({ ...current, [incidencia.id_incidencia]: event.target.value }))} placeholder="Explica por qué queda como observación, se descarta o se restringe." />
                </Campo>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={btnSecundario} disabled={ocupado} onClick={() => void resolver(incidencia, 'Observacion')}>Dejar observación</button>
                  <button type="button" className={btnSecundario} disabled={ocupado} onClick={() => void resolver(incidencia, 'Descartada')}>Descartar reporte</button>
                  <button type="button" className="rounded-xl border border-error/40 px-4 py-2 text-sm font-bold text-error disabled:opacity-50" disabled={ocupado || incidencia.creada_por === adminId} title={incidencia.creada_por === adminId ? 'La restricción requiere una segunda persona administradora.' : undefined} onClick={() => void resolver(incidencia, 'Restringida')}>Aplicar bloqueo completo</button>
                </div>
                {incidencia.creada_por === adminId && <p className="text-xs text-text-subtle">Para evitar conflictos de interés, otra persona administradora debe revisar y aplicar una restricción.</p>}
              </div>
            )}
            {incidencia.estado === 'Restringida' && (
              <div className="mt-4 space-y-3 rounded-lg border border-error/30 bg-error-soft p-4">
                <p className="text-sm font-bold text-error">Acceso completo bloqueado tras revisión de {incidencia.revisor_nombre}.</p>
                <Campo titulo="Motivo para levantar la restricción *">
                  <textarea className={claseInput} minLength={10} maxLength={2000} rows={2} value={motivosLevantamiento[incidencia.id_incidencia] ?? ''} onChange={(event) => setMotivosLevantamiento((current) => ({ ...current, [incidencia.id_incidencia]: event.target.value }))} />
                </Campo>
                <button type="button" className={btnSecundario} disabled={ocupado} onClick={() => void levantar(incidencia)}>Levantar restricción</button>
              </div>
            )}
            <details className="mt-4 border-t border-border pt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-text">Ver historial de revisión</summary>
              <ol className="mt-3 space-y-2">
                {incidencia.historial.map((evento) => (
                  <li key={evento.id_evento} className="border-l-2 border-primary/30 pl-3">
                    <p className="font-semibold text-text">{evento.accion} · {fechaCorta(evento.fecha)}</p>
                    <p className="text-xs text-text-muted">{evento.actor_nombre}: {evento.detalle}</p>
                  </li>
                ))}
              </ol>
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
