"use client";

import * as React from "react";
import { Button as KeyframeryButton } from "@/components/keyframery/button";

type KeyframeryButtonProps = React.ComponentProps<typeof KeyframeryButton>;

export interface ButtonProps extends Omit<KeyframeryButtonProps, "variant"> {
    variant?: KeyframeryButtonProps["variant"] | "outline" | "daylight";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ variant, ...props }, ref) => {
        const mappedVariant: KeyframeryButtonProps["variant"] =
            variant === "outline"
                ? "default"
                : variant === "daylight"
                  ? "primary"
                  : variant;

        return <KeyframeryButton ref={ref} variant={mappedVariant} {...props} />;
    }
);
Button.displayName = "Button";
