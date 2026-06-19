import { Suspense } from "react";
import { LoginForm, LoginFormFallback } from "./components/LoginForm";

// Suspense é exigido pelo Next.js ao usar useSearchParams() em Client Components
export default function Home() {
  return (
    <Suspense fallback={<LoginFormFallback />}>
      <LoginForm />
    </Suspense>
  );
}
