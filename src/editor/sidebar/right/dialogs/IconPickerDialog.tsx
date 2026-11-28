import dynamic from "next/dynamic";
import { Dialog } from "../../../components/dialog";

const ListIcons = dynamic(
  () =>
    import("../../../components/list-icons").then((module) => module.ListIcons),
  { ssr: false },
);

interface IconPickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onPick: (svg: string, name: string) => void;
}

export function IconPickerDialog({
  isOpen,
  onClose,
  onPick,
}: IconPickerDialogProps) {
  return (
    <Dialog.Provider visible={isOpen} onClose={onClose}>
      <Dialog.Container fullWidth fullHeight>
        <Dialog.Header>
          <p className="text-sm font-semibold">Lucide Icons</p>
          <Dialog.Close onClose={onClose} />
        </Dialog.Header>
        <ListIcons onCreate={onPick} />
      </Dialog.Container>
    </Dialog.Provider>
  );
}
