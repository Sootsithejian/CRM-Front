import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  Alert,
  Breadcrumb,
  Button,
  Input,
  Select,
  Spinner,
  Textarea,
} from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { ETIQUETA_ROL, ROLES } from "../../../shared/constants/roles";
import {
  OPCIONES_SECTOR,
  OPCIONES_ZONA,
  descripcionZonaEspecial,
  esZonaEspecial,
} from "../../../shared/constants/zonas";

import { useAuth } from "../../auth/hooks/useAuth";
import { darBajaUsuario, editarUsuario, obtenerUsuario } from "../api/usuarios.api";

/*  Edición de usuarios. Mismo armado que el alta: una tarjeta por
    bloque y rejilla de tres columnas.

    Tres diferencias con el alta, las tres a propósito:

    - No hay contraseña. Cambiarla es otra operación con sus propias
      reglas, y mezclarla aquí invita a reescribirla sin querer al
      guardar cualquier otro cambio.

    - Sí hay sueldo. En el alta se dejó fuera porque no hace falta para
      crear el acceso; aquí es donde vive.

    - La baja va al final y aparte, porque pide motivo y porque no es
      lo mismo corregir un teléfono que sacar a alguien del sistema.

    Cambiar el rol o la zona invalida la sesión del usuario: el backend
    sube su token_version y lo saca. Por eso se avisa antes de guardar.
*/

const CURP_REGEX = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;
const CANTIDAD = /^\d+(\.\d{1,2})?$/;

const esquema = z
  .object({
    nombre: z.string().trim().min(3, "El nombre es obligatorio."),
    usuario: z
      .string()
      .trim()
      .min(3, "El usuario debe tener al menos 3 caracteres.")
      .max(50, "Máximo 50 caracteres.")
      .regex(/^[a-zA-Z0-9._-]+$/, "Solo letras, números, punto, guion y guion bajo."),
    rol: z.string().min(1, "Elige un rol."),
    puesto: z.string().trim(),
    zona: z.string(),
    id_sector: z.string(),
    telefono: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "El teléfono debe tener 10 dígitos.")
      .or(z.literal("")),
    curp: z
      .string()
      .trim()
      .toUpperCase()
      .regex(CURP_REGEX, "La CURP no tiene un formato válido.")
      .or(z.literal("")),
    fecha_contratacion: z.string(),
    categoria: z.string().trim(),
    sueldo: z
      .string()
      .trim()
      .refine((v) => v === "" || CANTIDAD.test(v), "Escribe una cantidad válida."),
  })
  .superRefine((v, ctx) => {
    const necesitaZona = v.rol === ROLES.PROMOTOR || v.rol === ROLES.GERENTE_ZONA;

    if (necesitaZona && !v.zona) {
      ctx.addIssue({
        code: "custom",
        path: ["zona"],
        message: "Sin zona no podría ver a ningún cliente.",
      });
    }

    if (v.rol === ROLES.PROMOTOR && !v.id_sector) {
      ctx.addIssue({
        code: "custom",
        path: ["id_sector"],
        message: "Una promotora necesita sector.",
      });
    }
  });

type Formulario = z.infer<typeof esquema>;

export function EditarUsuarioPage() {
  const { id } = useParams<{ id: string }>();
  const idNumerico = Number(id);
  const navigate = useNavigate();
  const { sesion } = useAuth();

  const esGerente = sesion?.rol === ROLES.GERENTE_ZONA;
  const soyYo = sesion?.id === idNumerico;

  const [cargando, setCargando] = useState(true);
  const [nombreOriginal, setNombreOriginal] = useState("");
  const [rolOriginal, setRolOriginal] = useState("");
  const [zonaOriginal, setZonaOriginal] = useState<string | null>(null);
  const [activo, setActivo] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const [bajaAbierta, setBajaAbierta] = useState(false);
  const [motivoBaja, setMotivoBaja] = useState("");
  const [dandoBaja, setDandoBaja] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({ resolver: zodResolver(esquema) });

  const rol = useWatch({ control, name: "rol" });
  const zona = useWatch({ control, name: "zona" });

  const necesitaZona = rol === ROLES.PROMOTOR || rol === ROLES.GERENTE_ZONA;
  const necesitaSector = rol === ROLES.PROMOTOR;

  useEffect(() => {
    if (Number.isNaN(idNumerico)) {
      setError("Identificador inválido");
      setCargando(false);
      return;
    }

    let vivo = true;

    obtenerUsuario(idNumerico)
      .then((u) => {
        if (!vivo) return;

        setNombreOriginal(u.nombre ?? u.usuario);
        setRolOriginal(u.rol);
        setZonaOriginal(u.zona);
        setActivo(u.estatus === "ACTIVO");

        reset({
          nombre: u.nombre ?? "",
          usuario: u.usuario,
          rol: u.rol,
          puesto: u.puesto ?? "",
          zona: u.zona ?? "",
          id_sector: u.id_sector ?? "",
          telefono: u.telefono ?? "",
          curp: u.curp ?? "",
          // El input de fecha solo acepta AAAA-MM-DD.
          fecha_contratacion: u.fecha_contratacion?.slice(0, 10) ?? "",
          categoria: u.categoria ?? "",
          sueldo: u.sueldo !== null && u.sueldo !== undefined ? String(u.sueldo) : "",
        });
      })
      .catch((e) => {
        if (vivo) setError(mensajeDeError(e, "No se pudo cargar el usuario."));
      })
      .finally(() => {
        if (vivo) setCargando(false);
      });

    return () => {
      vivo = false;
    };
  }, [idNumerico, reset]);

  /*  Un gerente solo administra promotores, y nadie se cambia su propio
      rol: el backend rechaza las dos cosas igual.  */
  const opcionesRol = (
    esGerente
      ? [ROLES.PROMOTOR]
      : [ROLES.ADMINISTRADOR, ROLES.GERENTE_ZONA, ROLES.PROMOTOR, ROLES.AUDITOR, ROLES.LECTURA]
  ).map((r) => ({ valor: r, etiqueta: ETIQUETA_ROL[r] }));

  const enviar = handleSubmit(async (v) => {
    setError(null);
    setGuardado(false);

    try {
       await editarUsuario(idNumerico, {
        nombre: v.nombre,
        usuario: v.usuario,
        rol: v.rol,
        puesto: v.puesto,
        zona: necesitaZona ? v.zona : "",
        id_sector: necesitaSector ? v.id_sector : "",
        telefono: v.telefono,
        curp: v.curp,
        categoria: v.categoria,
        sueldo: v.sueldo ? Number(v.sueldo) : undefined,
        fecha_contratacion: v.fecha_contratacion || null,
      });

      setRolOriginal(v.rol);
      setZonaOriginal(necesitaZona ? v.zona : null);
      setGuardado(true);
    } catch (e) {
      setError(mensajeDeError(e, "No se pudieron guardar los cambios."));
    }
  });

  const confirmarBaja = async () => {
    if (!motivoBaja.trim()) return;

    setDandoBaja(true);
    setError(null);

    try {
      await darBajaUsuario(idNumerico, motivoBaja.trim());
      navigate("/usuarios");
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo dar de baja al usuario."));
      setDandoBaja(false);
    }
  };

  const migas = [
    { label: "Usuarios", ruta: "/usuarios" },
    { label: nombreOriginal || "Usuario" },
    { label: "Editar" },
  ];

  if (cargando) {
    return (
      <>
        <Breadcrumb items={migas} />
        <div className="py-20">
          <Spinner centered size="lg" />
        </div>
      </>
    );
  }

  if (error && !nombreOriginal) {
    return (
      <>
        <Breadcrumb items={migas} />
        <Alert variant="error" title="No se pudo abrir el usuario">
          {error}
        </Alert>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate("/usuarios")}>
            Volver al listado
          </Button>
        </div>
      </>
    );
  }

  /*  Si cambia el rol o la zona, el backend sube el token_version y la
      sesión del usuario deja de servir. Más vale decirlo antes.  */
  const cierraSesion = rol !== rolOriginal || (zona || null) !== zonaOriginal;

  return (
    <>
      <Breadcrumb items={migas} />

      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Editar usuario</h1>
        <p className="mt-1 text-slate-500">
          Cambia sus datos y qué clientes puede ver. La contraseña se cambia aparte.
        </p>
      </header>

      {!activo && (
        <div className="mb-6">
          <Alert variant="warning" title="Este usuario está dado de baja">
            No puede entrar al sistema. Los cambios que guardes quedan registrados, pero
            no le devuelven el acceso.
          </Alert>
        </div>
      )}

      {guardado && (
        <div className="mb-6">
          <Alert variant="success" title="Cambios guardados" onDismiss={() => setGuardado(false)}>
            Los datos de <strong>{nombreOriginal}</strong> quedaron actualizados.
          </Alert>
        </div>
      )}

      {error && (
        <div className="mb-6">
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        </div>
      )}

      {cierraSesion && (
        <div className="mb-6">
          <Alert variant="warning" title="Esto va a cerrar su sesión">
            Al cambiar el rol o la zona el usuario queda fuera del sistema y tiene que
            volver a entrar. Si está capturando algo en este momento, lo pierde.
          </Alert>
        </div>
      )}

      <form onSubmit={enviar} noValidate>
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
          <h2 className="mb-5 text-base font-bold text-slate-900">Acceso</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Nombre completo"
                required
                error={errors.nombre?.message}
                {...register("nombre")}
              />
            </div>

            <Input
              label="Usuario"
              required
              autoComplete="off"
              error={errors.usuario?.message}
              {...register("usuario")}
            />

            <Select
              label="Rol"
              required
              disabled={soyYo}
              opciones={opcionesRol}
              error={errors.rol?.message}
              {...register("rol")}
            />

            <Input label="Puesto" error={errors.puesto?.message} {...register("puesto")} />
          </div>

          {soyYo && (
            <p className="mt-4 text-sm text-slate-600">
              No puedes cambiar tu propio rol. Si necesitas otro, pídeselo a otro
              administrador.
            </p>
          )}
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
          <h2 className="mb-5 text-base font-bold text-slate-900">Alcance</h2>

          {!necesitaZona ? (
            <p className="text-sm text-slate-600">
              Este rol ve todas las zonas: no hay nada que elegir.
            </p>
          ) : (
            <>
              <p className="mb-5 rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-800">
                {necesitaSector
                  ? "Solo puede haber una promotora por zona y sector: de esa pareja sale quién cobra cada crédito."
                  : "El gerente ve y opera toda su zona."}
                {esZonaEspecial(zona) && ` ${descripcionZonaEspecial(zona)}`}
              </p>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Select
                  label="Zona"
                  required
                  placeholder="Elige zona"
                  opciones={OPCIONES_ZONA}
                  error={errors.zona?.message}
                  {...register("zona")}
                />

                {necesitaSector && (
                  <Select
                    label="Sector"
                    required
                    placeholder="Elige sector"
                    opciones={OPCIONES_SECTOR}
                    error={errors.id_sector?.message}
                    {...register("id_sector")}
                  />
                )}
              </div>
            </>
          )}
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
          <h2 className="mb-5 text-base font-bold text-slate-900">Datos del empleado</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="Teléfono"
              inputMode="numeric"
              maxLength={10}
              error={errors.telefono?.message}
              {...register("telefono")}
            />

            <Input
              label="CURP"
              maxLength={18}
              className="uppercase"
              placeholder="AAAA000000HAAAAA00"
              error={errors.curp?.message}
              {...register("curp")}
            />

            <Input
              label="Fecha de contratación"
              type="date"
              error={errors.fecha_contratacion?.message}
              {...register("fecha_contratacion")}
            />

            <Input
              label="Categoría"
              error={errors.categoria?.message}
              {...register("categoria")}
            />

            <Input
              label="Sueldo"
              inputMode="decimal"
              placeholder="0.00"
              error={errors.sueldo?.message}
              {...register("sueldo")}
            />
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Guardando…" : "Guardar cambios"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate("/usuarios")}>
            Cancelar
          </Button>
        </div>
      </form>

      {/*  La baja va fuera del formulario y hasta abajo: no es un campo
           más, y el motivo se pide antes de ejecutarla. Nadie se da de
           baja a sí mismo.  */}
      {activo && !soyYo && (
        <section className="mt-10 rounded-xl border border-red-200 bg-red-50/50 p-6 lg:p-8">
          <h2 className="text-base font-bold text-slate-900">Dar de baja</h2>
          <p className="mt-1 max-w-prose text-sm text-slate-600">
            Pierde el acceso de inmediato y su sesión se cierra. El historial de lo que
            capturó se conserva.
          </p>

          {!bajaAbierta ? (
            <Button
              variant="danger"
              className="mt-4"
              onClick={() => setBajaAbierta(true)}
            >
              Dar de baja a {nombreOriginal}
            </Button>
          ) : (
            <div className="mt-4 flex max-w-xl flex-col gap-4">
              <Textarea
                label="Motivo de la baja"
                required
                rows={2}
                placeholder="Renuncia, término de contrato, baja por…"
                value={motivoBaja}
                onChange={(e) => setMotivoBaja(e.target.value)}
              />

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="danger"
                  loading={dandoBaja}
                  disabled={!motivoBaja.trim() || dandoBaja}
                  onClick={confirmarBaja}
                >
                  Confirmar baja
                </Button>
                <Button
                  variant="secondary"
                  disabled={dandoBaja}
                  onClick={() => {
                    setBajaAbierta(false);
                    setMotivoBaja("");
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}