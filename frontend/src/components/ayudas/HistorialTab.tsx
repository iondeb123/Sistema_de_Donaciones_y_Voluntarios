import { useMemo, useState } from 'react';
import type { EventoHistorialAyuda, FichaBeneficiario } from '../../types/ayuda.types';
import { Campo, Estado, Paginacion, Panel, Vacio, claseInput, fechaCorta } from './Compartidos';

const tipos = [
  { id: '', nombre: 'Todos los eventos' },
  { id: 'ficha', nombre: 'Fichas' },
  { id: 'solicitud', nombre: 'Solicitudes' },
  { id: 'evaluacion', nombre: 'Evaluaciones' },
  { id: 'adjunto', nombre: 'Documentos' },
  { id: 'apoyo', nombre: 'Apoyos y entregas' },
];

const nombreTipo = (tipo: EventoHistorialAyuda['tipo']) =>
  tipos.find((item) => item.id === tipo)?.nombre ?? tipo;

export default function HistorialTab({
  eventos,
  fichas,
  admin,
}: {
  eventos: EventoHistorialAyuda[];
  fichas: FichaBeneficiario[];
  admin: boolean;
}) {
  const [busqueda, setBusqueda] = useState('');
  const [tipo, setTipo] = useState('');
  const [pagina, setPagina] = useState(1);
  const porUsuario = useMemo(
    () => new Map(fichas.map((ficha) => [ficha.id_usuario, ficha])),
    [fichas],
  );
  const filtrados = eventos.filter((evento) => {
    const ficha = porUsuario.get(evento.beneficiario_usuario_id);
    const texto = [
      evento.codigo,
      evento.estado,
      evento.descripcion,
      evento.actor_nombre,
      ficha?.nombre,
      ficha?.apellido,
      ficha?.documento,
    ]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase();
    return (!tipo || evento.tipo === tipo) && texto.includes(busqueda.toLocaleLowerCase());
  });
  const porPagina = 12;
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / porPagina)));
  const visibles = filtrados.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  return (
    <div className="space-y-5">
      <header>
        <h2 className="font-display text-2xl font-bold text-text">
          {admin ? 'Historial del módulo' : 'Historial de mi ficha y ayudas'}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          {admin
            ? 'Consulta en orden cronológico los cambios y actividades de beneficiarios, solicitudes y entregas.'
            : 'Consulta las revisiones, documentos, evaluaciones y avances de tus solicitudes y apoyos.'}
        </p>
      </header>
      <Panel titulo="Buscar en el historial">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo titulo={admin ? 'Beneficiario, código o actividad' : 'Código o actividad'}>
            <input
              className={claseInput}
              value={busqueda}
              placeholder="Ej. BEN-000021 o entrega alimentaria"
              onChange={(event) => {
                setBusqueda(event.target.value);
                setPagina(1);
              }}
            />
          </Campo>
          <Campo titulo="Tipo de evento">
            <select
              className={claseInput}
              value={tipo}
              onChange={(event) => {
                setTipo(event.target.value);
                setPagina(1);
              }}
            >
              {tipos.map((item) => (
                <option key={item.id} value={item.id}>{item.nombre}</option>
              ))}
            </select>
          </Campo>
        </div>
        <p className="text-xs text-text-subtle">
          {filtrados.length} {filtrados.length === 1 ? 'evento' : 'eventos'}
        </p>
      </Panel>
      {!visibles.length ? (
        <Vacio
          titulo="Todavía no hay eventos para mostrar"
          detalle="Cuando se registre o revise una ficha, una solicitud o una entrega, su actividad aparecerá aquí."
        />
      ) : (
        <ol className="space-y-3" aria-label="Eventos del historial">
          {visibles.map((evento, indice) => {
            const ficha = porUsuario.get(evento.beneficiario_usuario_id);
            return (
              <li
                key={`${evento.tipo}-${evento.codigo}-${evento.fecha}-${indice}`}
                className="grid grid-cols-[auto_1fr] gap-3 rounded-xl border border-border bg-surface-elevated p-4 sm:grid-cols-[115px_1fr_auto] sm:items-start"
              >
                <time className="text-xs font-medium text-text-subtle">
                  {fechaCorta(evento.fecha)}
                </time>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tracking-wide text-primary">{evento.codigo}</span>
                    {admin && ficha && (
                      <span className="text-xs text-text-muted">{ficha.nombre} {ficha.apellido}</span>
                    )}
                  </div>
                  <p className="mt-1 break-words text-sm text-text">{evento.descripcion}</p>
                  <p className="mt-2 text-xs text-text-subtle">Registrado por {evento.actor_nombre}</p>
                </div>
                <div className="col-start-2 sm:col-start-auto">
                  <span className="mr-2 text-[10px] font-bold uppercase text-text-subtle">{nombreTipo(evento.tipo)}</span>
                  <Estado valor={evento.estado} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {filtrados.length > porPagina && (
        <Paginacion pagina={paginaActual} total={filtrados.length} onChange={setPagina} />
      )}
    </div>
  );
}
