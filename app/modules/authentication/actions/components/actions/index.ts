"use server";

import { auth } from "@/app/lib/auth";
import { headers } from "next/headers";
import { db } from "@/app/lib/db";

export const currentUser = async () => {
    const session = await auth.api.getSession({
        headers: await headers()
    });
    if (!session) return null;

    return db.user.findUnique({
        where: {
            id: session.user.id
        },
        select: {
            id: true,
            email: true,
            name: true,
            image: true,
            createdAt: true,
            updatedAt: true
        }
    });
};