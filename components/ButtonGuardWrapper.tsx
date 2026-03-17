"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getUserRoles } from "./actions";

// THE EXTRA CREDIT MAGIC: GLOBAL CACHE
// This stops 18 buttons from making 18 separate database calls!
let globalRolesCache: string[] | null = null;
let fetchPromise: Promise<string[]> | null = null;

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
        let roles: string[];

        // 1. If we already fetched roles, use them instantly!
        if (globalRolesCache) {
          roles = globalRolesCache;
        } 
        // 2. If another button is currently fetching, wait for it to finish!
        else if (fetchPromise) {
          roles = await fetchPromise;
        } 
        // 3. We are the first button! Fetch from the DB and share the answer.
        else {
          fetchPromise = getUserRoles(session.user.id);
          roles = await fetchPromise;
          globalRolesCache = roles;
        }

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
        console.error("Failed to check authorization:", error);
      } finally {
        setChecking(false);
      }
    };

    checkAuthorization();
  }, [session, isPending, requiredRolesKey, requiredRoles]);

  // SKELETON LOADER
  if (isPending || checking) {
    // NOTE: If the table still shifts, change the 64px and 36px below to perfectly match your button size!
    return <div className="inline-block w-[64px] h-[36px] bg-slate-200 animate-pulse rounded"></div>;
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}