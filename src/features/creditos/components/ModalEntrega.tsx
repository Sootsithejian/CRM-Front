import { useRef, useState } from "react";

import { Alert, Button, Modal } from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { formatearFechaSolo, formatearMoneda } from "../../../shared/lib/formato";

import { entregarCredito } from "../api/creditos.api";

/*  Confirmación de entrega.
    al entregar se fija fecha_inicio al día de hoy y
    de ahí cuelga todo el calendario (las semanas, el primer corte a los
    7 días y el fin estimado). Si se marca el día equivocado, el crédito
    queda descuadrado y no hay endpoint para revertirlo.
    El backend condiciona el update al estatus, así que un doble clic no
    entrega dos veces; el candado con ref es para no mandar dos peticiones.
*/
interface ModalEntregaProps {
  credito: {
    id: number;
    numero_credito: number;
    monto_entregar: string | number;
    plazo: number;
    pago_fijo: string | number;
  } | null;
  onCerrar: () => void;
  onEntregado: (mensaje: string) => void;
}

export function ModalEntrega({ credito, onCerrar, onEntregado }: ModalEntregaProps) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const candado = useRef(false);

  const cerrar = () => {
    setError(null);
    onCerrar();
  };

  const confirmar = async () => {
    if (!credito || candado.current) return;

    candado.current = true;
    setEnviando(true);
    setError(null);

    try {
      const r = await entregarCredito(credito.id);

      onEntregado(
        `Crédito ${r.credito.numero_credito} entregado. Las semanas corren desde el ` +
          `${formatearFechaSolo(r.credito.fecha_inicio)} y el primer corte es el ` +
          `${formatearFechaSolo(r.credito.primer_corte)}.`
      );
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo entregar el crédito."));
    } finally {
      candado.current = false;
      setEnviando(false);
    }
  };

  return (
    <Modal
      abierto={credito !== null}
      titulo="Entregar crédito"
      descripcion={credito ? `Crédito ${credito.numero_credito}` : undefined}
      onCerrar={cerrar}
    >
      {credito && (
        <>
          <div className="mb-5 grid grid-cols-3 gap-4 rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <Dato label="Se entrega" valor={formatearMoneda(credito.monto_entregar)} />
            <Dato label="Plazo" valor={`${credito.plazo} semanas`} />
            <Dato label="Pago semanal" valor={formatearMoneda(credito.pago_fijo)} />
          </div>

          <div className="mb-5">
            <Alert variant="warning">
              Las semanas empiezan a contar <strong>hoy</strong>, y el primer corte
              cae en el primer martes con al menos 7 días. Márcalo solo cuando el
              cliente ya tenga el dinero: no se puede deshacer desde aquí.
            </Alert>
          </div>

          {error && (
            <div className="mb-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={cerrar} disabled={enviando}>
              Cancelar
            </Button>
            <Button onClick={confirmar} loading={enviando}>
              Entregar
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-slate-900 tabular-nums">{valor}</p>
    </div>
  );
}