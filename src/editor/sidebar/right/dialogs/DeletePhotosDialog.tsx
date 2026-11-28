import { Loader2, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "../../../components/dialog";

interface DeletePhotosDialogProps {
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeletePhotosDialog({
  isOpen,
  isDeleting,
  onClose,
  onConfirm,
}: DeletePhotosDialogProps) {
  return (
    <Dialog.Provider visible={isOpen} onClose={onClose}>
      <Dialog.Area>
        <section className="flex h-[22dvh] w-[22dvw] flex-col gap-3 rounded-lg p-4 border border-edge bg-panel text-text shadow-lg">
          <Dialog.Header>
            <p className="text-sm font-semibold">Delete images</p>
            <Dialog.Close onClose={onClose} />
          </Dialog.Header>
          <section className="h-full w-full flex-1">
            <p className="text-xs text-text">
              Are you sure you want to delete these images?
            </p>
            <p className="text-xs text-subtle">
              This action <span className="font-medium text-text">cannot</span>{" "}
              be undone.
            </p>
          </section>
          <footer className="flex flex-row justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={onConfirm}
            >
              {isDeleting ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Trash />
              )}
              Delete
            </Button>
          </footer>
        </section>
      </Dialog.Area>
    </Dialog.Provider>
  );
}
