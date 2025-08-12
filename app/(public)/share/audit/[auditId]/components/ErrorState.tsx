import { AlertTriangle } from "lucide-react";

interface ErrorStateProps {
  message: string;
}

export const ErrorState = ({ message }: ErrorStateProps) => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
    <div className="text-center">
      <AlertTriangle className="h-8 w-8 mx-auto mb-4 text-red-600" />
      <p className="text-gray-600">{message}</p>
    </div>
  </div>
);