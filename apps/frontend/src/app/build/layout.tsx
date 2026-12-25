import { ValidationProvider } from "@/features/build/hooks/Validation";
import { ReactNode } from "react";

export default function build({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <ValidationProvider>
      {children}
      {modal}
    </ValidationProvider>
  );
}
