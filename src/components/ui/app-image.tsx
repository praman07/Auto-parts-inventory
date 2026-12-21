import React from "react";

type AppImageProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | { src: string; width?: number; height?: number };
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
};

export const AppImage = React.forwardRef<HTMLImageElement, AppImageProps>(
  (
    { src, alt, fill, priority, unoptimized, quality, placeholder, blurDataURL, style, className, ...rest },
    ref
  ) => {
    const resolvedSrc = typeof src === "string" ? src : src?.src ?? "";
    const mergedStyle: React.CSSProperties = fill
      ? {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          ...style,
        }
      : { ...style };

    return (
      <img
        ref={ref}
        src={resolvedSrc}
        alt={alt}
        loading={priority ? "eager" : rest.loading ?? "lazy"}
        decoding={priority ? "sync" : "async"}
        className={className}
        style={mergedStyle}
        {...rest}
      />
    );
  }
);

AppImage.displayName = "AppImage";
export default AppImage;
