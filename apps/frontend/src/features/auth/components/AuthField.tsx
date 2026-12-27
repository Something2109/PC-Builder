"use client";

import { ChangeEvent, InputHTMLAttributes } from "react";

import { useAnswers, useT } from "@/i18n/client";
import { Input } from "@/ui/Input";
import { mergeClass } from "@/ui/mergeClass";

/** What is wrong with a field, given in English by a schema or by the backend. */
export function FieldError({ message }: { message: string }) {
  const answer = useAnswers();

  return (
    <p className="text-danger text-sm font-medium px-1 mt-1.5 flex items-center">
      <svg className="w-3.5 h-3.5 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      {answer(message)}
    </p>
  );
}

export function LockIcon() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.75"
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  );
}

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  icon: React.ReactNode;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: boolean;
  togglePassword?: boolean;
  onTogglePassword?: () => void;
  showPasswordState?: boolean;
}

/** A field of the forms about the account, with its icon. */
export function AuthField({
  label,
  icon,
  name,
  value,
  onChange,
  onBlur,
  error,
  type,
  togglePassword,
  onTogglePassword,
  showPasswordState,
  ...rest
}: AuthFieldProps) {
  const t = useT("auth");

  return (
    <div className="flex flex-col gap-1.5 w-full mt-4">
      <label htmlFor={name} className="text-sm font-semibold text-text/70 px-0.5">
        {label}
      </label>
      <div
        className={mergeClass(
          "relative flex items-center w-full border rounded-xl bg-well transition-all duration-200 px-3.5 py-2.5",
          error
            ? "border-danger/50 focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/10"
            : "border-border/80 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10"
        )}
      >
        <div className="absolute left-3.5 text-text/65 flex items-center justify-center pointer-events-none">
          {icon}
        </div>
        <Input
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          id={name}
          type={type}
          className="w-full bg-transparent border-0 p-0 pl-7 pr-8 text-sm focus:ring-0 focus:outline-none placeholder:text-text/30"
          {...rest}
        />
        {togglePassword && onTogglePassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            className="absolute right-3 text-text/65 hover:text-text/70 transition-colors focus:outline-none focus:text-text/80 p-1 rounded-lg cursor-pointer"
            aria-label={showPasswordState ? t("hidePassword") : t("showPassword")}
          >
            {showPasswordState ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
