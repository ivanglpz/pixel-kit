import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import dynamic from "next/dynamic";
import type { MouseEvent, ReactNode } from "react";
import React, { cloneElement, isValidElement } from "react";
import { createPortal } from "react-dom";
import { constants } from "../constants/color";

type DialogProps = {
  visible: boolean;
  children: ReactNode;
  onClose: VoidFunction;
};

interface ClickableChildProps {
  onClick?: (event: MouseEvent) => void;
}

export const ProviderSSR = ({ children, onClose, visible }: DialogProps) => {
  const Container = document.getElementById("pixel-app") || document.body;

  const enhancedChildren = isValidElement<ClickableChildProps>(children)
    ? cloneElement(children, {
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          const original = children.props.onClick;
          if (original) original(e);
        },
      })
    : children;

  if (!visible) return null;
  return Container
    ? createPortal(
        <div
          className="absolute top-0 z-9999 w-full h-full bg-black/50 flex items-center justify-center"
          onClick={onClose}
        >
          {enhancedChildren}
        </div>,
        Container,
      )
    : null;
};
const Provider = dynamic(Promise.resolve(ProviderSSR), {
  ssr: false,
});

type CloseProps = {
  onClose: VoidFunction;
};

const Close = ({ onClose }: CloseProps) => {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="w-7.5 h-7.5 flex justify-center items-center rounded-[8px] cursor-pointer hover:bg-gray-150 dark:hover:bg-gray-600"
    >
      <X size={constants.icon.size + 10} />
    </button>
  );
};

type HeaderProps = {
  children: ReactNode;
};
const Header = ({ children }: HeaderProps) => {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex justify-between items-center">{children}</div>
    </header>
  );
};
type ContainerProps = {
  children: ReactNode;
  fullWidth?: boolean;
  fullHeight?: boolean;
};
const Area = ({ children }: { children: ReactNode }) => {
  const enhanceChild = (child: ReactNode): ReactNode => {
    if (!React.isValidElement<ClickableChildProps>(child)) return child;
    return React.cloneElement(child, {
      onClick: (e: MouseEvent) => e.stopPropagation(),
    });
  };
  return <>{React.Children.map(children, enhanceChild)}</>;
};
const Container = ({ children, fullWidth, fullHeight }: ContainerProps) => {
  return (
    <div
      className={cn(
        "p-3 gap-3 flex flex-col bg-bg rounded-[8px] border border-gray-250 max-w-[600px] max-h-[520px] min-w-112.5 min-h-60 auto-rows-[60px] [transition:opacity_0.3s_ease,transform_0.3s_ease] dark:border dark:border-gray-700",
        fullWidth ? "w-full" : "w-auto",
        fullHeight ? "h-full" : "h-auto",
      )}
      style={{}}
      onClick={(e) => e?.stopPropagation()}
    >
      {children}
    </div>
  );
};
export const Dialog = {
  Provider,
  Header,
  Container,
  Close,
  Area,
};
