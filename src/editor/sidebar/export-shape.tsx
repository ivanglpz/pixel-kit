import { File } from "lucide-react";
import { useState } from "react";
import { Button } from "../components/button";
import { Dialog } from "../components/dialog";
import { Input } from "../components/input";
import { Loading } from "../components/loading";
import { constants } from "../constants/color";
import { formats } from "../constants/formats";
import { useExportSelection } from "../hooks/useExportSelection";
import { DEFAULT_EXPORT_FORMAT, isExportFormat } from "../utils/exportPlan";

export const ExportShape = () => {
  const [format, setFormat] = useState(DEFAULT_EXPORT_FORMAT);
  const [showExportDialog, setShowExportDialog] = useState(false);

  const exportSelection = useExportSelection();

  const handleFormatChange = (value: string) => {
    if (isExportFormat(value)) setFormat(value);
  };

  const handleExport = () =>
    exportSelection.mutate(format, {
      onSuccess: () => setShowExportDialog(false),
    });

  return (
    <>
      <Dialog.Provider
        visible={showExportDialog}
        onClose={() => setShowExportDialog(false)}
      >
        <Dialog.Area>
          <section className="flex flex-col w-full h-full max-w-[320px] max-h-[250px] rounded-lg p-4 gap-3  bg-neutral-100 dark:bg-neutral-800">
            <Dialog.Header>
              <p className="font-bold">Export</p>
              <Dialog.Close onClose={() => setShowExportDialog(false)} />
            </Dialog.Header>
            <section className="flex flex-col h-full">
              <Input.Label text="Format" />
              <Input.Container>
                <Input.Select
                  options={Object.keys(formats).map((key, i) => ({
                    id: String(i),
                    label: key.replace("_", " "),
                    value: key,
                  }))}
                  onChange={handleFormatChange}
                  value={format}
                />
              </Input.Container>
            </section>
            <footer className="flex flex-row gap-3 justify-end">
              <Button.Secondary onClick={() => setShowExportDialog(false)}>
                Cancel
              </Button.Secondary>
              <Button.Primary
                onClick={handleExport}
                disabled={exportSelection.isPending}
              >
                {exportSelection.isPending ? (
                  <Loading color={constants.theme.colors.black} />
                ) : (
                  <>
                    <File size={constants.icon.size} /> Export
                  </>
                )}
              </Button.Primary>
            </footer>
          </section>
        </Dialog.Area>
      </Dialog.Provider>

      <p className="pb-1.5 pt-1 font-bold text-[length:small]">Export</p>

      <Button.Secondary onClick={() => setShowExportDialog(true)}>
        <File size={constants.icon.size} /> Export
      </Button.Secondary>
    </>
  );
};
