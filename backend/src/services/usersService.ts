import fs from "fs";
import path from "path";
import { prisma } from "../lib/prisma";
import { AppError } from "../lib/errors";
import { toPublicUser } from "../lib/serializers";
import { uploadsDir } from "../middlewares/upload";

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError("Usuário não encontrado", 404);
  }
  return { user: toPublicUser(user) };
}

export async function updateAvatar(userId: string, file: Express.Multer.File | undefined) {
  if (!file) {
    throw new AppError("Envie uma imagem no campo avatar", 400);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError("Usuário não encontrado", 404);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: `/uploads/${file.filename}` },
  });

  // Remove o avatar anterior do disco (melhor esforço, sem quebrar a resposta).
  if (user.avatarUrl) {
    const oldPath = path.join(uploadsDir, path.basename(user.avatarUrl));
    fs.promises.unlink(oldPath).catch(() => undefined);
  }

  return { user: toPublicUser(updated) };
}
