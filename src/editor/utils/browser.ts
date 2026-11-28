type TExtendBrowser = Navigator & {
  brave?: {
    isBrave?: {
      name?: string;
    };
  };
};

export const isBrave = () => {
  const broswer: TExtendBrowser = window.navigator;
  return broswer?.brave?.isBrave?.name === "isBrave";
};
