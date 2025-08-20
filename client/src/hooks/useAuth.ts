import { useQuery } from "@tanstack/react-query";

interface User {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  plan: string;
  creditsUsed: number;
  creditsLimit: number;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
    enabled: false, // Disable for now since auth is not implemented
  });

  return {
    user: null as User | null, // Return null for now since auth is not implemented
    isLoading: false,
    isAuthenticated: false, // Always false for now
    error: null,
  };
}
