import { Dialog } from "../../components/dialog";
import { ListIcons } from "../../components/list-icons";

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
          <p className="font-bold">Lucide Icons</p>
          <Dialog.Close onClose={onClose} />
        </Dialog.Header>
        <ListIcons onCreate={onPick} />
      </Dialog.Container>
    </Dialog.Provider>
  );
}
