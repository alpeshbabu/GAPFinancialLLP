import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const baseVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-[15px] font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60 whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-green text-white hover:bg-green-hover",
        outline: "border border-ink/80 bg-transparent text-ink hover:border-green hover:text-green",
        ghost: "text-ink hover:bg-sand",
        inverse: "bg-white text-ink hover:bg-sand",
        danger: "bg-danger text-white hover:opacity-90",
        link: "min-h-0 px-0 text-green underline-offset-4 hover:underline",
      },
      size: {
        md: "",
        sm: "min-h-9 px-3 text-sm",
        lg: "min-h-12 px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

/** cva + tailwind-merge, so a caller's `hidden`/`w-full` etc. override the defaults. */
export function buttonVariants(props?: Parameters<typeof baseVariants>[0]) {
  return cn(baseVariants(props));
}

export function Button({
  className,
  variant,
  size,
  asChild,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof baseVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
