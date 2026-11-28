import type { CSSProperties, ReactNode } from "react";
import type React from "react";
import { useDraftValue } from "./useDraftValue";

const Label = ({ text }: { text: string }) => {
  return (
    <p className="text-text font-semibold text-[length:x-small]">{text}</p>
  );
};

const GridComponent = ({ children }: { children: ReactNode }) => {
  return (
    <div className="grid grid-cols-[20px_1fr] items-center justify-center content-center gap-1.5">
      {children}
    </div>
  );
};
const Container = ({ children, id }: { children: ReactNode; id?: string }) => {
  if (id) {
    return (
      <label
        htmlFor={id}
        className="text-text text-[length:small] dark:border-gray-700 dark:bg-gray-800 bg-gray-100 border-gray-200 rounded-[6px] p-1 border border-solid gap-1.5 min-h-7.5"
      >
        {children}
      </label>
    );
  }
  return (
    <div className="text-text text-[length:small] dark:border-gray-700 dark:bg-gray-800 bg-gray-100 border-gray-150 rounded-[6px] p-1 border border-solid gap-1.5 min-h-7.5">
      {children}
    </div>
  );
};
const IconContainer = ({ children }: { children: ReactNode }) => {
  return (
    <div className="w-5 h-5 flex items-center justify-center rounded-[4px] bg-gray-150 dark:bg-gray-700">
      {children}
    </div>
  );
};

type InputTextProps = {
  value: string;
  onChange?: (value: string) => void;
  style?: CSSProperties;
  placeholder?: string;
  rows?: number;
};

const TextComponent = ({ onChange, value, style, ...rest }: InputTextProps) => {
  const draft = useDraftValue(value, (committed) => onChange?.(committed));

  const handleKeyUp = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") draft.commit();
  };

  return (
    <input
      {...rest}
      type="text"
      value={draft.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onBlur={draft.commit}
      onKeyUp={handleKeyUp}
      className="w-auto border border-gray-150 dark:border dark:border-gray-650 bg-transparent text-text p-1 h-7.5 rounded-[6px] text-[length:small]"
      style={style}
    />
  );
};

type Props<T> = {
  value: T | null;
  options: {
    id: string | number;
    label: string;
    value: string;
  }[];
  onChange?: (value: T) => void;
};

const Select = <T,>({ options, value, onChange, ...rest }: Props<T>) => {
  return (
    <select
      {...rest}
      value={value === null ? "" : `${value}`}
      className="w-full text-text text-[length:small] bg-transparent"
      onChange={(event) => onChange?.(event.target.value as T)}
    >
      {options?.map((e) => (
        <option key={e.id} value={e.value}>
          {e.label}
        </option>
      ))}
    </select>
  );
};

const ColorComponent = ({
  onChange,
  value,
  id,
}: InputTextProps & { id: string }) => {
  const draft = useDraftValue(value, (committed) => onChange?.(committed));

  const bindCommitOnClose = (element: HTMLInputElement | null) => {
    if (element === null) return;
    const handleClose = () => draft.commit();
    element.addEventListener("change", handleClose);
    return () => element.removeEventListener("change", handleClose);
  };

  return (
    <>
      <label
        htmlFor={id}
        className="h-5 w-5 rounded-[6px] flex p-1 cursor-pointer border border-solid border-line-muted items-center justify-center"
        style={{
          backgroundColor: draft.displayed,
        }}
      >
        <input
          ref={bindCommitOnClose}
          type="color"
          id={id}
          className="m-0 outline-none p-0 border-none opacity-0 h-0 w-0"
          value={draft.displayed}
          onChange={(event) => draft.change(event.target.value)}
          onBlur={draft.commit}
        />
      </label>
    </>
  );
};

export const Input = {
  Grid: GridComponent,
  Container,
  Label,
  Text: TextComponent,
  Color: ColorComponent,
  IconContainer,
  Select,
};
