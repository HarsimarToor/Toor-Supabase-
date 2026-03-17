"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getUserRoles } from "./actions";

interface ButtonGuardWrapperProps {
  children: React.ReactNode;
  requiredRoles?: string[];
}

export default function ButtonGuardWrapper({ children, requiredRoles = [] }: ButtonGuardWrapperProps) {
  const { data: session, isPending } = useSession();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const requiredRolesKey = JSON.stringify(requiredRoles);

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      setChecking(false);
      return;
    }

    const checkAuthorization = async () => {
      try {
        const roles = await getUserRoles(session.user.id);

        // If no roles are required, allow access
        if (requiredRoles.length === 0) {
          setIsAuthorized(true);
          return;
        }

        // Check if user has ANY required role
        const hasAnyRole = requiredRoles.some(role => roles.includes(role));

        if (hasAnyRole) {
          setIsAuthorized(true);
        }
      } catch (error) {
        console.error("Failed to check authorization for button wrapper:", error);
      } finally {
        setChecking(false);
      }
    };

    checkAuthorization();
  }, [session, isPending, requiredRolesKey, requiredRoles]);

  // THE EXTRA CREDIT FIX: 
  // 1. If it is currently checking the database, show a placeholder box
  // that holds the layout perfectly still.
  if (isPending || checking) {
    return <div className="inline-block w-[64px] h-[36px] bg-slate-200 animate-pulse rounded"></div>;
  }

  // 2. If it finished checking and they don't have permission, show nothing.
  if (!isAuthorized) {
    return null;
  }

  // 3. If they have permission, show the actual button!
  return <>{children}</>;
}