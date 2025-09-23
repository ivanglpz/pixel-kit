import { loginUser } from "@/services/users";
import { useMutation } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useFormik } from "formik";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { toast } from "sonner";
import * as Yup from "yup";
const validationSchema = Yup.object({
  email: Yup.string()
    .email("This email is not valid")
    .required("Email is required"),
  password: Yup.string().required("Password is required"),
});

const LoginPage = () => {
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (e) => {
      Cookies.set("accessToken", e?.data?.token); // Expira en 7 días

      router.push("/");
    },
    onError: (error) => {
      if (error instanceof AxiosError) {
        toast.error("Uh oh! Something went wrong.", {
          description: error?.response?.data?.error,
        });
      }
    },
  });
  const formik = useFormik({
    initialValues: {
      password: "",
      email: "",
    },
    validationSchema: validationSchema,
    onSubmit: (values) => {
      mutation.mutate(values);
    },
  });

  return (
    <div>
      <p>LoginPage</p>
      <input
        type="email"
        name="email"
        id="email"
        value={formik.values.email}
        onChange={formik.handleChange}
      />
      <input
        type="password"
        name="password"
        id="password"
        value={formik.values.password}
        onChange={formik.handleChange}
      />
      <button onClick={() => formik.submitForm()}>click</button>
    </div>
  );
};
export default LoginPage;
