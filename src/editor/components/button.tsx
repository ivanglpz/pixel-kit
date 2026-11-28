import type { CSSProperties, ReactNode } from "react";
import { constants } from "../constants/color";

type ButtonProps = {
  onClick: VoidFunction;
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  style?: CSSProperties;
  disabled?: boolean;
};

const baseStyle =
  "p-1.5 border rounded-[6px] py-[5px] px-2.5 h-[35px] text-[length:x-small] font-bold cursor-pointer flex flex-row items-center justify-center gap-1";

const variantStyles = {
  primary: "border-line text-white dark:text-black",
  secondary: "border-gray-150 text-black dark:text-white dark:border-gray-500",
  danger: "border-[hsl(352,92.5%,28.88%)] text-white dark:text-black",
};

export const ButtonBase = ({
  onClick,
  children,
  variant = "primary",
  style: PropsStyle,
}: ButtonProps) => {
  const className = `${baseStyle} ${variantStyles[variant]}`;

  const style =
    variant === "primary"
      ? { backgroundColor: constants.theme.colors.primary }
      : (PropsStyle ?? {});

  return (
    <button type="button" className={className} style={style} onClick={onClick}>
      {children}
    </button>
  );
};

export const Button = {
  Primary: (props: Omit<ButtonProps, "variant">) => (
    <ButtonBase {...props} variant="primary" />
  ),
  Secondary: (props: Omit<ButtonProps, "variant">) => (
    <ButtonBase {...props} variant="secondary" />
  ),
  Danger: (props: Omit<ButtonProps, "variant">) => {
    const dangerStyle: CSSProperties = {
      backgroundColor: constants.theme.colors["red.400"],
      color: "white",
    };
    return <ButtonBase {...props} variant="danger" style={dangerStyle} />;
  },
};
