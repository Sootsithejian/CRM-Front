import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Alert, Breadcrumb, Button, Input, Select } from "../../../shared/ui";

import { mensajeDeError } from "../../../shared/api/client";
import { ETIQUETA_ROL, ROLES } from "../../../shared/constants/roles";
import {
  OPCIONES_SECTOR,
  OPCIONES_ZONA,
  descripcionZonaEspecial,
  esZonaEspecial,
} from "../../../shared/constants/zonas";

import { useAuth } from "../../auth/hooks/useAuth";
import { crearUsuario } from "../api/usuarios.api";

/*  Alta de usuarios. Mismo armado que el alta de clientes: encabezado
    con subtítulo, una tarjeta por bloque y rejilla de tres columnas con
    col-span para los campos largos.

    Zona y sector no son adorno: de ellos sale el alcance. Un gerente sin
    zona no ve nada, y una promotora sin sector tampoco. Además hay una
    sola promotora activa por zona y sector, porque de esa pareja se
    deriva quién cobra cada crédito; si ya está ocupada, el backend
    responde 409 con el nombre de quien la tiene.

    El gerente solo puede crear promotores y solo en su propia zona. Su
    zona no viaja en el token, así que esa parte la valida el backend y
    aquí se muestra su mensaje.

    El sueldo no se captura aquí: no hace falta para crear el acceso y es
    dato sensible. Va en la edición.
*/

const CURP_REGEX = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;

const esquema = z
  .object({
    nombre: z.string().trim().min(3, "El nombre es obligatorio."),
    usuario: z
      .string()
      .trim()
      .min(3, "El usuario debe tener al menos 3 caracteres.")
      .max(50, "Máximo 50 caracteres.")
      .regex(/^[a-zA-Z0-9._-]+$/, "Solo letras, números, punto, guion y guion bajo."),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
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

const VACIO: Formulario = {
  nombre: "",
  usuario: "",
  password: "",
  rol: ROLES.PROMOTOR,
  puesto: "",
  zona: "",
  id_sector: "",
  telefono: "",
  curp: "",
  fecha_contratacion: "",
};

export function AltaUsuarioPage() {
  const { sesion } = useAuth();
  const esGerente = sesion?.rol === ROLES.GERENTE_ZONA;

  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({ resolver: zodResolver(esquema), defaultValues: VACIO });

  const rol = useWatch({ control, name: "rol" });
  const zona = useWatch({ control, name: "zona" });

  const necesitaZona = rol === ROLES.PROMOTOR || rol === ROLES.GERENTE_ZONA;
  const necesitaSector = rol === ROLES.PROMOTOR;

  /* Un gerente solo puede crear promotores: el backend lo rechaza igual. */
  const opcionesRol = (
    esGerente
      ? [ROLES.PROMOTOR]
      : [ROLES.ADMINISTRADOR, ROLES.GERENTE_ZONA, ROLES.PROMOTOR, ROLES.AUDITOR, ROLES.LECTURA]
  ).map((r) => ({ valor: r, etiqueta: ETIQUETA_ROL[r] }));

  const enviar = handleSubmit(async (v) => {
    setError(null);
    setCreado(null);

    try {
      const usuario = await crearUsuario({
        nombre: v.nombre,
        usuario: v.usuario,
        password: v.password,
        rol: v.rol,
        puesto: v.puesto || null,
        zona: necesitaZona ? v.zona : null,
        id_sector: necesitaSector ? v.id_sector : null,
        telefono: v.telefono || null,
        curp: v.curp || null,
        fecha_contratacion: v.fecha_contratacion || null,
      });

      setCreado(usuario.usuario);
      // Se limpia para dar de alta al siguiente: suelen capturarse en tanda.
      reset(VACIO);
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo crear el usuario."));
    }
  });

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Usuarios", ruta: "/usuarios" },
          { label: "Alta de Usuario" },
        ]}
      />

      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Alta de Usuario</h1>
        <p className="mt-1 text-slate-500">
          Crea el acceso al sistema y define qué clientes va a poder ver.
        </p>
      </header>

      {creado && (
        <div className="mb-6">
          <Alert variant="success" title="Usuario creado">
            Ya puede entrar con <strong>{creado}</strong> y la contraseña que le
            pusiste. El formulario quedó limpio para dar de alta al siguiente.
          </Alert>
        </div>
      )}

      {error && (
        <div className="mb-6">
          <Alert variant="error">{error}</Alert>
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

            <Input
              label="Contraseña"
              type="password"
              revealable
              required
              autoComplete="new-password"
              error={errors.password?.message}
              {...register("password")}
            />

            <Select
              label="Rol"
              required
              opciones={opcionesRol}
              error={errors.rol?.message}
              {...register("rol")}
            />

            <Input label="Puesto" error={errors.puesto?.message} {...register("puesto")} />
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
          <h2 className="mb-5 text-base font-bold text-slate-900">Alcance</h2>

          {!necesitaZona ? (
            <p className="text-sm text-slate-600">
              Este rol ve todas las zonas: no hay nada que elegir.
            </p>
          ) : (
            <>
              {/*  Lo que hay que explicar va arriba y en caja, no colgando
                   de un campo: así las filas de la rejilla alinean.  */}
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
          </div>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creando…" : "Crear usuario"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => reset(VACIO)}>
            Limpiar
          </Button>
        </div>
      </form>
    </>
  );
}