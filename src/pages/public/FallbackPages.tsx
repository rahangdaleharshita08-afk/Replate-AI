import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ROLE_HOME_ROUTES } from '@/utils/formatters';

export const UnauthorizedPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F4] p-4">
      <Card className="max-w-md w-full text-center" padding="lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-[#18181B]">Access Restricted</h1>
        <p className="mt-2 text-sm text-[#52525B]">
          Your current account role does not have permission to view this section.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={user ? ROLE_HOME_ROUTES[user.role] : '/'}>
            <Button>Return to My Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F4] p-4">
      <Card className="max-w-md w-full text-center" padding="lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCE8D8] text-[#14532D]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-[#18181B]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#52525B]">
          The route you requested does not exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={user ? ROLE_HOME_ROUTES[user.role] : '/'}>
            <Button>Go Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};
