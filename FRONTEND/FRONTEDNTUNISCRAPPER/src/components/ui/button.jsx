import React from "react";
import { Slot } from "@radix-ui/react-slot"; //Permet de remplacer le bouton par un autre élément HTML tout en gardant le style.
import { cva } from "class-variance-authority"; //Permet de gérer facilement des variantes de styles.
//pour creer un composant Button réutilisable et flexible avec plusieurs styles et tailles.

// Utilitaire pour combiner les classes
export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

//gerer les variants du style 
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-indigo-600 text-white hover:bg-indigo-700",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline: "border border-gray-300 bg-white hover:bg-gray-50",
        secondary: "bg-gray-200 text-gray-800 hover:bg-gray-300",
        ghost: "bg-transparent hover:bg-gray-100",
        link: "text-indigo-600 underline hover:text-indigo-700",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

//si quelqu'un veut accéder directement à mon élément HTML (pour le focus, le scroll...), je lui transmets la référence
const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { Button };
