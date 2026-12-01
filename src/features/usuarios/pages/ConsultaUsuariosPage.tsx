import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { UserPlus } from "lucide-react";

import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  CampoBusqueda,
  EncabezadoListado,
  Fila,
  FilaEnlace,
  PanelTabla,
  Select,
  Tabla,
  TablaCargando,
  TablaVacia,
  Td,
} from "../../../shared/ui";
import type { ColumnaTabla } from "../../../shared/ui";

import { useDebounce } from "../../../shared/hooks/useDebounce";
import { ETIQUETA_ROL, ROLES, type Rol } from "../../../shared/constants/roles";
import { OPCIONES_FILTRO_ZONA } from "../../../shared/constants/zonas";

import { useAuth } from "../../auth/hooks/useAuth";
import { useUsuarios } from "../hooks/useUsuarios";

const COLUMNAS: ColumnaTabla[] = [
  { titulo: "Nombre" },
  { titulo: "Usuario" },
  { titulo: "Rol" },
  { titulo: "Zona" },
  { titulo: "Puesto" },
  { titulo: "Teléfono" },
  { titulo: "Estatus" },
];

export function ConsultaUsuariosPage() {
  const { sesion } = useAuth();

  /*  Auditor y lectura consultan pero no editan. Para ellos la fila no
      lleva a ningún lado: es mejor que no haya enlace a que el enlace
      rebote en "no autorizado".  */
  const puedeEditar =
    sesion?.rol === ROLES.ADMINISTRADOR || sesion?.rol === ROLES.GERENTE_ZONA;

  const [search, setSearch] = useState("");
  const [zona, setZona] = useState("");
  const [estatus, setEstatus] = useState("ACTIVO");

  const searchDiferido = useDebounce(search, 400);

  const filtros = useMemo(
    () => ({
      search: searchDiferido || undefined,
      zona: zona || undefined,
      estatus: estatus || undefined,
    }),
    [searchDiferido, zona, estatus]
  );

  const { usuarios, cargando, error } = useUsuarios(filtros);

  return (
    <>
      <Breadcrumb items={[{ label: "Usuarios" }]} />

      {/*  Si EncabezadoListado ya trae margen inferior propio, quítale el
           mb-6 a este contenedor para que no se duplique.  */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <EncabezadoListado titulo="Usuarios" total={cargando ? null : usuarios.length} />

        {puedeEditar && (
          <Link to="/usuarios/alta">
            <Button>
              <UserPlus size={16} aria-hidden="true" />
              Alta de usuario
            </Button>
          </Link>
        )}
      </div>

      {error && (
        <div className="mb-6">
          <Alert variant="error" title="Error al cargar">
            {error}
          </Alert>
        </div>
      )}

      <PanelTabla
        filtros={
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_150px_170px]">
            <CampoBusqueda
              className="col-span-2 lg:col-span-1"
              etiqueta="Buscar usuario"
              valor={search}
              onCambiar={setSearch}
              placeholder="Nombre o usuario…"
            />

            <Select
              label="Zona"
              etiquetaOculta
              compacto
              value={zona}
              onChange={(e) => setZona(e.target.value)}
              placeholder="Todas las zonas"
              opciones={OPCIONES_FILTRO_ZONA}
            />

            {/*  Arranca en activos: lo normal es buscar a alguien que
                 trabaja aquí, no en el archivo de bajas.  */}
            <Select
              label="Estatus"
              etiquetaOculta
              compacto
              value={estatus}
              onChange={(e) => setEstatus(e.target.value)}
              placeholder="Activos y bajas"
              opciones={[
                { valor: "ACTIVO", etiqueta: "Solo activos" },
                { valor: "BAJA", etiqueta: "Solo bajas" },
              ]}
            />
          </div>
        }
      >
        {cargando ? (
          <TablaCargando />
        ) : usuarios.length === 0 ? (
          <TablaVacia titulo="Sin usuarios">
            No hay usuarios que coincidan con los filtros.
          </TablaVacia>
        ) : (
          <Tabla columnas={COLUMNAS} anchoMinimo="min-w-[860px]">
            {usuarios.map((u) => {
              /*  Las celdas son las mismas con o sin permiso de editar;
                  lo único que cambia es si la fila es un enlace.  */
              const celdas = (
                <>
                  <Td className="max-w-[18rem] truncate">
                    {puedeEditar ? (
                      <Link
                        to={`/usuarios/${u.id}/editar`}
                        className="font-semibold text-slate-900 hover:text-primary-700"
                      >
                        {u.nombre ?? u.usuario}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-900">
                        {u.nombre ?? u.usuario}
                      </span>
                    )}
                  </Td>

                  <Td className="text-slate-600">{u.usuario}</Td>

                  <Td className="whitespace-nowrap text-slate-700">
                    {ETIQUETA_ROL[u.rol as Rol] ?? u.rol}
                  </Td>

                  <Td className="whitespace-nowrap text-slate-600">
                    {u.zona ?? "—"}
                    {u.id_sector ? `-${u.id_sector}` : ""}
                  </Td>

                  <Td className="max-w-[12rem] truncate text-slate-600">
                    {u.puesto ?? "—"}
                  </Td>

                  <Td className="whitespace-nowrap text-slate-600 tabular-nums">
                    {u.telefono ?? "—"}
                  </Td>

                  {/*  Insignia solo para la excepción: un "Activo" verde en
                       cada fila es ruido, y aquí casi todas lo están.  */}
                  <Td className="whitespace-nowrap">
                    {u.estatus === "ACTIVO" ? (
                      <span className="text-slate-600">Activo</span>
                    ) : (
                      <Badge variant="neutral">{u.estatus}</Badge>
                    )}
                  </Td>
                </>
              );

              return puedeEditar ? (
                <FilaEnlace key={u.id} to={`/usuarios/${u.id}/editar`}>
                  {celdas}
                </FilaEnlace>
              ) : (
                <Fila key={u.id}>{celdas}</Fila>
              );
            })}
          </Tabla>
        )}
      </PanelTabla>
    </>
  );
}