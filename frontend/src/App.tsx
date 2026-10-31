import React from 'react';
import { WmsProvider, useWms } from './context/WmsContext';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { LoginPage } from './components/auth/LoginPage';
import { SettingsModal } from './components/settings/SettingsModal';

// Import 22 Module Views
import { ControlTowerView } from './modules/01_ControlTower/ControlTowerView';
import { CalendarDockView } from './modules/02_CalendarDock/CalendarDockView';
import { InboundGrnView } from './modules/03_InboundGRN/InboundGrnView';
import { ReceivingPutawayView } from './modules/04_ReceivingPutaway/ReceivingPutawayView';
import { StorageFuaView } from './modules/05_StorageFua/StorageFuaView';
import { DispatchYardView } from './modules/06_DispatchYard/DispatchYardView';
import { InventorySearchView } from './modules/07_InventorySearch/InventorySearchView';
import { OrderWaveView } from './modules/08_OrderWave/OrderWaveView';
import { PickingPackingView } from './modules/09_PickingPacking/PickingPackingView';
import { CycleCountView } from './modules/10_CycleCount/CycleCountView';
import { IotSensorView } from './modules/11_IotSensor/IotSensorView';
import { VideoAnalyticsView } from './modules/12_VideoAnalytics/VideoAnalyticsView';
import { AnalyticsAiView } from './modules/13_AnalyticsAi/AnalyticsAiView';
import { AlertsEscalationView } from './modules/14_AlertsEscalation/AlertsEscalationView';
import { ClientCompaniesView } from './modules/15_ClientCompanies/ClientCompaniesView';
import { SkuMasterView } from './modules/16_SkuMaster/SkuMasterView';
import { LocationsMasterView } from './modules/17_LocationsMaster/LocationsMasterView';
import { TransportDriversView } from './modules/18_TransportDrivers/TransportDriversView';
import { ReportsView } from './modules/19_Reports/ReportsView';
import { UsersRbacView } from './modules/20_UsersRbac/UsersRbacView';
import { SystemConfigView } from './modules/21_SystemConfig/SystemConfigView';
import { IntegrationHubView } from './modules/22_IntegrationHub/IntegrationHubView';
import { SetupModuleView } from './modules/23_SetupModule/SetupModuleView';
import { WarehouseControlBoardView } from './modules/24_WarehouseControlBoard/WarehouseControlBoardView';

const AppContent: React.FC = () => {
  const { isAuthenticated, activeModuleId } = useWms();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderModuleView = () => {
    switch (activeModuleId) {
      case 1:
        return <ControlTowerView />;
      case 2:
        return <CalendarDockView />;
      case 3:
        return <InboundGrnView />;
      case 4:
        return <ReceivingPutawayView />;
      case 5:
        return <StorageFuaView />;
      case 6:
        return <DispatchYardView />;
      case 7:
        return <InventorySearchView />;
      case 8:
        return <OrderWaveView />;
      case 9:
        return <PickingPackingView />;
      case 10:
        return <CycleCountView />;
      case 11:
        return <IotSensorView />;
      case 12:
        return <VideoAnalyticsView />;
      case 13:
        return <AnalyticsAiView />;
      case 14:
        return <AlertsEscalationView />;
      case 15:
        return <ClientCompaniesView />;
      case 16:
        return <SkuMasterView />;
      case 17:
        return <LocationsMasterView />;
      case 18:
        return <TransportDriversView />;
      case 19:
        return <ReportsView />;
      case 20:
        return <UsersRbacView />;
      case 21:
        return <SystemConfigView />;
      case 22:
        return <IntegrationHubView />;
      case 23:
        return <SetupModuleView />;
      case 24:
        return <WarehouseControlBoardView />;
      default:
        return <ControlTowerView />;
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <main className="view-container">{renderModuleView()}</main>
      </div>
      <SettingsModal />
    </div>
  );
};

export function App() {
  return (
    <WmsProvider>
      <AppContent />
    </WmsProvider>
  );
}

export default App;
