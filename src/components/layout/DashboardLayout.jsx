import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import ContextMenu from '../common/ContextMenu.jsx';
import { useUIStore } from '../../store/uiStore.js';

export default function DashboardLayout() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  return (
    <div className="app-bg flex h-full min-h-screen">
      <Sidebar />
      <div
        className="flex flex-1 flex-col transition-[margin] duration-200"
        style={{ marginLeft: collapsed ? 64 : 248 }}
      >
        <Topbar />
        <main className="flex-1 overflow-x-hidden p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <ContextMenu />
    </div>
  );
}
