# Blood Donation System Frontend

A modern React-based frontend for the Blood Donation System.

## Features

- Modern, responsive UI built with React and Tailwind CSS
- Role-based access control (Member, Admin, Staff, Consultant)
- User authentication and registration with QR code support
- Interactive dashboards for different user roles
- Real-time form validation
- Article display system

## Tech Stack

- React 18
- React Router v6 for navigation
- Tailwind CSS for styling
- Vite as build tool

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone [repository-url]
cd blood-donation-system-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The application will be available at http://localhost:5173

## Project Structure

```
src/
├── components/     # Reusable UI components
├── context/       # React context providers
├── pages/         # Page components
├── assets/        # Static assets
└── services/      # API services
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:3000
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.
