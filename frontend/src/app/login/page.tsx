import LoginForm from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return (
    <LoginForm
      callbackError={params.error === "email_confirmation"}
      nextPath={params.next}
    />
  );
}
