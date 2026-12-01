import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { FileText, Wallet, Printer, Camera } from "lucide-react";

import { abrirDocumento, abrirDocumentoCredito } from "../api/creditos.api";

import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  CabeceraDetalle,
  DatoContexto,
  PanelLateral,
  SeccionLateral,
  DataItem,
  DataList,
  Spinner,
} from "../../../shared/ui";

import { useCreditoDetalle } from "../hooks/useCreditoDetalle";
import { BotonesImpresion } from "../components/BotonesImpresion";
import { CifrasCredito } from "../components/CifrasCredito";
import { DesgloseEntrega } from "../components/DesgloseEntrega";
import {
  formatearFechaHora,
  formatearFechaSolo,
  formatearMoneda,
} from "../../../shared/lib/formato";
import { useAuth } from "../../auth/hooks/useAuth";
import { EstadoCuentaCredito } from "../../pagos/components/EstadoCuentaCredito";
import { useEstadoCuenta } from "../../pagos/hooks/useEstadoCuenta";
import { ROLES_CAPTURA_PAGOS } from "../../pagos/types";
import { ROLES } from "../../../shared/constants/roles";

const CAL: Record<string, "success" | "warning" | "danger"> = {
  BUENO: "success",
  REGULAR: "warning",
  MALO: "danger",
};

const DOCS: Record<string, string> = {
  INE_FRENTE: "INE frente",
  INE_REVERSO: "INE reverso",
  COMPROBANTE_DOMICILIO: "Comprobante de domicilio",
  SOLICITUD: "Solicitud de firmada",
  PAGARE_ANVERSO: "Pagaré - anverso",
  PAGARE_REVERSO: "Pagaré - reverso",
  ACTA_DEFUNCION: "Acta de defunción"
};

const DUENOS: Record<string, string> = {
  TITULAR: "Titular",
  AVAL_1: "Aval 1",
  AVAL_2: "Aval 2",
};

const FOTOS_ENTREGA = ["FACHADA", "FIRMA", "ENTREGA"];

export function DetalleCreditoPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);
  const navigate = useNavigate();

  const { detalle, cargando, error, recargar } = useCreditoDetalle(idNumerico);
  // Una sola petición para la cabecera y la sección de estado de cuenta.
  const estadoCuenta = useEstadoCuenta(Number.isNaN(idNumerico) ? null : idNumerico);

  const { sesion } = useAuth();
  const puedeCapturarPagos = !!sesion && ROLES_CAPTURA_PAGOS.includes(sesion.rol);



  const migas = [
    { label: "Inicio", ruta: "/inicio" },
    { label: "Créditos", ruta: "/creditos" },
    { label: detalle ? `Crédito ${detalle.credito.numero_credito}` : "Detalle del crédito" },
  ];

  if (Number.isNaN(idNumerico)) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="Dirección inválida">
          El identificador del crédito no es válido.
        </Alert>
      </>
    );
  }

  if (cargando) {
    return (
      <>
        <Breadcrumb items={migas} />
        <div className="rounded-xl border border-slate-200 bg-white py-20">
          <Spinner centered size="lg" />
        </div>
      </>
    );
  }

  if (error || !detalle) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="No se pudo abrir el crédito">
          {error ?? "Error desconocido."}
        </Alert>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate("/creditos")}>
            Volver a la consulta
          </Button>
        </div>
      </>
    );
  }

  const { credito, cliente, avales, garantias, documentos, solicitud, movimientos } =
    detalle;

  const documentosCredito: any[] = detalle.documentos_credito ?? [];

  const fotosEntrega = documentosCredito.filter((d)=> FOTOS_ENTREGA.includes(d.tipo));

  const otrosDocumentos = documentosCredito.filter((d) => !FOTOS_ENTREGA.includes(d.tipo));

  const estado = estadoCuenta.datos?.estado_cuenta ?? null;
  const recibePagos =
    estadoCuenta.datos?.credito.estatus === "ENTREGADO" && !!estado && estado.saldo > 0;

  const plazoTotal = credito.plazo + credito.semanas_adicionales;

  /*  Entregar es de admin y gerente, igual que en el backend; allá el
      gerente además queda limitado a su zona. Solo tiene sentido mientras
      el crédito siga NO ENTREGADO.  */
  const puedeEntregar =
    (sesion?.rol === ROLES.ADMINISTRADOR ||
      sesion?.rol === ROLES.GERENTE_ZONA ||
      sesion?.rol === ROLES.PROMOTOR) &&
    credito.estatus === "NO ENTREGADO";

  return (
    <>
      <div className="print:hidden">
        <Breadcrumb items={migas} />
      </div>
    

      <CabeceraDetalle
        titulo={`Crédito ${credito.numero_credito}`}
        insignias={
          <>
            {credito.calificacion !== "BUENO" && (
              <Badge variant={CAL[credito.calificacion] ?? "neutral"}>
                {credito.calificacion}
              </Badge>
            )}
            {credito.liquidado && <Badge variant="neutral">Liquidado</Badge>}
            {credito.demanda && <Badge variant="danger">En demanda</Badge>}
          </>
        }
        contexto={[
          <Link
            to={`/clientes/${cliente.id}`}
            className="font-medium text-slate-900 hover:text-primary-700"
          >
            {cliente.nombre}
          </Link>,
          <>
            Cliente <DatoContexto>{cliente.numero_cliente}</DatoContexto>
          </>,
          <>
            Zona <DatoContexto>{`${credito.zona ?? "—"}-${credito.sector ?? "—"}`}</DatoContexto>
          </>,
          <>
            Capturó <DatoContexto>{credito.usuario_alta}</DatoContexto>
          </>,
          ...(estadoCuenta.datos?.credito.promotora
            ? [
                <>
                  Promotora{" "}
                  <DatoContexto>
                    {estadoCuenta.datos.credito.promotora.nombre ??
                      estadoCuenta.datos.credito.promotora.usuario}
                  </DatoContexto>
                </>,
              ]
            : []),
          ...(estadoCuenta.datos
            ? [
                <>
                  Vigentes{" "}
                  <DatoContexto>
                    {estadoCuenta.datos.credito.participacion_cliente} como cliente ·{" "}
                    {estadoCuenta.datos.credito.participacion_aval} como aval
                  </DatoContexto>
                </>,
              ]
            : []),
        ]}
        acciones={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {puedeEntregar && (
              <Link to={`/creditos/${credito.id}/entrega`}>
                <Button>Entregar crédito</Button>
              </Link>
            )}
            <Link to={`/creditos/${credito.id}/historico`}>
              <Button variant="secondary">Histórico</Button>
            </Link>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer size={16} aria-hidden="true" />
              Imprimir
            </Button>
            <BotonesImpresion idCredito={credito.id} numeroCredito={credito.numero_credito} />
          </div>
        }
      >
        <CifrasCredito
          estado={estado}
          cargando={estadoCuenta.cargando}
          error={estadoCuenta.error}
          accion={
            puedeCapturarPagos && recibePagos ? (
              <Button
                onClick={() =>
                  navigate(`/pagos/registrar?credito=${credito.numero_credito}`)
                }
              >
                <Wallet size={16} aria-hidden="true" />
                Registrar pago
              </Button>
            ) : null
          }
        />
      </CabeceraDetalle>

      {credito.fallos >= 2 && (
        <div className="mb-6">
          <Alert
            variant={credito.fallos >= 3 ? "error" : "warning"}
            title={
              credito.fallos >= 3 ? "Cliente con mal historial" : "Estampa de morosidad"
            }
          >
            {credito.fallos} fallos acumulados en la vida del crédito.
            {credito.fallos >= 3 &&
              " No aplica para incremento de monto en renovaciones."}
          </Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Principal: lo que se consulta a diario. */}
        <div className="min-w-0 lg:col-span-2">
          <EstadoCuentaCredito
            datos={estadoCuenta.datos}
            cargando={estadoCuenta.cargando}
            error={estadoCuenta.error}
          />
        </div>

        {/* Lateral: condiciones y lo administrativo, en una sola tarjeta. */}
        <div className="min-w-0">
        <PanelLateral etiqueta="Datos del crédito">
          <SeccionLateral titulo="Condiciones">
            <div className="flex flex-col gap-5">
              <DesgloseEntrega
                monto={credito.monto}
                gastosAdmin={credito.gastos_admin}
                serviciosFunerarios={credito.servicios_funerarios}
                saldoAnterior={credito.saldo_anterior}
                montoEntregar={credito.monto_entregar}
              />
                {credito.apoyo_economico && (
                <DataList titulo="Apoyo económico" compacta>
                  <DataItem label="Beneficiario">
                    {credito.beneficiario ?? "—"}
                  </DataItem>
                  {credito.tel_beneficiario && (
                    <DataItem label="Teléfono">{credito.tel_beneficiario}</DataItem>
                  )}
                </DataList>
              )}
              <DataList titulo="Pago" compacta>
                <DataItem
                  label="Plazo"
                  detalle={
                    credito.semanas_adicionales > 0
                      ? `${credito.plazo} + ${credito.semanas_adicionales} adicionales`
                      : undefined
                  }
                >
                  {plazoTotal} semanas
                </DataItem>
                <DataItem
                  label="Total a pagar"
                  detalle={
                    // Solo si la cuenta cuadra: no mostrar una multiplicación falsa.
                    Math.abs(credito.plazo * Number(credito.pago_fijo) - Number(credito.total_a_pagar)) < 0.01
                      ? `${credito.plazo} × ${formatearMoneda(credito.pago_fijo)}`
                      : undefined
                  }
                >
                  {formatearMoneda(credito.total_a_pagar)}
                </DataItem>
                  {Number(credito.pago_adelantado) > 0 && (
                  <DataItem label="Pago adelantado" detalle="abonado a la deuda">
                    −{formatearMoneda(credito.pago_adelantado)}
                  </DataItem>
                )}
                <DataItem label="Multas">{formatearMoneda(credito.multas)}</DataItem>
                <DataItem label="Prórroga">{credito.prorroga ? "Sí" : "No"}</DataItem>
              </DataList>

              <DataList titulo="Fechas" compacta>
                <DataItem label="Inicio">{formatearFechaSolo(credito.fecha_inicio)}</DataItem>
                <DataItem label="Fin estimado">
                  {formatearFechaSolo(credito.fecha_fin_estimada)}
                </DataItem>
              </DataList>
            </div>
          </SeccionLateral>

          <SeccionLateral
            titulo="Cliente"
            accion={
              <Link
                to={`/clientes/${cliente.id}`}
                className="text-sm font-medium text-primary-700 hover:underline"
              >
                Ver ficha
              </Link>
            }
          >
            <DataList compacta>
              <DataItem label="Nombre">{cliente.nombre}</DataItem>
              <DataItem label="CURP" mono>
                {cliente.curp}
              </DataItem>
              <DataItem label="Teléfono">{cliente.telefono}</DataItem>
              <DataItem label="Domicilio">
                {cliente.domicilio
                  ? [
                      `${cliente.domicilio.calle} ${cliente.domicilio.numero_ext ?? ""}`.trim(),
                      cliente.domicilio.colonia,
                    ]
                      .filter(Boolean)
                      .join(", ")
                  : null}
              </DataItem>
            </DataList>
          </SeccionLateral>

          {avales.length > 0 && (
            <SeccionLateral titulo={avales.length === 1 ? "Aval" : `Avales (${avales.length})`}>
              <div className="flex flex-col gap-4">
                {avales.map((a: any) => (
                  <DataList
                    key={a.orden}
                    titulo={avales.length > 1 ? `Aval ${a.orden}` : undefined}
                    compacta
                  >
                    <DataItem label="Nombre">{a.nombre}</DataItem>
                    <DataItem label="CURP" mono>
                      {a.curp}
                    </DataItem>
                    <DataItem label="Parentesco">{a.parentesco}</DataItem>
                    <DataItem label="Teléfono">{a.telefono}</DataItem>
                  </DataList>
                ))}
              </div>
            </SeccionLateral>
          )}

          {(garantias.length > 0 ||
            documentos.length > 0 ||
            documentosCredito.length > 0) && (
            <SeccionLateral titulo="Garantías y documentos">
              <div className="flex flex-col gap-4">
                {garantias.length > 0 && (
                  <div>
                    <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Garantías
                    </h3>
                    <ul className="divide-y divide-slate-100 text-sm">
                      {garantias.map((g: any) => (
                        <li key={g.id} className="flex items-center justify-between gap-2 py-1.5">
                          <span className="min-w-0 text-slate-900">
                            {g.articulo}
                            {g.marca && <span className="text-slate-500"> · {g.marca}</span>}
                          </span>
                          <span className="shrink-0 text-xs text-slate-500">
                            {DUENOS[g.propietario] ?? g.propietario}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {documentos.length > 0 && (
                  <div>
                    <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Expediente
                    </h3>
                    {/*  Cada renglón abre el archivo. La ruta exige el
                         header de autorización, así que no sirve un
                         <a href>: se baja por blob, igual que los PDFs.  */}
                    <ul className="divide-y divide-slate-100 text-sm">
                      {documentos.map((d: any) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() =>
                              abrirDocumento(
                                d.id,
                                `${d.propietario}-${d.tipo}`.toLowerCase()
                              )
                            }
                            className="flex w-full items-center gap-2 py-1.5 text-left hover:text-primary-700"
                          >
                            <FileText
                              size={15}
                              className="shrink-0 text-slate-500"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate text-slate-900">
                              {DOCS[d.tipo] ?? d.tipo}
                            </span>
                            <span className="shrink-0 text-xs text-slate-500">
                              {DUENOS[d.propietario] ?? d.propietario}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {otrosDocumentos.length > 0 && (
                  <div>
                    <h3 className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Del crédito
                    </h3>
                    <ul className="divide-y divide-slate-100 text-sm">
                      {otrosDocumentos.map((d: any) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() =>
                              abrirDocumentoCredito(d.id, d.tipo.toLowerCase())
                            }
                            className="flex w-full items-center gap-2 py-1.5 text-left hover:text-primary-700"
                          >
                            <FileText
                              size={15}
                              className="shrink-0 text-slate-500"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate text-slate-900">
                              {DOCS[d.tipo] ?? d.tipo}
                            </span>
                            <span className="shrink-0 text-xs text-slate-500">
                              {d.usuario_carga}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/*  Las fotos de la entrega van como un solo enlace a su
                     pantalla, que además trae el mapa y la distancia al
                     domicilio. Listarlas aquí sueltas sería la versión
                     pobre de algo que ya existe completo.  */}
                {fotosEntrega.length > 0 && (
                  <Link
                    to={`/creditos/${credito.id}/evidencia`}
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm hover:border-green-300"
                  >
                    <Camera size={15} className="shrink-0 text-green-700" aria-hidden="true" />
                    <span className="flex-1 font-medium text-green-900">
                      Evidencia de entrega
                    </span>
                    <span className="text-xs text-green-800">
                      {fotosEntrega.length} fotos
                    </span>
                  </Link>
                )}
              </div>
            </SeccionLateral>
          )}

          {solicitud && (
            <SeccionLateral titulo="Origen">
              <DataList compacta>
                <DataItem label="Folio">{solicitud.folio}</DataItem>
                <DataItem label="Capturó">{solicitud.usuario_captura}</DataItem>
                <DataItem label="Preaprobó">{solicitud.usuario_preaprueba}</DataItem>
                <DataItem label="Aprobó">{solicitud.usuario_aprueba}</DataItem>
              </DataList>
            </SeccionLateral>
          )}

          {movimientos.length > 0 && <Movimientos movimientos={movimientos} />}
        </PanelLateral>
        </div>
      </div>

      <FirmasImpresion />

    </>
  );
}

const MOVIMIENTOS_VISIBLES = 5;

/** Bitácora del crédito, en el orden del backend; los demás plegados. */
function Movimientos({ movimientos }: { movimientos: any[] }) {
  const [todos, setTodos] = useState(false);
  const visibles = todos ? movimientos : movimientos.slice(0, MOVIMIENTOS_VISIBLES);
  const ocultos = movimientos.length - MOVIMIENTOS_VISIBLES;

  return (
    <SeccionLateral titulo="Movimientos">
      <ul className="divide-y divide-slate-100">
        {visibles.map((m) => (
          <li key={m.id} className="py-2 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 font-medium text-slate-900">{m.tipo}</p>
              <p className="shrink-0 text-xs text-slate-500 tabular-nums">
                {formatearFechaHora(m.fecha)}
              </p>
            </div>
            {m.descripcion && <p className="mt-0.5 text-slate-600">{m.descripcion}</p>}
            <p className="mt-0.5 text-xs text-slate-500">{m.usuario}</p>
          </li>
        ))}
      </ul>
      {ocultos > 0 && (
        <button
          type="button"
          onClick={() => setTodos((v) => !v)}
          aria-expanded={todos}
          className="mt-2 text-sm font-medium text-primary-700 hover:underline"
        >
          {todos ? "Ver menos" : `Ver ${ocultos} más`}
        </button>
      )}
    </SeccionLateral>
  );
}

/*  Pie de firmas del histórico. Solo existe en papel: la hoja se imprime
    y la firman el cliente y el gerente. En pantalla no se renderiza,
    por eso va `hidden` y solo `grid` al imprimir.  */
function FirmasImpresion() {
  const campos = ["Firma del cliente", "Firma del gerente", "Fecha de visita"];

  return (
    <div className="mt-12 hidden grid-cols-3 gap-10 print:grid">
      {campos.map((c) => (
        <div key={c}>
          <div className="h-16 border-b border-slate-400" />
          <p className="mt-1.5 text-xs tracking-wide text-slate-600 uppercase">{c}</p>
        </div>
      ))}
    </div>
  );
}