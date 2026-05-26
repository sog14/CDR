import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import GeneralReports from './components/modules/GeneralReports.jsx';
import TowerMapping from './components/modules/TowerMapping.jsx';
import Moments from './components/modules/Moments.jsx';
import DayFirstLast from './components/modules/DayFirstLast.jsx';
import SpecialCalls from './components/modules/SpecialCalls.jsx';
import Summaries from './components/modules/Summaries.jsx';
import MaxMetrics from './components/modules/MaxMetrics.jsx';
import DeviceIntelligence from './components/modules/DeviceIntelligence.jsx';
import BehavioralFilters from './components/modules/BehavioralFilters.jsx';
import CommonNumbers from './components/modules/CommonNumbers.jsx';
import TowerDumpIntersect from './components/modules/TowerDumpIntersect.jsx';
import GeoFencing from './components/modules/GeoFencing.jsx';
import IPDRParser from './components/modules/IPDRParser.jsx';
import ExternalLookups from './components/modules/ExternalLookups.jsx';
import LinkAnalysis from './components/modules/LinkAnalysis.jsx';
import BPartyLookup from './components/modules/BPartyLookup.jsx';
import SuspectGroups from './components/modules/SuspectGroups.jsx';
import Dashboard from './components/modules/Dashboard.jsx';
import { useUIStore } from './store/uiStore.js';

export default function App() {
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="reports" element={<GeneralReports />} />
        <Route path="tower-mapping" element={<TowerMapping />} />
        <Route path="moments" element={<Moments />} />
        <Route path="day-first-last" element={<DayFirstLast />} />
        <Route path="special-calls" element={<SpecialCalls />} />
        <Route path="summaries" element={<Summaries />} />
        <Route path="max-metrics" element={<MaxMetrics />} />
        <Route path="device-intel" element={<DeviceIntelligence />} />
        <Route path="behavioral" element={<BehavioralFilters />} />
        <Route path="common-numbers" element={<CommonNumbers />} />
        <Route path="tower-dump" element={<TowerDumpIntersect />} />
        <Route path="geo-fence" element={<GeoFencing />} />
        <Route path="ipdr" element={<IPDRParser />} />
        <Route path="lookups" element={<ExternalLookups />} />
        <Route path="link-analysis" element={<LinkAnalysis />} />
        <Route path="bparty" element={<BPartyLookup />} />
        <Route path="suspects" element={<SuspectGroups />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
