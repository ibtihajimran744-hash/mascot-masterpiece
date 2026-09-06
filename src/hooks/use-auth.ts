import { api } from "@/convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { useDemoAuth } from "@/hooks/use-demo-auth";

export function useAuth() {
  const { isLoading: isConvexLoading, isAuthenticated: isConvexAuthenticated } =
    useConvexAuth();
  const user = useQuery(
    api.users.currentUser,
    isConvexAuthenticated ? {} : "skip",
  );
  const { signIn, signOut: convexSignOut } = useAuthActions();
  const {
    customer,
    isAuthenticated: isDemoAuthenticated,
    signOut: demoSignOut,
  } = useDemoAuth();

  const isAuthenticated = isConvexAuthenticated || isDemoAuthenticated;
  const isLoading = isDemoAuthenticated
    ? false
    : isConvexAuthenticated
      ? user === undefined
      : isConvexLoading;

  return {
    isLoading,
    isAuthenticated,
    user:
      user ??
      (customer
        ? {
            _id: "demo_customer" as any,
            _creationTime: 0,
            name: customer.name,
            email: customer.username,
            role: "user" as const,
            onboardingCompleted: true,
            onboardingRole: "student" as const,
            xp: 120,
            level: 2,
            primarySubjects: ["Mathematics", "Physics"],
            subjects: ["Mathematics", "Physics", "Computer Science"],
            schoolSlug: "beaconhouse",
            className: "Grade 11",
            initialQuest: "quest_welcome",
            learningGoals: ["Master Core Concepts"],
            primaryGoal: "exam_prep",
            streak: 0,
            emailVerificationTime: 1700000000000,
            referredBy: undefined as string | undefined,
          }
        : undefined),
    signIn,
    signOut: isDemoAuthenticated ? demoSignOut : convexSignOut,
  };
}
