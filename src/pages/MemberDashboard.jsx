import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const MemberDashboard = () => {
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const response = await fetch(`/api/users/${user.id}`);
        const data = await response.json();
        setUserDetails(data);
      } catch (err) {
        setError('Failed to load user details');
        console.error('Error fetching user details:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchUserDetails();
    }
  }, [user?.id]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getBloodGroupLabel = (id) => {
    const bloodGroups = {
      1: 'A+',
      2: 'A−',
      3: 'B+',
      4: 'B−',
      5: 'AB+',
      6: 'AB−',
      7: 'O+',
      8: 'O−',
    };
    return bloodGroups[id] || 'Unknown';
  };

  const getDonationStatus = () => {
    if (!userDetails?.ready_to_donate_date) return 'Ready to donate';
    
    const readyDate = new Date(userDetails.ready_to_donate_date);
    const today = new Date();
    
    if (today >= readyDate) {
      return 'Ready to donate';
    } else {
      return `Ready to donate on ${formatDate(readyDate)}`;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600 p-4">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Member Dashboard
          </h1>
          <div className="text-sm text-gray-600">
            Welcome, {user?.name}
          </div>
        </div>

        {userDetails && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  Personal Information
                </h2>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Full Name:</span>{' '}
                    {userDetails.full_name}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">CCCD:</span> {userDetails.user_id}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Date of Birth:</span>{' '}
                    {formatDate(userDetails.birth_date)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Gender:</span>{' '}
                    {userDetails.gender}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Email:</span> {userDetails.email}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Blood Group:</span>{' '}
                    {getBloodGroupLabel(userDetails.blood_group_id)}
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">
                  Donation Status
                </h2>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Last Donation:</span>{' '}
                    {formatDate(userDetails.last_donation_date)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Status:</span>{' '}
                    <span className={`${
                      getDonationStatus() === 'Ready to donate'
                        ? 'text-green-600'
                        : 'text-yellow-600'
                    }`}>
                      {getDonationStatus()}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Health Status:</span>{' '}
                    {userDetails.health_status || 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                Important Information
              </h2>
              <div className="prose prose-sm max-w-none">
                <ul className="list-disc list-inside space-y-2 text-gray-600">
                  <li>You must wait at least 90 days between blood donations.</li>
                  <li>Make sure to eat well and stay hydrated before donating blood.</li>
                  <li>Bring a valid ID when you come for donation.</li>
                  <li>The actual donation process takes about 8-10 minutes.</li>
                  <li>If you feel unwell, please wait until you're healthy to donate.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemberDashboard; 