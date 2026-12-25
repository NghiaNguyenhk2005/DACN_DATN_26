import { startTransition, type FormEvent } from "react";

/** `onSubmit` cho form dùng Server Action: gửi mà không để React xoá các ô khi action trả lỗi. */
export function submitKeepingValues(dispatch: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => dispatch(data));
  };
}
