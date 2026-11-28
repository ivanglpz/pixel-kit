import { PhotoSchema } from "./schemas/photos";

export async function findUnsharedPublicIds(
  photos: readonly {
    readonly _id: unknown;
    readonly cloudinaryPublicId?: string;
  }[],
): Promise<string[]> {
  const ownIds = photos.map((photo) => photo._id);
  const publicIds = photos
    .map((photo) => photo.cloudinaryPublicId ?? "")
    .filter((publicId) => publicId !== "");
  if (publicIds.length === 0) return [];

  const sharedPublicIds: string[] = await PhotoSchema.distinct(
    "cloudinaryPublicId",
    { _id: { $nin: ownIds }, cloudinaryPublicId: { $in: publicIds } },
  );
  return publicIds.filter((publicId) => !sharedPublicIds.includes(publicId));
}
