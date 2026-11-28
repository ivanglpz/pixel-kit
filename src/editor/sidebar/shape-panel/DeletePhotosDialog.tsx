import { Trash } from "lucide-react";
import { Button } from "../../components/button";
import { Dialog } from "../../components/dialog";
import { Loading } from "../../components/loading";
import { constants } from "../../constants/color";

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
        <section className="flex flex-col p-4 w-[22dvw] h-[22dvh] rounded-lg bg-neutral-100 dark:bg-neutral-800">
          <Dialog.Header>
            <p className="font-bold pb-3">Delete images</p>
            <Dialog.Close onClose={onClose} />
          </Dialog.Header>
          <section className="h-full w-full flex-1">
            <p className="font-normal  text-sm">
              Are you sure you want to delete these images?
            </p>
            <p className="text-sm">
              This action <strong>cannot</strong> be undone.
            </p>
          </section>
          <footer className="flex flex-row gap-4 justify-end  ">
            <Button.Secondary onClick={onClose}>Cancel</Button.Secondary>
            <Button.Danger onClick={onConfirm}>
              {isDeleting ? (
                <Loading color={constants.theme.colors.white} />
              ) : (
                <>
                  <Trash size={constants.icon.size} /> Delete
                </>
              )}
            </Button.Danger>
          </footer>
        </section>
      </Dialog.Area>
    </Dialog.Provider>
  );
}
