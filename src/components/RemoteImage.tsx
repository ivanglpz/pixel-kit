interface RemoteImageProps {
  readonly src: string;
  readonly alt: string;
  readonly className: string;
  readonly loading?: "lazy" | "eager";
  readonly decoding?: "async" | "sync" | "auto";
  readonly draggable?: boolean;
  readonly "aria-hidden"?: boolean | "true" | "false";
  readonly onError?: () => void;
}

export function RemoteImage({ alt, ...rest }: RemoteImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- images come from storage providers, user URLs and data URLs that next.config does not allow-list for next/image
    <img alt={alt} {...rest} />
  );
}
