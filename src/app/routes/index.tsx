import { Navigate, Route, Routes } from "react-router-dom";
 
import { ProtectedRoute } from "./ProtectedRoute";

import { AppLayout } from "../../shared/layout/AppLayout";
 
import { LoginPage } from "../../features/auth/pages/LoginPage";

import { AdminDashboardPage } from "../../features/dashboard/admin/AdminDashboardPage";

import { ConsultaClientesPage } from "../../features/clientes/pages/ConsultaClientesPage";

import { DetalleClientePage } from "../../features/clientes/pages/DetalleClientePage";

import { EditarClientePage } from "../../features/clientes/pages/EditarClientePage";


import { NoAutorizadoPage } from "../../pages/NoAutorizadoPage";

import { NotFoundPage } from "../../pages/NotFoundPage";
 
import { ROLES } from "../../shared/constants/roles";

import { ListaNegraPage } from "../../features/lista-negra/pages/ListaNegraPage";

import { AltaClientePage } from "../../features/clientes/pages/AltaClientePage";

import { NuevaSolicitudPage } from "../../features/creditos/pages/NuevaSolicitudPage";
import { SolicitudesPage } from "../../features/creditos/pages/SolicitudesPage";
import { ConsultaCreditosPage } from "../../features/creditos/pages/ConsultaCreditosPage";
import { DetalleCreditoPage } from "../../features/creditos/pages/DetalleCreditoPage";
import { ConsultaPagosPage } from "../../features/pagos/pages/ConsultaPagosPage";
import { RegistrarPagoPage } from "../../features/pagos/pages/RegistrarPagoPage";
import { DetallePagoPage } from "../../features/pagos/pages/DetallePagoPage";
import { DetalleSolicitudPage } from "../../features/creditos/pages/DetalleSolicitudPage";
import { CobranzaSemanalPage } from "../../features/pagos/pages/CobranzaSemanalPage";
import { AltaUsuarioPage } from "../../features/usuarios/pages/AltaUsuarioPage";
import { HistoricoCreditoPage } from "../../features/creditos/pages/HistoricoCreditoPage";
import { EntregaCreditoPage } from "../../features/creditos/pages/EntregaCreditoPage";
import { EvidenciaEntregaPage } from "../../features/creditos/pages/EvidenciaEntregaPage";
import { AplicarBonificacionPage } from "../../features/pagos/pages/AplicarBonificacionPage";
import { EditarUsuarioPage } from "../../features/usuarios/pages/EditarUsuarioPage";
import { ConsultaUsuariosPage } from "../../features/usuarios/pages/ConsultaUsuariosPage";
/* Espejo de los permisos del backend. Si cambian allá, cambian aquí. */

const ROLES_LECTURA_CLIENTES = [

  ROLES.ADMINISTRADOR,

  ROLES.GERENTE_ZONA,

  ROLES.PROMOTOR,

  ROLES.AUDITOR,

  ROLES.LECTURA,

];
 
const ROLES_CAPTURA_CLIENTES = [

  ROLES.ADMINISTRADOR,

  ROLES.GERENTE_ZONA,

  ROLES.PROMOTOR,

];
 
const ROLES_USUARIOS = [

  ROLES.ADMINISTRADOR,

  ROLES.GERENTE_ZONA,

  ROLES.AUDITOR,

  ROLES.LECTURA,

];
 
export function AppRoutes() {

  return (
<Routes>
<Route path="/login" element={<LoginPage />} />
 
      {/* Sesión válida + shell con sidebar */}
<Route element={<ProtectedRoute />}>
<Route element={<AppLayout />}>
<Route path="/inicio" element={<AdminDashboardPage />} />
 
          {/* ---- Clientes: consulta ---- */}
<Route element={<ProtectedRoute roles={ROLES_LECTURA_CLIENTES} />}>

            {/* Las rutas literales van ANTES que /:id, o el router

                interpretaría "alta" o "lista-negra" como un id. */}
<Route path="/clientes" element={<ConsultaClientesPage />} />
<Route path="/clientes/lista-negra" element={<ListaNegraPage/>}/>
<Route path="/clientes/:id" element={<DetalleClientePage />} />
<Route path="/creditos" element={<ConsultaCreditosPage/>}/>
<Route path="/creditos/solicitudes" element={<SolicitudesPage/>}/>
<Route path="/creditos/solicitudes/:id" element={<DetalleSolicitudPage />} />
<Route path="/creditos/:id/historico" element={<HistoricoCreditoPage />} />
<Route path="/creditos/:id/entrega" element={<EntregaCreditoPage />} />
<Route path="/creditos/:id/evidencia" element={<EvidenciaEntregaPage/>}/>
<Route path="/creditos/:id" element={<DetalleCreditoPage/>}/>


</Route>
 
          {/* ---- Clientes: captura ---- */}
<Route element={<ProtectedRoute roles={ROLES_CAPTURA_CLIENTES} />}>
<Route path="/clientes/alta" element={<AltaClientePage/>}/>
<Route path="/clientes/:id/editar" element={<EditarClientePage />} />
<Route path="/creditos/solicitudes/nueva" element={<NuevaSolicitudPage/>}/>
</Route>
 
          {/* ---- Pagos: mismos roles que clientes en el backend ---- */}
<Route element={<ProtectedRoute roles={ROLES_CAPTURA_CLIENTES} />}>
<Route path="/pagos/registrar" element={<RegistrarPagoPage />} />
</Route>
<Route element={<ProtectedRoute roles={ROLES_LECTURA_CLIENTES} />}>
<Route path="/pagos" element={<ConsultaPagosPage />} />
<Route path="/pagos/cobranza" element={<CobranzaSemanalPage />} />
<Route path="/pagos/:id" element={<DetallePagoPage />} />
</Route>
<Route element={<ProtectedRoute roles={[ROLES.ADMINISTRADOR]} />}>
  <Route path="/pagos/bonificaciones" element={<AplicarBonificacionPage />} />
</Route>
 
          {/* ---- Usuarios: consulta ---- */}
<Route element={<ProtectedRoute roles={ROLES_USUARIOS} />}>
  <Route path="/usuarios" element={<ConsultaUsuariosPage />} />
</Route>

          {/* ---- Usuarios: captura. Auditor y lectura consultan, no editan. ---- */}
<Route element={<ProtectedRoute roles={[ROLES.ADMINISTRADOR, ROLES.GERENTE_ZONA]} />}>
  <Route path="/usuarios/alta" element={<AltaUsuarioPage />} />
  <Route path="/usuarios/:id/editar" element={<EditarUsuarioPage />} />
</Route>
</Route>
 
        {/* Fuera del layout: pantalla completa */}
<Route path="/no-autorizado" element={<NoAutorizadoPage />} />
</Route>
 
      <Route path="/" element={<Navigate to="/inicio" replace />} />
<Route path="*" element={<NotFoundPage />} />
</Routes>

  );

}
 