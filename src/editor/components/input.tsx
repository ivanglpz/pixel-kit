import { SetStateAction, useAtom, useSetAtom } from "jotai";
import React, {
  CSSProperties,
  FocusEvent,
  JSX,
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  ReactNode,
  useEffect,
  useState,
} from "react";
import { ShapeBase } from "../shapes/types/shape.base";
import { ShapeState } from "../shapes/types/shape.state";
import { useShapeUpdateScheduler } from "../sidebar/sidebar-right-shape";
import type { UpdatableKeys } from "../states/shape";
import { PAUSE_MODE_ATOM } from "../states/tool";

// HOC para inyectar pausa

type PauseWrapperProps = {
  children: JSX.Element;
};

type ChangeWrapperProps = {
  children: JSX.Element;
  shape: Omit<ShapeState, "children">;
  type: UpdatableKeys;
  isGlobalUpdate?: boolean;
};

interface FocusableChildProps {
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
}

interface EditableChildProps extends FocusableChildProps {
  onPointerUp?: (event: PointerEvent<HTMLElement>) => void;
  onMouseUp?: (event: React.MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  value?: unknown;
  onChange?: (value: never) => void;
}

type SetActionVariants<T> = {
  [K in keyof T]: SetStateAction<T[K]>;
}[keyof T];

export const ChangeWrapper = <K extends UpdatableKeys>(
  props: ChangeWrapperProps,
): ReactElement => {
  const { children, shape, type, isGlobalUpdate = true } = props;
  if (!shape[type]) return children;
  const atom = shape[type];

  if (!atom) return children;
  const setPause = useSetAtom(PAUSE_MODE_ATOM);

  const [shapeValue, setShapeValue] = useAtom(atom);

  const scheduler = useShapeUpdateScheduler();
  const [draftValue, setDraftValue] = useState(shapeValue);

  useEffect(() => {
    setDraftValue(shapeValue);
  }, [shapeValue]);

  const enhanceChild = (child: ReactNode): ReactNode => {
    if (!React.isValidElement<EditableChildProps>(child)) return child;

    const originalOnFocus = child.props.onFocus;
    const originalOnBlur = child.props.onBlur;
    const originalOnPointerUp = child.props.onPointerUp;
    const originalOnMouseUp = child.props.onMouseUp;
    const originalOnKeyDown = child.props.onKeyDown;

    return React.cloneElement(child, {
      onFocus: (event: FocusEvent<HTMLElement>) => {
        setPause(true);
        originalOnFocus?.(event);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        scheduler.flush();
        setPause(false);
        originalOnBlur?.(event);
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        scheduler.flush();
        originalOnPointerUp?.(event);
      },
      onMouseUp: (event: React.MouseEvent<HTMLElement>) => {
        scheduler.flush();
        originalOnMouseUp?.(event);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Enter") {
          scheduler.flush();
        }
        originalOnKeyDown?.(event);
      },
      value: isGlobalUpdate ? draftValue : shapeValue,
      onChange: (value: ShapeBase[K]) => {
        if (isGlobalUpdate) {
          setDraftValue(value as SetStateAction<typeof shapeValue>);
          scheduler.schedule({ type, value });
          return;
        }
        setShapeValue(value as SetActionVariants<typeof shapeValue>);
      },
    });
  };

  return <>{React.Children.map(children, enhanceChild)}</>;
};
export const PauseWrapper = ({ children }: PauseWrapperProps): ReactElement => {
  const setPause = useSetAtom(PAUSE_MODE_ATOM);

  const handleFocus = (
    event: FocusEvent<HTMLElement>,
    original?: (e: FocusEvent<HTMLElement>) => void,
  ) => {
    setPause(true);
    original?.(event);
  };

  const handleBlur = (
    event: FocusEvent<HTMLElement>,
    original?: (e: FocusEvent<HTMLElement>) => void,
  ) => {
    setPause(false);
    original?.(event);
  };

  const enhanceChild = (child: ReactNode): ReactNode => {
    if (!React.isValidElement<FocusableChildProps>(child)) return child;

    const originalOnFocus = child.props.onFocus;
    const originalOnBlur = child.props.onBlur;

    return React.cloneElement(child, {
      onFocus: (e: FocusEvent<HTMLElement>) => handleFocus(e, originalOnFocus),
      onBlur: (e: FocusEvent<HTMLElement>) => handleBlur(e, originalOnBlur),
    });
  };

  return <>{React.Children.map(children, enhanceChild)}</>;
};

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
  // const setPause = useSetAtom(PAUSE_MODE_ATOM);
  const handleNumberChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number(event.target.value);
    if (!isNaN(newValue)) {
      onChange?.(newValue);
    }
  };
  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={handleNumberChange}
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
  return (
    <input
      {...rest}
      type="text"
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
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
  // const setPause = useSetAtom(PAUSE_MODE_ATOM);

  return (
    <textarea
      {...rest}
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
      // onFocus={() => setPause(true)} // Inicia pausa al entrar en el input
      // onBlur={() => setPause(false)} // Quita pausa al salir del input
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
  return (
    <>
      <label
        htmlFor={id}
        className="h-5 w-5 rounded-[6px] flex p-1 cursor-pointer border border-solid border-line-muted items-center justify-center"
        style={{
          backgroundColor: value ?? "#ffffff",
        }}
      >
        <input
          type="color"
          id={id}
          className="m-0 outline-none p-0 border-none opacity-0 h-0 w-0"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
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
  withPause: PauseWrapper, // <- aquí
  withChange: ChangeWrapper,
};
