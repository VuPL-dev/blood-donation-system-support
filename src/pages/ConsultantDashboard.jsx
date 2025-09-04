import { useAuth } from '../context/AuthContext';

const ConsultantDashboard = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Consultant Dashboard
          </h1>
          <div className="text-sm text-gray-600">
            Welcome, {user?.name}
          </div>
        </div>

        <div className="text-center text-gray-600 py-12">
          <p>Consultant dashboard functionality coming soon.</p>
          <p className="mt-2">This area will include donor consultation and health assessment features.</p>
        </div>
      </div>
    </div>
  );
};

export default ConsultantDashboard; 