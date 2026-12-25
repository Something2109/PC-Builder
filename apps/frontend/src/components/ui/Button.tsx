import Link from "next/link";
import { DetailedHTMLProps, ButtonHTMLAttributes } from "react";

import { mergeClass } from "./mergeClass";

const normal = "button";

type ButtonProps = DetailedHTMLProps<ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>;

function Button({ className, ...rest }: ButtonProps) {
  return <button className={mergeClass(normal, className)} {...rest} />;
}

function RedirectButton({ className, ...rest }: Parameters<typeof Link>[0]) {
  return <Link className={mergeClass(normal, className)} {...rest} />;
}

/** The main action of a page or a form. */
function PrimaryButton({ className, ...rest }: ButtonProps) {
  return <button type="button" className={mergeClass("btn-primary", className)} {...rest} />;
}

function PrimaryLink({ className, ...rest }: Parameters<typeof Link>[0]) {
  return <Link className={mergeClass("btn-primary", className)} {...rest} />;
}

function DeleteButton({ className, ...props }: ButtonProps) {
  return (
    <Button
      type="button"
      className={mergeClass(
        "absolute right-2 bottom-1/2 translate-y-1/2 p-0 min-h-0 rounded-lg aspect-square h-6",
        className
      )}
      {...props}
    >
      x
    </Button>
  );
}

export { Button, PrimaryButton, PrimaryLink, RedirectButton, DeleteButton };
