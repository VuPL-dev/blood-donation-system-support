import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useAuth } from './AuthContext';
import roleChangeService from '../services/roleChangeService';
import { toast } from 'react-toastify';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [lastKnownStatus, setLastKnownStatus] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const pollingIntervalRef = useRef(null);

  // Start polling for status updates
  const startPolling = () => {
    if (isPolling) return;
    
    console.log('Starting polling for role change status updates...');
    setIsPolling(true);
    pollingIntervalRef.current = setInterval(async () => {
      try {
        const statusUpdate = await roleChangeService.checkStatusUpdate(lastKnownStatus);
        
        console.log('Status check result:', statusUpdate);
        
        if (statusUpdate.hasChanged) {
          console.log('Status changed from', lastKnownStatus, 'to', statusUpdate.currentStatus);
          // Status has changed, show notification
          if (statusUpdate.currentStatus === 'completed') {
            toast.success('🎉 Congratulations! Your role change request has been approved! You may need to log out and log back in to see the changes.', {
              autoClose: 8000,
              position: "top-center"
            });
          } else if (statusUpdate.currentStatus === 'rejected') {
            toast.error('❌ Your role change request has been declined. You can submit a new request if needed.', {
              autoClose: 8000,
              position: "top-center"
            });
          }
          
          setLastKnownStatus(statusUpdate.currentStatus);
        }
      } catch (error) {
        console.error('Error checking status updates:', error);
      }
    }, 30000); // Check every 30 seconds
  };

  // Stop polling
  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    setIsPolling(false);
  };

  // Initialize status and start polling for members
  useEffect(() => {
    if (user && user.role === 'member') {
      console.log('Initializing notification system for member:', user.name);
      const initializeStatus = async () => {
        try {
          const request = await roleChangeService.getMyRequestStatus();
          console.log('Initial role change request status:', request);
          setLastKnownStatus(request?.status || null);
          
          // Start polling if there's a pending request
          if (request?.status === 'pending') {
            console.log('Found pending request, starting polling...');
            startPolling();
          }
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error('Error fetching initial status:', error);
          } else {
            console.log('No role change request found');
          }
          setLastKnownStatus(null);
        }
      };
      
      initializeStatus();
    } else {
      console.log('Stopping notification system - user is not a member or not logged in');
      stopPolling();
      setLastKnownStatus(null);
    }

    return () => {
      stopPolling();
    };
  }, [user]);

  // Update last known status when it changes
  const updateLastKnownStatus = (status) => {
    setLastKnownStatus(status);
    
    // Start polling if status is pending
    if (status === 'pending') {
      startPolling();
    } else {
      stopPolling();
    }
  };

  const value = {
    lastKnownStatus,
    isPolling,
    updateLastKnownStatus,
    startPolling,
    stopPolling
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}; 