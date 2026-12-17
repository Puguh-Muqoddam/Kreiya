import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { OnboardingInput } from "@/lib/validators/auth";

export interface AuthenticatedSupabaseUser {
  id: string;
  email: string;
  avatarUrl?: string | null;
}

export async function getAppUserByAuthId(authUserId: string) {
  return prisma.user.findUnique({
    where: { authUserId },
    include: { artistProfile: true },
  });
}

export async function completeUserOnboarding(
  authUser: AuthenticatedSupabaseUser,
  input: OnboardingInput
) {
  const existingByUsername = await prisma.user.findUnique({
    where: { username: input.username },
    select: { id: true, authUserId: true },
  });

  if (existingByUsername && existingByUsername.authUserId !== authUser.id) {
    return {
      ok: false as const,
      error: `Handle @${input.username} sudah dipakai pengguna lain.`,
    };
  }

  const targetRole = input.role === "ARTIST" ? UserRole.ARTIST : UserRole.BUYER;

  const user = await prisma.$transaction(async (tx) => {
    const savedUser = await tx.user.upsert({
      where: { authUserId: authUser.id },
      update: {
        email: authUser.email,
        username: input.username,
        fullName: input.fullName,
        role: targetRole,
        onboardingCompleted: true,
        avatarUrl: authUser.avatarUrl ?? undefined,
      },
      create: {
        authUserId: authUser.id,
        email: authUser.email,
        username: input.username,
        fullName: input.fullName,
        role: targetRole,
        onboardingCompleted: true,
        avatarUrl: authUser.avatarUrl ?? undefined,
      },
    });

    if (targetRole === UserRole.ARTIST) {
      await tx.artistProfile.upsert({
        where: { userId: savedUser.id },
        update: {
          bio: input.bio || null,
          culturalSpecialty: input.culturalSpecialty || null,
        },
        create: {
          userId: savedUser.id,
          bio: input.bio || null,
          culturalSpecialty: input.culturalSpecialty || null,
        },
      });
    }

    return savedUser;
  });

  return {
    ok: true as const,
    user,
    redirectTo: targetRole === UserRole.ARTIST ? "/studio" : "/explore",
  };
}
