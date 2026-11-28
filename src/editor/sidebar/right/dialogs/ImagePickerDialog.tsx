/* eslint-disable @next/next/no-img-element -- photo URLs come from Cloudinary and user uploads, hosts that next.config does not allow-list for next/image */
import { Button as UiButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { optimizeImageFile } from "@/utils/opt-img";
import { ImageIcon, SquareMenu, Trash, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useRouteProjectId } from "../../../hooks/useRouteProjectId";
import { Button } from "../../../components/button";
import { Dialog } from "../../../components/dialog";
import { Loading } from "../../../components/loading";
import { ThemeComponent } from "../../../components/ThemeComponent";
import { constants } from "../../../constants/color";
import type { ImageRef } from "../../../core/types";
import { useDeletePhotos } from "../../../hooks/useDeletePhotos";
import { usePhotos, type ProjectPhoto } from "../../../hooks/usePhotos";
import { useUploadPhoto } from "../../../hooks/useUploadPhoto";
import { DeletePhotosDialog } from "./DeletePhotosDialog";

const MAX_IMAGE_UPLOAD_SIZE_BYTES = 1 * 1024 * 1024;

interface ImagePickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onPick: (image: ImageRef) => void;
}

export function ImagePickerDialog({
  isOpen,
  onClose,
  onPick,
}: ImagePickerDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOptimizingImage, setIsOptimizingImage] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<ProjectPhoto[]>([]);

  const projectId = useRouteProjectId();
  const { data: photos } = usePhotos(projectId);
  const uploadPhoto = useUploadPhoto(projectId);
  const deletePhotos = useDeletePhotos(projectId);

  const isImageUploadBusy = uploadPhoto.isPending || isOptimizingImage;
  const hasSelection = selectedPhotos.length > 0;
  const hasSingleSelection = selectedPhotos.length === 1;
  const hasMultipleSelection = selectedPhotos.length > 1;

  const isPhotoSelected = (photoId: string) =>
    selectedPhotos.some((photo) => photo._id === photoId);

  const handleClose = () => {
    if (isImageUploadBusy) return;
    setSelectedPhotos([]);
    onClose();
  };

  const handleTogglePhoto = (photo: ProjectPhoto) => {
    setSelectedPhotos((previousPhotos) =>
      previousPhotos.some((candidate) => candidate._id === photo._id)
        ? previousPhotos.filter((candidate) => candidate._id !== photo._id)
        : [...previousPhotos, photo],
    );
  };

  const handleClearSelection = () => {
    setSelectedPhotos([]);
  };

  const handlePickPhoto = () => {
    const [photo] = selectedPhotos;
    onPick({
      height: photo.height,
      width: photo.width,
      name: photo.name,
      src: photo.url,
    });
    handleClose();
  };

  const handleConfirmDelete = () => {
    deletePhotos.mutate(
      selectedPhotos.map((photo) => photo._id),
      {
        onSuccess: () => {
          setIsDeleteDialogOpen(false);
          setSelectedPhotos([]);
        },
      },
    );
  };

  const handleFileInput = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.target;
    const file =
      Array.from(input.files ?? []).find((candidate) =>
        candidate.type.startsWith("image/"),
      ) ?? null;
    if (file === null) return;

    const handleUploaded = () => setSelectedPhotos([]);

    try {
      if (file.size <= MAX_IMAGE_UPLOAD_SIZE_BYTES) {
        uploadPhoto.mutate(file, { onSuccess: handleUploaded });
        return;
      }

      setIsOptimizingImage(true);
      toast.info(`Optimizing ${file.name} before upload...`);

      const optimizedFile = await optimizeImageFile({
        file,
        quality: 80,
        maxSizeBytes: MAX_IMAGE_UPLOAD_SIZE_BYTES,
      });

      uploadPhoto.mutate(optimizedFile, { onSuccess: handleUploaded });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `The image ${file.name} could not be optimized.`,
      );
    } finally {
      setIsOptimizingImage(false);
      input.value = "";
    }
  };

  return (
    <Dialog.Provider visible={isOpen} onClose={handleClose}>
      <Dialog.Area>
        <section className="flex flex-col p-4 w-full max-w-[540px] h-[520px] rounded-lg border border-edge bg-panel text-text shadow-lg">
          <Dialog.Header>
            <p className="text-sm font-semibold">Images</p>
            <Dialog.Close onClose={handleClose} />
          </Dialog.Header>

          <DeletePhotosDialog
            isOpen={isDeleteDialogOpen}
            isDeleting={deletePhotos.isPending}
            onClose={() => setIsDeleteDialogOpen(false)}
            onConfirm={handleConfirmDelete}
          />
          <section className="flex flex-col gap-3 flex-1 min-h-0">
            <input
              id="file-upload"
              ref={inputRef}
              type="file"
              multiple
              accept="image/*"
              className="sr-only "
              onChange={handleFileInput}
            />

            <section className="content-start flex flex-row flex-wrap overflow-x-hidden overflow-y-scroll gap-2 flex-1">
              {photos?.map((photo) => {
                const isSelected = isPhotoSelected(photo._id);

                return (
                  <button
                    key={photo._id}
                    onClick={() => handleTogglePhoto(photo)}
                    className={cn(
                      "border-2 rounded-[8px] cursor-pointer flex flex-col w-30 h-30",
                      isSelected ? "border-brand" : "border-edge",
                      isSelected ? "bg-selected" : "bg-field",
                    )}
                  >
                    <img
                      src={photo.url}
                      alt="preview"
                      className="w-full h-full object-cover rounded-[8px] select-none"
                    />
                  </button>
                );
              })}
            </section>
            {hasSelection ? (
              <footer className="flex flex-row justify-between">
                <UiButton
                  type="button"
                  variant="destructive"
                  size="icon-md"
                  aria-label="Delete selected images"
                  onClick={() => setIsDeleteDialogOpen(true)}
                  disabled={isImageUploadBusy}
                >
                  <Trash />
                </UiButton>
                <section className="flex flex-row gap-2">
                  <Button.Secondary
                    onClick={handleClearSelection}
                    disabled={isImageUploadBusy}
                  >
                    <SquareMenu size={16} />
                    <p className="text-xs text-subtle">
                      Unselect all ({selectedPhotos.length})
                    </p>
                  </Button.Secondary>
                  {!hasMultipleSelection ? (
                    <Button.Primary
                      disabled={!hasSingleSelection || isImageUploadBusy}
                      onClick={handlePickPhoto}
                    >
                      <ImageIcon size={14} />
                      Select
                    </Button.Primary>
                  ) : null}
                </section>
              </footer>
            ) : (
              <footer className="flex flex-row justify-end items-center">
                {isImageUploadBusy ? (
                  <section className="flex flex-row items-center gap-2 text-xs text-text">
                    <ThemeComponent>
                      {({ theme }) => (
                        <Loading
                          color={
                            theme?.systemTheme === "dark"
                              ? constants.theme.colors.white
                              : constants.theme.colors.black
                          }
                        />
                      )}
                    </ThemeComponent>
                    <span>
                      {isOptimizingImage
                        ? "Optimizing image..."
                        : "Uploading image..."}
                    </span>
                  </section>
                ) : (
                  <Button.Secondary onClick={() => inputRef.current?.click()}>
                    <Upload className="mx-auto h-4 w-4 text-subtle" />
                    Upload
                  </Button.Secondary>
                )}
              </footer>
            )}
          </section>
        </section>
      </Dialog.Area>
    </Dialog.Provider>
  );
}
