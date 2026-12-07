import { FieldError } from "@/components/ui/field";

/** The error attributes and the inline message of a control, read from the messages of the form by control id. */
export function fieldMessages(messages: Readonly<Record<string, string>>) {
  return {
    invalidProps(id: string) {
      return {
        "aria-invalid": messages[id] ? true : undefined,
        "aria-describedby": messages[id] ? id + "-error" : undefined,
      } as const;
    },
    inlineError(id: string) {
      return (
        messages[id] && <FieldError id={id + "-error"}>{messages[id]}</FieldError>
      );
    },
  };
}
