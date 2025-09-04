# Staff/Manager Search Feature

## Overview
This feature adds a search functionality for administrators to search and view staff and manager accounts in a pop-up modal window.

## Features

### Search Capabilities
- **Real-time search**: Search updates as you type
- **Multiple search fields**: Search by name, ID (CCCD), email, or role
- **Filtered results**: Only shows accounts with 'staff' or 'manager' roles
- **Vietnamese localization**: Interface text in Vietnamese

### UI Components

#### StaffManagerSearchModal Component
- **Location**: `src/components/StaffManagerSearchModal.jsx`
- **Features**:
  - Responsive modal design
  - Search bar with search icon
  - Results count display
  - Loading states
  - Error handling
  - Empty state messages
  - Sticky table headers
  - Role-based color coding (Purple for managers, Blue for staff)
  - Health status indicators

#### AdminService
- **Location**: `src/services/adminService.js`
- **Methods**:
  - `getStaffManagers()`: Fetch all staff and manager accounts
  - `searchStaffManagers(searchTerm)`: Search with filters
  - `getAllUsers()`: Get all users for admin dashboard

## Usage

### For Administrators
1. Navigate to the Admin Dashboard
2. Click the "Tìm Kiếm Nhân Viên & Quản Lý" button
3. Use the search bar to filter results by:
   - Full name
   - User ID (CCCD)
   - Email address
   - Role (staff/manager)
4. View detailed information in the table including:
   - User ID (CCCD)
   - Full Name
   - Email
   - Role (with color coding)
   - Creation Date
   - Health Status
5. Close the modal using the X button or "Đóng" button

### Search Functionality
- **Empty search**: Shows all staff and manager accounts
- **Partial matches**: Searches are case-insensitive and support partial text matching
- **Multiple criteria**: Searches across all fields simultaneously
- **Real-time updates**: Results update as you type

## Technical Implementation

### Component Structure
```
StaffManagerSearchModal
├── Header (Title + Close button)
├── Search Bar (Input + Search icon + Results count)
├── Content Area
│   ├── Loading Spinner
│   ├── Error Messages
│   ├── Results Table
│   └── Empty State
└── Footer (Close button)
```

### State Management
- `searchTerm`: Current search input
- `allStaffManagers`: All staff/manager accounts
- `filteredResults`: Current filtered results
- `loading`: Loading state
- `error`: Error messages

### API Integration
- Uses existing `/api/accounts` endpoint
- Filters results client-side for staff/manager roles
- Handles authentication via axios interceptors
- Error handling for network issues

### Data Fields Displayed
- **User ID (CCCD)**: Unique identifier
- **Full Name**: User's full name
- **Email**: User's email address
- **Role**: Staff or Manager (with color coding)
- **Creation Date**: When the account was created
- **Health Status**: Current health status or "Chưa cập nhật"

## Styling
- Uses Tailwind CSS for styling
- Responsive design for different screen sizes
- Consistent with existing admin dashboard design
- Color-coded role badges (Purple for managers, Blue for staff)
- Health status indicators (Green for updated, Gray for not updated)
- Hover effects and transitions

## Accessibility
- Proper ARIA labels
- Keyboard navigation support
- Screen reader friendly
- High contrast color scheme
- Focus management

## Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile responsive design
- Progressive enhancement approach 