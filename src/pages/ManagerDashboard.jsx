import { useState } from 'react';
import ManagerSidebar from '../components/ManagerSidebar';
import OverviewPanel from '../components/OverviewPanel';
import EventsPanel from '../components/EventsPanel';
import BloodUnitsPanel from '../components/BloodUnitsPanel';
import BloodRequestsPanel from '../components/BloodRequestsPanel';
import FeedbackPanel from '../components/FeedbackPanel';
import BlogManagementPanel from '../components/BlogManagementPanel';

const ManagerDashboard = () => {
  const [selectedMenu, setSelectedMenu] = useState('overview');
  const [openCreateEventModal, setOpenCreateEventModal] = useState(false);

  
  const handleTriggerEmergencyEvent = () => {
    setSelectedMenu('events');
    setTimeout(() => setOpenCreateEventModal(true), 0); 
  };

  const renderMainContent = () => {
    switch (selectedMenu) {
      case 'overview':
        return <OverviewPanel />;
      case 'events':
        return <EventsPanel openCreateModal={openCreateEventModal} setOpenCreateModal={setOpenCreateEventModal} />;
      case 'bloodUnits':
        return <BloodUnitsPanel />;
      case 'bloodRequests':
        return <BloodRequestsPanel onTriggerEmergencyEvent={handleTriggerEmergencyEvent} />;
      case 'feedback':
        return <FeedbackPanel />;
      case 'blog':
        return <BlogManagementPanel />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-brand-white flex flex-col">
      <div className="flex flex-1">
        <ManagerSidebar selected={selectedMenu} onSelect={setSelectedMenu} className="bg-brand-red text-brand-white" />
        <main className="flex-1 p-8 overflow-y-auto bg-brand-blue/5">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
};

export default ManagerDashboard; 