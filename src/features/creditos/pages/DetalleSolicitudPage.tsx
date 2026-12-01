import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Download, Eye } from "lucide-react";

import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  CabeceraDetalle,
  Card,
  DataItem,
  DataList,
  DatoContexto,
  PanelLateral,
  SeccionLateral,
  Spinner,
} from "../../../shared/ui";

import { abrirDocumento } from "../api/creditos.api";
import { ModalDictamen } from "../components/ModalDictamen";
import { useSolicitudDetalle } from "../hooks/useSolicitudDetalle";
import type { Dictamen, DomicilioDetalle, SolicitudListado } from "../types";
import {
  formatearFechaHora,
  formatearFechaSolo,
  formatearMoneda,
} from "../../../shared/lib/formato";
import { useAuth } from "../../auth/hooks/useAuth";
import { ROLES } from "../../../shared/constants/roles";

type Accion = "preaprobar" | "aprobar" | "rechazar";

/*  Insignia solo para lo que espera a alguien o es excepción. Aprobada y
    cancelada van como texto, igual que en el resto de la app.  */
const INSIGNIA_DICTAMEN: Record<string, "warning" | "info" | "danger"> = {
  PENDIENTE: "warning",
  PREAPROBADA: "info",
  RECHAZADA: "danger",
};

const DOCS: Record<string, string> = {
  INE_FRENTE: "INE frente",
  INE_REVERSO: "INE reverso",
  COMPROBANTE_DOMICILIO: "Comprobante de domicilio",
};

const DUENOS: Record<string, string> = {
  TITULAR: "Titular",
  AVAL_1: "Aval 1",
  AVAL_2: "Aval 2",
};

function enUnaLinea(d: DomicilioDetalle | null | undefined) {
  if (!d) return "—";

  const partes = [
    [d.calle, d.numero_ext].filter(Boolean).join(" "),
    d.numero_int ? `int. ${d.numero_int}` : null,
    d.colonia,
    d.municipio,
  ].filter(Boolean);

  return partes.join(", ") || "—";
}

export function DetalleSolicitudPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);
  const navigate = useNavigate();
  const { sesion } = useAuth();

  const { detalle, cargando, error, recargar } = useSolicitudDetalle(idNumerico);

  const [accion, setAccion] = useState<Accion>("preaprobar");
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const migas = [
    { label: "Créditos", ruta: "/creditos" },
    { label: "Solicitudes", ruta: "/creditos/solicitudes" },
    { label: detalle ? `Folio ${detalle.solicitud.folio}` : "Solicitud" },
  ];

  if (cargando) {
    return (
      <>
        <Breadcrumb items={migas} />
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      </>
    );
  }

  if (error || !detalle) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="No se pudo abrir la solicitud">
          {error ?? "Error desconocido."}
        </Alert>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate("/creditos/solicitudes")}>
            Volver al listado
          </Button>
        </div>
      </>
    );
  }

  const { solicitud, condiciones, cliente, avales, garantias, documentos } = detalle;
  const anterior = detalle.credito_anterior;

  const esAdmin = sesion?.rol === ROLES.ADMINISTRADOR;
  const esGerente = sesion?.rol === ROLES.GERENTE_ZONA;
  const puedeDictaminar = esAdmin || esGerente;

  const puedePreaprobar = puedeDictaminar && solicitud.dictamen === "PENDIENTE";
  const puedeAprobar = esAdmin && solicitud.dictamen === "PREAPROBADA";
  const puedeRechazar =
    puedeDictaminar &&
    (solicitud.dictamen === "PENDIENTE" || solicitud.dictamen === "PREAPROBADA");

  /*  ModalDictamen espera un SolicitudListado. Se arma aquí con lo que ya
      tenemos en vez de duplicar el modal.  */
  const paraModal: SolicitudListado = {
    id: solicitud.id,
    folio: solicitud.folio,
    dictamen: solicitud.dictamen as Dictamen,
    tipo: solicitud.tipo,
    monto: condiciones.monto,
    plazo: condiciones.plazo,
    pago_fijo: condiciones.pago_fijo,
    monto_entregar: condiciones.monto_entregar,
    zona: solicitud.zona,
    sector: solicitud.sector,
    fecha_captura: solicitud.fecha_captura,
    usuario_captura: solicitud.usuario_captura,
    id_cliente: cliente.id,
    numero_cliente: cliente.numero_cliente,
    nombre: cliente.nombre,
    curp: cliente.curp,
    telefono: cliente.tel_principal,
    total_avales: avales.length,
  };

  const abrir = (a: Accion) => {
    setAccion(a);
    setAbierto(true);
  };

  /*  El saldo anterior se congeló al capturar. Si el cliente pagó entre
      esa fecha y hoy, lo que se va a descontar ya no es lo que debe.
      Quien aprueba tiene que verlo antes de firmar.  */
  const saldoDesfasado =
    anterior !== null &&
    Math.abs(Number(anterior.saldo_congelado) - anterior.saldo_hoy) > 0.009;

  const descuentos = [
    { label: "Gastos de administración", valor: Number(condiciones.gastos_admin) },
    { label: "Apoyo económico", valor: Number(condiciones.servicios_funerarios) },
    { label: "Saldo anterior", valor: Number(condiciones.saldo_anterior) },
  ].filter((d) => d.valor > 0);

  return (
    <>
      <Breadcrumb items={migas} />

      {aviso && (
        <div className="mb-4">
          <Alert variant="success">{aviso}</Alert>
        </div>
      )}

      <CabeceraDetalle
        titulo={`Solicitud ${solicitud.folio}`}
        insignias={
          <>
            {INSIGNIA_DICTAMEN[solicitud.dictamen] && (
              <Badge variant={INSIGNIA_DICTAMEN[solicitud.dictamen]}>
                {solicitud.dictamen}
              </Badge>
            )}
            {cliente.en_lista_negra && <Badge variant="danger">Lista negra</Badge>}
          </>
        }
        contexto={[
          <Link
            to={`/clientes/${cliente.id}`}
            className="font-medium text-slate-900 hover:text-primary-700"
          >
            {cliente.nombre}
          </Link>,
          <DatoContexto>Cliente {cliente.numero_cliente}</DatoContexto>,
          <DatoContexto>
            Zona {solicitud.zona ?? "—"} · Sector {solicitud.sector ?? "—"}
          </DatoContexto>,
          <DatoContexto>{solicitud.tipo}</DatoContexto>,
          ...(INSIGNIA_DICTAMEN[solicitud.dictamen]
            ? []
            : [<DatoContexto>{solicitud.dictamen}</DatoContexto>]),
        ]}
        acciones={
          <div className="flex flex-wrap gap-2">
            {puedePreaprobar && (
              <Button size="sm" onClick={() => abrir("preaprobar")}>
                Preaprobar
              </Button>
            )}
            {puedeAprobar && (
              <Button size="sm" onClick={() => abrir("aprobar")}>
                Aprobar
              </Button>
            )}
            {puedeRechazar && (
              <Button size="sm" variant="danger" onClick={() => abrir("rechazar")}>
                Rechazar
              </Button>
            )}
          </div>
        }
      />

      {solicitud.dictamen === "RECHAZADA" && solicitud.motivo_rechazo && (
        <div className="mb-6">
          <Alert variant="error" title="Motivo del rechazo">
            {solicitud.motivo_rechazo}
          </Alert>
        </div>
      )}

      {cliente.en_lista_negra && (
        <div className="mb-6">
          <Alert variant="error" title="El cliente está en lista negra">
            No se puede aprobar mientras siga vetado.
          </Alert>
        </div>
      )}

      {avales.some((a) => a.en_lista_negra) && (
        <div className="mb-6">
          <Alert variant="error" title="Hay un aval en lista negra">
            {avales
              .filter((a) => a.en_lista_negra)
              .map((a) => a.nombre)
              .join(", ")}
          </Alert>
        </div>
      )}

      {saldoDesfasado && anterior && (
        <div className="mb-6">
          <Alert variant="warning" title="El saldo anterior cambió desde la captura">
            Se capturó {formatearMoneda(anterior.saldo_congelado)} y hoy el crédito{" "}
            {anterior.numero_credito} debe {formatearMoneda(anterior.saldo_hoy)}. Al
            aprobar se descuenta el capturado, no el de hoy.
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Principal: lo que se revisa para dictaminar. */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <Card title="Condiciones">
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              <DataList titulo="Entrega" compacta>
                <DataItem label="Monto del crédito">
                  {formatearMoneda(condiciones.monto)}
                </DataItem>
                {descuentos.map((d) => (
                  <DataItem key={d.label} label={d.label}>
                    −{formatearMoneda(d.valor)}
                  </DataItem>
                ))}
                <DataItem label="Recibe en efectivo">
                  {formatearMoneda(condiciones.monto_entregar)}
                </DataItem>
              </DataList>

              <DataList titulo="Pago" compacta>
                <DataItem label="Plazo">{condiciones.plazo} semanas</DataItem>
                <DataItem label="Pago semanal">
                  {formatearMoneda(condiciones.pago_fijo)}
                </DataItem>
                <DataItem
                  label="Total a pagar"
                  detalle={`${condiciones.plazo} × ${formatearMoneda(condiciones.pago_fijo)}`}
                >
                  {formatearMoneda(condiciones.total_a_pagar)}
                </DataItem>
                {Number(condiciones.pago_adelantado) > 0 && (
                  <DataItem label="Pago adelantado" detalle="abonado a la deuda">
                    −{formatearMoneda(condiciones.pago_adelantado)}
                  </DataItem>
                )}
              </DataList>
            </div>

            {condiciones.apoyo_economico && (
              <div className="mt-5 border-t border-slate-200 pt-4">
                <DataList titulo="Apoyo económico" compacta>
                  <DataItem label="Beneficiario">
                    {condiciones.beneficiario ?? "—"}
                  </DataItem>
                  {condiciones.tel_beneficiario && (
                    <DataItem label="Teléfono">{condiciones.tel_beneficiario}</DataItem>
                  )}
                </DataList>
              </div>
            )}
          </Card>

          <Card title={`Avales (${avales.length})`}>
            {avales.length === 0 ? (
              <p className="text-sm text-slate-500">Sin avales capturados.</p>
            ) : (
              <div className="flex flex-col gap-5">
                {avales.map((a) => (
                  <div
                    key={a.orden}
                    className="border-t border-slate-200 pt-4 first:border-0 first:pt-0"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{a.nombre}</span>
                      <span className="text-sm text-slate-500">Aval {a.orden}</span>
                      {a.en_lista_negra && <Badge variant="danger">Lista negra</Badge>}
                    </div>
                    <DataList compacta>
                      <DataItem label="CURP" mono>
                        {a.curp}
                      </DataItem>
                      <DataItem label="Parentesco">{a.parentesco ?? "—"}</DataItem>
                      <DataItem label="Ocupación">{a.ocupacion ?? "—"}</DataItem>
                      <DataItem label="Teléfono">
                        {a.telefono ?? a.tel_principal ?? "—"}
                      </DataItem>
                      <DataItem label="Domicilio">{enUnaLinea(a.domicilio)}</DataItem>
                    </DataList>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={`Garantías (${garantias.length})`}>
            {garantias.length === 0 ? (
              <p className="text-sm text-slate-500">Sin garantías capturadas.</p>
            ) : (
              <DataList compacta>
                {garantias.map((g) => (
                  <DataItem
                    key={g.id}
                    label={`${DUENOS[g.propietario] ?? g.propietario} · ${g.orden}`}
                  >
                    {g.articulo}
                    {g.marca ? ` — ${g.marca}` : ""}
                  </DataItem>
                ))}
              </DataList>
            )}
          </Card>

          <Card title={`Documentos (${documentos.length})`}>
            {documentos.length === 0 ? (
              <p className="text-sm text-slate-500">
                No se subió ningún documento con esta solicitud.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-slate-200">
                {documentos.map((d) => {
                  const nombre =
                    d.nombre_original ?? `${d.propietario}-${d.tipo}`.toLowerCase();

                  return (
                    <li
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">
                          {DOCS[d.tipo] ?? d.tipo}
                        </p>
                        <p className="text-sm text-slate-500">
                          {DUENOS[d.propietario] ?? d.propietario} ·{" "}
                          {formatearFechaHora(d.fecha_carga)} · {d.usuario_carga}
                        </p>
                      </div>

                      {/*  La ruta exige el header de autorización, así que
                          no sirve un <a href>: se baja por blob.  */}
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => abrirDocumento(d.id, nombre)}
                        >
                          <Eye size={16} /> Ver
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => abrirDocumento(d.id, nombre, true)}
                        >
                          <Download size={16} />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        {/* Lateral: quién es el cliente y por dónde va el trámite. */}
        <div className="min-w-0">
          <PanelLateral etiqueta="Datos de la solicitud">
            <SeccionLateral titulo="Cliente">
              <DataList compacta>
                <DataItem label="CURP" mono>
                  {cliente.curp}
                </DataItem>
                <DataItem label="Nacimiento">
                  {cliente.fecha_nac ? formatearFechaSolo(cliente.fecha_nac) : "—"}
                </DataItem>
                <DataItem label="Ocupación">{cliente.ocupacion ?? "—"}</DataItem>
                <DataItem label="Estado civil">{cliente.estado_civil ?? "—"}</DataItem>
                <DataItem label="Teléfono">{cliente.tel_principal ?? "—"}</DataItem>
                {cliente.tel_2 && <DataItem label="Teléfono 2">{cliente.tel_2}</DataItem>}
                <DataItem label="Domicilio">
                  {enUnaLinea(cliente.domicilios[0])}
                </DataItem>
              </DataList>
            </SeccionLateral>

            {anterior && (
              <SeccionLateral titulo="Renueva">
                <DataList compacta>
                  <DataItem label="Crédito">
                    <Link
                      to={`/creditos/${anterior.id}`}
                      className="font-medium text-primary-700 hover:underline"
                    >
                      {anterior.numero_credito}
                    </Link>
                  </DataItem>
                  <DataItem label="Saldo capturado">
                    {formatearMoneda(anterior.saldo_congelado)}
                  </DataItem>
                  <DataItem label="Saldo hoy">
                    {formatearMoneda(anterior.saldo_hoy)}
                  </DataItem>
                </DataList>
              </SeccionLateral>
            )}

            <SeccionLateral titulo="Trámite">
              <DataList compacta>
                <DataItem label="Capturó" detalle={solicitud.usuario_captura}>
                  {formatearFechaHora(solicitud.fecha_captura)}
                </DataItem>
                <DataItem
                  label="Preaprobó"
                  detalle={solicitud.usuario_preaprueba ?? undefined}
                >
                  {solicitud.fecha_preaprueba
                    ? formatearFechaHora(solicitud.fecha_preaprueba)
                    : "—"}
                </DataItem>
                <DataItem label="Aprobó" detalle={solicitud.usuario_aprueba ?? undefined}>
                  {solicitud.fecha_aprueba
                    ? formatearFechaHora(solicitud.fecha_aprueba)
                    : "—"}
                </DataItem>
              </DataList>

              {solicitud.observaciones && (
                <p className="mt-3 text-sm text-slate-600">{solicitud.observaciones}</p>
              )}
            </SeccionLateral>
          </PanelLateral>
        </div>
      </div>

      <ModalDictamen
        solicitud={abierto ? paraModal : null}
        accion={accion}
        onCerrar={() => setAbierto(false)}
        onExito={(mensaje) => {
          setAbierto(false);
          setAviso(mensaje);
          recargar();
        }}
      />
    </>
  );
}