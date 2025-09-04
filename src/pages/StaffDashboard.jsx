import { useState } from 'react';
import StaffSidebar from '../components/StaffSidebar';
import CheckinPanel from '../components/CheckinPanel';
import LabTestPanel from '../components/LabTestPanel';
import TransfusionPanel from '../components/TransfusionPanel';
import ReceivedBloodListPanel from '../components/ReceivedBloodListPanel';

const StaffDashboard = () => {
  const [selectedMenu, setSelectedMenu] = useState('checkin');
  const [checkedInMember, setCheckedInMember] = useState(null);

  const handleCheckinSuccess = (member) => {
    setCheckedInMember(member);
  };

  const handlePatientInfoDone = () => {
    setCheckedInMember(null);
    setSelectedMenu('checkin');
  };

  const renderMainContent = () => {
    switch (selectedMenu) {
      case 'checkin':
        return <CheckinPanel onCheckinSuccess={handleCheckinSuccess} />;
      case 'labtest':
        return <LabTestPanel />;
      case 'received-list':
        return <ReceivedBloodListPanel />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-blue-50 flex flex-col">
      <div className="flex flex-1">
        <StaffSidebar selected={selectedMenu} onSelect={setSelectedMenu} />
        <main className="flex-1 p-8 overflow-y-auto bg-white rounded-l-3xl shadow-xl mt-6 mb-6 mr-6">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
};

export default StaffDashboard; 