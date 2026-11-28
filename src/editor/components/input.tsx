import React, { CSSProperties, ReactNode } from "react";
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

const COMMIT_KEYS = ["Enter", "ArrowUp", "ArrowDown"];

type InputNumberProps = {
  value?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
};
const NumberComponent = ({
  onChange,
  value,
  max,
  min,
  step,
  ...rest
}: InputNumberProps) => {
  const draft = useDraftValue(String(value ?? ""), (committed) => {
    const nextValue = Number(committed);
    if (committed.trim() !== "" && !isNaN(nextValue)) onChange?.(nextValue);
  });

  const handleKeyUp = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (COMMIT_KEYS.includes(event.key)) draft.commit();
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onBlur={draft.commit}
      onPointerUp={draft.commit}
      onKeyUp={handleKeyUp}
      className="text-text bg-transparent flex-1 outline-none box-border whitespace-nowrap text-ellipsis w-full p-[0_4px] text-[length:x-small]"
    />
  );
};

type InputTextProps = {
  value?: string;
  onChange?: (value: string) => void;
  style?: CSSProperties;
  placeholder?: string;
  rows?: number;
};

const TextComponent = ({ onChange, value, style, ...rest }: InputTextProps) => {
  const draft = useDraftValue(value ?? "", (committed) =>
    onChange?.(committed),
  );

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

export const TextArea = ({
  onChange,
  value,
  style,
  placeholder,
  ...rest
}: InputTextProps) => {
  const draft = useDraftValue(value ?? "", (committed) =>
    onChange?.(committed),
  );

  return (
    <textarea
      {...rest}
      value={draft.displayed}
      onChange={(event) => draft.change(event.target.value)}
      onBlur={draft.commit}
      placeholder={placeholder}
      className="w-full h-full bg-transparent text-text p-1 rounded-[6px] text-[length:small] resize-y"
      style={style}
    />
  );
};

type Props<T> = {
  value?: T;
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
      value={`${value}`}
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
  const draft = useDraftValue(value ?? "#ffffff", (committed) =>
    onChange?.(committed),
  );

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
  Number: NumberComponent,
  Text: TextComponent,
  Color: ColorComponent,
  IconContainer,
  TextArea,
  Select,
};
