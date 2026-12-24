import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { AppProvider } from './context/AppContext'
import { AIDecisionCenterPage } from './pages/AIDecisionCenterPage'
import { EnergyCostPage } from './pages/EnergyCostPage'
import { GreenhouseManagementPage } from './pages/GreenhouseManagementPage'
import { HistoricalAnalysisPage } from './pages/HistoricalAnalysisPage'
import { OverviewPage } from './pages/OverviewPage'
import { ReportsPage } from './pages/ReportsPage'
import { SensorStatusPage } from './pages/SensorStatusPage'
import { SmartSchedulePage } from './pages/SmartSchedulePage'
import { WaterIrrigationPage } from './pages/WaterIrrigationPage'

export default function App() {
  return (
    <AppProvider>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="sera-yonetimi" element={<GreenhouseManagementPage />} />
          <Route path="zaman-cizelgesi" element={<SmartSchedulePage />} />
          <Route path="ai-karar-merkezi" element={<AIDecisionCenterPage />} />
          <Route path="enerji-maliyet" element={<EnergyCostPage />} />
          <Route path="su-sulama" element={<WaterIrrigationPage />} />
          <Route path="gecmis-analizler" element={<HistoricalAnalysisPage />} />
          <Route path="raporlar" element={<ReportsPage />} />
          <Route path="sensor-durumu" element={<SensorStatusPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppProvider>
  )
}