/* eslint-disable @next/next/no-img-element -- photo URLs come from Cloudinary and user uploads, hosts that next.config does not allow-list for next/image */
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button, constants, Loading } from "@/editor/ui";
import { useUser } from "@/hooks/useUser";
import { updateUserProfile, uploadUserPhoto } from "@/services/users";
import { base64ToFile } from "@/utils/base64toFile";
import { useMutation } from "@tanstack/react-query";
import { useFormik } from "formik";
import { useRef } from "react";
import { toast } from "sonner";
export const AccountSettings = () => {
  const user = useUser();
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        void formik.setFieldValue("photoUrl", reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const mutate = useMutation({
    mutationFn: async (values: {
      photoUrl: string | null;
      fullName: string;
    }) => {
      if (!values.photoUrl) {
        await updateUserProfile({
          fullName: values.fullName,
          photoUrl: user?.data?.user?.photoUrl || "./default_bg.png",
        });
        return;
      }

      const formData = new FormData();
      formData.append("image", base64ToFile(values.photoUrl, "preview.png"));
      const newPhotoUrl = await uploadUserPhoto(formData);

      await updateUserProfile({
        fullName: values.fullName,
        photoUrl: newPhotoUrl.url,
      });
    },
    onSuccess: () => {
      void user.refetch();
      toast.success("Profile updated successfully");
    },
    onError: (err: { response: { data: { error: string } } }) => {
      toast.error(err.response?.data?.error || "Error updating profile");
    },
  });
  const formik = useFormik({
    initialValues: {
      photoUrl: "" as string | null,
      // eslint-disable-next-line no-restricted-syntax -- formik needs a string initial value while the profile query is still loading
      fullName: user?.data?.user?.fullName || "",
    },
    enableReinitialize: true,
    onSubmit: async (values) => {
      mutate.mutate(values);
    },
  });

  return (
    <section className="p-4 h-full flex flex-col gap-4 overflow-hidden">
      <div className=" max-w-md flex flex-col gap-4">
        <div className="grid gap-2 wd">
          <Label>Avatar</Label>
          <section className="flex flex-row gap-4">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFiles}
            />
            <img
              src={
                formik.values.photoUrl ||
                user?.data?.user?.photoUrl ||
                "/default_bg.png"
              }
              alt="Avatar"
              className="w-24 h-24 rounded-full object-cover border"
            />
            <div className="flex flex-col justify-center gap-2 ">
              <Button.Secondary onClick={() => inputRef.current?.click()}>
                Change Avatar
              </Button.Secondary>
            </div>
          </section>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="username">Email</Label>
          <Input
            id="username"
            type="text"
            placeholder="Your username"
            // eslint-disable-next-line no-restricted-syntax -- the controlled input needs a string while the profile query is still loading
            value={user?.data?.user?.email || ""}
            onChange={formik.handleChange}
            name="fullName"
            disabled
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            placeholder="Your username"
            value={formik.values.fullName}
            onChange={formik.handleChange}
            name="fullName"
            autoComplete="off"
            autoCorrect="off"
          />
        </div>
      </div>
      <footer>
        <Button.Primary
          onClick={() => {
            void formik.submitForm();
          }}
        >
          {mutate.isPending ? (
            <Loading color={constants.theme.colors.black} />
          ) : (
            "Save"
          )}
        </Button.Primary>
      </footer>
    </section>
  );
};
